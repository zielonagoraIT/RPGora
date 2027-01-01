import { describe, expect, it } from 'vitest';
import {
  catchUp,
  currentStep,
  newQuest,
  parseQuest,
  puzzleAt,
  solve,
  targets,
  unseenClues,
  visit,
  type QuestPlan,
  type QuestState,
} from '../../src/core/quest';

const plan: QuestPlan = [
  { id: 'meet', visits: ['smith'] },
  { id: 'ask', visits: ['baker', 'guard'], puzzle: { id: 'riddle', at: 'smith' } },
  { id: 'open', visits: [], puzzle: { id: 'code', at: 'door' } },
];

const visitAll = (state: QuestState, ...places: string[]): QuestState =>
  places.reduce((next, place) => visit(plan, next, place), state);

describe('a quest', () => {
  it('starts with the first step', () => {
    expect(currentStep(plan, newQuest)?.id).toBe('meet');
    expect(targets(plan, newQuest)).toEqual(['smith']);
  });

  it('ignores places that are not part of the current step', () => {
    expect(visit(plan, newQuest, 'baker')).toBe(newQuest);
  });

  it('lets places be visited in any order, then asks the puzzle', () => {
    const asked = visitAll(newQuest, 'smith', 'guard');
    expect(targets(plan, asked)).toEqual(['baker']);
    expect(puzzleAt(plan, asked, 'smith')).toBeUndefined();
    expect(solve(plan, asked, 'riddle')).toBe(asked);

    const ready = visitAll(asked, 'baker');
    expect(targets(plan, ready)).toEqual(['smith']);
    expect(puzzleAt(plan, ready, 'smith')).toBe('riddle');
    expect(puzzleAt(plan, ready, 'baker')).toBeUndefined();
  });

  it('counts a repeated visit once', () => {
    const once = visitAll(newQuest, 'smith', 'guard');
    expect(visit(plan, once, 'guard')).toBe(once);
  });

  it('leads to a clue first, but lets the puzzle be solved without it', () => {
    const withClue: QuestPlan = [
      { id: 'open', visits: ['guard'], clues: ['board'], puzzle: { id: 'code', at: 'door' } },
    ];
    expect(targets(withClue, newQuest)).toEqual(['guard']);
    const ready = visit(withClue, newQuest, 'guard');
    expect(targets(withClue, ready)).toEqual(['board']);
    expect(unseenClues(withClue, ready)).toEqual(['board']);
    expect(solve(withClue, ready, 'code').done).toEqual(['open']);

    const read = visit(withClue, ready, 'board');
    expect(targets(withClue, read)).toEqual(['door']);
    expect(unseenClues(withClue, read)).toEqual([]);
    expect(solve(withClue, read, 'code').visited).toEqual([]);
  });

  it('ends after the last puzzle', () => {
    const last = solve(plan, visitAll(newQuest, 'smith', 'baker', 'guard'), 'riddle');
    expect(solve(plan, last, 'riddle')).toBe(last);
    const over = solve(plan, last, 'code');
    expect(over.done).toEqual(['meet', 'ask', 'open']);
    expect(currentStep(plan, over)).toBeUndefined();
    expect(targets(plan, over)).toEqual([]);
    expect(visit(plan, over, 'smith')).toBe(over);
  });

  it('forgets only what belongs to the finished step', () => {
    const state: QuestState = {
      done: ['meet', 'ask'],
      visited: ['miller'],
      progress: { code: 1, dragon: 2 },
      chosen: 'mill',
    };
    expect(solve(plan, state, 'code')).toEqual({
      done: ['meet', 'ask', 'open'],
      visited: ['miller'],
      progress: { dragon: 2 },
      chosen: 'mill',
    });
  });

  it('goes on when a later release adds a step', () => {
    const finished: QuestState = { done: ['meet', 'ask', 'open'], visited: [] };
    const longer: QuestPlan = [...plan, { id: 'fight', visits: ['cellar'] }];
    expect(targets(longer, finished)).toEqual(['cellar']);
  });

  it('lets nobody go back when a later release puts a step in the middle', () => {
    const longer: QuestPlan = [
      ...plan.slice(0, 2),
      { id: 'think', visits: [], puzzle: { id: 'who', at: 'smith' } },
      ...plan.slice(2),
    ];
    const past: QuestState = { done: ['meet', 'ask', 'open'], visited: [] };
    expect(currentStep(longer, catchUp([longer], past))).toBeUndefined();
    const before: QuestState = { done: ['meet', 'ask'], visited: [] };
    expect(catchUp([longer], before)).toBe(before);
    expect(currentStep(longer, before)?.id).toBe('think');
    expect(catchUp([longer], newQuest)).toBe(newQuest);
  });
});

describe('reading progress from a save', () => {
  it('returns valid progress', () => {
    const state: QuestState = { level: 'hard', done: ['meet'], visited: ['baker'] };
    expect(parseQuest(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it('keeps progress within a step until the step is finished', () => {
    const fighting: QuestState = { done: ['meet', 'ask'], visited: [], progress: { code: 2 } };
    expect(parseQuest(JSON.parse(JSON.stringify(fighting)))).toEqual(fighting);
    expect(solve(plan, fighting, 'code')).not.toHaveProperty('progress');
  });

  it('keeps the choice of the player', () => {
    expect(parseQuest({ done: [], visited: [], chosen: 'cellar' })?.chosen).toBe('cellar');
    expect(parseQuest({ done: [], visited: [], chosen: 3 })).not.toHaveProperty('chosen');
  });

  it('gives the single number of an older save to the fight it belonged to', () => {
    const older = (done: string[]) => parseQuest({ done, visited: [], progress: 2 })?.progress;
    expect(older(['meet', 'lock'])).toEqual({ impostor: 2 });
    expect(older(['meet', 'lock', 'impostor', 'ending'])).toEqual({ 'rat-king': 2 });
  });

  it('drops damaged parts of the progress', () => {
    const read = (progress: unknown) => parseQuest({ done: [], visited: [], progress })?.progress;
    expect(read({ code: 1, door: 'open' })).toEqual({ code: 1 });
    expect(read({ code: -1 })).toBeUndefined();
    expect(read('two')).toBeUndefined();
  });

  it('drops only the damaged parts', () => {
    const damaged = { level: 'expert', done: ['meet', 7], visited: 'baker', progress: -1 };
    expect(parseQuest(damaged)).toEqual({
      done: ['meet'],
      visited: [],
    });
  });

  it.each([undefined, null, 'meet'])('returns nothing for %s', (value) => {
    expect(parseQuest(value)).toBeUndefined();
  });
});
