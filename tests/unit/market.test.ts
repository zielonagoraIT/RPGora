import { describe, expect, it } from 'vitest';
import {
  advanceMarket,
  aim,
  FLOCK,
  nearestPigeon,
  openMarket,
  throwAt,
  type Market,
} from '../../src/core/market';

const yard = { left: 0, right: 10, top: 0, bottom: 10 };
const half = (): number => 0.5;
const start = (): Market => openMarket({ x: 5, y: 12 }, yard, half);

/** Lets time pass in steps like those of a browser. */
function wait(market: Market, time: number, chance = half): Market {
  let now = market;
  for (let passed = 0; passed < time; passed += 16) now = advanceMarket(now, 16, chance);
  return now;
}

const throwAtNearest = (market: Market): Market => {
  const pigeon = nearestPigeon(market);
  if (!pigeon) throw new Error('No pigeon to throw at');
  return throwAt(market, pigeon);
};

describe('the market square on the home page', () => {
  it('begins with pigeons all over the yard', () => {
    const { pigeons } = start();
    expect(pigeons).toHaveLength(FLOCK);
    expect(pigeons.map(({ x }) => x)).toEqual([1, 3, 5, 7, 9]);
  });

  it('lets pigeons walk, but never out of the yard', () => {
    let seed = 1;
    const chance = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const before = openMarket({ x: 5, y: 12 }, yard, chance);
    const after = wait(before, 60_000, chance);
    expect(after.pigeons).not.toEqual(before.pigeons);
    for (const { x, y } of after.pigeons) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(10);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(10);
    }
  });

  it('counts a pigeon hit by a bubble, which then flies away for good', () => {
    const hit = wait(throwAtNearest(start()), 1000);
    expect(hit.chased).toBe(1);
    expect(hit.bubbles).toEqual([]);
    expect(hit.pigeons.filter(({ leaving }) => leaving)).toHaveLength(1);
    expect(wait(hit, 4000).pigeons).toHaveLength(FLOCK - 1);
  });

  it('brings a new pigeon after a while', () => {
    const later = wait(throwAtNearest(start()), 12_000);
    expect(later.pigeons).toHaveLength(FLOCK);
    expect(new Set(later.pigeons.map(({ id }) => id)).size).toBe(FLOCK);
  });

  it('forgets a bubble that hit nobody', () => {
    const missed = wait(throwAt(start(), { x: 5, y: 40 }), 3000);
    expect(missed.bubbles).toEqual([]);
    expect(missed.chased).toBe(0);
  });

  it('throws nothing at the feet of the hero', () => {
    expect(throwAt(start(), { x: 5, y: 12 }).bubbles).toEqual([]);
  });

  it('helps a finger that points close to a pigeon', () => {
    const market = start();
    expect(aim(market, { x: 1.8, y: 5.8 })).toBe(market.pigeons[0]);
    expect(aim(market, { x: 1, y: 9 })).toEqual({ x: 1, y: 9 });
  });
});
