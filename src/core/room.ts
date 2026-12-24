import type { Position, WalkMap } from './city-map';
import type { OpponentKind, OpponentPost } from './combat';
import type { FoodPost } from './food';

/** What the signs in a drawn room mean. Everything but the floor and the stairs is in the way. */
const FLOOR = '.';
const STAIRS = 'E';

export type RoomTile =
  'floor' | 'wall-top' | 'wall-face' | 'door' | 'stairs' | 'barrel' | 'nothing';

const TILES: Readonly<Record<string, RoomTile>> = {
  [FLOOR]: 'floor',
  '#': 'wall-top',
  D: 'door',
  [STAIRS]: 'stairs',
  b: 'barrel',
  ' ': 'nothing',
};

/** A room with a fight in it. */
export interface RoomPlan {
  /** Drawn as text, see `readRoom`. */
  readonly rows: readonly string[];
  /** They have to leave before the boss shows up. */
  readonly guards: readonly OpponentPost[];
  readonly boss: OpponentPost;
  /** Who the boss turns out to be. */
  readonly unmasked: OpponentKind | 'chameleon';
  readonly food: readonly FoodPost[];
}

export interface Room extends WalkMap {
  readonly width: number;
  readonly height: number;
  readonly tiles: readonly (readonly RoomTile[])[];
}

/** Reads a room drawn as text, with its top left corner at 0, 0. */
export function readRoom(rows: readonly string[]): Room {
  const isWall = (sign: string | undefined) => sign === '#';
  const tiles = rows.map((row, y) =>
    Array.from(row, (sign, x): RoomTile => {
      const tile = TILES[sign];
      if (!tile) throw new Error(`Unknown sign "${sign}" in a room`);
      const below = rows[y + 1]?.[x];
      // The side of a wall is seen where there is no more wall in front of it.
      return isWall(sign) && below !== undefined && !isWall(below) && below !== ' '
        ? 'wall-face'
        : tile;
    }),
  );
  return {
    left: 0,
    top: 0,
    width: Math.max(...rows.map((row) => row.length)),
    height: rows.length,
    tiles,
    blocked: rows.map((row) =>
      Array.from(row, (sign) => (sign === FLOOR || sign === STAIRS ? 0 : 1)),
    ),
  };
}

export function findTile({ tiles }: Room, wanted: RoomTile): Position {
  const y = tiles.findIndex((row) => row.includes(wanted));
  const x = tiles[y]?.indexOf(wanted) ?? -1;
  if (x < 0) throw new Error(`The room has no ${wanted}`);
  return { x, y };
}
