import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cityOpponents } from '../../src/content/combat';
import { decodeCity, isWalkable, type CityFile, type Position } from '../../src/core/city-map';
import { FACINGS, neighbour } from '../../src/core/movement';

const map = decodeCity(JSON.parse(readFileSync('public/city/map.json', 'utf8')) as CityFile);
const key = ({ x, y }: Position) => `${String(x)},${String(y)}`;

/** Every tile the hero can walk to from the start. */
function reachable(): Set<string> {
  const seen = new Set([key(map.start)]);
  const queue: Position[] = [map.start];
  for (const from of queue) {
    for (const facing of FACINGS) {
      const next = neighbour(from, facing);
      if (seen.has(key(next)) || !isWalkable(map, next)) continue;
      seen.add(key(next));
      queue.push(next);
    }
  }
  return seen;
}

describe('opponents in the city', () => {
  it('stand where the hero can get', () => {
    const tiles = reachable();
    for (const post of cityOpponents) expect(tiles, key(post)).toContain(key(post));
  });

  it('stay away from the place where the hero rests', () => {
    for (const { x, y } of cityOpponents) {
      expect(Math.hypot(x - map.start.x, y - map.start.y)).toBeGreaterThan(12);
    }
  });
});
