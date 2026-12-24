import {
  isInCheck,
  legalMoves,
  moveName,
  playMove,
  readFen,
  START_FEN,
  type ChessMove,
  type ChessPosition,
  type Side,
} from './chess';

/** A whole game from the first move, so a move can be taken back and a repetition noticed. */
export interface ChessGame {
  readonly moves: readonly ChessMove[];
  /** One more than there are moves: the first is the starting position. */
  readonly positions: readonly [ChessPosition, ...ChessPosition[]];
}

export type DrawReason = 'stalemate' | 'too-few-pieces' | 'repetition' | 'no-progress';
export type ChessResult = { readonly winner: Side } | { readonly draw: DrawReason };

/** Half-moves without a capture or a pawn move after which a game is drawn. */
const NO_PROGRESS = 100;

export const newGame: ChessGame = { moves: [], positions: [readFen(START_FEN)] };

export function currentPosition({ positions }: ChessGame): ChessPosition {
  return positions.at(-1) ?? positions[0];
}

export function playInGame(game: ChessGame, move: ChessMove): ChessGame {
  return {
    moves: [...game.moves, move],
    positions: [...game.positions, playMove(currentPosition(game), move)],
  };
}

/** Goes back to the last time this side was to move, or changes nothing at the beginning. */
export function takeBack({ moves, positions }: ChessGame, side: Side): ChessGame {
  const last = positions.length - 1;
  const back = positions[last - 1]?.turn === side ? last - 1 : last - 2;
  const [first, ...rest] = positions;
  return back < 0
    ? { moves, positions }
    : { moves: moves.slice(0, back), positions: [first, ...rest.slice(0, back)] };
}

/** Plays saved moves again. Nothing when one of them is not allowed, as in a damaged save. */
export function replayGame(names: readonly string[]): ChessGame | undefined {
  let game = newGame;
  for (const name of names) {
    const move = legalMoves(currentPosition(game)).find((known) => moveName(known) === name);
    if (!move) return undefined;
    game = playInGame(game, move);
  }
  return game;
}

/** How the game has ended, or nothing while it goes on. */
export function gameResult(game: ChessGame): ChessResult | undefined {
  const position = currentPosition(game);
  if (legalMoves(position).length === 0) {
    return isInCheck(position, position.turn)
      ? { winner: position.turn === 'white' ? 'black' : 'white' }
      : { draw: 'stalemate' };
  }
  if (hasTooFewPieces(position)) return { draw: 'too-few-pieces' };
  if (position.quietMoves >= NO_PROGRESS) return { draw: 'no-progress' };
  const key = positionKey(position);
  const times = game.positions.filter((earlier) => positionKey(earlier) === key).length;
  return times >= 3 ? { draw: 'repetition' } : undefined;
}

/** Two bare kings, or one of them with a single knight or bishop, can never give checkmate. */
function hasTooFewPieces({ board }: ChessPosition): boolean {
  const others = board.filter((piece) => piece && piece.kind !== 'k');
  return others.length === 0 || (others.length === 1 && 'nb'.includes(others[0]?.kind ?? 'p'));
}

/** The same text for positions that count as repeated. */
export function positionKey({ board, turn, castling, enPassant }: ChessPosition): string {
  const pieces = board.map((piece) =>
    piece ? (piece.side === 'white' ? piece.kind.toUpperCase() : piece.kind) : '.',
  );
  return `${pieces.join('')} ${turn} ${castling} ${String(enPassant ?? '')}`;
}
