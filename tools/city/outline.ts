import type { Position } from '../../src/core/city-map.ts';

/** One straight side of a building. */
export interface Side {
  readonly a: Position;
  readonly b: Position;
  readonly length: number;
  /** The direction away from the building, one long. */
  readonly normal: Position;
}

function distanceToLine(point: Position, a: Position, b: Position): number {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length === 0) return Math.hypot(point.x - a.x, point.y - a.y);
  return Math.abs((point.x - a.x) * (b.y - a.y) - (point.y - a.y) * (b.x - a.x)) / length;
}

/** Leaves out points that lie closer to the line between their neighbours than the tolerance. */
export function simplify(line: readonly Position[], tolerance: number): readonly Position[] {
  const [first, last] = [line[0], line.at(-1)];
  if (!first || !last || line.length < 3) return line;
  const closed = first.x === last.x && first.y === last.y;
  const distances = line.map((point) => distanceToLine(point, first, last));
  const farthest = distances.indexOf(Math.max(...distances));
  // A closed line has no direction yet, so it is always cut at its farthest point.
  if (!closed && (distances[farthest] ?? 0) <= tolerance) return [first, last];
  if (farthest === 0) return [first, last];
  return [
    ...simplify(line.slice(0, farthest + 1), tolerance).slice(0, -1),
    ...simplify(line.slice(farthest), tolerance),
  ];
}

/** The sides of a building. Inner rings are courtyards, as in `fillPolygon`. */
export function sidesOf(rings: readonly (readonly Position[])[]): readonly Side[] {
  const pairs = rings.flatMap((ring) =>
    ring.slice(1).map((b, index) => ({ a: ring[index] ?? b, b })),
  );
  const isInside = (x: number, y: number): boolean => {
    const crossed = pairs.filter(
      ({ a, b }) => a.y > y !== b.y > y && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y),
    );
    return crossed.length % 2 === 1;
  };
  return pairs.flatMap(({ a, b }) => {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length === 0) return [];
    const [x, y] = [(b.y - a.y) / length, (a.x - b.x) / length];
    const inwards = isInside((a.x + b.x) / 2 + x / 10, (a.y + b.y) / 2 + y / 10);
    return [{ a, b, length, normal: inwards ? { x: -x, y: -y } : { x, y } }];
  });
}

/** How far the points reach in one direction. */
function extent(sides: readonly Side[], { x, y }: Position): number {
  const along = sides.flatMap(({ a, b }) => [a.x * x + a.y * y, b.x * x + b.y * y]);
  return Math.max(...along) - Math.min(...along);
}

export interface Axis {
  /** The direction of the longer walls, one long. */
  readonly direction: Position;
  readonly length: number;
  readonly width: number;
}

/** How a building is turned. Long walls count for more than short ones. */
export function axisOf(sides: readonly Side[]): Axis {
  // Four times the angle is the same for walls that are parallel or at a right angle.
  let [x, y] = [0, 0];
  for (const { a, b, length } of sides) {
    const angle = 4 * Math.atan2(b.y - a.y, b.x - a.x);
    x += length * Math.cos(angle);
    y += length * Math.sin(angle);
  }
  const angle = Math.atan2(y, x) / 4;
  const one = { x: Math.cos(angle), y: Math.sin(angle) };
  const other = { x: -one.y, y: one.x };
  const [length, width] = [extent(sides, one), extent(sides, other)];
  return length >= width
    ? { direction: one, length, width }
    : { direction: other, length: width, width: length };
}
