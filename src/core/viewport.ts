/** Side of one map tile in source pixels. One tile stands for one metre of the city. */
export const TILE_SIZE = 16;

/** The shorter side of the screen always shows at least this many tiles. */
export const MIN_VISIBLE_TILES = 11;

export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * Picks the largest whole-number zoom that still shows enough of the city.
 * Whole numbers keep pixel art sharp: every source pixel becomes an equal square.
 */
export function chooseZoom({ width, height }: Size): number {
  const shorterSide = Math.min(width, height);
  return Math.max(1, Math.floor(shorterSide / (MIN_VISIBLE_TILES * TILE_SIZE)));
}
