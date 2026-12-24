import { describe, expect, it } from 'vitest';
import { legalMoves, moveName, playMove, readFen, type ChessMove } from '../../src/core/chess';
import {
  currentPosition,
  gameResult,
  newGame,
  playInGame,
  replayGame,
  takeBack,
  type ChessGame,
} from '../../src/core/chess-game';
import { chooseMove, evaluate } from '../../src/core/chess-opponent';
import { goalAfter, judgeMove, solution } from '../../src/core/chess-task';

function replay(moves: string): ChessGame {
  const game = replayGame(moves.split(' '));
  if (!game) throw new Error(`Not a game: ${moves}`);
  return game;
}

const from = (fen: string): ChessGame => ({ moves: [], positions: [readFen(fen)] });

/** Always the same row of numbers from 0 to 1, so a failing test fails again. */
function dice(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 16_807) % 2_147_483_647) / 2_147_483_647;
}

describe('the end of a game', () => {
  it('is a checkmate, won by the one who gave it', () => {
    expect(gameResult(replay('f2f3 e7e5 g2g4 d8h4'))).toEqual({ winner: 'black' });
    expect(gameResult(replay('e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7'))).toEqual({ winner: 'white' });
  });

  it.each([
    ['stalemate', '7k/5Q2/8/8/8/8/8/K7 b - - 0 1'],
    ['too-few-pieces', '7k/8/8/8/8/8/8/K1N5 w - - 0 1'],
    ['no-progress', '7k/8/8/8/8/8/8/K1R5 w - - 100 80'],
  ])('is a draw: %s', (draw, fen) => {
    expect(gameResult(from(fen))).toEqual({ draw });
  });

  it('is a draw when a position comes back for the third time', () => {
    const circle = 'g1f3 g8f6 f3g1 f6g8';
    expect(gameResult(replay(circle))).toBeUndefined();
    expect(gameResult(replay(`${circle} ${circle}`))).toEqual({ draw: 'repetition' });
  });

  it('has not come while a pawn can still become a queen', () => {
    expect(gameResult(from('7k/8/8/8/8/8/P7/K7 w - - 0 1'))).toBeUndefined();
  });
});

describe('taking a move back', () => {
  it('goes to the last time the player was to move', () => {
    const names = (game: ChessGame): string[] => game.moves.map(moveName);
    const game = replay('e2e4 e7e5 g1f3 b8c6');
    expect(names(takeBack(game, 'white'))).toEqual(['e2e4', 'e7e5']);
    expect(currentPosition(takeBack(game, 'white')).turn).toBe('white');
    // After a lost game it is the winner's move that comes last, and after a won one the player's.
    expect(names(takeBack(replay('f2f3 e7e5 g2g4 d8h4'), 'white'))).toEqual(['f2f3', 'e7e5']);
    expect(names(takeBack(replay('e2e4'), 'white'))).toEqual([]);
    expect(takeBack(newGame, 'white')).toEqual(newGame);
  });
});

it('refuses saved moves that are not allowed', () => {
  expect(replayGame(['e2e4', 'e2e4'])).toBeUndefined();
  expect(replayGame(['hello'])).toBeUndefined();
  expect(replayGame([])).toEqual(newGame);
});

describe('the opponents', () => {
  const choice = (fen: string, level: 'easy' | 'hard', seed = 1): string | undefined => {
    const move = chooseMove(readFen(fen), level, [], dice(seed));
    return move && moveName(move);
  };

  it('have nothing to choose when the game is over', () => {
    expect(choice('3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', 'hard')).toBeUndefined();
    expect(choice('3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1', 'easy')).toBeUndefined();
  });

  it('see a checkmate, if they are careful', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      expect(choice('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'hard', seed)).toBe('d1d8');
    }
  });

  it('do not leave a piece to be taken, on the hard level', () => {
    // The queen can take a pawn, but another pawn protects it.
    const fen = '4k3/2p5/3p4/8/8/8/3Q4/4K3 w - - 0 1';
    for (const seed of [1, 2, 3]) expect(choice(fen, 'hard', seed)).not.toBe('d2d6');
  });

  it('differ from game to game', () => {
    const openings = [1, 20, 300, 4000, 50_000].map((seed) =>
      choice('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'easy', seed),
    );
    expect(new Set(openings).size).toBeGreaterThan(1);
  });

  it('judge a position the same way from both sides', () => {
    const white = readFen('4k3/8/8/8/8/8/3Q4/4K3 w - - 0 1');
    expect(evaluate(white)).toBe(-evaluate({ ...white, turn: 'black' }));
    expect(evaluate(white)).toBeGreaterThan(800);
    const mirrored = readFen('4k3/3q4/8/8/8/8/8/4K3 b - - 0 1');
    expect(evaluate(mirrored)).toBe(evaluate(white));
  });

  type Player = (game: ChessGame) => ChessMove | undefined;
  const playOut = (white: Player, black: Player): ReturnType<typeof gameResult> => {
    let game = newGame;
    for (;;) {
      const result = gameResult(game);
      if (result) return result;
      const move = (currentPosition(game).turn === 'white' ? white : black)(game);
      if (!move) throw new Error('No move in an unfinished game');
      game = playInGame(game, move);
    }
  };
  const opponent =
    (level: 'easy' | 'hard', random: () => number): Player =>
    (game) =>
      chooseMove(currentPosition(game), level, game.positions, random);

  it('can be beaten and can win: the hard one beats the easy one', { timeout: 60_000 }, () => {
    const random = dice(7);
    const results = [1, 2, 3].map(() =>
      playOut(opponent('hard', random), opponent('easy', random)),
    );
    expect(results).toEqual([1, 2, 3].map(() => ({ winner: 'white' })));
  });

  it('win against somebody who moves without thinking, even the easy one', () => {
    const random = dice(11);
    const careless: Player = (game) => {
      const moves = legalMoves(currentPosition(game));
      return moves[Math.floor(random() * moves.length)];
    };
    const results = [1, 2, 3].map(() => playOut(careless, opponent('easy', random)));
    expect(results).toEqual([1, 2, 3].map(() => ({ winner: 'black' })));
  });
});

describe('a task with checkmate in two moves', () => {
  const position = readFen('4k3/8/8/8/8/8/R7/1R4K1 w - - 0 1');
  const goal = { mateIn: 2 };
  const judge = (name: string) => {
    const move = legalMoves(position).find((known) => moveName(known) === name);
    if (!move) throw new Error(`${name} is not allowed`);
    return judgeMove(position, goal, move);
  };

  it('accepts any first move after which nothing helps', () => {
    expect(judge('a2a7')).toBe('continue');
    expect(judge('b1b7')).toBe('continue');
    expect(judge('g1g2')).toBe('wrong');
  });

  it('is solved by the second one', () => {
    let next = playMove(position, solution(position, goal) ?? { from: 0, to: 0 });
    next = playMove(next, legalMoves(next)[0] ?? { from: 0, to: 0 });
    const last = solution(next, goalAfter(goal));
    expect(last && judgeMove(next, goalAfter(goal), last)).toBe('solved');
  });
});
