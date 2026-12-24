import {
  isCapture,
  isCheckmate,
  legalMoves,
  playMove,
  type ChessMove,
  type ChessPosition,
} from './chess';

/** What to do in a practice position, always with the white pieces. */
export type TaskGoal = 'capture' | 'promote' | { readonly mateIn: number };

/** `continue` is the first move of a longer solution. */
export type TaskAnswer = 'solved' | 'continue' | 'wrong';

export function judgeMove(position: ChessPosition, goal: TaskGoal, move: ChessMove): TaskAnswer {
  if (goal === 'capture') return isCapture(position, move) ? 'solved' : 'wrong';
  if (goal === 'promote') return move.promotion ? 'solved' : 'wrong';
  const next = playMove(position, move);
  if (isCheckmate(next)) return 'solved';
  return leadsToMate(next, goal.mateIn - 1) ? 'continue' : 'wrong';
}

/** What is left to do after the move and the answer to it. */
export function goalAfter(goal: TaskGoal): TaskGoal {
  return typeof goal === 'object' ? { mateIn: goal.mateIn - 1 } : goal;
}

/** Any move that leads to the goal, for a hint. */
export function solution(position: ChessPosition, goal: TaskGoal): ChessMove | undefined {
  return legalMoves(position).find((move) => judgeMove(position, goal, move) !== 'wrong');
}

/** Whether every answer still allows checkmate in this many moves. */
function leadsToMate(position: ChessPosition, moves: number): boolean {
  if (moves <= 0) return false;
  const answers = legalMoves(position);
  return (
    answers.length > 0 &&
    answers.every((answer) => solution(playMove(position, answer), { mateIn: moves }))
  );
}
