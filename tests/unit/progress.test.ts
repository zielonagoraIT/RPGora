import { describe, expect, it } from 'vitest';
import { cellarQuest } from '../../src/content/cellar-quest';
import { clockQuest } from '../../src/content/clock-quest';
import { fountainQuest, valves } from '../../src/content/fountain-quest';
import { darkQuest } from '../../src/content/dark-cellar';
import { keyQuest } from '../../src/content/key-cellar';
import { leverQuest } from '../../src/content/lever-cellar';
import { pigeonQuest } from '../../src/content/pigeon-quest';
import { historyAt } from '../../src/content/history';
import { chessResidents } from '../../src/content/chess';
import { chests, figures } from '../../src/content/finds';
import { postcards } from '../../src/content/postcards';
import { beatenKinds, FIRST_WIN_POINTS, heroLevel, stepPoints } from '../../src/content/progress';
import { streetScenes } from '../../src/content/street';
import { catchUpStory, questPlaces, story, type StepId } from '../../src/content/story';
import { opponentKinds } from '../../src/core/combat';
import { defaultLook } from '../../src/core/hero';
import { levelAt, sumPoints } from '../../src/core/progress';
import type { SaveGame } from '../../src/core/save';
import {
  learnedSkills,
  learnSkill,
  SKILL_IDS,
  skillsToChoose,
  upgradedSkills,
  upgradeSkill,
  upgradesToChoose,
} from '../../src/core/skills';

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
    expect([419, 420, 559, 560, 719, 720, 899, 900].map((points) => levelAt(points).level)).toEqual(
      [5, 6, 6, 7, 7, 8, 8, 9],
    );
  });

  it('end at the highest one', () => {
    expect(levelAt(100_000)).toEqual({ level: 9, points: 100_000 });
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

  it('never falls for a save from before the false postman was looked for', () => {
    const older = { meet: 10, witnesses: 30, message: 30, lock: 30, impostor: 60, ending: 40 };
    const ids = Object.keys(older);
    for (const count of ids.keys()) {
      const done = ids.slice(0, count + 1);
      const { points } = heroLevel(saved([...catchUpStory({ done, visited: [] }).done], []));
      expect(points, done.join()).toBeGreaterThanOrEqual(sumPoints(older, done));
    }
  });

  it('grows by the same amount with each big quest, and with each small one', () => {
    const worth = (quest: readonly { readonly id: StepId }[]) =>
      quest.reduce((sum, { id }) => sum + stepPoints[id], 0);
    expect([clockQuest, cellarQuest].map(worth)).toEqual([200, 200]);
    expect([pigeonQuest, fountainQuest].map(worth)).toEqual([150, 150]);
    // The other points of a cellar are behind its cracked wall.
    expect([leverQuest, keyQuest, darkQuest].map(worth)).toEqual([100, 100, 100]);
  });

  it('counts the first win over each kind, and nothing twice', () => {
    const { hero } = saved([], []);
    expect(heroLevel({ hero, beaten: ['pigeon'] }).points).toBe(FIRST_WIN_POINTS);
    expect(heroLevel({ hero, beaten: ['pigeon', 'pigeon', 'dragon'] }).points).toBe(
      FIRST_WIN_POINTS,
    );
  });

  it('believes that a finished fight of a quest was won, also in an older save', () => {
    const save = { ...saved(['impostor', 'cellar-ghosts'], []), beaten: ['rat', 'ghost'] };
    expect(beatenKinds(save)).toEqual(['rat', 'ghost', 'impostor']);
    expect(beatenKinds(saved(['constructor'], []))).toEqual([]);
  });

  it('reaches the highest one without everything the city has to offer', () => {
    const everything: SaveGame = {
      ...saved(
        story.map(({ id }) => id),
        cards,
      ),
      figures: figures.map(({ id }) => id),
      chests: chests.map(({ id }) => id),
      helped: streetScenes.map(({ id }) => id),
      beaten: Object.keys(opponentKinds),
      chess: {
        solved: chessResidents.flatMap(({ tasks }) => tasks.map(({ id }) => id)),
        won: chessResidents.map(({ id }) => id),
        games: {},
      },
    };
    const { points } = heroLevel(everything);
    expect(levelAt(Math.floor(points * 0.85)).next).toBeUndefined();
  });

  it('counts figures and opened chests', () => {
    const { hero } = saved([], []);
    expect(heroLevel({ hero, figures: ['kite', 'snail'], chests: ['chest-west'] }).points).toBe(20);
  });

  it('reaches every skill but no upgrade with one quest and the postcards', () => {
    const { level } = heroLevel(saved(steps, cards));
    expect(skillsToChoose([], level)).toBe(SKILL_IDS.length);
    expect(upgradesToChoose([], SKILL_IDS, level)).toBe(0);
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

describe('upgrades', () => {
  it('come after all the skills, one with each level', () => {
    expect([5, 6, 7].map((level) => upgradesToChoose([], SKILL_IDS, level))).toEqual([0, 1, 2]);
    expect(upgradesToChoose([], ['logic'], 7)).toBe(0);
    expect(upgradesToChoose(['logic'], SKILL_IDS, 6)).toBe(0);
  });

  it('are chosen once for a skill', () => {
    expect(upgradeSkill([], SKILL_IDS, 5, 'logic')).toEqual([]);
    expect(upgradeSkill([], SKILL_IDS, 7, 'logic')).toEqual(['logic']);
    expect(upgradeSkill(['logic'], SKILL_IDS, 7, 'logic')).toEqual(['logic']);
    expect(upgradeSkill(['logic'], SKILL_IDS, 7, 'history')).toEqual(['logic', 'history']);
    expect(upgradeSkill(['logic'], SKILL_IDS, 6, 'history')).toEqual(['logic']);
  });

  it('in an edited save count only for learned skills and up to the level', () => {
    expect(upgradedSkills(SKILL_IDS, SKILL_IDS, 6)).toEqual(['logic']);
    expect(upgradedSkills(['history'], ['logic'], 7)).toEqual([]);
    expect(upgradedSkills(SKILL_IDS, SKILL_IDS, 4)).toEqual([]);
  });
});

describe('questions about history', () => {
  const linesAt = (place: string, level: 'easy' | 'hard') =>
    historyAt(place, level)
      .flatMap(({ lines }) => lines)
      .join();

  it('have answers at nearly every place, and none where there is nothing to ask', () => {
    const silent = questPlaces.filter(({ id }) => historyAt(id, 'easy').length === 0);
    expect(silent.map(({ id }) => id)).toEqual([
      'tower-door',
      ...valves.map(({ id }) => id),
      'fountain',
      'cork',
    ]);
  });

  it('get a second one at the same places after the upgrade', () => {
    for (const { id } of questPlaces) {
      const before = historyAt(id, 'easy');
      expect(historyAt(id, 'easy', true)).toHaveLength(before.length * 2);
    }
  });

  it('help with the Roman year only where the board shows one', () => {
    expect(linesAt('plaque', 'hard')).toContain('CD to 400');
    expect(linesAt('plaque', 'easy')).not.toContain('CD to 400');
  });
});
