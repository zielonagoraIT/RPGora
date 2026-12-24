/*
 * The rules of chess as plain data and pure functions. Squares are numbered from 0 at a8 to 63 at
 * h1, in reading order, so the board looks the same in the code as on the screen.
 */

export type Side = 'white' | 'black';
/** Letters from the English names, as in every chess notation: n is a knight. */
export type PieceKind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface Piece {
  readonly side: Side;
  readonly kind: PieceKind;
}

export interface ChessPosition {
  readonly board: readonly (Piece | undefined)[];
  readonly turn: Side;
  /** Corners whose rook can still castle, as in FEN: some of "KQkq". */
  readonly castling: string;
  /** The square a pawn has just jumped over, where it can be captured in passing. */
  readonly enPassant?: number | undefined;
  /** Half-moves since the last capture or pawn move. */
  readonly quietMoves: number;
}

export interface ChessMove {
  readonly from: number;
  readonly to: number;
  readonly promotion?: PieceKind;
}

/** What a pawn can become, the most useful first. */
export const PROMOTIONS = ['q', 'r', 'b', 'n'] as const satisfies readonly PieceKind[];

type Step = readonly [column: number, row: number];
const STRAIGHT: readonly Step[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const DIAGONAL: readonly Step[] = [
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];
const AROUND: readonly Step[] = [...STRAIGHT, ...DIAGONAL];
const JUMPS: readonly Step[] = [
  [1, -2],
  [2, -1],
  [2, 1],
  [1, 2],
  [-1, 2],
  [-2, 1],
  [-2, -1],
  [-1, -2],
];

/** Pieces that go on in one direction until something stops them. */
const SLIDES: Partial<Record<PieceKind, readonly Step[]>> = {
  b: DIAGONAL,
  r: STRAIGHT,
  q: AROUND,
};

/** A castling move is written as the king's two steps. */
const CASTLES = [
  { right: 'K', from: 60, to: 62, rook: 63, rookTo: 61, between: [61, 62], safe: [60, 61, 62] },
  { right: 'Q', from: 60, to: 58, rook: 56, rookTo: 59, between: [57, 58, 59], safe: [58, 59, 60] },
  { right: 'k', from: 4, to: 6, rook: 7, rookTo: 5, between: [5, 6], safe: [4, 5, 6] },
  { right: 'q', from: 4, to: 2, rook: 0, rookTo: 3, between: [1, 2, 3], safe: [2, 3, 4] },
] as const;

const LAST_ROW: Readonly<Record<Side, number>> = { white: 0, black: 7 };
const PAWN_ROW: Readonly<Record<Side, number>> = { white: 6, black: 1 };
const FORWARD: Readonly<Record<Side, number>> = { white: -1, black: 1 };

export const rowOf = (square: number): number => square >> 3;
export const columnOf = (square: number): number => square & 7;
export const otherSide = (side: Side): Side => (side === 'white' ? 'black' : 'white');

/** `52` as "e2". */
export function squareName(square: number): string {
  return 'abcdefgh'.charAt(columnOf(square)) + String(8 - rowOf(square));
}

/** The common computer notation, for example "e2e4" or "e7e8q". */
export function moveName({ from, to, promotion }: ChessMove): string {
  return squareName(from) + squareName(to) + (promotion ?? '');
}

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/** Reads a position in FEN, the notation used by chess books and programs. */
export function readFen(fen: string): ChessPosition {
  const [rows = '', turn = 'w', castling = '-', passed = '-', quiet = '0'] = fen.split(' ');
  const board = Array.from(rows.replaceAll('/', '')).flatMap((sign): (Piece | undefined)[] => {
    if (/\d/.test(sign)) return new Array<undefined>(Number(sign)).fill(undefined);
    const kind = sign.toLowerCase() as PieceKind;
    return [{ side: sign === kind ? 'black' : 'white', kind }];
  });
  if (board.length !== 64) throw new Error(`Not a chess position: ${fen}`);
  return {
    board,
    turn: turn === 'w' ? 'white' : 'black',
    castling: castling === '-' ? '' : castling,
    enPassant:
      passed === '-'
        ? undefined
        : 'abcdefgh'.indexOf(passed.charAt(0)) + (8 - Number(passed.charAt(1))) * 8,
    quietMoves: Number(quiet),
  };
}

/** The square this many steps away, or nothing beyond the edge. */
function step(from: number, [columns, rows]: Step): number | undefined {
  const column = columnOf(from) + columns;
  const row = rowOf(from) + rows;
  return column < 0 || column > 7 || row < 0 || row > 7 ? undefined : row * 8 + column;
}

export function isAttacked(board: ChessPosition['board'], square: number, by: Side): boolean {
  const stands = (at: number | undefined, kind: PieceKind): boolean => {
    const piece = at === undefined ? undefined : board[at];
    return piece?.side === by && piece.kind === kind;
  };
  if (JUMPS.some((jump) => stands(step(square, jump), 'n'))) return true;
  if (AROUND.some((way) => stands(step(square, way), 'k'))) return true;
  if ([-1, 1].some((side) => stands(step(square, [side, -FORWARD[by]]), 'p'))) return true;
  const slides = (ways: readonly Step[], kind: PieceKind): boolean =>
    ways.some((way) => {
      let at = step(square, way);
      while (at !== undefined && !board[at]) at = step(at, way);
      return stands(at, kind) || stands(at, 'q');
    });
  return slides(STRAIGHT, 'r') || slides(DIAGONAL, 'b');
}

/** A practice position may have no king; then nobody is in check. */
export function isInCheck({ board }: ChessPosition, side: Side): boolean {
  const king = board.findIndex((piece) => piece?.kind === 'k' && piece.side === side);
  return king >= 0 && isAttacked(board, king, otherSide(side));
}

/** Moves of single pieces, without checking whether the own king is left in danger. */
function* pieceMoves(position: ChessPosition): Generator<ChessMove> {
  const { board, turn } = position;
  for (const [from, piece] of board.entries()) {
    if (piece?.side !== turn) continue;
    if (piece.kind === 'p') {
      yield* pawnMoves(position, from);
      continue;
    }
    const slides = SLIDES[piece.kind];
    for (const way of slides ?? (piece.kind === 'n' ? JUMPS : AROUND)) {
      for (let to = step(from, way); to !== undefined; to = step(to, way)) {
        if (board[to]?.side !== turn) yield { from, to };
        if (board[to] || !slides) break;
      }
    }
    if (piece.kind === 'k') yield* castlingMoves(position, from);
  }
}

function* pawnMoves(position: ChessPosition, from: number): Generator<ChessMove> {
  const { board, turn, enPassant } = position;
  const targets: number[] = [];
  const ahead = step(from, [0, FORWARD[turn]]);
  if (ahead !== undefined && !board[ahead]) {
    targets.push(ahead);
    const jump = step(from, [0, 2 * FORWARD[turn]]);
    if (rowOf(from) === PAWN_ROW[turn] && jump !== undefined && !board[jump]) targets.push(jump);
  }
  for (const side of [-1, 1]) {
    const to = step(from, [side, FORWARD[turn]]);
    if (to === undefined) continue;
    if (board[to]?.side === otherSide(turn) || to === enPassant) targets.push(to);
  }
  for (const to of targets) {
    if (rowOf(to) === LAST_ROW[turn]) {
      for (const promotion of PROMOTIONS) yield { from, to, promotion };
    } else {
      yield { from, to };
    }
  }
}

function* castlingMoves(position: ChessPosition, from: number): Generator<ChessMove> {
  const { board, turn, castling } = position;
  for (const castle of CASTLES) {
    if (castle.from !== from || !castling.includes(castle.right)) continue;
    if (castle.between.some((square) => board[square])) continue;
    if (castle.safe.some((square) => isAttacked(board, square, otherSide(turn)))) continue;
    yield { from, to: castle.to };
  }
}

/** Makes a move that `legalMoves` offers. */
export function playMove(position: ChessPosition, move: ChessMove): ChessPosition {
  const { turn, enPassant } = position;
  const { from, to, promotion } = move;
  const board = [...position.board];
  const piece = board[from];
  if (!piece) throw new Error(`There is nothing to move on ${squareName(from)}`);
  const quiet = piece.kind !== 'p' && !board[to];
  board[from] = undefined;
  board[to] = promotion ? { side: turn, kind: promotion } : piece;
  if (piece.kind === 'p' && to === enPassant) board[to - 8 * FORWARD[turn]] = undefined;
  if (piece.kind === 'k' && Math.abs(to - from) === 2) {
    const castle = CASTLES.find((known) => known.to === to);
    if (castle) {
      board[castle.rookTo] = board[castle.rook];
      board[castle.rook] = undefined;
    }
  }
  return {
    board,
    turn: otherSide(turn),
    castling: position.castling && castlingAfter(position.castling, move),
    enPassant: piece.kind === 'p' && Math.abs(to - from) === 16 ? (from + to) / 2 : undefined,
    quietMoves: quiet ? position.quietMoves + 1 : 0,
  };
}

/** The right is lost when the king or the rook leaves its place, or the rook is captured. */
function castlingAfter(castling: string, { from, to }: ChessMove): string {
  const lost = CASTLES.filter(
    ({ from: king, rook }) => from === king || from === rook || to === rook,
  ).map(({ right }): string => right);
  return Array.from(castling)
    .filter((right) => !lost.includes(right))
    .join('');
}

/** Everything the side to move may do. An empty list is the end of the game. */
export function legalMoves(position: ChessPosition): readonly ChessMove[] {
  return [...pieceMoves(position)].filter((move) => isSafe(position, move));
}

/** Legal moves that capture something. The quickest way to look only at exchanges. */
export function captures(position: ChessPosition): readonly ChessMove[] {
  return [...pieceMoves(position)].filter(
    (move) => isCapture(position, move) && isSafe(position, move),
  );
}

export function isCapture({ board, enPassant }: ChessPosition, { from, to }: ChessMove): boolean {
  return board[to] !== undefined || (to === enPassant && board[from]?.kind === 'p');
}

function isSafe(position: ChessPosition, move: ChessMove): boolean {
  return !isInCheck(playMove(position, move), position.turn);
}

export function isCheckmate(position: ChessPosition): boolean {
  return isInCheck(position, position.turn) && legalMoves(position).length === 0;
}
