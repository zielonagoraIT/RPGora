/*
 * The hero grows by doing things for the first time, never by repeating a fight. Points are not
 * saved: they are added up from finished quest steps, found postcards and the like, so nothing can
 * be counted twice and players of older versions get what they have already earned.
 */

/**
 * Points needed for each level. The first level is where everyone starts, and the highest one
 * should be in reach of a player who leaves out some of the game.
 */
const LEVEL_POINTS = [0, 40, 110, 200, 300, 420, 560, 720, 900] as const;

export interface HeroLevel {
  /** Counted from 1. */
  readonly level: number;
  readonly points: number;
  /** Points needed for the next level. Missing at the highest one. */
  readonly next?: number;
}

export function levelAt(points: number): HeroLevel {
  const level = LEVEL_POINTS.filter((needed) => points >= needed).length;
  const next = LEVEL_POINTS[level];
  return { level, points, ...(next !== undefined && { next }) };
}

/** Adds up the points of these ids. An id from another version of the game is worth nothing. */
export function sumPoints(
  values: Readonly<Record<string, number>>,
  ids: readonly string[],
): number {
  return [...new Set(ids)].reduce(
    (sum, id) => sum + (Object.hasOwn(values, id) ? (values[id] ?? 0) : 0),
    0,
  );
}
