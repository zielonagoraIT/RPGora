import { fileProblems, texts, type FileProblem } from '../content/pl';
import type { Hero } from '../core/hero';
import { usesTouch } from './controls';
import { button, element, notice, showPanel } from './dom';
import { filePicker } from './file-picker';
import { createHeroPortrait } from './hero-portrait';

export interface TitleScreenOptions {
  /** The hero of the saved game, when there is one. */
  readonly savedHero?: Hero | undefined;
  readonly saveUnreadable: boolean;
  readonly onContinue: () => void;
  readonly onNewGame: () => void;
  /** Goes on with an adventure begun before. Missing when there is none. */
  readonly onAdventure?: (() => void) | undefined;
  /** Takes a saved game or an adventure. Resolves to a problem to show, or to nothing when the file was accepted. */
  readonly onFile: (file: File) => Promise<FileProblem | undefined>;
}

/** Shows the title as HTML, which stays sharp at any size and works with screen readers. */
export function showTitleScreen(root: HTMLElement, options: TitleScreenOptions): void {
  const { savedHero, saveUnreadable, onContinue, onNewGame, onAdventure, onFile } = options;
  const message = notice(saveUnreadable ? texts.saveUnreadable : '');
  const actions = element('div', { className: 'actions' });
  const panel = element(
    'section',
    { className: 'panel title' },
    element('h1', { text: texts.title }),
    element('p', { className: 'tagline', text: texts.tagline }),
  );

  if (savedHero) {
    panel.append(savedHeroLine(savedHero));
    actions.append(button(texts.continueGame, onContinue, 'primary'));
  } else {
    panel.append(
      element('p', { text: texts.status }),
      element('p', { className: 'keys', text: texts.controls[usesTouch() ? 'touch' : 'keys'] }),
    );
  }
  if (onAdventure) actions.append(button(texts.adventure, onAdventure));
  actions.append(
    button(texts.newGame, onNewGame, savedHero ? '' : 'primary'),
    ...filePicker(texts.openFile, async (file) => {
      const problem = await onFile(file);
      message.textContent = problem ? fileProblems[problem] : '';
    }),
  );
  const about = element('a', { text: texts.about });
  about.href = './';
  panel.append(
    message,
    actions,
    element('p', { className: 'hint', text: texts.openFileHint }),
    element('p', { className: 'hint' }, about),
  );
  showPanel(root, panel);
}

function savedHeroLine({ name, look }: Hero): HTMLElement {
  const portrait = createHeroPortrait();
  portrait.show(look);
  return element('p', { className: 'saved-hero' }, portrait.canvas, element('b', { text: name }));
}
