import { describe, expect, it } from 'vitest';
import {
  currentStep,
  newQuest,
  parseQuest,
  puzzleAt,
  solve,
  targets,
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

  it('ends after the last puzzle', () => {
    const last = solve(plan, visitAll(newQuest, 'smith', 'baker', 'guard'), 'riddle');
    expect(solve(plan, last, 'riddle')).toBe(last);
    const over = solve(plan, last, 'code');
    expect(over.done).toEqual(['meet', 'ask', 'open']);
    expect(currentStep(plan, over)).toBeUndefined();
    expect(targets(plan, over)).toEqual([]);
    expect(visit(plan, over, 'smith')).toBe(over);
  });

  it('goes on when a later release adds a step', () => {
    const finished: QuestState = { done: ['meet', 'ask', 'open'], visited: [] };
    const longer: QuestPlan = [...plan, { id: 'fight', visits: ['cellar'] }];
    expect(targets(longer, finished)).toEqual(['cellar']);
  });
});

describe('reading progress from a save', () => {
  it('returns valid progress', () => {
    const state: QuestState = { level: 'hard', done: ['meet'], visited: ['baker'] };
    expect(parseQuest(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });

  it('keeps progress within a step until the step is finished', () => {
    const fighting: QuestState = { done: ['meet', 'ask'], visited: [], progress: 2 };
    expect(parseQuest(JSON.parse(JSON.stringify(fighting)))).toEqual(fighting);
    expect(solve(plan, fighting, 'code')).not.toHaveProperty('progress');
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
