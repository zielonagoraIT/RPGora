import { readFileSync } from 'node:fs';
import { districts, type DistrictId } from '../../src/content/districts';
import {
  decodeCity,
  isWalkable,
  type CityFile,
  type CityMap,
  type Position,
} from '../../src/core/city-map';
import { FACINGS, neighbour } from '../../src/core/movement';

export const mapOf = (id: DistrictId): CityMap =>
  decodeCity(JSON.parse(readFileSync(`public/city/${id}.json`, 'utf8')) as CityFile);
export const tileKey = ({ x, y }: Position): string => `${String(x)},${String(y)}`;

/** Every tile the hero can walk to from the start of a district. */
export function reachable(): Set<string> {
  return new Set(districts.flatMap(({ id }) => [...reachableIn(mapOf(id))]));
}

export function reachableIn(city: CityMap): Set<string> {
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
