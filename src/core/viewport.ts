/** Side of one map tile in source pixels. One tile stands for one metre of the city. */
export const TILE_SIZE = 16;

/** Pixels for each tile, on each side, in the small picture of a whole district. */
export const OVERVIEW_DETAIL = 2;

/**
 * Keeps the hero at least 32 CSS pixels tall, because anything smaller is hard to see on a phone.
 * This wins over the numbers of tiles below. Opponents notice the hero from 6 or 7 tiles away,
 * so a larger minimum would hide them beyond the edge of a phone.
 */
export const MIN_ZOOM = 2;

/** The shorter side of a large enough screen shows at least this many tiles. */
export const MIN_VISIBLE_TILES = 11;

/** The longer side then shows at least this many, so a landmark fits with its surroundings. */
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
  return Math.max(MIN_ZOOM, Math.floor(Math.min(shorter, longer)));
}

/**
 * Picks the largest whole-number zoom at which a room, measured in tiles, is seen in full.
 * On a phone the room may stick out, and then the camera has to follow the hero.
 */
export function chooseRoomZoom({ width, height }: Size, room: Size): number {
  const fit = Math.min(width / (room.width * TILE_SIZE), height / (room.height * TILE_SIZE));
  return Math.max(MIN_ZOOM, Math.floor(fit));
}

export interface Area extends Size {
  readonly left: number;
  readonly top: number;
}

/**
 * The area, in source pixels, that the camera may show in a room measured in tiles.
 * A side that fits in the window gets equal margins, which keeps the room in the middle.
 */
export function roomView({ width, height }: Size, room: Size, zoom: number): Area {
  const roomWidth = room.width * TILE_SIZE;
  const roomHeight = room.height * TILE_SIZE;
  const viewWidth = Math.max(roomWidth, width / zoom);
  const viewHeight = Math.max(roomHeight, height / zoom);
  return {
    left: (roomWidth - viewWidth) / 2,
    top: (roomHeight - viewHeight) / 2,
    width: viewWidth,
    height: viewHeight,
  };
}
