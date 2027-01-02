import { findTexts } from '../content/finds';
import { gameTexts } from '../content/pl';
import type { Level } from '../core/puzzle';
import type { Records } from '../core/records';
import { usesTouch } from './controls';
import { button, element } from './dom';
import type { Info } from './game-window';

const TOPICS = ['walking', 'fighting', 'level', 'records', 'save', 'truth', 'about'] as const;
const HOME_PAGE = './';
export type GameTopic = (typeof TOPICS)[number];

export interface GameTabState {
  readonly level: Level;
  readonly onLevel: (level: Level) => void;
  readonly records: Records;
  /** False when the browser refuses to keep the game. */
  readonly saved: boolean;
  readonly onBackup: () => void;
}

/** What is about the game itself. Touching a row only says more about it. */
export function gameTab(
  state: GameTabState,
  touched: GameTopic,
  onTouch: (topic: GameTopic) => void,
): { readonly content: readonly HTMLElement[]; readonly info: Info } {
  const { rows } = gameTexts;
  const nameOf = (topic: GameTopic): string =>
    topic === 'level' ? rows.level[state.level] : rows[topic];
  const topics = TOPICS.map((topic) => {
    const row = button(
      nameOf(topic),
      () => {
        onTouch(topic);
      },
      'trait',
    );
    row.dataset.key = topic;
    row.setAttribute('aria-pressed', String(topic === touched));
    return row;
  });
  return {
    content: [element('div', { className: 'topics' }, ...topics)],
    info: { name: nameOf(touched), ...about(touched, state, onTouch) },
  };
}

function about(
  topic: GameTopic,
  { level, onLevel, records, saved, onBackup }: GameTabState,
  onTouch: (topic: GameTopic) => void,
): Omit<Info, 'name'> {
  if (topic === 'level') {
    const other: Level = level === 'easy' ? 'hard' : 'easy';
    return {
      text: gameTexts.level[level],
      action: {
        text: gameTexts.switchTo[other],
        run: () => {
          onLevel(other);
          onTouch(topic);
        },
      },
    };
  }
  if (topic === 'records') {
    return { text: findTexts.records(records.steps, records.chased, records.bestStreak) };
  }
  if (topic === 'save') {
    return {
      text: saved ? gameTexts.autosave : gameTexts.notSaved,
      action: { text: gameTexts.backup, run: onBackup },
    };
  }
  if (topic === 'about') {
    return {
      text: saved ? gameTexts.about : gameTexts.aboutNotSaved,
      action: {
        text: gameTexts.openAbout,
        run: () => {
          // Leaving the page would lose a game that the browser refuses to keep.
          if (saved) location.assign(HOME_PAGE);
          else window.open(HOME_PAGE, '_blank', 'noopener');
        },
      },
    };
  }
  if (topic === 'truth') return { text: gameTexts.truth };
  return { text: gameTexts[topic][usesTouch() ? 'touch' : 'keys'] };
}
