import { exactDistance, type Position } from './city-map';

/*
 * Little scenes that happen on the way: somebody has a riddle, somebody has lost a dog. A few are
 * on at a time, always at a spot near the hero but out of sight, so the street is never empty and
 * nobody appears out of thin air. Everything counts the hero's steps, not the time.
 */

export interface StreetPlan {
  readonly id: string;
  /** Scenes with the same person are never on together. */
  readonly who: string;
}

/** A scene standing at one of the spots. */
export interface StreetScene extends Position {
  readonly id: string;
  /** Its people stay until the hero walks away. */
  readonly over: boolean;
}

export interface Street {
  readonly on: readonly StreetScene[];
  /** Ids of the others, those that were on longest ago first. */
  readonly waiting: readonly string[];
  readonly finished: readonly string[];
  /** Steps before the next scene can come. */
  readonly quiet: number;
}

const MOST_AT_ONCE = 2;
/** Half of a wide screen, so scenes come and go unseen. */
export const OUT_OF_SIGHT = 20;
const FARTHEST = 45;
/** The hero is not coming back, so the scene is free to wait elsewhere. */
const LEFT_BEHIND = 60;
const APART = 15;
const STEPS_BETWEEN = 25;
const STEPS_AFTER_ONE = 40;

/** `finished` come from the save. They can happen again, but only when nothing new is left. */
export function openStreet(plans: readonly StreetPlan[], finished: readonly string[]): Street {
  return { on: [], waiting: plans.map(({ id }) => id), finished, quiet: 0 };
}

export interface StreetWalk {
  readonly plans: readonly StreetPlan[];
  readonly spots: readonly Position[];
  readonly hero: Position;
  /** Where the hero is going. A scene on the way there is better than one behind. */
  readonly towards?: Position | undefined;
}

/** Called on every step of the hero. Returns the same street when nothing has changed on it. */
export function walkStreet(street: Street, walk: StreetWalk): Street {
  const { hero } = walk;
  const stays = (scene: StreetScene): boolean =>
    exactDistance(scene, hero) <= (scene.over ? OUT_OF_SIGHT : LEFT_BEHIND);
  const gone = street.on.filter((scene) => !stays(scene));
  const now: Street =
    gone.length === 0
      ? street
      : {
          ...street,
          on: street.on.filter(stays),
          waiting: [...street.waiting, ...gone.map(({ id }) => id)],
        };
  if (now.quiet > 0) return { ...now, quiet: now.quiet - 1 };
  if (now.on.filter(({ over }) => !over).length >= MOST_AT_ONCE) return now;

  const id = nextScene(now, walk.plans);
  const spot = nextSpot(now, walk);
  if (id === undefined || !spot) return now;
  return {
    ...now,
    on: [...now.on, { id, x: spot.x, y: spot.y, over: false }],
    waiting: now.waiting.filter((other) => other !== id),
    quiet: STEPS_BETWEEN,
  };
}

export function finishScene(street: Street, id: string): Street {
  return {
    ...street,
    on: street.on.map((scene) => (scene.id === id ? { ...scene, over: true } : scene)),
    finished: street.finished.includes(id) ? street.finished : [...street.finished, id],
    quiet: STEPS_AFTER_ONE,
  };
}

function nextScene(
  { on, waiting, finished }: Street,
  plans: readonly StreetPlan[],
): string | undefined {
  const whoOf = (id: string): string | undefined => plans.find((plan) => plan.id === id)?.who;
  const busy = on.map(({ id }) => whoOf(id));
  const free = waiting.filter((id) => !busy.includes(whoOf(id)));
  return free.find((id) => !finished.includes(id)) ?? free[0];
}

function nextSpot({ on }: Street, { spots, hero, towards }: StreetWalk): Position | undefined {
  // The way to the spot counts twice, or every spot on a straight way would be equally good.
  const detour = (spot: Position): number =>
    2 * exactDistance(hero, spot) + (towards ? exactDistance(spot, towards) : 0);
  return spots
    .filter((spot) => {
      const away = exactDistance(hero, spot);
      return (
        away >= OUT_OF_SIGHT &&
        away <= FARTHEST &&
        on.every((scene) => exactDistance(scene, spot) >= APART)
      );
    })
    .reduce<Position | undefined>(
      (best, spot) => (!best || detour(spot) < detour(best) ? spot : best),
      undefined,
    );
}
