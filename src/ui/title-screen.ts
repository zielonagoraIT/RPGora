import { fileProblems, texts } from '../content/pl';
import type { Hero } from '../core/hero';
import type { SaveProblem } from '../core/save';
import { button, element, notice, showPanel } from './dom';
import { createHeroPortrait } from './hero-portrait';

export interface TitleScreenOptions {
  /** The hero of the saved game, when there is one. */
  readonly savedHero?: Hero | undefined;
  readonly saveUnreadable: boolean;
  readonly onContinue: () => void;
  readonly onNewGame: () => void;
  /** Resolves to a problem to show, or to nothing when the file was accepted. */
  readonly onFile: (file: File) => Promise<SaveProblem | undefined>;
}

/** Shows the title as HTML, which stays sharp at any size and works with screen readers. */
export function showTitleScreen(root: HTMLElement, options: TitleScreenOptions): void {
  const { savedHero, saveUnreadable, onContinue, onNewGame, onFile } = options;
  const message = notice(saveUnreadable ? texts.saveUnreadable : '');
  const actions = element('div', { className: 'actions' });
  const panel = element(
    'section',
    { className: 'panel' },
    element('h1', { text: texts.title }),
    element('p', { className: 'tagline', text: texts.tagline }),
  );

  if (savedHero) {
    panel.append(savedHeroLine(savedHero));
    actions.append(button(texts.continueGame, onContinue, 'primary'));
  } else {
    panel.append(element('p', { text: texts.status }), element('p', { text: texts.controls }));
  }
  actions.append(
    button(texts.newGame, onNewGame, savedHero ? '' : 'primary'),
    ...filePicker(async (file) => {
      const problem = await onFile(file);
      message.textContent = problem ? fileProblems[problem] : '';
    }),
  );
  const about = element('a', { text: texts.about });
  about.href = './';
  panel.append(actions, message, element('p', { className: 'hint' }, about));
  showPanel(root, panel);
}

function savedHeroLine({ name, look }: Hero): HTMLElement {
  const portrait = createHeroPortrait();
  portrait.show(look);
  return element('p', { className: 'saved-hero' }, portrait.canvas, element('b', { text: name }));
}

/** The browser's own file input cannot be translated, so a normal button opens it. */
function filePicker(onPick: (file: File) => Promise<void>): HTMLElement[] {
  const input = element('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    // Cleared so that picking the same file again still counts as a change.
    if (file) void onPick(file).finally(() => (input.value = ''));
  });
  const open = button(texts.openFile, () => {
    input.click();
  });
  return [open, input];
}
