/** Side of one map tile in source pixels. One tile stands for one metre of the city. */
export const TILE_SIZE = 16;

/** The shorter side of the screen always shows at least this many tiles. */
export const MIN_VISIBLE_TILES = 11;

/** The longer side always shows at least this many, so a landmark fits with its surroundings. */
export const MIN_VISIBLE_TILES_LONG = 28;

export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * Picks the largest whole-number zoom that still shows enough of the city.
 * Whole numbers keep pixel art sharp: every source pixel becomes an equal square.
 */
export function chooseZoom({ width, height }: Size): number {
  const shorter = Math.min(width, height) / (MIN_VISIBLE_TILES * TILE_SIZE);
  const longer = Math.max(width, height) / (MIN_VISIBLE_TILES_LONG * TILE_SIZE);
  return Math.max(1, Math.floor(Math.min(shorter, longer)));
}

/** Picks the largest whole-number zoom at which a room, measured in tiles, is seen in full. */
export function chooseRoomZoom({ width, height }: Size, room: Size): number {
  const fit = Math.min(width / (room.width * TILE_SIZE), height / (room.height * TILE_SIZE));
  return Math.max(1, Math.floor(fit));
}
