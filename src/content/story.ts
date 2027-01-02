import { trainer } from './trainer';
import { gardener, gardenerDialogue } from './gardener';
import {
  cork,
  fountainDialogueAt,
  fountainGoals,
  fountainPlaces,
  fountainPuzzles,
  fountainQuest,
  flautist,
  type FountainPuzzleId,
  type FountainStepId,
} from './fountain-quest';
import {
  baker,
  flocksNow,
  pigeonDialogueAt,
  pigeonGoals,
  pigeonPuzzles,
  pigeonQuest,
  type PigeonPuzzleId,
  type PigeonStepId,
} from './pigeon-quest';
import {
  leverDialogueAt,
  leverGoals,
  leverPlaces,
  leverQuest,
  guide,
  type LeverStepId,
} from './lever-cellar';
import {
  keyDialogueAt,
  keyGoals,
  keyPlaces,
  keyQuest,
  locksmith,
  type KeyStepId,
} from './key-cellar';
import {
  chronicler,
  treasureDialogueAt,
  treasureGoals,
  treasurePlaces,
  treasureQuest,
  type TreasureStepId,
} from './treasury';
import {
  barrelDialogueAt,
  barrelGoals,
  barrelPlaces,
  barrelQuest,
  cooper,
  type BarrelStepId,
} from './barrel-cellar';
import {
  batExpert,
  coolCellarPuzzle,
  darkDialogueAt,
  darkGoals,
  darkPlaces,
  darkQuest,
  type DarkPuzzleId,
  type DarkStepId,
} from './dark-cellar';
import type { Level, Puzzle } from '../core/puzzle';
import {
  catchUp,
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
  type Destination,
  type Dialogue,
  type PuzzleId as ClockPuzzleId,
  type QuestPlace,
  type Resident,
  type StepId as ClockStepId,
} from './clock-quest';

export type QuestId =
  'clock' | 'cellar' | 'pigeons' | 'fountain' | 'levers' | 'keys' | 'dark' | 'barrels' | 'treasure';

/**
 * Every quest can be begun at any time, and all of them share one state in the save. Ids of
 * steps, places and puzzles therefore never repeat between quests.
 */
export const quests = [
  { id: 'clock', name: 'Zegar, który zgubił godzinę', steps: clockQuest },
  { id: 'cellar', name: 'Duchy w piwnicy', steps: cellarQuest },
  { id: 'pigeons', name: 'Gołębie kontra precle', steps: pigeonQuest },
  { id: 'fountain', name: 'Fontanna bez wody', steps: fountainQuest },
  { id: 'levers', name: 'Stukanie pod brukiem', steps: leverQuest },
  { id: 'keys', name: 'Klucze pana Leona', steps: keyQuest },
  { id: 'dark', name: 'Kto zgasił światło?', steps: darkQuest },
  { id: 'barrels', name: 'Beczki nie na miejscu', steps: barrelQuest },
  { id: 'treasure', name: 'Szept skarbca', steps: treasureQuest },
] as const satisfies readonly { id: QuestId; name: string; steps: QuestPlan }[];

/** The steps of all quests. */
export const story = [
  ...clockQuest,
  ...cellarQuest,
  ...pigeonQuest,
  ...fountainQuest,
  ...leverQuest,
  ...keyQuest,
  ...darkQuest,
  ...barrelQuest,
  ...treasureQuest,
];
type StoryStep = (typeof story)[number];
export type StepId =
  | ClockStepId
  | CellarStepId
  | PigeonStepId
  | FountainStepId
  | LeverStepId
  | KeyStepId
  | DarkStepId
  | BarrelStepId
  | TreasureStepId;
export type PuzzleId = ClockPuzzleId | 'grapes' | PigeonPuzzleId | FountainPuzzleId | DarkPuzzleId;

export const residents: readonly Resident[] = [
  ...clockResidents,
  winemaker,
  gardener,
  baker,
  flautist,
  trainer,
  guide,
  locksmith,
  batExpert,
  cooper,
  chronicler,
];
export const questPlaces: readonly QuestPlace[] = [
  ...clockPlaces,
  winemaker,
  cellarDoor,
  gardener,
  baker,
  ...fountainPlaces,
  ...leverPlaces,
  ...keyPlaces,
  ...darkPlaces,
  ...barrelPlaces,
  ...treasurePlaces,
];

export const puzzles: Record<PuzzleId, Record<Level, Puzzle>> = {
  ...clockPuzzles,
  grapes: grapesPuzzle,
  'cool-cellar': coolCellarPuzzle,
  ...pigeonPuzzles,
  ...fountainPuzzles,
};

/** False for goals reached elsewhere, such as a fight in a room or a find in a cellar. */
export const isPuzzle = (id: string): id is PuzzleId => Object.hasOwn(puzzles, id);

const goals: Record<StepId, string> = {
  ...clockGoals,
  ...cellarGoals,
  ...pigeonGoals,
  ...fountainGoals,
  ...leverGoals,
  ...keyGoals,
  ...darkGoals,
  ...barrelGoals,
  ...treasureGoals,
};

const stepsOf = (quest: QuestId): readonly StoryStep[] =>
  quests.find(({ id }) => id === quest)?.steps ?? [];

/** What to do now in this quest, or nothing when it is over. */
export function goalOf(quest: QuestId, state: QuestState): string | undefined {
  const step = currentStep(stepsOf(quest), state);
  return step && goals[step.id];
}

/** Whether the hero has done anything in this quest. */
export const hasBegun = (quest: QuestId, { done, visited }: QuestState): boolean =>
  stepsOf(quest).some(
    ({ id, visits }) => done.includes(id) || visits.some((place) => visited.includes(place)),
  );

/** Ids of the places this quest leads to now. One of them can be the phone. */
export const targetIds = (quest: QuestId, state: QuestState): readonly string[] =>
  targets(stepsOf(quest), state);

/** The places on the map to go to now. A flock of pigeons is one too, though nobody talks to it. */
export function targetPlaces(quest: QuestId, state: QuestState): readonly Destination[] {
  const wanted = targetIds(quest, state);
  const places = questPlaces.filter(({ id }) => wanted.includes(id));
  return quest === 'pigeons' ? [...places, ...flocksNow(state)] : places;
}

/** The places where the hero can do something now. The cork cannot be picked up twice. */
export const usablePlaces = (state: QuestState): readonly QuestPlace[] =>
  questPlaces.filter(({ id }) => id !== cork.id || isWanted(state, id));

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

/** Progress from a save of an older version, whose quests could have fewer steps. */
export const catchUpStory = (state: QuestState): QuestState =>
  catchUp(
    quests.map(({ steps }) => steps),
    state,
  );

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
  if (place.id === baker.id) return pigeonDialogueAt(state, heroName);
  if (fountainPlaces.includes(place)) return fountainDialogueAt(place, state, heroName);
  if (leverPlaces.includes(place)) return leverDialogueAt(place, state, heroName);
  if (keyPlaces.includes(place)) return keyDialogueAt(place, state, heroName);
  if (darkPlaces.includes(place)) return darkDialogueAt(place, state, heroName);
  if (barrelPlaces.includes(place)) return barrelDialogueAt(place, state, heroName);
  if (treasurePlaces.includes(place)) return treasureDialogueAt(place, state, heroName);
  const inCellarQuest = place.id === winemaker.id || place.id === cellarDoor.id;
  return (inCellarQuest ? cellarDialogueAt : clockDialogueAt)(place, state, heroName);
}
