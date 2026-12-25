import { describe, expect, it } from 'vitest';
import { cellarsWithSecrets, chestKey } from '../../src/content/underground';
import { story } from '../../src/content/story';
import { chests, figures } from '../../src/content/finds';
import { plainStats } from '../../src/core/stats';
import { howToGet, itemTexts, ownedItems, pocketCount } from '../../src/content/items';
import { postcards } from '../../src/content/postcards';
import { plainPowers } from '../../src/core/combat';
import {
  gearInUse,
  MORE_POCKETS,
  parseGear,
  POCKETS,
  swapToy,
  toggleAmulet,
  toggleHat,
  toggleTrinket,
  type Gear,
  type ItemId,
} from '../../src/core/gear';
import { defaultLook } from '../../src/core/hero';
import { powersOf } from '../../src/core/powers';

const hero = { name: 'Łucja', look: defaultLook };
const all = Object.keys(itemTexts) as ItemId[];
const steps = story.map(({ id }) => id);
const cards = postcards.map(({ id }) => id);
const quest = (done: string[]) => ({ done, visited: [] });

describe('owned things', () => {
  it('begin with the three toys every hero has always had', () => {
    expect(ownedItems({ hero })).toEqual(['bubbles', 'boomerang', 'darts']);
  });

  it('can all be won in the city of today, also by those who did it long ago', () => {
    const owned = ownedItems({
      hero,
      quest: quest(steps),
      postcards: cards,
      figures: figures.map(({ id }) => id),
      chests: chests.map(({ id }) => id),
      underground: cellarsWithSecrets.map(({ id }) => chestKey(id)),
    });
    expect([...owned].sort()).toEqual([...all].sort());
  });

  it('come from the step or the number of postcards they need', () => {
    expect(ownedItems({ hero, quest: quest(['meet', 'witnesses']) })).toContain('disc');
    expect(ownedItems({ hero, postcards: cards.slice(0, 2) })).not.toContain('helmet');
    expect(ownedItems({ hero, postcards: cards.slice(0, 3) })).toContain('helmet');
    expect(ownedItems({ hero, postcards: ['a', 'b', 'c'] })).not.toContain('compass');
  });

  it('come from chests and from the whole set of figures', () => {
    expect(ownedItems({ hero, chests: ['chest-west'] })).toContain('cat-eye');
    expect(ownedItems({ hero, chests: ['chest-market'] })).toHaveLength(3);
    const set = figures.map(({ id }) => id);
    expect(ownedItems({ hero, figures: set.slice(1) })).not.toContain('amber');
    expect(ownedItems({ hero, figures: set })).toContain('amber');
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
    const edited: Gear = { pockets: ['bubbles', 'darts', 'disc', 'giant'] };
    expect(gearInUse(edited, all).pockets).toHaveLength(POCKETS);
  });

  it('has a fourth pocket after four figures', () => {
    const set = figures.map(({ id }) => id);
    expect(pocketCount({ hero, figures: ['a', 'b', 'c', 'd'] })).toBe(POCKETS);
    expect(pocketCount({ hero, figures: set.slice(0, 3) })).toBe(POCKETS);
    expect(pocketCount({ hero, figures: set.slice(0, 4) })).toBe(MORE_POCKETS);
    expect(gearInUse(undefined, all, MORE_POCKETS).pockets).toHaveLength(MORE_POCKETS);
    expect(gearInUse(undefined, start, MORE_POCKETS).pockets).toHaveLength(3);
  });

  it('hangs an amulet, takes it off and keeps it in the save', () => {
    const gear = toggleAmulet({ pockets: ['darts'], hat: 'helmet' }, 'feather');
    expect(gear).toEqual({ pockets: ['darts'], hat: 'helmet', amulet: 'feather' });
    expect(parseGear(gear)).toEqual(gear);
    expect(gearInUse(gear, all).amulet).toBe('feather');
    expect(gearInUse(gear, start).amulet).toBeUndefined();
    expect(toggleAmulet(gear, 'feather')).toEqual({ pockets: ['darts'], hat: 'helmet' });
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
      life: 140,
      extraHit: { spam: 20 },
    });
  });

  it('come from amulets, together with the rest', () => {
    expect(powersOf([], { amulet: 'cat-eye', hat: 'postman-cap' }).hiddenFrom).toEqual([
      'spam',
      'rat',
    ]);
    expect(powersOf(['net-safety'], { amulet: 'feather' }).extraHit).toEqual({
      spam: 20,
      pigeon: 20,
    });
    const wreath = powersOf([], { hat: 'vine-wreath' }).restPerPoint;
    expect(powersOf([], { hat: 'vine-wreath', amulet: 'amber' }).restPerPoint).toBeLessThan(wreath);
  });

  it('grow with upgraded skills', () => {
    const learned = ['net-safety', 'first-aid'] as const;
    const plain = powersOf(learned);
    const better = powersOf(learned, {}, plainStats, learned);
    expect(better.extraHit.spam).toBeGreaterThan(plain.extraHit.spam ?? 0);
    expect([plain.healing, better.healing]).toEqual([1, 1.5]);
  });

  it('come from every hat and from the reflector', () => {
    expect(powersOf([], { hat: 'postman-cap' }).hiddenFrom).toEqual(['spam']);
    expect(powersOf([], { hat: 'vine-wreath' }).restPerPoint).toBeLessThan(
      plainPowers.restPerPoint,
    );
    expect(powersOf([], { trinket: 'reflector' }).safeTime).toBeGreaterThan(plainPowers.safeTime);
  });

  it('come from the things won with pigeons and with the fountain', () => {
    expect(powersOf([], { trinket: 'whistle' }).hiddenFrom).toEqual(['pigeon']);
    expect(powersOf([], { amulet: 'wooden-bat' }).hiddenFrom).toEqual(['bat', 'ghost']);
    expect(powersOf([], { trinket: 'thermos' }).restPerPoint).toBeLessThan(
      plainPowers.restPerPoint,
    );
    expect(powersOf([], { amulet: 'padlock' }).safeTime).toBeGreaterThan(plainPowers.safeTime);
    expect(powersOf([], { amulet: 'horseshoe' }).haste).toBeGreaterThan(0);
    expect(powersOf([], { amulet: 'cork' }).life).toBe(plainPowers.life + 20);
  });
});
