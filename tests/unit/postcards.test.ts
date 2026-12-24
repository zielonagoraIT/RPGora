import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { questPlaces, residents } from '../../src/content/clock-quest';
import { cityOpponents } from '../../src/content/combat';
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
import { addPostcard, parsePostcards, splitPostcards } from '../../src/core/postcards';

describe('collecting postcards', () => {
  it('keeps every card once, in the order found', () => {
    expect(addPostcard(['b'], 'a')).toEqual(['b', 'a']);
    expect(addPostcard(['b', 'a'], 'b')).toEqual(['b', 'a']);
  });

  it('tells found cards from missing ones and ignores unknown ids', () => {
    const [a, b] = [{ id: 'a' }, { id: 'b' }];
    expect(splitPostcards([a, b], ['b', 'from-the-future'])).toEqual({ found: [b], missing: [a] });
  });

  it('reads a damaged list as far as possible', () => {
    expect(parsePostcards(undefined)).toBeUndefined();
    expect(parsePostcards('theatre')).toBeUndefined();
    expect(parsePostcards(['theatre', 7, null, 'theatre'])).toEqual(['theatre']);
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

it('the first shortcut leads to where the hero starts', () => {
  const { start } = JSON.parse(readFileSync('public/city/map.json', 'utf8')) as CityFile;
  expect(marketSquare).toMatchObject(start);
});
