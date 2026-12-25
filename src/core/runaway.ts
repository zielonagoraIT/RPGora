import { exactDistance, isWalkable, type Position, type WalkMap } from './city-map';
import { FACINGS, neighbour, type PlayerPlace } from './movement';
import { standAt, walk, type Walker } from './walker';

/** Someone who has run away for fun, such as a dog. Lets itself be caught after a few escapes. */
export interface Runaway {
  readonly walker: Walker;
  /** Where its owner stands. */
  readonly home: Position;
  /** Tiles still to run, the nearest first. */
  readonly path: readonly PlayerPlace[];
  readonly escapes: number;
  readonly caught: boolean;
}

/** A little quicker than a running hero, so nobody catches it by speed alone. */
export const RUNAWAY_STEP_MS = 80;
const ESCAPES = 3;
/** The hero this close scares it. */
const FRIGHT = 3;
const IN_REACH = 1.5;
const LONGEST_RUN = 10;
/** At first it is near enough to be seen together with its owner on a phone. */
const FIRST_RUN = 6;
/** It never goes so far that the player loses sight of it. */
const FARTHEST_FROM_HOME = 12;
/** An escape has to bring it this much farther from the hero, or it is cornered. */
const WORTH_RUNNING = 2;
const LONGEST_WAY_HOME = 60;

/** It is found already a few steps from its owner. */
export function letLoose(map: WalkMap, home: Position): Runaway {
  const start = farthest(waysFrom(map, home, FIRST_RUN, home), home);
  const place = start?.at(-1) ?? { x: home.x, y: home.y, facing: 'down' };
  return { walker: standAt(place), home, path: [], escapes: ESCAPES, caught: false };
}

export function advanceRunaway(
  map: WalkMap,
  runaway: Runaway,
  hero: Position,
  delta: number,
): Runaway {
  const isRunning = runaway.path.length > 0 || runaway.walker.stepTime !== undefined;
  const now = isRunning || runaway.caught ? runaway : react(map, runaway, hero);
  let { path } = now;
  const walker = walk(now.walker, delta, RUNAWAY_STEP_MS, (from) => {
    const [next = from, ...rest] = path;
    path = rest;
    return next;
  });
  return { ...now, walker, path };
}

/** What it does when it stands and sees the hero. */
function react(map: WalkMap, runaway: Runaway, hero: Position): Runaway {
  const { place } = runaway.walker;
  const away = exactDistance(place, hero);
  if (runaway.escapes === 0) {
    return away <= IN_REACH ? sendHome(map, runaway) : runaway;
  }
  if (away > FRIGHT) return runaway;
  const isFree = (at: Position): boolean => exactDistance(at, hero) > 1;
  const ways = waysFrom(map, place, LONGEST_RUN, runaway.home, isFree);
  const path = farthest(ways, hero);
  const end = path?.at(-1);
  if (!path || !end || exactDistance(end, hero) < away + WORTH_RUNNING) {
    return away <= IN_REACH ? sendHome(map, runaway) : runaway;
  }
  return { ...runaway, path, escapes: runaway.escapes - 1 };
}

/** It trots back to its owner and stops beside them. */
function sendHome(map: WalkMap, runaway: Runaway): Runaway {
  const { walker, home } = runaway;
  const ways = waysFrom(map, walker.place, LONGEST_WAY_HOME, home);
  const isHome = (way: readonly PlayerPlace[]): boolean => {
    const end = way.at(-1);
    return end !== undefined && exactDistance(end, home) === 1;
  };
  return { ...runaway, caught: true, path: ways.find(isHome) ?? [] };
}

const farthest = (
  ways: readonly (readonly PlayerPlace[])[],
  from: Position,
): readonly PlayerPlace[] | undefined => {
  let best: readonly PlayerPlace[] | undefined;
  let most = 0;
  for (const way of ways) {
    const end = way.at(-1);
    const away = end ? exactDistance(end, from) : 0;
    if (away > most) [best, most] = [way, away];
  }
  return best;
};

/** The shortest way to every tile within this many steps that is not too far from home. */
function waysFrom(
  map: WalkMap,
  start: Position,
  steps: number,
  home: Position,
  isFree: (at: Position) => boolean = () => true,
): readonly (readonly PlayerPlace[])[] {
  const key = ({ x, y }: Position): string => `${String(x)},${String(y)}`;
  const seen = new Set([key(start)]);
  const ways: PlayerPlace[][] = [];
  let edge: { readonly at: Position; readonly way: PlayerPlace[] }[] = [{ at: start, way: [] }];
  for (let step = 0; step < steps; step += 1) {
    const next: typeof edge = [];
    for (const { at, way } of edge) {
      for (const facing of FACINGS) {
        const to = { ...neighbour(at, facing), facing };
        if (seen.has(key(to)) || !isWalkable(map, to) || !isFree(to)) continue;
        if (exactDistance(to, home) > FARTHEST_FROM_HOME) continue;
        seen.add(key(to));
        const longer = [...way, to];
        ways.push(longer);
        next.push({ at: to, way: longer });
      }
    }
    edge = next;
  }
  return ways;
}
