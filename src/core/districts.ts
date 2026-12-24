import type { Position } from './city-map';

/** A part of the city with a map of its own. All districts share the same grid of positions. */
export interface Region {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export function isInside({ left, top, width, height }: Region, { x, y }: Position): boolean {
  return x >= left && y >= top && x < left + width && y < top + height;
}

/** Districts never overlap, so a position alone says where it is. */
export function districtAt<District extends Region>(
  districts: readonly District[],
  position: Position,
): District | undefined {
  return districts.find((district) => isInside(district, position));
}
