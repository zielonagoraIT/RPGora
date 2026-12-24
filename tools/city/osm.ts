import type { Position } from '../../src/core/city-map.ts';

export interface OsmElement {
  readonly type: 'node' | 'way' | 'relation';
  readonly id: number;
  readonly tags: Readonly<Record<string, string>>;
  /** Latitude and longitude pairs. A relation has one line for each member. */
  readonly lines: readonly (readonly (readonly [number, number])[])[];
}

/** The point with position 0, 0. Never move it: saved games count from here. */
const ANCHOR = { lat: 51.93832, lon: 15.50527 };
const METRES_PER_DEGREE = 111_320;
const LON_SCALE = METRES_PER_DEGREE * Math.cos((ANCHOR.lat * Math.PI) / 180);

/** The part of the city in the game, in metres from the anchor. */
export const REGION = { left: -130, top: -410, width: 400, height: 540 };

/** Flat projection. Across this small area the error stays far below one tile. */
export function project([lat, lon]: readonly [number, number]): Position {
  return { x: (lon - ANCHOR.lon) * LON_SCALE, y: (ANCHOR.lat - lat) * METRES_PER_DEGREE };
}

export function inflateBounds({ left, top, width, height }: typeof REGION, margin: number) {
  const lat = (y: number) => Number((ANCHOR.lat - y / METRES_PER_DEGREE).toFixed(5));
  const lon = (x: number) => Number((ANCHOR.lon + x / LON_SCALE).toFixed(5));
  return {
    south: lat(top + height + margin),
    north: lat(top - margin),
    west: lon(left - margin),
    east: lon(left + width + margin),
  };
}
