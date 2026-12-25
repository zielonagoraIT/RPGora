import { describe, expect, it } from 'vitest';
import {
  lowerStat,
  plainStats,
  pointsLeft,
  puzzleHelpFrom,
  raiseStat,
  shareOutPoints,
  STAT_IDS,
  statsInUse,
  type Stats,
} from '../../src/core/stats';

const raised = (times: number, level: number): Stats =>
  Array.from({ length: times }).reduce<Stats>(
    (stats) => raiseStat(stats, 'strength', level),
    plainStats,
  );

describe('points for the statistics', () => {
  it('are three at the start and one more with every level', () => {
    expect(pointsLeft(plainStats, 1)).toBe(3);
    expect(pointsLeft(plainStats, 5)).toBe(7);
  });

  it('cannot all go into one thing at the start', () => {
    expect(raised(9, 1)).toEqual({ ...plainStats, strength: 3 });
    expect(pointsLeft(raised(9, 1), 1)).toBe(1);
  });

  it('are enough for the strength that ghosts need from level 2', () => {
    expect(raised(3, 2).strength).toBe(4);
    expect(raised(9, 9).strength).toBe(5);
  });

  it('come back when a statistic is lowered, and none goes below one', () => {
    expect(pointsLeft(lowerStat(raised(2, 1), 'strength'), 1)).toBe(2);
    expect(lowerStat(plainStats, 'energy')).toEqual(plainStats);
  });

  it('cannot be taken back below what the hero keeps', () => {
    const kept = raised(2, 5);
    const more = raiseStat(kept, 'strength', 5);
    expect(lowerStat(more, 'strength', kept)).toEqual(kept);
    expect(lowerStat(kept, 'strength', kept)).toEqual(kept);
    expect(lowerStat(kept, 'strength')).toEqual(raised(1, 5));
  });

  it('do not fill everything even at the highest level planned', () => {
    expect(pointsLeft(plainStats, 9)).toBeLessThan(STAT_IDS.length * 4);
  });
});

describe('sharing out for the player', () => {
  it('spends every point and keeps what the player has chosen', () => {
    expect(shareOutPoints(plainStats, 1)).toEqual({
      strength: 2,
      endurance: 2,
      energy: 2,
      intelligence: 1,
    });
    const chosen = shareOutPoints(raised(2, 2), 2);
    expect(chosen).toMatchObject({ strength: 3, endurance: 2, energy: 2 });
    expect(pointsLeft(chosen, 2)).toBe(0);
  });

  it('stops when everything is full', () => {
    const full = shareOutPoints(plainStats, 40);
    expect(STAT_IDS.map((id) => full[id])).toEqual([5, 5, 5, 5]);
  });
});

describe('statistics of a saved hero', () => {
  it('are plain in a save from before them', () => {
    expect(statsInUse(undefined, 5)).toEqual(plainStats);
  });

  it('never use more points than the level gives', () => {
    const edited = { strength: 5, endurance: 5, energy: 5, intelligence: 5 };
    expect(statsInUse(edited, 1)).toEqual({ ...plainStats, strength: 3, endurance: 2 });
    expect(statsInUse(raised(2, 1), 1)).toEqual(raised(2, 1));
  });
});

it('intelligence helps in puzzles from three points, and more at five', () => {
  const help = [1, 2, 3, 4, 5].map((intelligence) =>
    puzzleHelpFrom({ ...plainStats, intelligence }),
  );
  expect(help).toEqual([0, 0, 1, 1, 2]);
});
