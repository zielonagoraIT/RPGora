import {
  parseAdventure,
  serialiseAdventure,
  type Adventure,
  type AdventureStep,
} from './adventure';
import type { Position } from './city-map';
import { parseSave, serialiseSave, type SaveGame } from './save';

/** `solo` sees all clues. Two players on two devices see one half each. */
export const ROLES = ['solo', 'a', 'b'] as const;
export type Role = (typeof ROLES)[number];

/** An adventure being played. It has a save of its own, so the ordinary game stays as it was. */
export interface AdventureGame {
  readonly adventure: Adventure;
  readonly role: Role;
  /** How many steps are finished. They always go in order. */
  readonly done: number;
  /** A copy of the player's ordinary game, or only a hero. Nothing is ever written back to it. */
  readonly player: SaveGame;
  /** Missing until the hero has entered the city. */
  readonly place?: Position;
}

export const stepNow = ({ adventure, done }: AdventureGame): AdventureStep | undefined =>
  adventure.steps[done];

export const finishStep = (game: AdventureGame): AdventureGame => ({
  ...game,
  done: Math.min(game.done + 1, game.adventure.steps.length),
});

export function cluesFor({ cluesA, cluesB }: AdventureStep, role: Role): readonly string[] {
  if (role === 'solo') return [...cluesA, ...cluesB];
  return role === 'a' ? cluesA : cluesB;
}

export function serialiseAdventureGame({ adventure, player, ...rest }: AdventureGame): string {
  return JSON.stringify({
    ...rest,
    adventure: serialiseAdventure(adventure),
    player: serialiseSave(player),
  });
}

/** Everything is checked again, because anybody can change what a browser keeps. */
export function parseAdventureGame(
  text: string,
  places: readonly string[],
): AdventureGame | undefined {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof data !== 'object' || data === null) return undefined;
  const { adventure, player, role, done, place } = data as Record<string, unknown>;
  if (typeof adventure !== 'string' || typeof player !== 'string') return undefined;
  const [parsed, save] = [parseAdventure(adventure, places), parseSave(player)];
  const known = ROLES.find((id) => id === role);
  if (!parsed.ok || !save.ok || !known || !isCount(done)) return undefined;
  if (done > parsed.adventure.steps.length) return undefined;
  const at = parsePlace(place);
  return {
    adventure: parsed.adventure,
    role: known,
    done,
    player: save.save,
    ...(at && { place: at }),
  };
}

function parsePlace(value: unknown): Position | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { x, y } = value as Record<string, unknown>;
  return Number.isSafeInteger(x) && Number.isSafeInteger(y)
    ? { x: Number(x), y: Number(y) }
    : undefined;
}

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0;
