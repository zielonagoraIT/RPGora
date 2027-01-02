import type { Position } from '../../src/core/city-map.ts';
import type { DistrictId } from '../../src/content/districts.ts';
import type { Region } from '../../src/core/districts.ts';
import type { CityPlan } from './plan.ts';
import { fillPolygon } from './raster.ts';

/**
 * The part of a district that is open to the hero, in metres from the anchor. In the old town it
 * is the pedestrian zone with its landmarks, so nobody has to cross a street. A district without
 * an outline is open up to the edges of its map. See docs/adr/0012-pedestrian-old-town.md.
 */
export const WALKING_AREAS: Readonly<Partial<Record<DistrictId, readonly Position[]>>> = {
  'old-town': (
    [
      // The philharmonic and the blocks behind it
      [-112, -222],
      [-87, -236],
      [-31, -268],
      [5, -267],
      [39, -232],
      [72, -207],
      // The promenade north of the theatre
      [84, -234],
      [93, -288],
      [121, -341],
      [150, -370],
      [172, -370],
      [188, -354],
      [234, -328],
      [239, -254],
      [228, -203],
      [219, -151],
      [200, -99],
      // Past the cathedral and along Kopernika street to the Baths Tower and the bus stop
      [180, -38],
      [90, 76],
      [84, 84],
      [36, 120],
      [-30, 120],
      [-66, 104],
      // Back along the western side
      [-84, 72],
      [-100, 50],
      [-103, -103],
      [-112, -106],
      [-112, -222],
    ] as const
  ).map(([x, y]) => ({ x, y })),
};

/** By row, true inside the outline. */
export function insideOf(
  outline: readonly Position[],
  { left, top, width, height }: Region,
): boolean[][] {
  const inside = Array.from({ length: height }, () => new Array<boolean>(width).fill(false));
  fillPolygon([outline], (x, y) => {
    const row = inside[y - top];
    if (row && x - left in row) row[x - left] = true;
  });
  return inside;
}

/**
 * Closes everything the hero cannot walk to from the start without leaving the area or stepping
 * on a road. Returns the tiles closed this way, by row, and marks them as blocked.
 */
export function closeMap(
  { region, roadAt }: CityPlan,
  blocked: number[][],
  inside: readonly (readonly boolean[])[],
  start: Position,
): boolean[][] {
  const isOpen = (x: number, y: number) =>
    blocked[y]?.[x] === 0 && inside[y]?.[x] === true && roadAt[y]?.[x] === false;
  const closed = blocked.map((row) => row.map((value) => value === 0));
  const queue: Position[] = [{ x: start.x - region.left, y: start.y - region.top }];
  for (const { x, y } of queue) {
    const row = closed[y];
    if (!row?.[x] || !isOpen(x, y)) continue;
    row[x] = false;
    queue.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
  }
  closed.forEach((row, y) => {
    row.forEach((isClosed, x) => {
      const line = blocked[y];
      if (isClosed && line) line[x] = 1;
    });
  });
  return closed;
}
