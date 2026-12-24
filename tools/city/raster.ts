import type { Position } from '../../src/core/city-map.ts';

export type Visit = (x: number, y: number) => void;

/**
 * Visits every tile whose centre lies inside the outline. Rings are combined with the even-odd
 * rule, so a courtyard given as an inner ring stays empty without knowing which ring is inner.
 */
export function fillPolygon(rings: readonly (readonly Position[])[], visit: Visit): void {
  const points = rings.flat();
  const top = Math.floor(Math.min(...points.map((point) => point.y)));
  const bottom = Math.ceil(Math.max(...points.map((point) => point.y)));
  for (let y = top; y <= bottom; y += 1) {
    const middle = y + 0.5;
    const crossings: number[] = [];
    for (const ring of rings) {
      ring.forEach((a, index) => {
        const b = ring[index + 1];
        if (!b || a.y <= middle === b.y <= middle) return;
        crossings.push(a.x + ((middle - a.y) / (b.y - a.y)) * (b.x - a.x));
      });
    }
    crossings.sort((a, b) => a - b);
    for (let index = 0; index + 1 < crossings.length; index += 2) {
      const from = Math.ceil((crossings[index] ?? 0) - 0.5);
      const to = Math.ceil((crossings[index + 1] ?? 0) - 0.5);
      for (let x = from; x < to; x += 1) visit(x, y);
    }
  }
}

/** Visits every tile whose centre is within half the width of the line. */
export function strokeLine(line: readonly Position[], width: number, visit: Visit): void {
  const reach = width / 2;
  line.forEach((a, index) => {
    const b = line[index + 1];
    if (!b) return;
    const length = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
    for (let y = Math.floor(Math.min(a.y, b.y) - reach); y <= Math.max(a.y, b.y) + reach; y += 1) {
      for (
        let x = Math.floor(Math.min(a.x, b.x) - reach);
        x <= Math.max(a.x, b.x) + reach;
        x += 1
      ) {
        const px = x + 0.5 - a.x;
        const py = y + 0.5 - a.y;
        const along = Math.max(0, Math.min(1, (px * (b.x - a.x) + py * (b.y - a.y)) / length));
        const dx = px - along * (b.x - a.x);
        const dy = py - along * (b.y - a.y);
        if (dx * dx + dy * dy <= reach * reach) visit(x, y);
      }
    }
  });
}
