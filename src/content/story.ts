import { gardener, gardenerDialogue } from './gardener';
import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, targets, type QuestState } from '../core/quest';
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

/**
 * All quests as one list of steps, so the save needs only one state and the next quest opens when
 * the previous one is over.
 */
export const story = [...clockQuest, ...cellarQuest];
export type StepId = ClockStepId | CellarStepId;
export type PuzzleId = ClockPuzzleId | 'grapes';

export const residents: readonly Resident[] = [...clockResidents, winemaker, gardener];
export const questPlaces: readonly QuestPlace[] = [...clockPlaces, winemaker, cellarDoor, gardener];

export const puzzles: Record<PuzzleId, Record<Level, Puzzle>> = {
  ...clockPuzzles,
  grapes: grapesPuzzle,
};

const goals: Record<StepId, string> = { ...clockGoals, ...cellarGoals };
const ALL_FINISHED = 'Duchy i zegar mają spokój! Miasto jest Twoje. Ciąg dalszy nastąpi.';

export function goalOf(state: QuestState): string {
  const step = currentStep(story, state);
  return step ? goals[step.id] : ALL_FINISHED;
}

/** The places to go to now. */
export function targetPlaces(state: QuestState): readonly QuestPlace[] {
  const wanted = targets(story, state);
  return questPlaces.filter(({ id }) => wanted.includes(id));
}

export function dialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  if (place.id === gardener.id) return gardenerDialogue(heroName);
  const inCellarQuest = place.id === winemaker.id || place.id === cellarDoor.id;
  return (inCellarQuest ? cellarDialogueAt : clockDialogueAt)(place, state, heroName);
}
