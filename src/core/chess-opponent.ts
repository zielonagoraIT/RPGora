import {
  captures,
  columnOf,
  isInCheck,
  legalMoves,
  playMove,
  rowOf,
  type ChessMove,
  type ChessPosition,
  type Piece,
  type PieceKind,
} from './chess';
import { positionKey } from './chess-game';
import type { Level } from './puzzle';

/*
 * A small chess opponent for children. Scores are in hundredths of a pawn, from the point of view
 * of the side to move. It looks a fixed number of moves ahead and then only at captures, so that
 * it never stops counting in the middle of an exchange.
 */

const VALUES: Readonly<Record<PieceKind, number>> = {
  ...{ p: 100, n: 320, b: 330, r: 500, q: 900 },
  k: 0,
};
const MATE = 100_000;

/** The easy opponent forgets to think in every fourth move... */
const EASY_CARELESS = 0.25;
/** ...and otherwise misjudges each move by up to a pawn and a bit. */
const EASY_BLUR = 130;
/** The hard one treats moves this close to each other as equal, so games differ. */
const HARD_BLUR = 12;
/** How far checks are followed beyond the planned depth. */
const DEEPEST = -3;

/**
 * Picks a move, or nothing when the game is over. `earlier` are the positions already played,
 * so that the hard opponent does not walk in circles when it is winning.
 */
export function chooseMove(
  position: ChessPosition,
  level: Level,
  earlier: readonly ChessPosition[] = [],
  random: () => number = Math.random,
): ChessMove | undefined {
  const moves = legalMoves(position);
  if (level === 'easy' && random() < EASY_CARELESS) {
    return moves[Math.floor(random() * moves.length)];
  }
  const seen = new Set(earlier.map(positionKey));
  const [depth, blur] = level === 'easy' ? [0, EASY_BLUR] : [1, HARD_BLUR];
  let best: { move: ChessMove; score: number } | undefined;
  for (const move of sorted(position, moves)) {
    const next = playMove(position, move);
    const repeated = seen.has(positionKey(next));
    // Moves worse than the best by more than the blur do not need an exact score.
    const alpha = best ? best.score - 2 * blur : -Infinity;
    const exact = repeated ? 0 : -search(next, depth, -Infinity, -alpha);
    const score = exact + (random() * 2 - 1) * blur;
    if (!best || score > best.score) best = { move, score };
  }
  return best?.move;
}

function search(position: ChessPosition, depth: number, alpha: number, beta: number): number {
  const check = isInCheck(position, position.turn);
  if (depth <= 0 && (!check || depth <= DEEPEST)) return settle(position, alpha, beta);
  const moves = legalMoves(position);
  // A quicker checkmate is worth more.
  if (moves.length === 0) return check ? -MATE - depth : 0;
  let best = -Infinity;
  for (const move of sorted(position, moves)) {
    best = Math.max(
      best,
      -search(playMove(position, move), depth - 1, -beta, -Math.max(alpha, best)),
    );
    if (best >= beta) break;
  }
  return best;
}

/** Follows captures until none is worth making. Not capturing is always an option too. */
function settle(position: ChessPosition, alpha: number, beta: number): number {
  let best = evaluate(position);
  if (best >= beta) return best;
  for (const move of sorted(position, captures(position))) {
    best = Math.max(best, -settle(playMove(position, move), -beta, -Math.max(alpha, best)));
    if (best >= beta) break;
  }
  return best;
}

/** Promising moves first, because then most of the others can be skipped. */
function sorted({ board }: ChessPosition, moves: readonly ChessMove[]): readonly ChessMove[] {
  const promise = ({ from, to, promotion }: ChessMove): number => {
    const [mover, victim] = [board[from], board[to]];
    const gain = victim ? 10 * VALUES[victim.kind] - (mover ? VALUES[mover.kind] : 0) : 0;
    return gain + (promotion ? VALUES[promotion] : 0);
  };
  return moves
    .map((move) => ({ move, worth: promise(move) }))
    .sort((a, b) => b.worth - a.worth)
    .map(({ move }) => move);
}

/** From 0 in a corner to 3 on the four middle squares. */
const centrality = (square: number): number =>
  Math.min(rowOf(square), 7 - rowOf(square)) / 2 +
  Math.min(columnOf(square), 7 - columnOf(square)) / 2;

export function evaluate({ board, turn }: ChessPosition): number {
  const pieces = [...board.entries()].filter((entry): entry is [number, Piece] => !!entry[1]);
  const worth = (side: Piece['side']): number =>
    pieces.reduce((sum, [, piece]) => sum + (piece.side === side ? VALUES[piece.kind] : 0), 0);
  const material = { white: worth('white'), black: worth('black') };
  const endgame = material.white + material.black < 2600;

  let score = 0;
  const kings = { white: 0, black: 0 };
  for (const [square, { side, kind }] of pieces) {
    if (kind === 'k') kings[side] = square;
    score += (side === turn ? 1 : -1) * (VALUES[kind] + placement(square, side, kind, endgame));
  }
  return score + (turn === 'white' ? 1 : -1) * chase(material, kings);
}

function placement(square: number, side: Piece['side'], kind: PieceKind, endgame: boolean): number {
  const middle = centrality(square);
  switch (kind) {
    case 'p': {
      const walked = side === 'white' ? 6 - rowOf(square) : rowOf(square) - 1;
      return walked * (endgame ? 14 : 4) + (endgame ? 0 : middle * 10);
    }
    case 'k':
      return middle * (endgame ? 10 : -20);
    case 'n':
      return middle * 15;
    case 'b':
      return middle * 10;
    default:
      return middle * 3;
  }
}

/** Against a bare king, drives it to the edge and brings the own king closer. */
function chase(
  material: Readonly<Record<Piece['side'], number>>,
  kings: Readonly<Record<Piece['side'], number>>,
): number {
  if ((material.white === 0) === (material.black === 0)) return 0;
  const [hunted, sign] = material.black === 0 ? [kings.black, 1] : [kings.white, -1];
  const apart =
    Math.abs(rowOf(kings.white) - rowOf(kings.black)) +
    Math.abs(columnOf(kings.white) - columnOf(kings.black));
  return sign * ((3 - centrality(hunted)) * 40 + (14 - apart) * 8);
}
