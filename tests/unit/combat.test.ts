import { describe, expect, it } from 'vitest';
import type { CityMap, Position } from '../../src/core/city-map';
import {
  advanceFight,
  createFight,
  hasClearWay,
  HERO_STRENGTH,
  isFighting,
  opponentKinds,
  opponentPosition,
  restartFight,
  throwBubble,
  type Fight,
  type FightEvent,
} from '../../src/core/combat';
import { drawMap, openMap } from './open-map';

const field = openMap(40, 20);

/** Plays in frames of 16 ms, throwing whenever possible when asked to. */
function play(
  fight: Fight,
  hero: Position,
  time: number,
  { map = field, throwing = false }: { map?: CityMap; throwing?: boolean } = {},
): { fight: Fight; events: FightEvent[] } {
  const events: FightEvent[] = [];
  let current = fight;
  for (let passed = 0; passed < time; passed += 16) {
    if (throwing) current = throwBubble(current, map, { ...hero, facing: 'left' });
    const result = advanceFight(current, map, hero, 16);
    current = result.fight;
    events.push(...result.events);
  }
  return { fight: current, events };
}

const only = (fight: Fight) => {
  const [opponent] = fight.opponents;
  if (!opponent) throw new Error('Nobody is left');
  return opponent;
};

describe('opponents', () => {
  it('leave a distant hero alone', () => {
    const { fight, events } = play(
      createFight([{ kind: 'pigeon', x: 5, y: 5 }]),
      { x: 15, y: 5 },
      5000,
    );
    expect(events).toEqual([]);
    expect(isFighting(fight)).toBe(false);
    expect(opponentPosition(only(fight))).toEqual({ x: 5, y: 5 });
  });

  it('come up to a hero they see and bump into them', () => {
    const { fight, events } = play(
      createFight([{ kind: 'pigeon', x: 5, y: 5 }]),
      { x: 10, y: 5 },
      1500,
    );
    expect(isFighting(fight)).toBe(true);
    expect(events).toEqual([{ type: 'hero-bumped' }]);
    expect(fight.heroStrength).toBe(HERO_STRENGTH - 1);
  });

  it('do not see through walls', () => {
    const map = drawMap(['.....', '..#..', '.....']);
    expect(hasClearWay(map, { x: 0, y: 1 }, { x: 4, y: 1 })).toBe(false);
    expect(hasClearWay(map, { x: 0, y: 0 }, { x: 4, y: 0 })).toBe(true);
    const { events } = play(createFight([{ kind: 'pigeon', x: 0, y: 1 }]), { x: 4, y: 1 }, 5000, {
      map,
    });
    expect(events).toEqual([]);
  });

  it('go home when the hero walks away', () => {
    const begun = play(createFight([{ kind: 'pigeon', x: 5, y: 5 }]), { x: 10, y: 5 }, 1000).fight;
    expect(opponentPosition(only(begun)).x).toBeGreaterThan(7);
    const left = play(begun, { x: 25, y: 5 }, 3000).fight;
    expect(opponentPosition(only(left))).toEqual({ x: 5, y: 5 });
  });

  it('are at home at once when nobody can see it', () => {
    const begun = play(createFight([{ kind: 'pigeon', x: 5, y: 5 }]), { x: 10, y: 5 }, 1000).fight;
    const far = advanceFight(begun, field, { x: 39, y: 5 }, 16).fight;
    expect(opponentPosition(only(far))).toEqual({ x: 5, y: 5 });
  });

  it('never share a tile', () => {
    const pair = createFight([
      { kind: 'pigeon', x: 5, y: 5 },
      { kind: 'pigeon', x: 4, y: 5 },
    ]);
    const { fight } = play(pair, { x: 9, y: 5 }, 2000);
    const tiles = fight.opponents.map(
      ({ walker }) => `${String(walker.place.x)},${String(walker.place.y)}`,
    );
    expect(new Set(tiles).size).toBe(2);
  });
});

describe('bubbles', () => {
  it.each(['pigeon', 'spam'] as const)('make a %s give up after enough hits', (kind) => {
    const { fight, events } = play(createFight([{ kind, x: 5, y: 5 }]), { x: 10, y: 5 }, 2500, {
      throwing: true,
    });
    expect(events.filter(({ type }) => type === 'opponent-hit')).toHaveLength(
      opponentKinds[kind].strength - 1,
    );
    expect(events.at(-1)?.type).toBe('opponent-gave-up');
    expect(fight.opponents).toEqual([]);
    expect(fight.heroStrength).toBe(HERO_STRENGTH);
  });

  it('need a moment between throws', () => {
    const hero = { x: 10, y: 5, facing: 'up' } as const;
    const once = throwBubble(createFight([]), field, hero);
    expect(throwBubble(once, field, hero)).toBe(once);
  });

  it('fly straight ahead when nobody is near', () => {
    const { shots } = throwBubble(createFight([]), field, { x: 10, y: 5, facing: 'up' });
    expect(shots).toMatchObject([{ dx: 0, dy: -1 }]);
  });

  it('pop on walls and after a few tiles', () => {
    const hero = { x: 0, y: 0, facing: 'right' } as const;
    const map = drawMap(['..#.....']);
    const thrown = throwBubble(createFight([]), map, hero);
    expect(advanceFight(thrown, map, hero, 400).fight.shots).toEqual([]);
    const open = throwBubble(createFight([]), field, hero);
    expect(advanceFight(open, field, hero, 400).fight.shots).toHaveLength(1);
    expect(advanceFight(open, field, hero, 700).fight.shots).toEqual([]);
  });

  it('do not jump over anyone in one long frame', () => {
    const hero = { x: 10, y: 5, facing: 'left' } as const;
    const thrown = throwBubble(createFight([{ kind: 'pigeon', x: 7, y: 5 }]), field, hero);
    const { events } = advanceFight(thrown, field, hero, 500);
    expect(events).toContainEqual({ type: 'opponent-hit', id: 0 });
  });
});

describe('the hero', () => {
  it('gets tired after enough bumps, with a pause between them', () => {
    const { fight, events } = play(
      createFight([{ kind: 'pigeon', x: 5, y: 5 }]),
      { x: 6, y: 5 },
      20_000,
    );
    expect(events).toHaveLength(HERO_STRENGTH);
    expect(events.at(-1)).toEqual({ type: 'hero-tired' });
    expect(fight.heroStrength).toBe(0);
  });

  it('starts again rested, without those who gave up', () => {
    const posts = [
      { kind: 'pigeon', x: 5, y: 5 },
      { kind: 'spam', x: 30, y: 5 },
    ] as const;
    const won = play(createFight(posts), { x: 9, y: 5 }, 2500, { throwing: true }).fight;
    const again = restartFight(play(won, { x: 29, y: 5 }, 20_000).fight);
    expect(again.heroStrength).toBe(HERO_STRENGTH);
    expect(again.opponents.map(({ kind }) => kind)).toEqual(['spam']);
    expect(isFighting(again)).toBe(false);
  });

  it('recovers when it is calm', () => {
    const tired = { ...createFight([]), heroStrength: 3 };
    expect(play(tired, { x: 5, y: 5 }, 3000).fight.heroStrength).toBe(4);
    expect(play(tired, { x: 5, y: 5 }, 20_000).fight.heroStrength).toBe(HERO_STRENGTH);
  });
});

describe('the impostor', () => {
  const boss = createFight([{ kind: 'impostor', x: 5, y: 5 }]);

  it('keeps a distance and throws letters', () => {
    const { fight, events } = play(boss, { x: 12, y: 5 }, 4000);
    expect(opponentPosition(only(fight)).x).toBe(9);
    expect(events).toContainEqual({ type: 'hero-bumped' });
  });

  it('misses a hero who steps aside', () => {
    let fight = boss;
    while (fight.shots.length === 0) fight = advanceFight(fight, field, { x: 12, y: 5 }, 16).fight;
    const { events } = play(fight, { x: 12, y: 8 }, 1500);
    expect(events).toEqual([]);
  });
});
