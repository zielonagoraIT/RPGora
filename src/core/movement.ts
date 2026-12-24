import { isWalkable, type CityMap, type Position } from './city-map';

export const FACINGS = ['down', 'up', 'left', 'right'] as const;
export type Facing = (typeof FACINGS)[number];

export interface PlayerPlace extends Position {
  readonly facing: Facing;
}

/** Six metres a second is a run. At a real walking pace the promenade would take five minutes. */
export const STEP_DURATION_MS = 1000 / 6;

const OFFSETS: Readonly<Record<Facing, Position>> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function neighbour({ x, y }: Position, facing: Facing): Position {
  return { x: x + OFFSETS[facing].x, y: y + OFFSETS[facing].y };
}

/**
 * Turns the way from the player to a finger into directions to try, the longer way first.
 * The second one lets the player slide along a wall instead of stopping at it.
 */
export function directionsTowards(dx: number, dy: number): Facing[] {
  const horizontal: Facing[] = Math.abs(dx) < 0.5 ? [] : [dx < 0 ? 'left' : 'right'];
  const vertical: Facing[] = Math.abs(dy) < 0.5 ? [] : [dy < 0 ? 'up' : 'down'];
  return Math.abs(dx) >= Math.abs(dy) ? [...horizontal, ...vertical] : [...vertical, ...horizontal];
}

/**
 * Takes the first wanted direction that is free. When all are blocked the player stays
 * and turns towards the first one, so the key press still has a visible effect.
 */
export function step(map: CityMap, from: PlayerPlace, wanted: readonly Facing[]): PlayerPlace {
  const [first] = wanted;
  if (!first) return from;
  const free = wanted.find((facing) => isWalkable(map, neighbour(from, facing)));
  return free
    ? { ...neighbour(from, free), facing: free }
    : { x: from.x, y: from.y, facing: first };
}
