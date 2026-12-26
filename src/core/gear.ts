import type { ToyId } from './toys';

/*
 * The backpack: toys, hats, trinkets and amulets won in the city. Which of them the hero owns
 * follows from the quest and from what has been found, see `src/content/items.ts`. The save keeps
 * only what is in use. The toy in the hand has a place of its own there.
 */

/** Stored in saves, so never rename or remove one. */
export const HAT_IDS = [
  'postman-cap',
  'vine-wreath',
  'helmet',
  'paper-crown',
  'lamp-helmet',
  'merchant-hat',
  'winemaker-hat',
] as const;
export const TRINKET_IDS = ['compass', 'reflector', 'whistle', 'thermos'] as const;
export const AMULET_IDS = [
  'cat-eye',
  'feather',
  'amber',
  'cork',
  'horseshoe',
  'padlock',
  'wooden-bat',
  'hoop',
  'golden-seed',
] as const;
export type HatId = (typeof HAT_IDS)[number];
export type TrinketId = (typeof TRINKET_IDS)[number];
export type AmuletId = (typeof AMULET_IDS)[number];
export type ItemId = ToyId | HatId | TrinketId | AmuletId;

/** What the hero wears. Older saves also list toys in pockets, which no longer mean anything. */
export interface Gear {
  readonly hat?: HatId;
  readonly trinket?: TrinketId;
  readonly amulet?: AmuletId;
}

const oneOf = <Id extends string>(ids: readonly Id[], value: unknown): Id | undefined =>
  ids.find((id) => id === value);

/** What the hero really uses: only owned things. */
export function gearInUse(saved: Gear | undefined, owned: readonly ItemId[]): Gear {
  const has = (id: ItemId | undefined): boolean => id !== undefined && owned.includes(id);
  return {
    ...(saved?.hat && has(saved.hat) && { hat: saved.hat }),
    ...(saved?.trinket && has(saved.trinket) && { trinket: saved.trinket }),
    ...(saved?.amulet && has(saved.amulet) && { amulet: saved.amulet }),
  };
}

/** Puts a hat on, or takes it off when it is already worn. */
export function toggleHat({ hat, ...rest }: Gear, chosen: HatId): Gear {
  return hat === chosen ? rest : { ...rest, hat: chosen };
}

export function toggleTrinket({ trinket, ...rest }: Gear, chosen: TrinketId): Gear {
  return trinket === chosen ? rest : { ...rest, trinket: chosen };
}

export function toggleAmulet({ amulet, ...rest }: Gear, chosen: AmuletId): Gear {
  return amulet === chosen ? rest : { ...rest, amulet: chosen };
}

/** Reads the gear from a save. Anything unreadable is dropped rather than guessed. */
export function parseGear(value: unknown): Gear | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { hat, trinket, amulet } = value as Record<string, unknown>;
  const knownHat = oneOf(HAT_IDS, hat);
  const knownTrinket = oneOf(TRINKET_IDS, trinket);
  const knownAmulet = oneOf(AMULET_IDS, amulet);
  return {
    ...(knownHat && { hat: knownHat }),
    ...(knownTrinket && { trinket: knownTrinket }),
    ...(knownAmulet && { amulet: knownAmulet }),
  };
}
