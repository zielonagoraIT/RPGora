import type { FightEvent } from './combat';
import { exactDistance, type Position } from './city-map';

/** The hero's own records. They stay in the save on this device, so nobody is compared with others. */
export interface Records {
  /** Tiles walked, which are also metres. */
  readonly steps: number;
  /** Opponents who gave up. */
  readonly chased: number;
  /** The most opponents who gave up in a row without bumping the hero. */
  readonly bestStreak: number;
}

export const noRecords: Records = { steps: 0, chased: 0, bestStreak: 0 };

/** Counts a step to the next tile. A shortcut is not a walk. */
export function countStep(records: Records, from: Position | undefined, to: Position): Records {
  if (!from || exactDistance(from, to) !== 1) return records;
  return { ...records, steps: records.steps + 1 };
}

/** The records and the streak that is still going on. The streak itself is not saved. */
export interface Score {
  readonly records: Records;
  readonly streak: number;
}

export function countFight({ records, streak }: Score, event: FightEvent): Score {
  if (event.type === 'hero-bumped' || event.type === 'hero-tired') return { records, streak: 0 };
  if (event.type !== 'opponent-gave-up') return { records, streak };
  const longer = streak + 1;
  return {
    streak: longer,
    records: {
      ...records,
      chased: records.chased + 1,
      bestStreak: Math.max(records.bestStreak, longer),
    },
  };
}

/** Reads the records from a save. Anything unreadable starts again from zero. */
export function parseRecords(value: unknown): Records | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { steps, chased, bestStreak } = value as Record<string, unknown>;
  return { steps: toCount(steps), chased: toCount(chased), bestStreak: toCount(bestStreak) };
}

function toCount(value: unknown): number {
  return Number.isSafeInteger(value) ? Math.max(0, Number(value)) : 0;
}
