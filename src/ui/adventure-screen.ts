import { adventurePrompt } from '../content/adventure-prompt';
import { adventureTexts as texts, describeProblem, placeName } from '../content/adventure';
import type { Adventure, AdventureStep, ParsedAdventure } from '../core/adventure';
import { ROLES, type Role } from '../core/adventure-game';
import { showLinkMaker, type LinkMaker } from './adventure-link-screen';
import { copyText } from './copy';
import { closeBar, closeButton, openDialog } from './dialog';
import { button, element, notice, showPanel } from './dom';
import { filePicker } from './file-picker';

export interface AdventurePickerOptions {
  readonly onFile: (file: File) => Promise<ParsedAdventure>;
  /** Reads what an author has pasted from an AI. */
  readonly onPaste: (text: string) => ParsedAdventure;
  readonly onSaveFile: (adventure: Adventure) => void;
  /** Makes a link to the adventure with the code of a teacher. */
  readonly onLink: LinkMaker;
  readonly onBack: () => void;
  readonly onStart: (adventure: Adventure, role: Role) => void;
  /** An adventure begun before and not finished. */
  readonly saved?: { readonly title: string; readonly onContinue: () => void } | undefined;
  /** An adventure from a link, shown at once. */
  readonly linked?: Adventure | undefined;
  /** A file already picked on the title screen, shown at once with its mistakes, if any. */
  readonly opened?: ParsedAdventure | undefined;
}

/** Asks for a file with an adventure, then shows the adventure or what is wrong with the file. */
export function showAdventurePicker(root: HTMLElement, options: AdventurePickerOptions): void {
  const { onFile, onPaste, onSaveFile, onLink, onBack, onStart, saved, linked, opened } = options;
  const open = async (file: File): Promise<void> => {
    showParsed(await onFile(file));
  };
  const showParsed = (parsed: ParsedAdventure): void => {
    if (parsed.ok) showReady(parsed.adventure);
    else showProblems(parsed.problems.map(describeProblem));
  };
  const openMine = async (file: File): Promise<void> => {
    const parsed = await onFile(file);
    if (parsed.ok) showReady(parsed.adventure, 'mine');
    else showProblems(parsed.problems.map(describeProblem), true);
  };
  const back = (): HTMLButtonElement => button(texts.back, onBack);

  /** For adults: the prompt to copy, and a place for what the AI has answered. */
  function showCreate(): void {
    const message = notice();
    const prompt = element('pre', { text: adventurePrompt });
    prompt.tabIndex = 0;
    const whole = element(
      'details',
      { className: 'prompt' },
      element('summary', { text: texts.showPrompt }),
      prompt,
    );
    const copy = button(
      texts.copyPrompt,
      () => {
        void copyText(adventurePrompt).then((copied) => {
          message.textContent = copied ? texts.copied : texts.notCopied;
          // Somebody who has to copy by hand needs to see it.
          if (!copied) whole.open = true;
        });
      },
      'primary',
    );
    const answer = element('textarea');
    answer.rows = 4;
    answer.spellcheck = false;
    const check = button(texts.checkPasted, () => {
      const parsed = onPaste(answer.value);
      if (parsed.ok) showReady(parsed.adventure, 'mine');
      else showProblems(parsed.problems.map(describeProblem), true);
    });
    const panel = element(
      'section',
      { className: 'panel' },
      closeBar(back()),
      element('h2', { text: texts.create }),
      element('ol', { className: 'notes' }, ...texts.howTo.map((text) => element('li', { text }))),
      element('p', { className: 'foreign', text: texts.noNames }),
      element('div', { className: 'actions' }, copy),
      message,
      whole,
      element('label', { className: 'paste' }, element('span', { text: texts.pasteHere }), answer),
      element('div', { className: 'actions' }, check, ...filePicker(texts.haveFile, openMine)),
    );
    showPanel(root, panel, copy);
  }

  function showReady(adventure: Adventure, from: 'file' | 'mine' | 'link' = 'file'): void {
    const start = button(
      texts.start,
      () => {
        showRoles(adventure);
      },
      'primary',
    );
    const about = button(texts.about, () => {
      showAbout(root, adventure);
    });
    const saveFile = button(texts.saveFile, () => {
      onSaveFile(adventure);
    });
    const makeLink = button(texts.makeLink, () => {
      showLinkMaker(root, (code) => onLink(adventure, code));
    });
    const isMine = from === 'mine';
    const others = {
      mine: [saveFile, makeLink],
      file: filePicker(texts.openOther, open),
      // Whoever opens the link again on the next day wants to go on from the same place.
      link: saved ? [button(texts.goOn, saved.onContinue)] : [],
    };
    const panel = element(
      'section',
      { className: 'panel' },
      element('h2', { text: adventure.title }),
      element('p', { text: texts.subject(adventure.subject, adventure.minutes) }),
      foreignLabel(),
      ...(from === 'link' && saved
        ? [element('p', { text: texts.savedWithLink(saved.title) })]
        : []),
      element('div', { className: 'actions' }, ...[start, about], ...others[from], back()),
      ...(isMine ? [element('p', { className: 'hint', text: texts.nextSteps })] : []),
    );
    showPanel(root, panel, start);
  }

  function showRoles(adventure: Adventure): void {
    const roles = ROLES.map((role) =>
      button(texts.roles[role], () => {
        onStart(adventure, role);
      }),
    );
    const panel = element(
      'section',
      { className: 'panel' },
      element('h2', { text: texts.who }),
      element('p', { text: texts.whoHint }),
      element('div', { className: 'actions' }, ...roles),
    );
    showPanel(root, panel, roles[0]);
  }

  function showProblems(problems: readonly string[], isPasted = false): void {
    const list = element(
      'ul',
      { className: 'notes' },
      ...problems.map((text) => element('li', { text })),
    );
    const message = notice();
    const copy = button(texts.copy, () => {
      const text = [texts.copyHeading, ...problems.map((problem) => `- ${problem}`)].join('\n');
      void copyText(text).then((copied) => {
        message.textContent = copied ? texts.copied : texts.notCopied;
      });
    });
    const [openOther, ...input] = isPasted
      ? [button(texts.pasteAgain, showCreate, 'primary')]
      : filePicker(texts.openOther, open, 'primary');
    const panel = element(
      'section',
      { className: 'panel' },
      element('h2', { text: texts.problems }),
      list,
      element('p', { className: 'hint', text: texts.forAuthor }),
      element(
        'div',
        { className: 'actions' },
        ...[openOther, ...input, copy, back()].filter(isThere),
      ),
      message,
    );
    showPanel(root, panel, openOther);
  }

  if (linked) {
    showReady(linked, 'link');
    return;
  }
  if (opened) {
    showParsed(opened);
    return;
  }
  const panel = element(
    'section',
    { className: 'panel' },
    element('h2', { text: texts.heading }),
    element('p', { text: saved ? texts.saved(saved.title) : texts.pick }),
    element(
      'div',
      { className: 'actions' },
      ...(saved ? [button(texts.goOn, saved.onContinue, 'primary')] : []),
      ...filePicker(saved ? texts.openOther : texts.open, open, saved ? '' : 'primary'),
      button(texts.create, showCreate),
      back(),
    ),
  );
  showPanel(root, panel);
}

const isThere = (item: HTMLElement | undefined): item is HTMLElement => item !== undefined;

const foreignLabel = (): HTMLElement => element('p', { className: 'foreign', text: texts.foreign });

/** Asks first, because the button is easy to touch by accident. */
export function confirmEnd(
  root: HTMLElement,
  { onEnd, onClosed }: { readonly onEnd: () => void; readonly onClosed: () => void },
): void {
  const dialog = openDialog(root, onClosed);
  const stay = closeButton(dialog, texts.stay);
  dialog.append(
    foreignLabel(),
    element('p', { text: texts.endQuestion }),
    element('div', { className: 'actions' }, stay, button(texts.end, onEnd)),
  );
  stay.focus();
}

/** Tells who waits in the adventure. Everything else would spoil it, so it comes after a warning. */
function showAbout(root: HTMLElement, adventure: Adventure): void {
  const dialog = openDialog(root, () => undefined);
  const reveal = button(texts.reveal, () => {
    secret.replaceChildren(
      element('p', { className: 'hint', text: texts.check }),
      ...section(texts.intro, adventure.intro),
      ...adventure.steps.flatMap((step, index) => describeStep(step, index + 1)),
      ...section(texts.ending, adventure.ending),
    );
    close.focus();
  });
  const secret = element(
    'div',
    { className: 'whole-adventure' },
    element('p', { text: texts.spoiler }),
    reveal,
  );
  const close = closeButton(dialog, texts.back, '');
  dialog.append(
    closeBar(close),
    element('h2', { text: adventure.title }),
    element('p', { text: texts.subject(adventure.subject, adventure.minutes) }),
    foreignLabel(),
    ...section(
      texts.people,
      adventure.people.map(({ name, place }) => texts.personAt(name, placeName(place))),
    ),
    secret,
  );
  close.focus();
}

function describeStep(step: AdventureStep, number: number): HTMLElement[] {
  const { puzzle, goal, says, cluesA, cluesB } = step;
  const answers =
    puzzle.kind === 'number'
      ? [`${puzzle.label}: ${puzzle.answer}`]
      : puzzle.options.filter(({ right }) => right).map(({ text }) => text);
  return [
    element('h3', { className: 'step', text: texts.step(number, goal) }),
    list(says),
    ...section(texts.question, [puzzle.title, puzzle.question]),
    ...(puzzle.kind === 'number'
      ? []
      : section(
          texts.options,
          puzzle.options.map(({ text }) => text),
        )),
    ...section(texts.answer, answers),
    ...section(texts.cluesA, cluesA),
    ...section(texts.cluesB, cluesB),
    ...section(texts.hints, puzzle.hints),
    ...section(texts.explanation, puzzle.explanation),
  ];
}

const section = (heading: string, lines: readonly string[]): HTMLElement[] => [
  element('h4', { text: heading }),
  list(lines),
];

const list = (lines: readonly string[]): HTMLElement =>
  element('ul', { className: 'notes' }, ...lines.map((text) => element('li', { text })));
