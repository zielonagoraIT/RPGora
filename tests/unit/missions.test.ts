import { describe, expect, it } from 'vitest';
import { chessResidents } from '../../src/content/chess';
import { PHONE } from '../../src/content/clock-quest';
import { chests } from '../../src/content/finds';
import { flocks } from '../../src/content/pigeon-quest';
import { chosenMission, missionsOf } from '../../src/content/missions';
import {
  puzzleHere,
  questPlaces,
  quests,
  solvePuzzle,
  story,
  targetIds,
  visitPlace,
} from '../../src/content/story';
import { newQuest, type QuestState } from '../../src/core/quest';

const everything: QuestState = { done: story.map(({ id }) => id), visited: [] };
const mission = (deeds: Parameters<typeof missionsOf>[0], id: string) =>
  missionsOf(deeds).find((known) => known.id === id);

describe('missions', () => {
  it('all have a place to go to at the beginning', () => {
    for (const { id, places, done } of missionsOf({})) {
      expect(places.length, id).toBeGreaterThan(0);
      expect(done, id).toBe(false);
    }
  });

  it('are done when nothing is left to do', () => {
    const deeds = {
      quest: everything,
      chess: { solved: [], won: chessResidents.map(({ id }) => id), games: {} },
      chests: chests.map(({ id }) => id),
    };
    for (const { id, places, done } of missionsOf(deeds)) {
      expect(places, id).toEqual([]);
      expect(done, id).toBe(true);
    }
    expect(chosenMission(deeds)).toBeUndefined();
  });

  it('lead only to chests and players who are left', () => {
    const [first] = chests;
    const places = mission({ chests: [first?.id ?? ''] }, 'chests')?.places;
    expect(places).toHaveLength(chests.length - 1);
    expect(places).not.toContain(first);
    const won = { solved: [], won: ['tymek'], games: {} };
    expect(mission({ chess: won }, 'chess')?.places.map(({ id }) => id)).toEqual(['irena']);
  });
});

describe('the chosen mission', () => {
  it('is the first quest until the player chooses another', () => {
    expect(chosenMission({})?.id).toBe('clock');
    expect(chosenMission({ quest: { ...newQuest, chosen: 'chests' } })?.id).toBe('chests');
    expect(chosenMission({ quest: { ...newQuest, chosen: 'dragon' } })?.id).toBe('clock');
  });

  it('gives way to the next unfinished quest when it is over', () => {
    const done = quests[0].steps.map(({ id }) => id);
    const quest = { done, visited: [], chosen: 'clock' };
    expect(chosenMission({ quest })?.id).toBe('cellar');
    expect(chosenMission({ quest: { ...everything, chosen: 'cellar' } })).toBeUndefined();
  });

  it('follows the hero who starts another quest by talking', () => {
    const state = visitPlace({ ...newQuest, chosen: 'clock' }, 'wit');
    expect(chosenMission({ quest: state })?.id).toBe('cellar');
    expect(visitPlace(state, 'nobody')).toBe(state);
  });
});

describe('two quests at the same time', () => {
  it('keep their own progress', () => {
    let state = visitPlace(newQuest, 'halina');
    state = visitPlace(state, 'zofia');
    state = solvePuzzle(visitPlace(state, 'wit'), 'grapes');
    expect(state.done).toEqual(['meet', 'cellar-meet']);
    expect(targetIds('clock', state)).toEqual(['marek', 'olek']);
    expect(puzzleHere(state, 'cellar-door')).toBe('ghosts');
    expect(puzzleHere(state, 'halina')).toBeUndefined();
  });

  it('never share a step, a puzzle or a place, or one could finish the other', () => {
    const used = quests.map(({ steps }) => ({
      ids: steps.map(({ id }) => id as string),
      puzzles: steps.flatMap(({ puzzle }) => (puzzle ? [puzzle.id as string] : [])),
      places: [
        ...new Set(steps.flatMap(({ visits, puzzle }) => [...visits, puzzle?.at ?? ''])),
      ].filter(Boolean),
    }));
    for (const kind of ['ids', 'puzzles', 'places'] as const) {
      const all = used.flatMap((quest) => quest[kind]);
      expect(new Set(all).size, kind).toBe(all.length);
    }
    const known = [PHONE, ...questPlaces.map(({ id }) => id), ...flocks.map(({ id }) => id)];
    expect(used.flatMap(({ places }) => places).filter((id) => !known.includes(id))).toEqual([]);
  });
});
