/**
 * Positions are whole metres east (x) and south (y) of a fixed point at the town hall.
 * They can be negative, and they keep their meaning when the map grows. See ADR 0003.
 */
export interface Position {
  readonly x: number;
  readonly y: number;
}

/** In tiles, also between fractional positions. */
export function exactDistance(a: Position, b: Position): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Something standing on the map, drawn in front of or behind the player depending on its y. */
export interface Prop {
  readonly kind: string;
  readonly x: number;
  readonly y: number;
}

/** The file written by `npm run city:build`. Layers hold one text per row, see `decodeRow`. */
export interface CityFile {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly start: Position;
  readonly ground: readonly string[];
  /** Numbers in the picture of houses of this district. The other layers share `tiles.png`. */
  readonly houses: readonly string[];
  readonly buildings: readonly string[];
  readonly edges: readonly string[];
  readonly blocked: readonly string[];
  readonly props: readonly Prop[];
}

/** What someone needs to know to walk around: enough for a city or for a single room. */
export interface WalkMap {
  readonly left: number;
  readonly top: number;
  /** By row, 0 where one can stand. */
  readonly blocked: readonly (readonly number[])[];
}

export interface CityMap extends WalkMap {
  readonly width: number;
  readonly height: number;
  readonly start: Position;
  /** Tile numbers by row, with -1 where a layer is empty. */
  readonly layers: Readonly<Record<'ground' | 'houses' | 'buildings' | 'edges', number[][]>>;
  readonly props: readonly Prop[];
}

/** Writes `[7, 7, 7, 2]` as `"7x3 2"`. Rows stay readable and a changed street is a small diff. */
export function encodeRow(row: readonly number[]): string {
  const runs: string[] = [];
  for (let start = 0; start < row.length;) {
    let end = start + 1;
    while (end < row.length && row[end] === row[start]) end += 1;
    const length = end - start;
    runs.push(length === 1 ? String(row[start]) : `${String(row[start])}x${String(length)}`);
    start = end;
  }
  return runs.join(' ');
}

export function decodeRow(text: string, width: number): number[] {
  const row = text.split(' ').flatMap((run) => {
    const [value, length = 1] = run.split('x').map(Number);
    return new Array<number>(length).fill(value ?? Number.NaN);
  });
  if (row.length !== width || row.some((value) => !Number.isInteger(value))) {
    throw new Error(`Damaged map row: expected ${String(width)} tiles in "${text.slice(0, 40)}"`);
  }
  return row;
}

export function decodeCity(file: CityFile): CityMap {
  const decode = (rows: readonly string[]): number[][] => {
    if (rows.length !== file.height) throw new Error('Damaged map: wrong number of rows');
    return rows.map((row) => decodeRow(row, file.width));
  };
  return {
    left: file.left,
    top: file.top,
    width: file.width,
    height: file.height,
    start: file.start,
    layers: {
      ground: decode(file.ground),
      houses: decode(file.houses),
      buildings: decode(file.buildings),
      edges: decode(file.edges),
    },
    blocked: decode(file.blocked),
    props: file.props,
  };
}

/** False for walls, trees and everything outside the map, including fractional positions. */
export function isWalkable(map: WalkMap, { x, y }: Position): boolean {
  return map.blocked[y - map.top]?.[x - map.left] === 0;
}

/** A saved position can end up inside a wall after the map is corrected; then the start is used. */
export function chooseStart(map: CityMap, wanted?: Position): Position {
  return wanted && isWalkable(map, wanted) ? { x: wanted.x, y: wanted.y } : map.start;
}

/** The same map with more tiles nobody can enter, for example where residents stand. */
export function withObstacles(map: CityMap, obstacles: readonly Position[]): CityMap {
  const blocked = map.blocked.map((row) => [...row]);
  for (const { x, y } of obstacles) {
    const row = blocked[y - map.top];
    if (row && x - map.left in row) row[x - map.left] = 1;
  }
  return { ...map, blocked };
}
