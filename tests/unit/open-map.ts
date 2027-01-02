import { decodeCity, encodeRow, type CityMap } from '../../src/core/city-map';

/** A map for tests drawn as text, where `#` is a wall. The top left corner is 0, 0. */
export function drawMap(rows: readonly string[]): CityMap {
  const width = rows[0]?.length ?? 0;
  const layer = (value: number) => rows.map(() => encodeRow(new Array<number>(width).fill(value)));
  return decodeCity({
    left: 0,
    top: 0,
    width,
    height: rows.length,
    start: { x: 0, y: 0 },
    ground: layer(0),
    buildings: layer(-1),
    edges: layer(-1),
    houses: layer(-1),
    blocked: rows.map((row) => encodeRow(Array.from(row, (sign) => (sign === '#' ? 1 : 0)))),
    props: [],
  });
}

export const openMap = (width: number, height: number): CityMap =>
  drawMap(new Array<string>(height).fill('.'.repeat(width)));
