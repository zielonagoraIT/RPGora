import { describe, expect, it } from 'vitest';
import {
  advanceFight,
  createFight,
  masksOf,
  plainPowers,
  opponentKinds,
  throwToy,
  type Fight,
  type Opponent,
} from '../../src/core/combat';
import { addBoss, continueAfterPuzzle, isBoss } from '../../src/core/boss';
import type { Position } from '../../src/core/city-map';
import { openMap } from './open-map';

const room = openMap(20, 10);
const hero = { x: 10, y: 8, facing: 'up' } as const;
const MASKS = masksOf('impostor');
const createImpostorFight = (at: Position, masksOff: number): Fight =>
  createFight([{ kind: 'impostor', masksOff, ...at }]);

/** Throws toys until the impostor pauses for a puzzle. */
function tire(fight: Fight): { fight: Fight; paused: Opponent; bubbles: number } {
  let current = fight;
  let bubbles = 0;
  for (let frame = 0; frame < 2000; frame += 1) {
    const thrown = throwToy(current, room, hero);
    if (thrown !== current) bubbles += 1;
    const result = advanceFight(thrown, room, hero, 16);
    // The hero never tires here: these tests are about the masks.
    current = { ...result.fight, heroStrength: plainPowers.strength };
    for (const event of result.events) {
      if (event.type === 'opponent-gave-up')
        return { fight: current, paused: event.opponent, bubbles };
    }
  }
  throw new Error('The impostor never paused');
}

describe('the impostor', () => {
  it('loses a mask with every right answer until none is left', () => {
    let fight = createImpostorFight({ x: 10, y: 3 }, 0);
    for (let masksOff = 1; masksOff <= MASKS; masksOff += 1) {
      const { fight: tired, paused } = tire(fight);
      fight = continueAfterPuzzle(tired, paused, true);
      expect(fight.opponents.map((opponent) => opponent.masksOff)).toEqual(
        masksOff < MASKS ? [masksOff] : [],
      );
    }
  });

  it('keeps the mask and half of the strength after a wrong answer', () => {
    const { fight, paused } = tire(createImpostorFight({ x: 10, y: 3 }, 1));
    const [again] = continueAfterPuzzle(fight, paused, false).opponents;
    expect(again).toMatchObject({ masksOff: 1, strength: opponentKinds.impostor.strength / 2 });
    expect(again?.walker).toBe(paused.walker);
  });

  it('gives strength back for a right answer only', () => {
    const { fight, paused } = tire(createImpostorFight({ x: 10, y: 3 }, 0));
    const tired = { ...fight, heroStrength: 2 };
    expect(continueAfterPuzzle(tired, paused, true).heroStrength).toBe(plainPowers.strength);
    expect(continueAfterPuzzle(tired, paused, false).heroStrength).toBe(2);
  });

  it('gives the hero a moment after a puzzle', () => {
    const { fight, paused } = tire(createImpostorFight({ x: 10, y: 3 }, 0));
    const next = continueAfterPuzzle(fight, paused, true);
    expect(next.shots).toEqual([]);
    expect(advanceFight(next, room, hero, 1000).events).toEqual([]);
  });

  it('throws letters faster with fewer masks', () => {
    const pause = (masksOff: number) =>
      createImpostorFight({ x: 0, y: 0 }, masksOff).opponents[0]?.letterIn ?? 0;
    expect(pause(1)).toBeLessThan(pause(0));
    expect(pause(2)).toBeLessThan(pause(1));
    expect(pause(2)).toBeGreaterThan(1000);
  });
});

describe('any boss', () => {
  const others = createFight([
    { kind: 'rat', x: 1, y: 1 },
    { kind: 'rat', x: 3, y: 1 },
  ]);

  it('is somebody with masks', () => {
    expect(others.opponents.some(isBoss)).toBe(false);
    expect(addBoss(others, { kind: 'rat-king', x: 5, y: 5 }).opponents.filter(isBoss)).toHaveLength(
      1,
    );
  });

  it('can show up during a fight, under a number nobody has', () => {
    const post = { kind: 'rat-king', x: 5, y: 5 } as const;
    expect(addBoss(createFight([]), post).opponents.map(({ id }) => id)).toEqual([0]);
    expect(addBoss(others, post).opponents.map(({ id }) => id)).toEqual([0, 1, 2]);
  });

  it('keeps the helpers until the last mask, and then they leave too', () => {
    const [king] = createFight([{ kind: 'rat-king', x: 5, y: 5 }]).opponents;
    if (!king) throw new Error('The king is missing');
    const paused = { ...king, id: 7 };
    const kinds = (fight: Fight) => fight.opponents.map(({ kind }) => kind);
    expect(kinds(continueAfterPuzzle(others, paused, true))).toEqual(['rat', 'rat', 'rat-king']);
    const last = { ...paused, masksOff: masksOf('rat-king') - 1 };
    expect(kinds(continueAfterPuzzle(others, last, true))).toEqual([]);
  });
});
