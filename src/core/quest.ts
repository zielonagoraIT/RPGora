import { LEVELS, type Level } from './puzzle';

/**
 * One step of a quest: first visit every listed place, in any order, then solve the puzzle.
 * A place is a resident, a thing in the city, or something the hero carries.
 */
export interface QuestStep {
  readonly id: string;
  readonly visits: readonly string[];
  /** Places that help with the puzzle. The way leads there first, but nobody has to go. */
  readonly clues?: readonly string[];
  readonly puzzle?: { readonly id: string; readonly at: string };
}

type PuzzleIn<Step extends QuestStep> = NonNullable<Step['puzzle']>['id'];

export type QuestPlan = readonly QuestStep[];

/**
 * Finished steps are kept by id. A step added to the end of a quest in a later release is
 * therefore waiting for players who had already finished the older version.
 */
export interface QuestState {
  /** Missing until the player has chosen. */
  readonly level?: Level;
  readonly done: readonly string[];
  /** Places already visited in the unfinished steps. */
  readonly visited: readonly string[];
  /** How far puzzles with several parts have got, by the id of the puzzle. */
  readonly progress?: Readonly<Record<string, number>>;
  /** What the player has chosen to do now. The way on the screen leads there. */
  readonly chosen?: string;
}

export const newQuest: QuestState = { done: [], visited: [] };

/** The first unfinished step, or nothing when the quest is over. */
export function currentStep<Step extends QuestStep>(
  plan: readonly Step[],
  state: QuestState,
): Step | undefined {
  return plan.find(({ id }) => !state.done.includes(id));
}

/**
 * A later release can also put a step in the middle. Whoever has gone past that place keeps going
 * forward: every step before the last finished one counts as finished.
 */
export function catchUp(plans: readonly QuestPlan[], state: QuestState): QuestState {
  const isDone = ({ id }: QuestStep): boolean => state.done.includes(id);
  const skipped = plans.flatMap((plan) =>
    plan
      .filter((step, index) => !isDone(step) && plan.slice(index + 1).some(isDone))
      .map(({ id }) => id),
  );
  return skipped.length > 0 ? { ...state, done: [...state.done, ...skipped] } : state;
}

/** Where the player should go now. */
export function targets(plan: QuestPlan, state: QuestState): readonly string[] {
  const puzzle = openPuzzle(plan, state);
  if (!puzzle) return unvisited(currentStep(plan, state)?.visits, state);
  const clues = unseenClues(plan, state);
  return clues.length > 0 ? clues : [puzzle.at];
}

const unvisited = (places: readonly string[] = [], state: QuestState): readonly string[] =>
  places.filter((place) => !state.visited.includes(place));

/** The puzzle of the current step, once everything before it is done. */
function openPuzzle<Step extends QuestStep>(
  plan: readonly Step[],
  state: QuestState,
): Step['puzzle'] | undefined {
  const step = currentStep(plan, state);
  return unvisited(step?.visits, state).length === 0 ? step?.puzzle : undefined;
}

/** Places that would help with the current step and have not been visited yet. */
export function unseenClues(plan: QuestPlan, state: QuestState): readonly string[] {
  return unvisited(currentStep(plan, state)?.clues, state);
}

/** The puzzle waiting at this place. Clues may still be unseen: some players know the answer. */
export function puzzleAt<Step extends QuestStep>(
  plan: readonly Step[],
  state: QuestState,
  place: string,
): PuzzleIn<Step> | undefined {
  const puzzle = openPuzzle(plan, state);
  return puzzle?.at === place ? puzzle.id : undefined;
}

export function visit(plan: QuestPlan, state: QuestState, place: string): QuestState {
  const step = currentStep(plan, state);
  if (!step || !placesOf(step).includes(place) || state.visited.includes(place)) return state;
  const next = { ...state, visited: [...state.visited, place] };
  const finished = !step.puzzle && targets(plan, next).length === 0;
  return finished ? finish(next, step) : next;
}

export function solve(plan: QuestPlan, state: QuestState, puzzle: string): QuestState {
  const step = currentStep(plan, state);
  if (step?.puzzle?.id !== puzzle || puzzleAt(plan, state, step.puzzle.at) !== puzzle) return state;
  return finish(state, step);
}

const placesOf = ({ visits, clues = [] }: QuestStep): readonly string[] => [...visits, ...clues];

/** Other quests may be under way too, so only what belongs to this step is forgotten. */
function finish({ progress, ...state }: QuestState, step: QuestStep): QuestState {
  const left = Object.entries(progress ?? {}).filter(([puzzle]) => puzzle !== step.puzzle?.id);
  return {
    ...state,
    done: [...state.done, step.id],
    visited: state.visited.filter((place) => !placesOf(step).includes(place)),
    ...(left.length > 0 && { progress: Object.fromEntries(left) }),
  };
}

/** Reads progress from a save. Anything unreadable is dropped rather than guessed. */
export function parseQuest(value: unknown): QuestState | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { level, done, visited, progress, chosen } = value as Record<string, unknown>;
  const known = LEVELS.find((id) => id === level);
  const parts = toProgress(progress, toIds(done));
  return {
    ...(known && { level: known }),
    done: toIds(done),
    visited: toIds(visited),
    ...(parts && { progress: parts }),
    ...(typeof chosen === 'string' && { chosen }),
  };
}

/**
 * When quests came one after another, a save held a single number for the only fight that could be
 * under way: the one with Podszywacz or, after it, the one with the Rat King.
 */
function toProgress(
  value: unknown,
  done: readonly string[],
): Readonly<Record<string, number>> | undefined {
  if (isCount(value)) return { [done.includes('impostor') ? 'rat-king' : 'impostor']: value };
  if (typeof value !== 'object' || value === null) return undefined;
  const parts = Object.entries(value).filter((part): part is [string, number] => isCount(part[1]));
  return parts.length > 0 ? Object.fromEntries(parts) : undefined;
}

function toIds(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
}

function isCount(value: unknown): value is number {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}
