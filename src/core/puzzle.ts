/** Two versions of every puzzle: for ages 8 to 10 and 11 to 14. The ids are stored in saves. */
export const LEVELS = ['easy', 'hard'] as const;
export type Level = (typeof LEVELS)[number];

export interface PuzzleOption {
  readonly text: string;
  readonly right: boolean;
}

interface PuzzleText {
  readonly title: string;
  readonly question: string;
  /** What the player has already learned, repeated so that nobody has to memorise it. */
  readonly notes?: readonly string[];
  /** Shown one by one, from a nudge to nearly the whole solution. */
  readonly hints: readonly string[];
  /** Shown after the right answer. This is where the player learns why. */
  readonly explanation: readonly string[];
}

/** `one` has a single right option. In `many` the player has to mark every right one. */
export interface OptionsPuzzle extends PuzzleText {
  readonly kind: 'one' | 'many';
  readonly options: readonly PuzzleOption[];
}

export interface NumberPuzzle extends PuzzleText {
  readonly kind: 'number';
  /** What to type, for example "Godzina". */
  readonly label: string;
  readonly answer: string;
}

export type Puzzle = OptionsPuzzle | NumberPuzzle;

/** Positions of the marked options, or the typed text. */
export type Answer = readonly number[] | string;

export function isRightAnswer(puzzle: Puzzle, answer: Answer): boolean {
  if (puzzle.kind === 'number') {
    return typeof answer === 'string' && digitsOf(answer) === digitsOf(puzzle.answer);
  }
  return (
    typeof answer !== 'string' &&
    puzzle.options.every(({ right }, index) => right === answer.includes(index))
  );
}

/** Help from a hero who knows logic: an option that is surely wrong, or a way to check a number. */
export type LogicHelp =
  | { readonly wrongOption: number }
  | { readonly lastDigits: string }
  | { readonly lessThan: number };

/**
 * One piece of help, or two after an upgrade. The same puzzle always gets the same help, so opening
 * it again reveals nothing more.
 */
export function logicHelp(puzzle: Puzzle, count = 1): readonly LogicHelp[] {
  if (puzzle.kind !== 'number') return wrongOptions(puzzle).reverse().slice(0, count);
  const digits = digitsOf(puzzle.answer);
  const helps: LogicHelp[] = [{ lastDigits: digits.slice(-1) }];
  // The last two digits of a short number would be the answer itself, so it gets a limit instead.
  if (digits.length === 2) helps.push({ lessThan: (Math.floor(Number(digits) / 10) + 1) * 10 });
  if (digits.length > 2) helps.push({ lastDigits: digits.slice(-2) });
  return helps.slice(0, count);
}

/** Help from a clever hero. */
export type CleverHelp = { readonly wrongOption: number } | { readonly firstDigits: string };

/**
 * Up to `count` pieces of help. A puzzle with few wrong options has fewer. Those that belong to
 * logic, one or two, are never repeated.
 */
export function cleverHelp(puzzle: Puzzle, count: number, logic = 1): readonly CleverHelp[] {
  if (puzzle.kind === 'number') {
    const digits = digitsOf(puzzle.answer);
    // The last digit is left to logic, and to the player.
    const most = Math.min(count, digits.length - 1);
    return Array.from({ length: most }, (_, index) => ({
      firstDigits: digits.slice(0, index + 1),
    }));
  }
  return wrongOptions(puzzle).slice(0, -Math.max(1, logic)).slice(0, count);
}

const wrongOptions = ({ options }: OptionsPuzzle): { readonly wrongOption: number }[] =>
  options.flatMap(({ right }, wrongOption) => (right ? [] : [{ wrongOption }]));

/** "10:15", "10.15" and "1015" mean the same, and a phone's number keyboard has no colon. */
function digitsOf(text: string): string {
  return text.replace(/\D/g, '');
}
