import { describe, expect, it } from 'vitest';
import {
  beginningTexts,
  guidedStart,
  isReady,
  lessonFor,
  withGift,
} from '../../src/content/beginning';
import { howToGet, itemTexts, ownedItems } from '../../src/content/items';
import {
  bringsMissions,
  chosenMission,
  missionsOf,
  missionsOnMap,
} from '../../src/content/missions';
import { quests, story, visitPlace } from '../../src/content/story';
import { advanceFight, createFight, throwToy } from '../../src/core/combat';
import type { ItemId } from '../../src/core/gear';
import { defaultLook } from '../../src/core/hero';
import { newQuest } from '../../src/core/quest';
import { parseSave, serialiseSave, type SaveGame } from '../../src/core/save';
import { openMap } from './open-map';

const old: SaveGame = { hero: { name: 'Łucja', look: defaultLook } };
const fresh: SaveGame = { ...old, guided: true };
const clock = quests[0].steps.map(({ id }) => id);
const after = (steps: number): SaveGame => ({
  ...fresh,
  quest: { ...newQuest, done: clock.slice(0, steps) },
});
const onMap = (save: SaveGame): readonly string[] => missionsOnMap(save).map(({ id }) => id);

describe('a game from before the lessons', () => {
  it('has every mission and the three toys at once', () => {
    expect(isReady(old)).toBe(true);
    expect(lessonFor(old, true)).toBeUndefined();
    expect(missionsOnMap(old)).toEqual(missionsOf(old));
    expect(ownedItems(old)).toEqual(['bubbles', 'boomerang', 'darts']);
  });

  it('is what a new one becomes when the player skips the lessons', () => {
    const skipped = { ...fresh, guided: false };
    expect(ownedItems(skipped)).toEqual(ownedItems(old));
    expect(missionsOnMap(skipped)).toEqual(missionsOf(old));
    expect(bringsMissions(fresh, skipped)).toBe(false);
    const read = parseSave(serialiseSave(skipped));
    expect(read.ok && read.save).toEqual(old);
  });
});

describe('a new game', () => {
  it('teaches walking first', () => {
    expect(lessonFor(fresh, true)).toBe(beginningTexts.touch);
    expect(lessonFor(fresh, false)).toBe(beginningTexts.keys);
    const records = { steps: 4, chased: 0, bestStreak: 0 };
    expect(lessonFor({ ...fresh, records }, true)).toBe(beginningTexts.onward);
    expect(lessonFor(after(1), true)).toBeUndefined();
  });

  it('is still a new one after closing the page', () => {
    expect(parseSave(serialiseSave(fresh))).toEqual({ ok: true, save: fresh });
  });

  it('gives the first toy before the last line of the first conversation', () => {
    expect(ownedItems(fresh)).toEqual([]);
    expect(ownedItems(after(1))).toEqual(['bubbles']);
    const { lines } = withGift({ speaker: 'Pani Halina', lines: ['a', 'b'] });
    expect(lines).toEqual(['a', beginningTexts.gift, 'b']);
  });

  it('gives the other toys for a chest and for the first help', () => {
    expect(ownedItems({ ...after(1), chests: ['chest-market'] })).toContain('darts');
    expect(ownedItems({ ...after(1), helped: ['dog'] })).toContain('boomerang');
    // Whoever opens the chest before talking to anyone is not left with empty hands.
    expect(ownedItems({ ...fresh, chests: ['chest-market'] })).toEqual(['bubbles', 'darts']);
  });

  it('can win everything and says how', () => {
    for (const id of Object.keys(itemTexts) as ItemId[]) expect(howToGet(id), id).not.toBe('');
  });

  it('brings the missions little by little', () => {
    expect(onMap(fresh)).toEqual(['clock']);
    expect(onMap(after(2))).toEqual(['clock', 'pigeons', 'chess', 'chests']);
    expect(onMap(after(6))).toHaveLength(6);
    expect(onMap(after(clock.length))).toHaveLength(missionsOf(fresh).length);
    expect(bringsMissions(after(1), after(2))).toBe(true);
    expect(bringsMissions(after(2), after(3))).toBe(false);
    expect(chosenMission(after(clock.length))?.id).toBe('cellar');
  });

  it('locks nothing: a mission begun by talking or playing is on the map', () => {
    const talked = { ...fresh, quest: visitPlace(newQuest, 'wit') };
    expect(onMap(talked)).toEqual(['clock', 'cellar']);
    expect(chosenMission(talked)?.id).toBe('cellar');
    expect(onMap({ ...fresh, chess: { solved: ['rook'], won: [], games: {} } })).toContain('chess');
    expect(onMap({ ...fresh, chests: ['chest-market'] })).toContain('chests');
  });

  it('shows all missions whatever quests were done first', () => {
    const others = story.map(({ id }) => id).filter((id) => !clock.includes(id as never));
    expect(onMap({ ...fresh, quest: { ...newQuest, done: others } })).toHaveLength(11);
  });
});

describe('a hero without a toy', () => {
  const map = openMap(40, 20);

  it('throws nothing and is left alone, even beside a pigeon', () => {
    const hero = { x: guidedStart.x, y: 5, facing: 'right' } as const;
    let fight = createFight([{ kind: 'pigeon', x: hero.x + 1, y: 5 }], 'nothing');
    expect(throwToy(fight, map, hero)).toBe(fight);
    for (let time = 0; time < 3000; time += 16) {
      const next = advanceFight(fight, map, hero, 16);
      expect(next.events).toEqual([]);
      fight = next.fight;
    }
    expect(fight.opponents[0]?.alert).toBe(false);
  });
});
