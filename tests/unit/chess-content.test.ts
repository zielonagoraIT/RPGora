import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chessResidents, chessTexts } from '../../src/content/chess';
import { questPlaces, residents } from '../../src/content/clock-quest';
import { cityOpponents } from '../../src/content/combat';
import { heroLevel } from '../../src/content/progress';
import { isInCheck, legalMoves, readFen } from '../../src/core/chess';
import { chessArt, chessColours } from '../../src/core/chess-art';
import { addOnce, keepGame, noChess } from '../../src/core/chess-progress';
import { judgeMove } from '../../src/core/chess-task';
import { decodeCity, isWalkable, type CityFile } from '../../src/core/city-map';
import { defaultLook } from '../../src/core/hero';
import { distance } from '../../src/core/places';
import { LEVELS } from '../../src/core/puzzle';

const city = decodeCity(JSON.parse(readFileSync('public/city/old-town.json', 'utf8')) as CityFile);
const tasks = chessResidents.flatMap((resident) => resident.tasks);

describe('the chess players', () => {
  it('play on both levels', () => {
    expect(chessResidents.map(({ level }) => level)).toEqual([...LEVELS]);
  });

  it('stand behind the tables drawn in the city, with room in front', () => {
    for (const { id, x, y } of chessResidents) {
      expect(isWalkable(city, { x, y }), id).toBe(true);
      expect(city.props, id).toContainEqual({ kind: 'chess-table', x, y: y + 1 });
      expect(isWalkable(city, { x, y: y + 2 }), id).toBe(true);
    }
  });

  it('keep away from the quest, from each other and from opponents', () => {
    for (const player of chessResidents) {
      const others = [...questPlaces, ...chessResidents].filter(({ id }) => id !== player.id);
      // Two reaches and one more tile, so one spot never offers two conversations.
      for (const other of others) expect(distance(player, other), other.id).toBeGreaterThan(4);
      for (const post of cityOpponents) expect(distance(player, post)).toBeGreaterThanOrEqual(14);
    }
    const ids = [...residents, ...chessResidents].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('the chess tasks', () => {
  it('have ids of their own, because saves keep them', () => {
    expect(new Set(tasks.map(({ id }) => id)).size).toBe(tasks.length);
  });

  it.each(tasks.map((task) => [task.id, task] as const))(
    'can be solved, and not by any move: %s',
    (_, { fen, goal }) => {
      const position = readFen(fen);
      expect(position.turn).toBe('white');
      expect(isInCheck(position, 'black')).toBe(false);
      const moves = legalMoves(position);
      const good = moves.filter((move) => judgeMove(position, goal, move) !== 'wrong');
      const starts = new Set(good.map(({ from, to }) => `${String(from)}-${String(to)}`));
      // Only the ladder begins equally well with either rook.
      expect(starts.size).toBeGreaterThan(0);
      expect(starts.size).toBeLessThanOrEqual(typeof goal === 'object' ? 2 : 1);
      if (typeof goal === 'object' && goal.mateIn > 1) {
        expect(good.map((move) => judgeMove(position, goal, move))).not.toContain('solved');
      }
    },
  );
});

describe('chess progress', () => {
  it('gives points once for each task and each resident beaten', () => {
    const hero = { name: 'Łucja', look: defaultLook };
    const chess = { ...noChess, solved: ['rook', 'rook', 'unknown'], won: ['tymek', 'irena'] };
    expect(heroLevel({ hero, chess }).points).toBe(65);
  });

  it('keeps one unfinished game with each resident', () => {
    const kept = keepGame(keepGame(noChess, 'tymek', ['e2e4']), 'irena', ['d2d4']);
    expect(kept.games).toEqual({ tymek: ['e2e4'], irena: ['d2d4'] });
    expect(keepGame(kept, 'tymek', []).games).toEqual({ irena: ['d2d4'] });
    expect(addOnce(addOnce([], 'rook'), 'rook')).toEqual(['rook']);
  });
});

it('describes a square for those who cannot see it', () => {
  expect(chessTexts.square('e4')).toBe('e4');
  expect(chessTexts.square('a1', { kind: 'r', side: 'white' })).toBe('a1, biała wieża');
});

it('has tidy drawings of all pieces', () => {
  for (const [kind, drawing] of Object.entries(chessArt)) {
    expect(drawing, kind).toHaveLength(16);
    for (const row of drawing) {
      expect(row, kind).toHaveLength(16);
      for (const sign of row) expect(sign === '.' || sign in chessColours.white, sign).toBe(true);
    }
  }
});
