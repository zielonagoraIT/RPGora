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
export type LogicHelp = { readonly wrongOption: number } | { readonly lastDigit: string };

/** The same puzzle always gets the same help, so opening it again reveals nothing more. */
export function logicHelp(puzzle: Puzzle): LogicHelp {
  return puzzle.kind === 'number'
    ? { lastDigit: digitsOf(puzzle.answer).slice(-1) }
    : { wrongOption: puzzle.options.map(({ right }) => right).lastIndexOf(false) };
}

/** Help from a clever hero. It never repeats what logic says. */
export type CleverHelp = { readonly wrongOption: number } | { readonly firstDigits: string };

/** Up to `count` pieces of help. A puzzle with few wrong options has fewer. */
export function cleverHelp(puzzle: Puzzle, count: number): readonly CleverHelp[] {
  if (puzzle.kind === 'number') {
    const digits = digitsOf(puzzle.answer);
    // The last digit is left to logic, and to the player.
    const most = Math.min(count, digits.length - 1);
    return Array.from({ length: most }, (_, index) => ({
      firstDigits: digits.slice(0, index + 1),
    }));
  }
  return puzzle.options
    .flatMap(({ right }, wrongOption) => (right ? [] : [{ wrongOption }]))
    .slice(0, -1)
    .slice(0, count);
}

/** "10:15", "10.15" and "1015" mean the same, and a phone's number keyboard has no colon. */
function digitsOf(text: string): string {
  return text.replace(/\D/g, '');
}
