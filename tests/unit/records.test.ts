import { describe, expect, it } from 'vitest';
import { createOpponent, type FightEvent } from '../../src/core/combat';
import { countFight, countStep, noRecords, type Score } from '../../src/core/records';

const here = { x: 3, y: 4 };
const gaveUp: FightEvent = {
  type: 'opponent-gave-up',
  opponent: createOpponent(0, { kind: 'rat', ...here }),
};
const bumped: FightEvent = { type: 'hero-bumped' };

describe('the way walked', () => {
  it('grows by a metre with a step to the next tile', () => {
    expect(countStep(noRecords, here, { x: 3, y: 5 }).steps).toBe(1);
  });

  it('does not grow at the start, in place or on a shortcut', () => {
    expect(countStep(noRecords, undefined, here)).toBe(noRecords);
    expect(countStep(noRecords, here, here)).toBe(noRecords);
    expect(countStep(noRecords, here, { x: 90, y: 4 })).toBe(noRecords);
  });
});

describe('the best streak', () => {
  const after = (...events: FightEvent[]): Score =>
    events.reduce(countFight, { records: noRecords, streak: 0 });

  it('counts opponents who gave up without a bump between them', () => {
    expect(after(gaveUp, gaveUp, bumped, gaveUp)).toEqual({
      streak: 1,
      records: { steps: 0, chased: 3, bestStreak: 2 },
    });
  });

  it('ends when strength runs out, and other events change nothing', () => {
    expect(after(gaveUp, { type: 'hero-tired' }).streak).toBe(0);
    expect(after(gaveUp, { type: 'opponent-hit', id: 1 })).toEqual(after(gaveUp));
  });
});
