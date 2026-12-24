import { describe, expect, it } from 'vitest';
import { cityOpponents } from '../../src/content/combat';
import { cityFood } from '../../src/content/food';
import { exactDistance } from '../../src/core/city-map';
import { districts } from '../../src/content/districts';
import { reachable, tileKey } from './reachable';

const tiles = reachable();

describe('opponents in the city', () => {
  it('stand where the hero can get', () => {
    for (const post of cityOpponents) expect(tiles, tileKey(post)).toContain(tileKey(post));
  });

  it('stay away from the place where the hero rests', () => {
    for (const post of cityOpponents) {
      for (const { start } of districts) expect(exactDistance(post, start)).toBeGreaterThan(12);
    }
  });
});

describe('food in the city', () => {
  it('lies where the hero can get, one piece on a tile', () => {
    for (const post of cityFood) expect(tiles, tileKey(post)).toContain(tileKey(post));
    expect(new Set(cityFood.map(tileKey)).size).toBe(cityFood.length);
  });

  it('offers grapes near every rat, but not where it would see the hero', () => {
    for (const rat of cityOpponents.filter(({ kind }) => kind === 'rat')) {
      const ways = cityFood
        .filter(({ kind }) => kind === 'grapes')
        .map((grapes) => exactDistance(grapes, rat));
      expect(Math.min(...ways), tileKey(rat)).toBeGreaterThan(7);
      expect(Math.min(...ways), tileKey(rat)).toBeLessThan(16);
    }
  });
});
