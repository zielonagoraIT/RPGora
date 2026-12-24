import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { questPlaces, residents } from '../../src/content/clock-quest';
import { cityOpponents } from '../../src/content/combat';
import { cityFood } from '../../src/content/food';
import { chessResidents } from '../../src/content/chess';
import { chests, figures, findTexts } from '../../src/content/finds';
import { postcards } from '../../src/content/postcards';
import { marketSquare } from '../../src/content/shortcuts';
import {
  decodeCity,
  isWalkable,
  withObstacles,
  type CityFile,
  type Position,
} from '../../src/core/city-map';
import { neighbour, type Facing } from '../../src/core/movement';
import { distance } from '../../src/core/places';
import { addFound, CARD_IDS, FIGURE_IDS, parseFound, splitFound } from '../../src/core/finds';
import { chestArt, cardArt, figureArt, findColours } from '../../src/core/find-art';
import { isRightAnswer, LEVELS } from '../../src/core/puzzle';
import { reachable, tileKey } from './reachable';

describe('collecting things', () => {
  it('keeps every thing once, in the order found', () => {
    expect(addFound(['b'], 'a')).toEqual(['b', 'a']);
    expect(addFound(['b', 'a'], 'b')).toEqual(['b', 'a']);
  });

  it('tells found things from missing ones and ignores unknown ids', () => {
    const [a, b] = [{ id: 'a' }, { id: 'b' }];
    expect(splitFound([a, b], ['b', 'from-the-future'])).toEqual({ found: [b], missing: [a] });
  });

  it('reads a damaged list as far as possible', () => {
    expect(parseFound(undefined)).toBeUndefined();
    expect(parseFound('theatre')).toBeUndefined();
    expect(parseFound(['theatre', 7, null, 'theatre'])).toEqual(['theatre']);
  });
});

describe('the postcards in the city', () => {
  const file = JSON.parse(readFileSync('public/city/map.json', 'utf8')) as CityFile;
  const map = withObstacles(decodeCity(file), residents);

  it('can all be reached on foot', () => {
    const key = ({ x, y }: Position) => `${String(x)},${String(y)}`;
    const reached = new Set<string>();
    const queue: Position[] = [map.start];
    for (let position = queue.pop(); position; position = queue.pop()) {
      if (reached.has(key(position)) || !isWalkable(map, position)) continue;
      reached.add(key(position));
      for (const facing of ['up', 'down', 'left', 'right'] satisfies Facing[]) {
        queue.push(neighbour(position, facing));
      }
    }
    expect(postcards.filter((card) => !reached.has(key(card)))).toEqual([]);
  });

  it('lie away from the start, the quest and the opponents', () => {
    for (const card of postcards) {
      // Further than a hero reaches to use a place, so a card never opens over a conversation.
      const crowded = [map.start, ...questPlaces, ...cityOpponents].filter(
        (place) => distance(card, place) < 8,
      );
      expect(crowded, card.id).toEqual([]);
    }
  });

  it('do not give away the year that opens the tower', () => {
    expect(postcards.filter(({ fact }) => fact.includes('1487'))).toEqual([]);
  });
});

describe('figures and chests in the city', () => {
  const things = [...figures, ...chests];

  it('can all be reached on foot', () => {
    const tiles = reachable();
    expect(things.filter((thing) => !tiles.has(tileKey(thing)))).toEqual([]);
  });

  it('keep away from everything else the hero can use or meet', () => {
    const others = [...questPlaces, ...chessResidents, ...cityOpponents, ...postcards];
    for (const thing of things) {
      const crowded = [...others, ...things.filter((other) => other !== thing)].filter(
        (place) => distance(thing, place) < 6,
      );
      expect(crowded, thing.id).toEqual([]);
      expect(cityFood.map(tileKey)).not.toContain(tileKey(thing));
    }
  });

  it('include every figure once, and every card in exactly one chest', () => {
    expect(figures.map(({ id }) => id).sort()).toEqual([...FIGURE_IDS].sort());
    const cards = chests.flatMap(({ holds }) => ('cards' in holds ? holds.cards : []));
    expect([...cards].sort()).toEqual([...CARD_IDS].sort());
  });

  it('have tidy drawings', () => {
    const drawings = [chestArt, cardArt, figureArt].flatMap((art) => Object.entries(art));
    for (const [name, drawing] of drawings) {
      for (const row of drawing) {
        expect(row, name).toHaveLength(16);
        for (const sign of row) expect(sign === '.' || sign in findColours, name + sign).toBe(true);
      }
    }
  });
});

describe('the puzzle of every chest', () => {
  it.each(chests.flatMap((chest) => LEVELS.map((level) => ({ id: chest.id, level, chest }))))(
    '$id ($level) can be solved, but not by marking everything',
    ({ chest, level }) => {
      const puzzle = chest.puzzles[level];
      expect(puzzle.hints.length).toBeGreaterThan(1);
      if (puzzle.kind === 'number') {
        expect(isRightAnswer(puzzle, puzzle.answer)).toBe(true);
        return;
      }
      const right = puzzle.options.flatMap((option, index) => (option.right ? [index] : []));
      expect(right.length).toBeGreaterThan(0);
      expect(isRightAnswer(puzzle, right)).toBe(true);
      expect(isRightAnswer(puzzle, [...puzzle.options.keys()])).toBe(false);
      if (puzzle.kind === 'one') expect(right).toHaveLength(1);
    },
  );
});

it('a long way is told in kilometres', () => {
  expect(findTexts.metres(999)).toBe('999 m');
  expect(findTexts.metres(12_390)).toBe('12,3 km');
});

it('the first shortcut leads to where the hero starts', () => {
  const { start } = JSON.parse(readFileSync('public/city/map.json', 'utf8')) as CityFile;
  expect(marketSquare).toMatchObject(start);
});
