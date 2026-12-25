import type { Position, WalkMap } from './city-map';
import type { OpponentKind, OpponentPost } from './combat';
import type { FoodPost } from './food';

/** What the signs in a drawn room mean. */
const FLOOR = '.';
const STAIRS = 'E';

export const GATE_COLOURS = ['red', 'green', 'blue', 'yellow'] as const;
type GateColour = (typeof GATE_COLOURS)[number];

export type RoomTile =
  | ('floor' | 'wall-top' | 'wall-face' | 'door' | 'stairs' | 'barrel' | 'nothing')
  // Only in cellars to explore, see `src/core/underground.ts`.
  | ('lever' | 'pulled-lever' | 'cracked-wall' | 'note' | 'plan' | 'chest' | 'open-chest')
  | `${GateColour}-gate`
  | `open-${GateColour}-gate`;

const TILES: Readonly<Record<string, RoomTile>> = {
  [FLOOR]: 'floor',
  '#': 'wall-top',
  D: 'door',
  [STAIRS]: 'stairs',
  b: 'barrel',
  ' ': 'nothing',
  l: 'lever',
  L: 'pulled-lever',
  S: 'cracked-wall',
  n: 'note',
  m: 'plan',
  c: 'chest',
  o: 'open-chest',
  W: 'red-gate',
  X: 'green-gate',
  Y: 'blue-gate',
  Z: 'yellow-gate',
  w: 'open-red-gate',
  x: 'open-green-gate',
  y: 'open-blue-gate',
  z: 'open-yellow-gate',
};

/** Where one can stand. */
const FREE = [FLOOR, STAIRS, 'w', 'x', 'y', 'z'];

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
      // The side of a wall is seen where there is no more wall in front of it. A cracked wall is
      // still a wall, and a side seen above it would give away the room behind.
      return isWall(sign) && below !== undefined && !isWall(below) && !' S'.includes(below)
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
    blocked: rows.map((row) => Array.from(row, (sign) => (FREE.includes(sign) ? 0 : 1))),
  };
}

export function findTile({ tiles }: Room, wanted: RoomTile): Position {
  const y = tiles.findIndex((row) => row.includes(wanted));
  const x = tiles[y]?.indexOf(wanted) ?? -1;
  if (x < 0) throw new Error(`The room has no ${wanted}`);
  return { x, y };
}
