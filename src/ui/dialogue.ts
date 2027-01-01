import type { Dialogue } from '../content/clock-quest';
import { questTexts } from '../content/pl';
import type { HeroLook } from '../core/hero';
import { openDialog } from './dialog';
import { button, element } from './dom';
import { createHeroPortrait } from './hero-portrait';

export interface DialogueChoice {
  readonly text: string;
  readonly onChoose: () => void;
}

export interface DialogueOptions {
  readonly look?: HeroLook | undefined;
  /** Asked after the last line. Without choices a plain button ends the conversation. */
  readonly ending?: { readonly question: string; readonly choices: readonly DialogueChoice[] };
  /** What the last button says when something follows the conversation. */
  readonly finish?: string | undefined;
  /** Questions the player may ask at the end, one after another, with lines for the answers. */
  readonly asides?: readonly { readonly question: string; readonly lines: readonly string[] }[];
  /** Called once the player has read everything, but not when they leave early. */
  readonly onRead?: () => void;
  /** Called last, however the window was closed. */
  readonly onClosed: () => void;
}

/** Shows a conversation one short line at a time, because long texts are skipped by children. */
export function showDialogue(
  root: HTMLElement,
  { speaker, lines }: Dialogue,
  {
    look,
    ending,
    finish: finishText = questTexts.finish,
    asides = [],
    onRead,
    onClosed,
  }: DialogueOptions,
): void {
  const dialog = openDialog(root, onClosed);
  const text = element('p', { className: 'line' });
  text.setAttribute('aria-live', 'polite');
  const actions = element('div', { className: 'actions' });
  const heading = element('h2', { className: 'speaker' }, element('span', { text: speaker }));
  if (look) {
    const portrait = createHeroPortrait();
    portrait.show(look);
    heading.prepend(portrait.canvas);
  }
  dialog.append(heading, text, actions);

  const finish = (then?: () => void): void => {
    onRead?.();
    then?.();
    dialog.close();
  };
  let told = lines;
  let asked = 0;
  const show = (index: number): void => {
    const last = index >= told.length - 1;
    text.textContent = told[index] ?? '';
    if (last && ending) {
      actions.replaceChildren(
        element('p', { className: 'hint', text: ending.question }),
        ...ending.choices.map((choice) =>
          button(choice.text, () => {
            finish(choice.onChoose);
          }),
        ),
      );
    } else {
      const next = last
        ? button(
            finishText,
            () => {
              finish();
            },
            'primary',
          )
        : button(
            questTexts.next,
            () => {
              show(index + 1);
            },
            'primary',
          );
      actions.replaceChildren(next);
      next.focus();
    }
    const aside = asides[asked];
    if (!last || !aside) return;
    actions.append(
      button(aside.question, () => {
        asked += 1;
        told = aside.lines;
        show(0);
      }),
    );
  };
  show(0);
}
