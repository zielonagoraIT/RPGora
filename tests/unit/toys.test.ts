import { describe, expect, it } from 'vitest';
import type { Position, WalkMap } from '../../src/core/city-map';
import {
  advanceFight,
  chooseToy,
  createFight,
  restartFight,
  throwToy,
  type Fight,
  type FightEvent,
  type OpponentPost,
} from '../../src/core/combat';
import { TOY_IDS, toys, type ToyId } from '../../src/core/toys';
import { drawMap, openMap } from './open-map';

const field = openMap(40, 20);
const hero = { x: 10, y: 5, facing: 'right' } as const;

function play(
  start: Fight,
  time: number,
  {
    throwing = false,
    map = field,
    at = hero,
  }: {
    throwing?: boolean;
    map?: WalkMap;
    at?: Position;
  } = {},
): { fight: Fight; events: FightEvent[]; throws: number } {
  const events: FightEvent[] = [];
  let [fight, throws] = [start, 0];
  for (let passed = 0; passed < time; passed += 16) {
    if (throwing) {
      const next = throwToy(fight, map, { ...at, facing: 'right' });
      if (next !== fight) throws += 1;
      fight = next;
    }
    const result = advanceFight(fight, map, at, 16);
    fight = result.fight;
    events.push(...result.events);
  }
  return { fight, events, throws };
}

const against = (toy: ToyId, ...posts: OpponentPost[]): Fight => createFight(posts, toy);

describe('every toy', () => {
  it.each(TOY_IDS)('%s makes a message give up before the hero is tired', (toy) => {
    const { events } = play(against(toy, { kind: 'spam', x: 16, y: 5 }), 6000, { throwing: true });
    expect(events.map(({ type }) => type)).toContain('opponent-gave-up');
    expect(events.filter(({ type }) => type === 'hero-bumped').length).toBeLessThan(3);
  });

  it('stays in the hand after a lost fight', () => {
    expect(restartFight(against('darts')).toy).toBe('darts');
  });
});

describe('the boomerang', () => {
  it('comes back, and only then can be thrown again', () => {
    const thrown = throwToy(against('boomerang'), field, hero);
    const away = play(thrown, 600).fight;
    expect(away.shots).toMatchObject([{ kind: 'boomerang', returning: true }]);
    expect(throwToy(away, field, hero)).toBe(away);
    const caught = play(away, 1000).fight;
    expect(caught.shots).toEqual([]);
    expect(throwToy(caught, field, hero).shots).toHaveLength(1);
  });

  it('finds a hero who has moved', () => {
    const thrown = throwToy(against('boomerang'), field, hero);
    expect(play(thrown, 3000, { at: { x: 12, y: 12 } }).fight.shots).toEqual([]);
  });

  it('turns back at a wall', () => {
    const map = drawMap(['.....#....']);
    const at = { x: 1, y: 0, facing: 'right' } as const;
    const thrown = throwToy(against('boomerang'), map, at);
    const { shots } = play(thrown, 400, { map, at }).fight;
    expect(shots).toMatchObject([{ returning: true }]);
  });

  it('hits everyone in line on the way there and back, and makes them dizzy', () => {
    const line = against('boomerang', { kind: 'spam', x: 13, y: 5 }, { kind: 'spam', x: 14, y: 5 });
    const { fight, events } = play(throwToy(line, field, hero), 250);
    expect(events).toEqual([
      { type: 'opponent-hit', id: 0 },
      { type: 'opponent-hit', id: 1 },
    ]);
    expect(fight.opponents.every(({ rest }) => rest > 0)).toBe(true);
    expect(play(fight, 900).events.filter(({ type }) => type === 'opponent-hit')).toHaveLength(2);
  });
});

describe('the dart launcher', () => {
  it('needs loading after four darts', () => {
    const { size, time } = toys.darts.load;
    const quick = play(against('darts'), toys.darts.pause * size + 200, { throwing: true });
    expect(quick.throws).toBe(size);
    expect(play(quick.fight, time, { throwing: true }).throws).toBeGreaterThan(0);
  });

  it('is not loaded faster by changing toys', () => {
    const { fight } = play(against('darts'), 800, { throwing: true });
    const changed = chooseToy(chooseToy(fight, 'bubbles'), 'darts');
    expect(throwToy(changed, field, hero)).toBe(changed);
    expect(throwToy(chooseToy(fight, 'bubbles'), field, hero).shots.length).toBeGreaterThan(0);
  });

  it('reaches an opponent who has not noticed the hero', () => {
    const { events } = play(against('darts', { kind: 'pigeon', x: 18, y: 5 }), 1000, {
      throwing: true,
    });
    expect(events.at(-1)?.type).toBe('opponent-gave-up');
  });
});

describe('the water balloon', () => {
  it('splashes everyone close to the one it hits, and nobody further away', () => {
    const crowd = against(
      'balloon',
      { kind: 'spam', x: 13, y: 5 },
      { kind: 'spam', x: 14, y: 6 },
      { kind: 'spam', x: 19, y: 5 },
    );
    const { events, fight } = play(throwToy(crowd, field, hero), 500);
    expect(events).toEqual([
      { type: 'opponent-hit', id: 0 },
      { type: 'opponent-hit', id: 1 },
    ]);
    expect(fight.shots).toEqual([]);
  });
});

describe('the flying disc', () => {
  it('flies through everyone in line and hits each of them once', () => {
    const line = against('disc', { kind: 'spam', x: 13, y: 5 }, { kind: 'spam', x: 15, y: 5 });
    const { events, fight } = play(throwToy(line, field, hero), 450);
    expect(events).toEqual([
      { type: 'opponent-hit', id: 0 },
      { type: 'opponent-hit', id: 1 },
    ]);
    expect(fight.opponents.map(({ strength }) => strength)).toEqual([1, 1]);
  });
});

describe('the giant bubble', () => {
  it('makes a message give up at one hit', () => {
    const { events } = play(
      throwToy(against('giant', { kind: 'spam', x: 13, y: 5 }), field, hero),
      700,
    );
    expect(events.map(({ type }) => type)).toEqual(['opponent-gave-up']);
  });
});
