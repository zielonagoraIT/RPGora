import type { Position } from './city-map';
import type { Level } from './puzzle';

/*
 * Darkness in a cellar. It is never quite black: walls can always be made out, because the dark
 * should make players curious and not afraid.
 */

/** Shades for each side of a tile. The screen smooths them. */
export const SHADES_PER_TILE = 4;
/** How much of the light is gone in the darkest places, from 0 to 1. */
export const DARKEST = 0.86;
/** The outer part of a light, where it fades. */
const FADE = 2.5;

export interface Light extends Position {
  /** In tiles. */
  readonly radius: number;
}

/** A lit lamp on the floor. */
export const LAMP_RADIUS = 5;

/** How far the lantern of the hero shines. It never goes out. */
export const lanternRadius = (level: Level, further: boolean): number =>
  (level === 'easy' ? 5 : 4) + (further ? 1.5 : 0);

/** How dark it is in the middle of a tile at this position, from 0 to `DARKEST`. */
export function shadeAt(at: Position, lights: readonly Light[]): number {
  const dark = lights.map(({ x, y, radius }) =>
    Math.min(1, Math.max(0, (Math.hypot(at.x - x, at.y - y) - radius + FADE) / FADE)),
  );
  return DARKEST * Math.min(1, ...dark);
}

/** The shades of a whole room, row by row, each from 0 to 255. */
export function shadesOf(
  { width, height }: { readonly width: number; readonly height: number },
  lights: readonly Light[],
): Uint8ClampedArray {
  const [across, down] = [width * SHADES_PER_TILE, height * SHADES_PER_TILE];
  const toTile = (index: number): number => (index + 0.5) / SHADES_PER_TILE - 0.5;
  return Uint8ClampedArray.from(
    { length: across * down },
    (_, index) =>
      255 * shadeAt({ x: toTile(index % across), y: toTile(Math.floor(index / across)) }, lights),
  );
}
