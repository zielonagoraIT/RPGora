import { statsTexts, statTexts } from '../content/stats';
import {
  canLower,
  canRaise,
  HIGHEST_STAT,
  lowerStat,
  plainStats,
  pointsLeft,
  raiseStat,
  STAT_IDS,
  statLimit,
  type StatId,
  type Stats,
} from '../core/stats';
import { button, element } from './dom';

export interface StatPickerOptions {
  readonly stats: Stats;
  readonly level: number;
  /** What cannot be taken back any more. Without it all points can be shared out again. */
  readonly kept?: Stats;
  readonly onChange: (stats: Stats) => void;
}

/** Little boxes, one for each point. The number beside them says the same to screen readers. */
export function statBoxes(value: number): HTMLElement {
  const boxes = element('span', { className: 'stat-boxes' });
  boxes.setAttribute('aria-hidden', 'true');
  for (let point = 1; point <= HIGHEST_STAT; point += 1) {
    boxes.append(element('span', { className: point <= value ? 'full' : '' }));
  }
  return boxes;
}

/** Shares out points between the statistics: for a new hero and after every new level. */
export function createStatPicker({
  stats: first,
  level,
  kept = plainStats,
  onChange,
}: StatPickerOptions) {
  let stats = first;
  let touched: StatId = STAT_IDS[0];
  const left = element('p', { className: 'tagline' });
  left.setAttribute('role', 'status');
  // One description at a time, so all four fit on a small screen.
  const about = element('p', { className: 'hint stat-about' });
  about.setAttribute('aria-live', 'polite');
  const change = (id: StatId, next: Stats): void => {
    touched = id;
    stats = next;
    refresh();
    onChange(stats);
  };

  const row = (id: StatId) => {
    const { name } = statTexts[id];
    const value = element('span', { className: 'stat-value' });
    const take = button('−', () => {
      change(id, lowerStat(stats, id, kept));
      // A disabled button would drop the keyboard focus.
      if (take.disabled) add.focus();
    });
    const add = button('+', () => {
      change(id, raiseStat(stats, id, level));
      if (add.disabled) take.focus();
    });
    take.setAttribute('aria-label', statsTexts.take(name));
    add.setAttribute('aria-label', statsTexts.add(name));
    const tell = button(
      name,
      () => {
        touched = id;
        refresh();
      },
      'stat-name',
    );
    const line = element('div', { className: 'stat' }, tell, take, value, add);
    line.setAttribute('role', 'group');
    line.setAttribute('aria-label', name);
    return {
      line,
      refresh() {
        tell.setAttribute('aria-pressed', String(id === touched));
        value.replaceChildren(
          statBoxes(stats[id]),
          element('span', { className: 'unseen', text: statsTexts.value(stats[id], HIGHEST_STAT) }),
        );
        take.disabled = !canLower(stats, id, kept);
        add.disabled = !canRaise(stats, id, level);
      },
    };
  };
  const rows = STAT_IDS.map(row);
  // A new hero has so few points that the minus is enough.
  const startAgain = button(statsTexts.startAgain, () => {
    change(touched, kept);
  });
  startAgain.hidden = kept !== plainStats || level === 1;

  function refresh(): void {
    left.textContent = statsTexts.left(pointsLeft(stats, level));
    const { name, description } = statTexts[touched];
    const isFull = stats[touched] === statLimit(level) && statLimit(level) < HIGHEST_STAT;
    about.replaceChildren(
      element('strong', { text: name }),
      element('span', { text: isFull ? statsTexts.limitAtStart : description }),
    );
    for (const line of rows) line.refresh();
  }
  refresh();
  return element(
    'div',
    { className: 'stats' },
    left,
    ...rows.map(({ line }) => line),
    about,
    startAgain,
  );
}
