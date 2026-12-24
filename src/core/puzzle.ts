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

/** "10:15", "10.15" and "1015" mean the same, and a phone's number keyboard has no colon. */
function digitsOf(text: string): string {
  return text.replace(/\D/g, '');
}
