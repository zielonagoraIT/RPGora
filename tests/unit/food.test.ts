import { describe, expect, it } from 'vitest';
import { foodMessage } from '../../src/content/food';
import {
  advanceFight,
  createFight,
  isFighting,
  layLure,
  opponentPosition,
  plainPowers,
  restartFight,
  throwToy,
  type Fight,
} from '../../src/core/combat';
import { exactDistance, type Position } from '../../src/core/city-map';
import { FOOD_KINDS, GRAPES_LIMIT, type FoodKind, type FoodResult } from '../../src/core/food';
import { foodArt } from '../../src/core/food-art';
import { fighterColours } from '../../src/core/fighter-art';
import { openMap } from './open-map';

const field = openMap(60, 20);
const here = { x: 20, y: 5 };
const away = { x: 50, y: 5 };

const table = (...kinds: FoodKind[]): Fight =>
  createFight(
    [],
    'bubbles',
    plainPowers,
    kinds.map((kind) => ({ kind, ...here })),
  );

function pass(fight: Fight, hero: Position, time: number) {
  const results: FoodResult[] = [];
  let current = fight;
  let bumps = 0;
  for (let passed = 0; passed < time; passed += 16) {
    const { fight: next, events } = advanceFight(current, field, hero, 16);
    current = next;
    for (const event of events) {
      if (event.type === 'food') results.push(event.result);
      if (event.type === 'hero-bumped') bumps += 1;
    }
  }
  return { fight: current, results, bumps };
}

describe('fruit and vegetables', () => {
  it.each(['apple', 'carrot'] as const)('%s gives life back at once', (kind) => {
    const { fight, results } = pass({ ...table(kind), heroLife: 40 }, here, 16);
    expect(fight.heroLife).toBe(80);
    expect(results).toEqual(['taken']);
  });

  it('give half as much again to a hero with better first aid, and sweets take no more', () => {
    const powers = { ...plainPowers, healing: 1.5 };
    const eats = (kind: FoodKind) =>
      pass({ ...table(kind), powers, heroLife: 40 }, here, 16).fight.heroLife;
    expect(eats('apple')).toBe(100);
    expect(eats('candy')).toBe(20);
  });

  it('never give more than a rested hero has', () => {
    const { fight } = pass({ ...table('apple'), heroLife: 80 }, here, 16);
    expect(fight.heroLife).toBe(plainPowers.life);
  });

  it('wait for a hero who is not hungry, and say so once for each visit', () => {
    const first = pass(table('apple'), here, 200);
    expect(first.results).toEqual(['not-needed']);
    const back = pass(pass(first.fight, away, 16).fight, here, 200);
    expect(back.results).toEqual(['not-needed']);
  });

  it('lie there again after a while, but only behind the back of the hero', () => {
    const eaten = pass({ ...table('apple'), heroLife: 20 }, here, 16).fight;
    const watched = pass(eaten, here, 60_000).fight;
    expect(watched.pantry.foods[0]?.backIn).toBeGreaterThan(0);
    expect(pass(watched, away, 32).fight.pantry.foods[0]?.backIn).toBe(0);
  });
});

describe('sweets', () => {
  it.each(['candy', 'doughnut'] as const)('%s gives energy and takes life', (kind) => {
    const { fight } = pass(table(kind), here, 16);
    expect(fight.heroLife).toBe(plainPowers.life - 20);
    expect(fight.pantry.energy).toBeGreaterThan(9000);
    expect(pass(fight, away, 10_100).fight.pantry.energy).toBe(0);
  });

  it('never take the last life points', () => {
    const { fight, results } = pass({ ...table('candy'), heroLife: 20 }, here, 100);
    expect(results).toEqual(['too-tired']);
    expect(fight).toMatchObject({ heroLife: 20, pantry: { energy: 0 } });
  });

  it('make throws follow sooner', () => {
    const waitAfterThrow = (fight: Fight): number => {
      const thrown = throwToy(fight, field, { ...away, facing: 'up' });
      return advanceFight(thrown, field, away, 100).fight.throwIn.bubbles;
    };
    const quick = pass(table('candy'), here, 16).fight;
    expect(waitAfterThrow(quick)).toBeLessThan(waitAfterThrow(table()));
  });
});

describe('grapes', () => {
  const pack = [
    { kind: 'rat', x: 14, y: 5 },
    { kind: 'rat', x: 14, y: 7 },
    { kind: 'pigeon', x: 26, y: 5 },
  ] as const;
  const withGrapes = (fight: Fight, grapes = 1): Fight => ({
    ...fight,
    pantry: { ...fight.pantry, grapes },
  });

  it('go to the bag until it is full', () => {
    const three = table('grapes', 'grapes', 'grapes', 'grapes');
    const { fight, results } = pass(three, here, 16);
    expect(fight.pantry.grapes).toBe(GRAPES_LIMIT);
    expect(results).toEqual(['taken', 'taken', 'taken', 'bag-full']);
  });

  it('keep rats away from the hero until they are eaten', () => {
    const rats = createFight(pack.slice(0, 2));
    expect(pass(rats, here, 3000).bumps).toBeGreaterThan(0);

    const lured = layLure(withGrapes(rats), { x: 15, y: 6 });
    const busy = pass(lured, here, 3000);
    expect(busy.bumps).toBe(0);
    expect(isFighting(busy.fight)).toBe(false);
    for (const rat of busy.fight.opponents) {
      expect(exactDistance(opponentPosition(rat), { x: 15, y: 6 })).toBeLessThan(2.5);
    }
    expect(pass(busy.fight, here, 6000).bumps).toBeGreaterThan(0);
  });

  it('mean nothing to a pigeon', () => {
    const lured = layLure(withGrapes(createFight(pack.slice(2))), here);
    expect(isFighting(pass(lured, here, 100).fight)).toBe(true);
  });

  it('are laid one bunch at a time, and only from the bag', () => {
    expect(layLure(table(), here).pantry.lure).toBeUndefined();
    const once = layLure(withGrapes(table(), 2), here);
    expect(layLure(once, away).pantry).toMatchObject({ grapes: 1, lure: here });
  });

  it('stay in the bag after a lost fight, while energy does not', () => {
    const quick = pass(withGrapes(table('candy'), 3), here, 16).fight;
    const again = restartFight(layLure(quick, here));
    expect(again.pantry).toMatchObject({ grapes: 2, energy: 0 });
    expect(again.pantry.lure).toBeUndefined();
    expect(again.pantry.foods).toHaveLength(1);
  });
});

describe('every kind of food', () => {
  it.each(FOOD_KINDS)('%s has a tidy drawing and a message', (kind) => {
    const drawing = foodArt[kind];
    for (const row of drawing) {
      expect(row).toHaveLength(drawing[0]?.length ?? 0);
      for (const sign of row) expect(sign === '.' || sign in fighterColours, sign).toBe(true);
    }
    expect(foodMessage({ type: 'food', kind, result: 'taken' })).not.toBe('');
  });
});
