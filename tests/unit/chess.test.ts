import { describe, expect, it } from 'vitest';
import {
  isCheckmate,
  isInCheck,
  legalMoves,
  moveName,
  playMove,
  readFen,
  START_FEN,
  type ChessPosition,
} from '../../src/core/chess';

/** Counts all games of this many half-moves. Chess programs compare these numbers to find errors. */
function countGames(position: ChessPosition, halfMoves: number): number {
  const moves = legalMoves(position);
  if (halfMoves === 1) return moves.length;
  return moves.reduce((sum, move) => sum + countGames(playMove(position, move), halfMoves - 1), 0);
}

const movesFrom = (fen: string, square: string): string[] =>
  legalMoves(readFen(fen))
    .map(moveName)
    .filter((name) => name.startsWith(square))
    .sort();

function play(fen: string, name: string): ChessPosition {
  const position = readFen(fen);
  const move = legalMoves(position).find((known) => moveName(known) === name);
  if (!move) throw new Error(`${name} is not allowed`);
  return playMove(position, move);
}

describe('the number of possible games', () => {
  // Published results: https://www.chessprogramming.org/Perft_Results
  it.each([
    ['the start', START_FEN, [20, 400, 8902]],
    [
      'castling, pins and promotions',
      'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
      [48, 2039],
    ],
    ['captures in passing', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812]],
    [
      'promotions under attack',
      'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
      [6, 264, 9467],
    ],
    [
      'a tangled middle game',
      'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8',
      [44, 1486],
    ],
  ])('is right for %s', (_, fen, counts) => {
    const position = readFen(fen);
    expect(counts.map((_, index) => countGames(position, index + 1))).toEqual(counts);
  });
});

describe('special moves', () => {
  it('castle with the rook, and only through safe squares', () => {
    expect(movesFrom('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1')).toContain('e1g1');
    // The black rook watches f1.
    expect(movesFrom('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1')).not.toContain('e1g1');
    const after = play('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', 'e1c1');
    expect(after.board[59]).toEqual({ side: 'white', kind: 'r' });
    expect(after.board[56]).toBeUndefined();
    expect(after.castling).toBe('');
  });

  it('capture a pawn in passing, only right after its jump', () => {
    const after = play('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5d6');
    expect(after.board[27]).toBeUndefined();
    expect(movesFrom('4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1', 'e5')).toEqual(['e5e6']);
  });

  it('turn a pawn into another piece', () => {
    const after = play('8/P7/8/8/8/8/8/8 w - - 0 1', 'a7a8n');
    expect(after.board[0]).toEqual({ side: 'white', kind: 'n' });
  });
});

describe('check', () => {
  it('has to be answered', () => {
    const fen = '4k3/8/8/8/8/8/4r3/4K2R w K - 0 1';
    expect(isInCheck(readFen(fen), 'white')).toBe(true);
    expect(movesFrom(fen, 'h1')).toEqual([]);
    expect(movesFrom(fen, 'e1')).toEqual(['e1d1', 'e1e2', 'e1f1']);
  });

  it('without an answer is checkmate', () => {
    expect(isCheckmate(readFen('6kR/5ppp/8/8/8/8/8/6K1 b - - 0 1'))).toBe(false);
    expect(isCheckmate(readFen('3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1'))).toBe(true);
  });
});

it('refuses text that is not a position', () => {
  expect(() => readFen('chess')).toThrow('Not a chess position');
  expect(() => playMove(readFen(START_FEN), { from: 30, to: 22 })).toThrow('nothing to move');
});
