import { describe, expect, it } from 'vitest';
import { defaultLook } from '../../src/core/hero';
import { parseSave, SAVE_VERSION, serialiseSave, type SaveGame } from '../../src/core/save';

const save: SaveGame = {
  hero: { name: 'Łucja', look: { ...defaultLook, hairStyle: 'long' } },
  place: { x: -12, y: 40, facing: 'left' },
  quest: { level: 'hard', done: ['meet'], visited: ['zofia'] },
  postcards: ['theatre'],
};

/** The saved form of `save` with some fields changed. */
function altered(changes: Record<string, unknown>): string {
  return JSON.stringify({ ...(JSON.parse(serialiseSave(save)) as object), ...changes });
}

describe('saving and reading back', () => {
  it('returns the same game', () => {
    expect(parseSave(serialiseSave(save))).toEqual({ ok: true, save });
  });

  it('keeps upgrades and beaten opponents, and drops what cannot be read', () => {
    const later: SaveGame = { ...save, upgrades: ['history'], beaten: ['pigeon', 'rat'] };
    expect(parseSave(serialiseSave(later))).toEqual({ ok: true, save: later });
    expect(parseSave(altered({ upgrades: ['flying', 'logic'], beaten: 'all' }))).toEqual({
      ok: true,
      save: { ...save, upgrades: ['logic'] },
    });
  });

  it('works before the hero has entered the city', () => {
    const fresh: SaveGame = { hero: save.hero };
    expect(parseSave(serialiseSave(fresh))).toEqual({ ok: true, save: fresh });
  });

  it('still reads a version 1 save written by the first release', () => {
    const text =
      '{"game":"rpgora","version":1,' +
      '"hero":{"name":"Ala","look":{"skin":"honey","hairStyle":"bob","hairColour":"black","top":"red","trousers":"sand"}},' +
      '"place":{"x":3,"y":-7,"facing":"up"}}';
    expect(parseSave(text)).toEqual({
      ok: true,
      save: {
        hero: {
          name: 'Ala',
          look: {
            skin: 'honey',
            hairStyle: 'bob',
            hairColour: 'black',
            top: 'red',
            trousers: 'sand',
          },
        },
        place: { x: 3, y: -7, facing: 'up' },
      },
    });
  });
});

describe('parseSave with damaged or foreign text', () => {
  it.each([
    ['nothing', ''],
    ['broken JSON', '{"game":"rpgora"'],
    ['JSON that is not an object', '[1, 2]'],
    ['null', 'null'],
    ['a file from another program', '{"game":"chess","version":1}'],
    ['a save without a version', altered({ version: undefined })],
    ['a save without a hero', altered({ hero: null })],
    ['a hero without a name', altered({ hero: { look: defaultLook } })],
    ['a name with markup', altered({ hero: { name: '<img src=x>', look: defaultLook } })],
  ])('refuses %s', (_, text) => {
    expect(parseSave(text)).toEqual({ ok: false, problem: 'not-a-save' });
  });

  it('says when the save comes from a newer game', () => {
    expect(parseSave(altered({ version: SAVE_VERSION + 1 }))).toEqual({
      ok: false,
      problem: 'newer-version',
    });
  });

  it('keeps the hero when the look is damaged', () => {
    expect(parseSave(altered({ hero: { name: 'Łucja', look: 'none' } }))).toMatchObject({
      ok: true,
      save: { hero: { name: 'Łucja', look: defaultLook } },
    });
  });

  it('remembers the toy, and forgets one it does not know', () => {
    expect(parseSave(altered({ toy: 'boomerang' }))).toMatchObject({ save: { toy: 'boomerang' } });
    expect(parseSave(altered({ toy: 'cannon' }))).toEqual({ ok: true, save });
  });

  it('remembers the skills, and drops those it does not know', () => {
    expect(parseSave(altered({ skills: ['logic', 'flying', 'logic', 7] }))).toMatchObject({
      save: { skills: ['logic'] },
    });
    expect(parseSave(altered({ skills: 'all' }))).toEqual({ ok: true, save });
  });

  it('remembers the gear, and drops things it does not know', () => {
    const gear = { pockets: ['disc', 'bubbles', 'darts'], hat: 'helmet', trinket: 'compass' };
    expect(parseSave(altered({ gear }))).toMatchObject({ save: { gear } });
    const strange = { pockets: ['cannon', 'disc', 'disc'], hat: 'crown', trinket: 3 };
    expect(parseSave(altered({ gear: strange }))).toMatchObject({ save: { gear: {} } });
    const parsed = parseSave(altered({ gear: strange }));
    expect(parsed.ok && parsed.save.gear).toEqual({ pockets: ['disc'] });
    expect(parseSave(altered({ gear: { pockets: 'all' } }))).toMatchObject({
      save: { gear: { pockets: [] } },
    });
    expect(parseSave(altered({ gear: 7 }))).toEqual({ ok: true, save });
  });

  it('finds a chess player again after a change of name', () => {
    const chess = { solved: [], won: ['kuba'], games: { kuba: ['e2e4'] } };
    expect(parseSave(altered({ chess }))).toMatchObject({
      save: { chess: { won: ['tymek'], games: { tymek: ['e2e4'] } } },
    });
  });

  it('remembers chess, and drops what it cannot read', () => {
    const chess = { solved: ['rook'], won: ['tymek'], games: { irena: ['e2e4', 'e7e5'] } };
    expect(parseSave(altered({ chess }))).toMatchObject({ save: { chess } });
    const strange = { solved: 'all', won: [7], games: { irena: 'e2e4', tymek: [1, 'd2d4'] } };
    const parsed = parseSave(altered({ chess: strange }));
    expect(parsed.ok && parsed.save.chess).toEqual({
      solved: [],
      won: [],
      games: { tymek: ['d2d4'] },
    });
    expect(parseSave(altered({ chess: { games: null } }))).toMatchObject({
      save: { chess: { games: {} } },
    });
    expect(parseSave(altered({ chess: 7 }))).toEqual({ ok: true, save });
  });

  it('remembers how the points are shared out, and mends damaged statistics', () => {
    const stats = { strength: 3, endurance: 1, energy: 2, intelligence: 1 };
    expect(parseSave(altered({ stats }))).toMatchObject({ save: { stats } });
    const strange = { strength: 99, endurance: -4, energy: 2.5, luck: 5 };
    expect(parseSave(altered({ stats: strange }))).toMatchObject({
      save: { stats: { strength: 5, endurance: 1, energy: 1, intelligence: 1 } },
    });
    expect(parseSave(altered({ stats: 'all' }))).toEqual({ ok: true, save });
  });

  it('remembers finds and records, and drops what it cannot read', () => {
    const finds = {
      figures: ['kite'],
      chests: ['chest-west'],
      helped: ['dog'],
      underground: ['levers:1', 'levers:c'],
      records: { steps: 1200, chased: 7, bestStreak: 3 },
    };
    expect(parseSave(altered(finds))).toMatchObject({ save: finds });
    const strange = {
      figures: 'all',
      chests: [7, 'chest-west'],
      helped: [null, 'dog'],
      underground: { levers: 1 },
      records: { steps: -4, chased: 'x' },
    };
    const parsed = parseSave(altered(strange));
    expect(parsed.ok && parsed.save).toEqual({
      ...save,
      chests: ['chest-west'],
      helped: ['dog'],
      records: { steps: 0, chased: 0, bestStreak: 0 },
    });
  });

  it.each([
    ['is not an object', 'rynek'],
    ['is between tiles', { x: 1.5, y: 2, facing: 'up' }],
    ['has text for a number', { x: 1, y: '2', facing: 'up' }],
    ['faces nowhere', { x: 1, y: 2, facing: 'north' }],
  ])('keeps the hero and drops a place that %s', (_, place) => {
    expect(parseSave(altered({ place }))).toEqual({
      ok: true,
      save: { hero: save.hero, quest: save.quest, postcards: save.postcards },
    });
  });
});
