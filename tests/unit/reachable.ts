import { readFileSync } from 'node:fs';
import { decodeCity, isWalkable, type CityFile, type Position } from '../../src/core/city-map';
import { FACINGS, neighbour } from '../../src/core/movement';

export const city = decodeCity(
  JSON.parse(readFileSync('public/city/map.json', 'utf8')) as CityFile,
);
export const tileKey = ({ x, y }: Position): string => `${String(x)},${String(y)}`;

/** Every tile the hero can walk to from the start. */
export function reachable(): Set<string> {
  const seen = new Set([tileKey(city.start)]);
  const queue: Position[] = [city.start];
  for (const from of queue) {
    for (const facing of FACINGS) {
      const next = neighbour(from, facing);
      if (seen.has(tileKey(next)) || !isWalkable(city, next)) continue;
      seen.add(tileKey(next));
      queue.push(next);
    }
  }
  return seen;
}
