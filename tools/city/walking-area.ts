import type { Position } from '../../src/core/city-map.ts';
import type { DistrictId } from '../../src/content/districts.ts';
import type { Region } from '../../src/core/districts.ts';
import type { CityPlan } from './plan.ts';
import { fillPolygon } from './raster.ts';

/**
 * The part of a district that is open to the hero, in metres from the anchor. In the old town it
 * is the pedestrian zone with its landmarks, and on Wine Hill the park with the vineyards and the
 * bus stop, so nobody has to cross a street. See docs/adr/0012-pedestrian-old-town.md.
 */
export const WALKING_AREAS: Readonly<Record<DistrictId, readonly Position[]>> = {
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
  'wine-hill': (
    [
      // The park up to Zarugiewicza street
      [400, -70],
      [652, -70],
      [600, -30],
      [604, -8],
      [645, 30],
      [650, 42],
      // Around the eastern vineyard, without the gardens behind it
      [611, 112],
      [570, 126],
      [556, 118],
      [542, 132],
      [522, 157],
      // The bus stop
      [536, 170],
      [532, 176],
      [518, 174],
      // Back along the pavement of Wrocławska street
      [466, 134],
      [420, 112],
      [400, 92],
      [400, -70],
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

/** Ground the hero can or can no longer walk on. Walls and furniture, blocked anyway, are neither. */
export type Access = 'open' | 'closed' | undefined;

/**
 * Closes everything the hero cannot walk to from the start without leaving the area or stepping
 * on a road. Marks the closed tiles as blocked and returns what each tile is, by row.
 */
export function closeMap(
  { region, roadAt }: CityPlan,
  blocked: number[][],
  inside: readonly (readonly boolean[])[],
  start: Position,
): Access[][] {
  const isOpen = (x: number, y: number) =>
    blocked[y]?.[x] === 0 && inside[y]?.[x] === true && roadAt[y]?.[x] === false;
  const access = blocked.map((row) =>
    row.map((value): Access => (value === 0 ? 'closed' : undefined)),
  );
  const queue: Position[] = [{ x: start.x - region.left, y: start.y - region.top }];
  for (const { x, y } of queue) {
    const row = access[y];
    if (row?.[x] !== 'closed' || !isOpen(x, y)) continue;
    row[x] = 'open';
    queue.push({ x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 });
  }
  access.forEach((row, y) => {
    row.forEach((value, x) => {
      const line = blocked[y];
      if (value === 'closed' && line) line[x] = 1;
    });
  });
  return access;
}
