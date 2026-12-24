import { describe, expect, it } from 'vitest';
import { clockQuest } from '../../src/content/clock-quest';
import { howToGet, itemTexts, ownedItems } from '../../src/content/items';
import { postcards } from '../../src/content/postcards';
import { plainPowers } from '../../src/core/combat';
import {
  gearInUse,
  POCKETS,
  swapToy,
  toggleHat,
  toggleTrinket,
  type Gear,
  type ItemId,
} from '../../src/core/gear';
import { defaultLook } from '../../src/core/hero';
import { powersOf } from '../../src/core/powers';

const hero = { name: 'Łucja', look: defaultLook };
const all = Object.keys(itemTexts) as ItemId[];
const steps = clockQuest.map(({ id }) => id);
const cards = postcards.map(({ id }) => id);
const quest = (done: string[]) => ({ done, visited: [] });

describe('owned things', () => {
  it('begin with the three toys every hero has always had', () => {
    expect(ownedItems({ hero })).toEqual(['bubbles', 'boomerang', 'darts']);
  });

  it('can all be won in the city of today, also by those who did it long ago', () => {
    const owned = ownedItems({ hero, quest: quest(steps), postcards: cards });
    expect([...owned].sort()).toEqual([...all].sort());
  });

  it('come from the step or the number of postcards they need', () => {
    expect(ownedItems({ hero, quest: quest(['meet', 'witnesses']) })).toContain('disc');
    expect(ownedItems({ hero, postcards: cards.slice(0, 2) })).not.toContain('helmet');
    expect(ownedItems({ hero, postcards: cards.slice(0, 3) })).toContain('helmet');
    expect(ownedItems({ hero, postcards: ['a', 'b', 'c'] })).not.toContain('compass');
  });

  it('say how to get them unless the hero starts with them', () => {
    const silent = all.filter((id) => !howToGet(id));
    expect(silent.sort()).toEqual(['boomerang', 'bubbles', 'darts']);
  });
});

describe('gear in use', () => {
  const start = ownedItems({ hero });

  it('is the three first toys until the player changes it', () => {
    expect(gearInUse(undefined, start)).toEqual({ pockets: ['bubbles', 'boomerang', 'darts'] });
  });

  it('leaves out what the hero does not own and fills the pocket', () => {
    const edited: Gear = { pockets: ['giant', 'darts'], hat: 'helmet', trinket: 'compass' };
    expect(gearInUse(edited, start)).toEqual({ pockets: ['darts', 'bubbles', 'boomerang'] });
    expect(gearInUse(edited, all)).toEqual({ ...edited, pockets: ['giant', 'darts', 'bubbles'] });
  });

  it('never has more toys than pockets', () => {
    expect(gearInUse({ pockets: ['bubbles', 'darts', 'disc', 'giant'] }, all).pockets).toHaveLength(
      POCKETS,
    );
  });

  it('swaps a toy in its place', () => {
    const gear = gearInUse(undefined, all);
    expect(swapToy(gear, 'boomerang', 'disc').pockets).toEqual(['bubbles', 'disc', 'darts']);
    expect(swapToy(gear, 'boomerang', 'darts')).toBe(gear);
  });

  it('puts hats and trinkets on and off without touching the rest', () => {
    const dressed = toggleTrinket(toggleHat({ pockets: ['darts'] }, 'helmet'), 'compass');
    expect(dressed).toEqual({ pockets: ['darts'], hat: 'helmet', trinket: 'compass' });
    expect(toggleHat(dressed, 'vine-wreath').hat).toBe('vine-wreath');
    expect(toggleHat(dressed, 'helmet')).toEqual({ pockets: ['darts'], trinket: 'compass' });
    expect(toggleTrinket(dressed, 'compass')).toEqual({ pockets: ['darts'], hat: 'helmet' });
  });
});

describe('powers', () => {
  it('stay plain without skills and gear for fights', () => {
    expect(powersOf(['logic', 'history'], { trinket: 'compass' })).toEqual(plainPowers);
  });

  it('add up', () => {
    expect(powersOf(['first-aid', 'net-safety'], { hat: 'helmet' })).toMatchObject({
      strength: 7,
      strongAgainst: ['spam'],
    });
  });

  it('come from every hat and from the reflector', () => {
    expect(powersOf([], { hat: 'postman-cap' }).hiddenFrom).toEqual(['spam']);
    expect(powersOf([], { hat: 'vine-wreath' }).restPerPoint).toBeLessThan(
      plainPowers.restPerPoint,
    );
    expect(powersOf([], { trinket: 'reflector' }).safeTime).toBeGreaterThan(plainPowers.safeTime);
  });
});
