import { isWalkable, type WalkMap, type Position } from './city-map';

export const FACINGS = ['down', 'up', 'left', 'right'] as const;
export type Facing = (typeof FACINGS)[number];

export interface PlayerPlace extends Position {
  readonly facing: Facing;
}

/** Six metres a second: slow enough to stop on a chosen tile and to dodge in a fight. */
export const STEP_DURATION_MS = 1000 / 6;
/** The streets have their real length, so a longer way is covered at ten metres a second. */
const RUN_DURATION_MS = 1000 / 10;
/** A skateboard is quicker still, but one can stop it within a tile or two. */
const RIDE_DURATION_MS = 1000 / 16;
const STEPS_BEFORE_RUN = 3;

/** How long the next step takes after this many steps without a stop. */
export type Pace = (stepsInARow: number) => number;

export const steadyPace: Pace = () => STEP_DURATION_MS;

export const runningPace: Pace = (stepsInARow) =>
  stepsInARow < STEPS_BEFORE_RUN ? STEP_DURATION_MS : RUN_DURATION_MS;

/** On the skateboard. The first steps are as slow as on foot, so doors and people are easy to hit. */
export const ridingPace: Pace = (stepsInARow) =>
  stepsInARow < STEPS_BEFORE_RUN ? STEP_DURATION_MS : RIDE_DURATION_MS;

/** After sweets the hero runs from the first step, also in a fight. */
export const energeticPace: Pace = () => RUN_DURATION_MS;

/** `haste` is the part by which the hero is quicker, for example 0.2. */
export const quicker =
  (pace: Pace, haste: number): Pace =>
  (stepsInARow) =>
    pace(stepsInARow) / (1 + haste);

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
 * Turns the way from the player to a pointer into directions to try, the longer way first.
 * The second one lets the player slide along a wall instead of stopping at it.
 */
export function directionsTowards(dx: number, dy: number): Facing[] {
  const horizontal: Facing[] = Math.abs(dx) < 0.5 ? [] : [dx < 0 ? 'left' : 'right'];
  const vertical: Facing[] = Math.abs(dy) < 0.5 ? [] : [dy < 0 ? 'up' : 'down'];
  return Math.abs(dx) >= Math.abs(dy) ? [...horizontal, ...vertical] : [...vertical, ...horizontal];
}

/** The two sides on which one can go around something, by the direction in which it stands. */
const SIDES: Readonly<Record<Facing, readonly (readonly [side: Facing, other: Facing])[]>> = {
  down: [
    ['right', 'left'],
    ['left', 'right'],
  ],
  up: [
    ['right', 'left'],
    ['left', 'right'],
  ],
  left: [
    ['down', 'up'],
    ['up', 'down'],
  ],
  right: [
    ['down', 'up'],
    ['up', 'down'],
  ],
};

/**
 * Where to step to pass a person, a lamp or a bench. Only things up to two tiles wide count,
 * like a chess player beside the table: whoever walks into a wall is meant to stop there.
 */
function sideStep(map: WalkMap, from: Position, ahead: Facing): Facing | undefined {
  const obstacle = neighbour(from, ahead);
  const passing = SIDES[ahead].find(([side, other]) => {
    const beyond = neighbour(obstacle, other);
    return (
      isWalkable(map, neighbour(from, side)) &&
      isWalkable(map, neighbour(obstacle, side)) &&
      (isWalkable(map, beyond) || isWalkable(map, neighbour(beyond, other)))
    );
  });
  return passing?.[0];
}

/** Like `step`, but a small thing in the way does not stop the player, who walks around it. */
export function stepAround(
  map: WalkMap,
  from: PlayerPlace,
  wanted: readonly Facing[],
): PlayerPlace {
  const next = step(map, from, wanted);
  const [first] = wanted;
  if (!first || next.x !== from.x || next.y !== from.y) return next;
  const side = sideStep(map, from, first);
  return side ? step(map, from, [side]) : next;
}

/**
 * Takes the first wanted direction that is free. When all are blocked the player stays
 * and turns towards the first one, so the key press still has a visible effect.
 */
export function step(map: WalkMap, from: PlayerPlace, wanted: readonly Facing[]): PlayerPlace {
  const [first] = wanted;
  if (!first) return from;
  const free = wanted.find((facing) => isWalkable(map, neighbour(from, facing)));
  return free
    ? { ...neighbour(from, free), facing: free }
    : { x: from.x, y: from.y, facing: first };
}
