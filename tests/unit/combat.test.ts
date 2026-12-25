import { describe, expect, it } from 'vitest';
import type { CityMap, Position } from '../../src/core/city-map';
import {
  addOpponents,
  advanceFight,
  changePowers,
  createFight,
  hasClearWay,
  plainPowers,
  isFighting,
  layLure,
  opponentKinds,
  opponentPosition,
  restartFight,
  throwToy,
  type Fight,
  type FightEvent,
  type HeroPowers,
} from '../../src/core/combat';
import { clockQuest } from '../../src/content/clock-quest';
import { heroLevel } from '../../src/content/progress';
import { defaultLook } from '../../src/core/hero';
import { TOY_IDS, toys, type ToyId } from '../../src/core/toys';
import { powersOf } from '../../src/core/powers';
import { plainStats, statsInUse, type Stats } from '../../src/core/stats';
import { drawMap, openMap } from './open-map';

const field = openMap(40, 20);

/** Plays in frames of 16 ms, throwing whenever possible when asked to. */
function play(
  fight: Fight,
  hero: Position,
  time: number,
  {
    map = field,
    throwing = false,
    untilWon = false,
  }: { map?: CityMap; throwing?: boolean; untilWon?: boolean } = {},
): { fight: Fight; events: FightEvent[] } {
  const events: FightEvent[] = [];
  let current = fight;
  for (let passed = 0; passed < time; passed += 16) {
    if (throwing) current = throwToy(current, map, { ...hero, facing: 'left' });
    const result = advanceFight(current, map, hero, 16);
    current = result.fight;
    events.push(...result.events);
    if (untilWon && current.opponents.length === 0) break;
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
    expect(fight.heroLife).toBe(plainPowers.life - 20);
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
      opponentKinds[kind].life / toys.bubbles.power - 1,
    );
    expect(events.at(-1)?.type).toBe('opponent-gave-up');
    expect(fight.opponents).toEqual([]);
    expect(fight.heroLife).toBe(plainPowers.life);
  });

  it('need a moment between throws', () => {
    const hero = { x: 10, y: 5, facing: 'up' } as const;
    const once = throwToy(createFight([]), field, hero);
    expect(throwToy(once, field, hero)).toBe(once);
  });

  it('fly straight ahead when nobody is near', () => {
    const { shots } = throwToy(createFight([]), field, { x: 10, y: 5, facing: 'up' });
    expect(shots).toMatchObject([{ dx: 0, dy: -1 }]);
  });

  it('pop on walls and after a few tiles', () => {
    const hero = { x: 0, y: 0, facing: 'right' } as const;
    const map = drawMap(['..#.....']);
    const thrown = throwToy(createFight([]), map, hero);
    expect(advanceFight(thrown, map, hero, 400).fight.shots).toEqual([]);
    const open = throwToy(createFight([]), field, hero);
    expect(advanceFight(open, field, hero, 400).fight.shots).toHaveLength(1);
    expect(advanceFight(open, field, hero, 700).fight.shots).toEqual([]);
  });

  it('do not jump over anyone in one long frame', () => {
    const hero = { x: 10, y: 5, facing: 'left' } as const;
    const thrown = throwToy(createFight([{ kind: 'pigeon', x: 7, y: 5 }]), field, hero);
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
    expect(events).toHaveLength(plainPowers.life / 20);
    expect(events.at(-1)).toEqual({ type: 'hero-tired' });
    expect(fight.heroLife).toBe(0);
  });

  it('never has less than no life points', () => {
    const nearlyTired = { ...createFight([{ kind: 'pigeon', x: 5, y: 5 }]), heroLife: 5 };
    const { fight, events } = play(nearlyTired, { x: 6, y: 5 }, 1000);
    expect(events).toEqual([{ type: 'hero-tired' }]);
    expect(fight.heroLife).toBe(0);
  });

  it('starts again rested, without those who gave up', () => {
    const posts = [
      { kind: 'pigeon', x: 5, y: 5 },
      { kind: 'spam', x: 30, y: 5 },
    ] as const;
    const won = play(createFight(posts), { x: 9, y: 5 }, 2500, { throwing: true }).fight;
    const again = restartFight(play(won, { x: 29, y: 5 }, 20_000).fight);
    expect(again.heroLife).toBe(plainPowers.life);
    expect(again.opponents.map(({ kind }) => kind)).toEqual(['spam']);
    expect(isFighting(again)).toBe(false);
  });

  it('recovers when it is calm', () => {
    const tired = { ...createFight([]), heroLife: 60 };
    expect(play(tired, { x: 5, y: 5 }, 3000).fight.heroLife).toBe(84);
    expect(play(tired, { x: 5, y: 5 }, 20_000).fight.heroLife).toBe(plainPowers.life);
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

describe('the powers of a hero', () => {
  const strong: HeroPowers = { ...plainPowers, life: 120, extraHit: { spam: 20 } };
  const hitsBeforeGivingUp = (kind: 'pigeon' | 'spam', powers?: HeroPowers): number => {
    const fight = createFight([{ kind, x: 5, y: 5 }], 'bubbles', powers);
    const { events } = play(fight, { x: 9, y: 5 }, 6000, { throwing: true });
    expect(events.at(-1)?.type).toBe('opponent-gave-up');
    return events.filter(({ type }) => type === 'opponent-hit').length;
  };

  it('make hits count twice, but only against the right opponents', () => {
    expect(hitsBeforeGivingUp('spam', strong)).toBeLessThan(hitsBeforeGivingUp('spam'));
    expect(hitsBeforeGivingUp('pigeon', strong)).toBe(hitsBeforeGivingUp('pigeon'));
  });

  it('let an upgraded skill send a message away with one throw', () => {
    const { extraHit } = powersOf(['net-safety'], {}, plainStats, ['net-safety']);
    expect(hitsBeforeGivingUp('spam', { ...plainPowers, extraHit })).toBe(0);
  });

  it('stay after a lost fight', () => {
    const again = restartFight(createFight([], 'bubbles', strong));
    expect(again).toMatchObject({ powers: strong, heroLife: 120 });
  });

  it('learned during a walk give their life with rest', () => {
    const changed = changePowers(createFight([]), strong);
    expect(changed.heroLife).toBe(100);
    expect(play(changed, { x: 5, y: 5 }, 5000).fight.heroLife).toBe(120);
    expect(changePowers(createFight([], 'bubbles', strong), plainPowers).heroLife).toBe(100);
  });

  it('hide the hero until an opponent has noticed', () => {
    const hidden: HeroPowers = { ...plainPowers, hiddenFrom: ['spam'] };
    const alertAt = (x: number, powers: HeroPowers): boolean => {
      const fight = createFight([{ kind: 'spam', x: 5, y: 5 }], 'bubbles', powers);
      return isFighting(play(fight, { x, y: 5 }, 16).fight);
    };
    expect(alertAt(11, plainPowers)).toBe(true);
    expect(alertAt(11, hidden)).toBe(false);
    expect(alertAt(8, hidden)).toBe(true);

    // Once noticed, stepping back a little does not help.
    const near = createFight([{ kind: 'spam', x: 5, y: 5 }], 'bubbles', hidden);
    const noticed = play(near, { x: 8, y: 5 }, 16).fight;
    expect(isFighting(play(noticed, { x: 11, y: 5 }, 16).fight)).toBe(true);
  });

  it('bring life back sooner and keep trouble away longer', () => {
    const hero = { x: 6, y: 5 };
    const bumps = (powers: HeroPowers): number => {
      const fight = createFight([{ kind: 'pigeon', x: 5, y: 5 }], 'bubbles', powers);
      return play(fight, hero, 4500).events.length;
    };
    expect(bumps({ ...plainPowers, safeTime: 3000 })).toBeLessThan(bumps(plainPowers));

    const tired = { ...createFight([]), heroLife: 20 };
    const quick = changePowers(tired, { ...plainPowers, restPerPoint: 50 });
    expect(play(quick, hero, 2600).fight.heroLife).toBe(72);
    expect(play(tired, hero, 2600).fight.heroLife).toBe(40);
  });
});

describe('ghosts', () => {
  const { needsStrength, life } = opponentKinds.ghost;
  const against = (strength: number, toy: ToyId = 'bubbles') => {
    const powers = { ...plainPowers, strength, life: 9000 };
    const start = createFight([{ kind: 'ghost', x: 5, y: 5 }], toy, powers);
    return play(start, { x: 8, y: 5 }, 8000, { throwing: true, untilWon: true });
  };

  it('let every toy of a weaker hero through', () => {
    for (const toy of TOY_IDS) {
      const { fight, events } = against(needsStrength - 1, toy);
      expect(only(fight).life).toBe(life);
      expect(events).toContainEqual({ type: 'toy-passed', needsStrength });
      expect(events.some(({ type }) => type === 'opponent-hit')).toBe(false);
    }
  });

  it('float away from a hero who is strong enough', () => {
    const { events } = against(needsStrength);
    expect(events.at(-1)?.type).toBe('opponent-gave-up');
    expect(events.some(({ type }) => type === 'toy-passed')).toBe(false);
  });

  it('do not stop a toy on its way to somebody else', () => {
    const start = createFight(
      [
        { kind: 'ghost', x: 7, y: 5 },
        { kind: 'pigeon', x: 5, y: 5 },
      ],
      'bubbles',
    );
    const { events } = play(start, { x: 9, y: 5 }, 700, { throwing: true });
    expect(events).toContainEqual({ type: 'opponent-hit', id: 1 });
  });

  it('can be beaten by whoever comes from the first quest', () => {
    const { level } = heroLevel({
      hero: { name: 'Ola', look: defaultLook },
      quest: { done: clockQuest.map(({ id }) => id), visited: [] },
    });
    const wanted = { ...plainStats, strength: needsStrength };
    expect(statsInUse(wanted, level)).toEqual(wanted);
  });
});

describe('the Rat King', () => {
  const king = () => createFight([{ kind: 'rat-king', x: 5, y: 5 }], 'bubbles');
  const { callsHelp } = opponentKinds['rat-king'];

  it('whistles for rats, but never has more than the limit around', () => {
    const calm = { ...plainPowers, safeTime: 1_000_000 };
    const { fight, events } = play(changePowers(king(), calm), { x: 12, y: 5 }, 60_000);
    const rats = fight.opponents.filter(({ kind }) => kind === 'rat');
    expect(rats).toHaveLength(callsHelp.limit);
    expect(events.filter(({ type }) => type === 'help-called')).toHaveLength(callsHelp.limit);
    expect(new Set(fight.opponents.map(({ id }) => id)).size).toBe(callsHelp.limit + 1);
  });

  it('never calls a rat onto the very tile of the hero', () => {
    const lane = drawMap(['......']);
    const patient = { ...plainPowers, safeTime: 1_000_000 };
    const cornered = createFight([{ kind: 'rat-king', x: 1, y: 0 }], 'bubbles', patient);
    const { fight } = play(cornered, { x: 0, y: 0 }, callsHelp.pause + 100, { map: lane });
    const rat = fight.opponents.find(({ kind }) => kind === 'rat');
    expect(rat?.home).toEqual({ x: 2, y: 0 });
  });

  it('calls nobody before seeing the hero', () => {
    const wall = drawMap(['.....#.....', '.....#.....', '.....#.....']);
    const hidden = createFight([{ kind: 'rat-king', x: 1, y: 1 }]);
    const { events } = play(hidden, { x: 9, y: 1 }, 20_000, { map: wall });
    expect(events).toEqual([]);
  });

  it('is an easy target while eating grapes', () => {
    const throwsNeeded = (grapes: number): number => {
      const start = king();
      const begun = layLure({ ...start, pantry: { ...start.pantry, grapes } }, { x: 6, y: 5 });
      // Time to reach the grapes, but not to finish them.
      const { fight } = play(begun, { x: 10, y: 5 }, 400);
      const { events } = play(fight, { x: 10, y: 5 }, 6000, { throwing: true });
      const until = events.findIndex(({ type }) => type === 'opponent-gave-up');
      return events.slice(0, until + 1).filter(({ type }) => type.startsWith('opponent')).length;
    };
    expect(throwsNeeded(1)).toBeLessThan(throwsNeeded(0));
  });
});

describe('the statistics of a hero', () => {
  const heroWith = (stats: Partial<Stats>): HeroPowers =>
    powersOf([], {}, { ...plainStats, ...stats });

  it('with strength need fewer throws for Podszywacz, but never win at once', () => {
    const hitsNeeded = (strength: number): number => {
      const start = createFight(
        [{ kind: 'impostor', x: 5, y: 5 }],
        'bubbles',
        // Enough life to stand still among the letters.
        { ...heroWith({ strength }), life: 9000 },
      );
      const { events } = play(start, { x: 9, y: 5 }, 8000, { throwing: true, untilWon: true });
      expect(events.at(-1)?.type).toBe('opponent-gave-up');
      return events.filter(({ type }) => type.startsWith('opponent')).length;
    };
    expect(hitsNeeded(1)).toBe(8);
    expect(hitsNeeded(4)).toBe(5);
    expect(hitsNeeded(5)).toBe(5);
  });

  it('with endurance have more life', () => {
    expect(heroWith({ endurance: 5 }).life).toBe(140);
  });

  it('with energy throw more often', () => {
    const pause = (energy: number): number =>
      throwToy(createFight([], 'bubbles', heroWith({ energy })), field, {
        x: 5,
        y: 5,
        facing: 'left',
      }).throwIn.bubbles;
    expect(pause(1)).toBe(320);
    expect(pause(5)).toBeCloseTo(256);
  });

  it('with intelligence are noticed later, and keep rats busy for longer', () => {
    const alertAt = (x: number, intelligence: number): boolean =>
      isFighting(
        play(
          createFight([{ kind: 'spam', x: 5, y: 5 }], 'bubbles', heroWith({ intelligence })),
          { x, y: 5 },
          16,
        ).fight,
      );
    expect(alertAt(11, 1)).toBe(true);
    expect(alertAt(11, 5)).toBe(false);
    expect(alertAt(10, 5)).toBe(true);
    expect(heroWith({ intelligence: 5 }).lureTime).toBe(9000);
  });
});

describe('the chief of the pigeons', () => {
  const { callsHelp } = opponentKinds['pigeon-chief'];
  const callsAt = (time: number) => {
    const posts = [
      { kind: 'pigeon-chief', x: 5, y: 5 },
      // These live too far away to help.
      { kind: 'pigeon', x: 38, y: 5 },
      { kind: 'pigeon', x: 38, y: 8 },
    ] as const;
    const fight = createFight(posts, 'bubbles', { ...plainPowers, life: 1000 });
    return play(fight, { x: 8, y: 5 }, time).fight.opponents.length - 3;
  };

  it('calls helpers whoever else lives in the city, up to the limit', () => {
    expect(callsAt(callsHelp.pause / 2)).toBe(0);
    expect(callsAt(callsHelp.pause + 500)).toBe(1);
  });

  it('gives up for good, without a puzzle', () => {
    const fight = createFight([{ kind: 'pigeon-chief', x: 5, y: 5 }]);
    const { events } = play(fight, { x: 8, y: 5 }, 60_000, { throwing: true, untilWon: true });
    expect(events.some(({ type }) => type === 'opponent-gave-up')).toBe(true);
  });
});

describe('opponents who come later', () => {
  it('join under numbers nobody has', () => {
    const pigeon = { kind: 'pigeon', x: 5, y: 5 } as const;
    const fight = addOpponents(createFight([pigeon]), [pigeon, pigeon]);
    expect(fight.opponents.map(({ id }) => id)).toEqual([0, 1, 2]);
  });
});
