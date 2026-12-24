import { describe, expect, it } from 'vitest';
import { clockQuest } from '../../src/content/clock-quest';
import { historyAt } from '../../src/content/history';
import { postcards } from '../../src/content/postcards';
import { heroLevel, stepPoints } from '../../src/content/progress';
import { questPlaces, story } from '../../src/content/story';
import { defaultLook } from '../../src/core/hero';
import { levelAt, sumPoints } from '../../src/core/progress';
import type { SaveGame } from '../../src/core/save';
import { learnedSkills, learnSkill, SKILL_IDS, skillsToChoose } from '../../src/core/skills';

const steps = clockQuest.map(({ id }) => id);
const cards = postcards.map(({ id }) => id);
const saved = (done: string[], found: string[]): SaveGame => ({
  hero: { name: 'Łucja', look: defaultLook },
  quest: { done, visited: [] },
  postcards: found,
});

describe('levels', () => {
  it('begin at the first one, with the next in sight', () => {
    expect(levelAt(0)).toEqual({ level: 1, points: 0, next: 40 });
    expect(levelAt(39).level).toBe(1);
    expect(levelAt(40).level).toBe(2);
  });

  it('end at the highest one', () => {
    expect(levelAt(100_000)).toEqual({ level: 5, points: 100_000 });
  });

  it('count every id once and ignore unknown ones', () => {
    expect(sumPoints({ meet: 10 }, ['meet', 'meet', 'toString', 'later'])).toBe(10);
  });
});

describe('the level of a saved hero', () => {
  it('starts at 1 in a save from before quests and postcards', () => {
    expect(heroLevel({ hero: saved([], []).hero })).toMatchObject({ level: 1, points: 0 });
  });

  it('rises after the first puzzle', () => {
    expect(heroLevel(saved(steps.slice(0, 2), [])).level).toBe(2);
  });

  it('counts what players of older versions have already done', () => {
    expect(heroLevel(saved(steps, [])).level).toBe(4);
  });

  it('grows by the same amount with each of the two quests', () => {
    const worth = (from: number, to: number) =>
      story.slice(from, to).reduce((sum, { id }) => sum + stepPoints[id], 0);
    expect(worth(0, steps.length)).toBe(200);
    expect(worth(steps.length, story.length)).toBe(200);
  });

  it('counts figures and opened chests', () => {
    const { hero } = saved([], []);
    expect(heroLevel({ hero, figures: ['kite', 'snail'], chests: ['chest-west'] }).points).toBe(20);
  });

  it('reaches every skill with what the city offers today', () => {
    const { level } = heroLevel(saved(steps, cards));
    expect(skillsToChoose([], level)).toBe(SKILL_IDS.length);
  });
});

describe('skills', () => {
  it('come one with each level after the first', () => {
    expect(skillsToChoose([], 1)).toBe(0);
    expect(learnSkill([], 1, 'logic')).toEqual([]);
    expect(learnSkill([], 2, 'logic')).toEqual(['logic']);
    expect(learnSkill(['logic'], 2, 'history')).toEqual(['logic']);
    expect(learnSkill(['logic'], 3, 'history')).toEqual(['logic', 'history']);
  });

  it('cannot be learned twice', () => {
    expect(learnSkill(['logic'], 3, 'logic')).toEqual(['logic']);
  });

  it('in an edited save count only up to the level', () => {
    expect(learnedSkills(SKILL_IDS, 2)).toEqual(['logic']);
    expect(skillsToChoose(SKILL_IDS, 2)).toBe(0);
  });
});

describe('questions about history', () => {
  it('have answers at nearly every place, and none where there is nothing to ask', () => {
    const silent = questPlaces.filter(({ id }) => !historyAt(id, 'easy'));
    expect(silent.map(({ id }) => id)).toEqual(['tower-door']);
  });

  it('help with the Roman year only where the board shows one', () => {
    expect(historyAt('plaque', 'hard')?.join()).toContain('CD to 400');
    expect(historyAt('plaque', 'easy')?.join()).not.toContain('CD to 400');
  });
});
