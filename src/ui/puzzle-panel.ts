import { puzzleTexts, questTexts } from '../content/pl';
import {
  cleverHelp,
  isRightAnswer,
  logicHelp,
  type Answer,
  type Level,
  type Puzzle,
} from '../core/puzzle';
import { openDialog } from './dialog';
import { button, element, notice } from './dom';

/** Extra help, on top of the hints that everyone gets. */
export interface PuzzleHelp {
  /** Pieces of help from the skill of logic. */
  readonly logic?: number;
  /** Pieces of help from the hero's intelligence. */
  readonly clever?: number;
}

export interface PuzzleOptions extends PuzzleHelp {
  /** Called at the right answer, before the player reads the explanation. */
  readonly onSolved: () => void;
  readonly onWrong?: () => void;
  /** Offers the other version of the puzzle. */
  readonly otherLevel?: { readonly level: Level; readonly onSwitch: () => void };
  /** Called last, however the window was closed. */
  readonly onClosed: () => void;
}

export interface PuzzleWindow {
  close(): void;
}

interface AnswerField {
  readonly elements: readonly HTMLElement[];
  /** Nothing when the player has not answered yet. */
  read(): Answer | undefined;
  /** Crosses out an option, so it can no longer be marked. */
  ruleOut?(option: number): void;
}

/** Asks a puzzle until it is solved or the player leaves. A wrong answer costs nothing. */
export function showPuzzle(
  root: HTMLElement,
  puzzle: Puzzle,
  options: PuzzleOptions,
): PuzzleWindow {
  const { onSolved, onWrong, logic = 0, clever = 0, otherLevel, onClosed } = options;
  const dialog = openDialog(root, onClosed);
  const field = puzzle.kind === 'number' ? numberField(puzzle.label) : optionsField(puzzle);
  const message = notice();
  const hints = element('ul', { className: 'notes' });
  hints.setAttribute('aria-live', 'polite');

  const showHint = (text: string): void => {
    hints.append(element('li', { text }));
    hints.lastElementChild?.scrollIntoView({ block: 'nearest' });
  };
  let hintsShown = 0;
  const hintButton = button(puzzleTexts.hint, () => {
    const hint = puzzle.hints[hintsShown++];
    hintButton.disabled = hintsShown >= puzzle.hints.length;
    if (hint) showHint(hint);
  });
  /** Gives its help piece by piece. Missing when there is none for this puzzle. */
  const helpButton = <Help>(
    label: string,
    helps: readonly Help[],
    give: (help: Help) => void,
  ): HTMLButtonElement[] => {
    if (helps.length === 0) return [];
    let given = 0;
    const help = button(label, () => {
      const next = helps[given++];
      help.disabled = given >= helps.length;
      if (next !== undefined) give(next);
    });
    return [help];
  };
  const logicButton = helpButton(puzzleTexts.logic, logicHelp(puzzle, logic), (help) => {
    if ('wrongOption' in help) {
      field.ruleOut?.(help.wrongOption);
      showHint(puzzleTexts.logicOption);
    } else {
      showHint(
        'lessThan' in help
          ? puzzleTexts.logicLimit(help.lessThan)
          : puzzleTexts.logicDigits(help.lastDigits),
      );
    }
  });
  const cleverButton = helpButton(puzzleTexts.clever, cleverHelp(puzzle, clever, logic), (help) => {
    if ('firstDigits' in help) {
      showHint(puzzleTexts.cleverDigits(help.firstDigits));
    } else {
      field.ruleOut?.(help.wrongOption);
      showHint(puzzleTexts.cleverOption);
    }
  });

  const form = element(
    'form',
    { className: 'puzzle' },
    element('h2', { text: puzzle.title }),
    ...(puzzle.notes ? [noteList(puzzle.notes)] : []),
    element('p', { text: puzzle.question }),
    ...field.elements,
    message,
    hints,
  );
  const check = element('button', { className: 'primary', text: puzzleTexts.check });
  const leave = button(puzzleTexts.leave, () => {
    dialog.close();
  });
  form.append(
    element(
      'div',
      { className: 'actions' },
      ...[check, hintButton, ...logicButton, ...cleverButton, leave],
    ),
  );
  if (otherLevel) {
    form.append(
      button(
        puzzleTexts.switchTo[otherLevel.level],
        () => {
          dialog.close();
          otherLevel.onSwitch();
        },
        'quiet',
      ),
    );
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const answer = field.read();
    if (answer === undefined) {
      message.textContent = puzzleTexts.empty;
    } else if (isRightAnswer(puzzle, answer)) {
      onSolved();
      showExplanation(dialog, puzzle);
    } else {
      message.textContent = puzzleTexts.wrong;
      onWrong?.();
    }
  });
  form.addEventListener('input', () => {
    message.textContent = '';
  });
  dialog.append(form);
  return {
    close() {
      dialog.close();
    },
  };
}

function showExplanation(dialog: HTMLDialogElement, puzzle: Puzzle): void {
  const done = button(
    questTexts.next,
    () => {
      dialog.close();
    },
    'primary',
  );
  dialog.replaceChildren(
    element('h2', { text: puzzleTexts.solved }),
    ...puzzle.explanation.map((text) => element('p', { text })),
    element('div', { className: 'actions' }, done),
  );
  done.focus();
}

function noteList(notes: readonly string[]): HTMLElement {
  return element(
    'section',
    {},
    element('h3', { text: puzzleTexts.notes }),
    element('ul', { className: 'notes' }, ...notes.map((text) => element('li', { text }))),
  );
}

function numberField(label: string): AnswerField {
  const input = element('input');
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.maxLength = 8;
  return {
    elements: [
      element('label', { className: 'number-field' }, element('span', { text: label }), input),
    ],
    read: () => (/\d/.test(input.value) ? input.value : undefined),
  };
}

function optionsField({ kind, options }: Extract<Puzzle, { kind: 'one' | 'many' }>): AnswerField {
  const inputs = options.map(() => {
    const input = element('input');
    input.type = kind === 'one' ? 'radio' : 'checkbox';
    input.name = 'answer';
    return input;
  });
  const labels = options.map(({ text }, index) =>
    element('label', {}, ...inputs.slice(index, index + 1), element('span', { text })),
  );
  return {
    elements: [element('div', { className: 'answers' }, ...labels)],
    read() {
      const marked = inputs.flatMap((input, index) => (input.checked ? [index] : []));
      return marked.length > 0 ? marked : undefined;
    },
    ruleOut(option) {
      const input = inputs[option];
      if (!input) return;
      input.checked = false;
      input.disabled = true;
    },
  };
}
