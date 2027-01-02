import type { Position } from './city-map';

/*
 * The houses of a district have too many pixels for one picture, so they are cut into square
 * pieces. The game loads only those near the hero and forgets the ones left behind.
 */

/** Tiles on each side of a piece. */
export const PIECE = 32;

/** The piece with this tile. Both are counted from the corner of the district. */
export const pieceAt = ({ x, y }: Position): Position => ({
  x: Math.floor(x / PIECE),
  y: Math.floor(y / PIECE),
});

export const pieceName = ({ x, y }: Position): string => `${String(x)}-${String(y)}`;

/** A part of a district in tiles, counted from its corner. */
export interface TileArea {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** All pieces with a tile at most `margin` tiles away from the area, row by row. */
export function piecesNear({ left, top, width, height }: TileArea, margin: number): Position[] {
  const from = pieceAt({ x: left - margin, y: top - margin });
  const to = pieceAt({ x: left + width + margin, y: top + height + margin });
  const pieces: Position[] = [];
  for (let y = from.y; y <= to.y; y += 1) {
    for (let x = from.x; x <= to.x; x += 1) pieces.push({ x, y });
  }
  return pieces;
}
