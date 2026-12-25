import { gardener, gardenerDialogue } from './gardener';
import type { Level, Puzzle } from '../core/puzzle';
import {
  currentStep,
  puzzleAt,
  solve,
  targets,
  visit,
  type QuestPlan,
  type QuestState,
} from '../core/quest';
import {
  cellarDialogueAt,
  cellarDoor,
  cellarGoals,
  cellarQuest,
  grapesPuzzle,
  winemaker,
  type CellarStepId,
} from './cellar-quest';
import {
  clockQuest,
  dialogueAt as clockDialogueAt,
  goals as clockGoals,
  puzzles as clockPuzzles,
  questPlaces as clockPlaces,
  residents as clockResidents,
  type Dialogue,
  type PuzzleId as ClockPuzzleId,
  type QuestPlace,
  type Resident,
  type StepId as ClockStepId,
} from './clock-quest';

export type QuestId = 'clock' | 'cellar';

/**
 * Every quest is open from the beginning, and all of them share one state in the save. Ids of
 * steps, places and puzzles therefore never repeat between quests.
 */
export const quests = [
  { id: 'clock', name: 'Zegar, który zgubił godzinę', steps: clockQuest },
  { id: 'cellar', name: 'Duchy w piwnicy', steps: cellarQuest },
] as const satisfies readonly { id: QuestId; name: string; steps: QuestPlan }[];

/** The steps of all quests. */
export const story = [...clockQuest, ...cellarQuest];
type StoryStep = (typeof story)[number];
export type StepId = ClockStepId | CellarStepId;
export type PuzzleId = ClockPuzzleId | 'grapes';

export const residents: readonly Resident[] = [...clockResidents, winemaker, gardener];
export const questPlaces: readonly QuestPlace[] = [...clockPlaces, winemaker, cellarDoor, gardener];

export const puzzles: Record<PuzzleId, Record<Level, Puzzle>> = {
  ...clockPuzzles,
  grapes: grapesPuzzle,
};

const goals: Record<StepId, string> = { ...clockGoals, ...cellarGoals };

const stepsOf = (quest: QuestId): readonly StoryStep[] =>
  quests.find(({ id }) => id === quest)?.steps ?? [];

/** What to do now in this quest, or nothing when it is over. */
export function goalOf(quest: QuestId, state: QuestState): string | undefined {
  const step = currentStep(stepsOf(quest), state);
  return step && goals[step.id];
}

/** Ids of the places this quest leads to now. One of them can be the phone. */
export const targetIds = (quest: QuestId, state: QuestState): readonly string[] =>
  targets(stepsOf(quest), state);

/** The places on the map to go to now. */
export function targetPlaces(quest: QuestId, state: QuestState): readonly QuestPlace[] {
  const wanted = targetIds(quest, state);
  return questPlaces.filter(({ id }) => wanted.includes(id));
}

/** Whether any quest needs the hero here now. */
export const isWanted = (state: QuestState, place: string): boolean =>
  quests.some(({ id }) => targetIds(id, state).includes(place));

/** The puzzle waiting at this place in any quest. */
export function puzzleHere(
  state: QuestState,
  place: string,
): NonNullable<StoryStep['puzzle']>['id'] | undefined {
  for (const { steps } of quests) {
    const puzzle = puzzleAt<StoryStep>(steps, state, place);
    if (puzzle) return puzzle;
  }
  return undefined;
}

export const visitPlace = (state: QuestState, place: string): QuestState =>
  moveOn(state, (steps) => visit(steps, state, place));

export const solvePuzzle = (state: QuestState, puzzle: string): QuestState =>
  moveOn(state, (steps) => solve(steps, state, puzzle));

/** A quest that has moved on becomes the chosen one, so the goal agrees with what just happened. */
function moveOn(state: QuestState, act: (steps: QuestPlan) => QuestState): QuestState {
  for (const { id, steps } of quests) {
    const next = act(steps);
    if (next !== state) return { ...next, chosen: id };
  }
  return state;
}

export function dialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  if (place.id === gardener.id) return gardenerDialogue(heroName);
  const inCellarQuest = place.id === winemaker.id || place.id === cellarDoor.id;
  return (inCellarQuest ? cellarDialogueAt : clockDialogueAt)(place, state, heroName);
}
