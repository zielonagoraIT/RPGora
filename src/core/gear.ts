import { TOY_IDS, type ToyId } from './toys';

/*
 * The backpack: toys, hats, trinkets and amulets won in the city. Which of them the hero owns
 * follows from the quest and from what has been found, see `src/content/items.ts`. The save keeps only what is in use.
 */

/** Stored in saves, so never rename or remove one. */
export const HAT_IDS = [
  'postman-cap',
  'vine-wreath',
  'helmet',
  'paper-crown',
  'lamp-helmet',
  'merchant-hat',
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

export const POCKETS = 3;
/** In the bigger backpack. More buttons would not fit on a phone. */
export const MORE_POCKETS = 4;

export interface Gear {
  /** Toys at hand, in the order of their keys. */
  readonly pockets: readonly ToyId[];
  readonly hat?: HatId;
  readonly trinket?: TrinketId;
  readonly amulet?: AmuletId;
}

const oneOf = <Id extends string>(ids: readonly Id[], value: unknown): Id | undefined =>
  ids.find((id) => id === value);

const withoutRepeats = <Id>(ids: readonly Id[]): Id[] => [...new Set(ids)];

/** What the hero really uses: only owned things, and no pocket empty while there is a toy for it. */
export function gearInUse(
  saved: Gear | undefined,
  owned: readonly ItemId[],
  pocketCount: number = POCKETS,
): Gear {
  const has = (id: ItemId | undefined): boolean => id !== undefined && owned.includes(id);
  const pockets = withoutRepeats([...(saved?.pockets ?? []), ...TOY_IDS]).filter(has);
  return {
    pockets: pockets.slice(0, pocketCount),
    ...(saved?.hat && has(saved.hat) && { hat: saved.hat }),
    ...(saved?.trinket && has(saved.trinket) && { trinket: saved.trinket }),
    ...(saved?.amulet && has(saved.amulet) && { amulet: saved.amulet }),
  };
}

/** Puts a toy in the pocket of the one it replaces. */
export function swapToy(gear: Gear, out: ToyId, into: ToyId): Gear {
  if (gear.pockets.includes(into)) return gear;
  return { ...gear, pockets: gear.pockets.map((toy) => (toy === out ? into : toy)) };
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
  const { pockets, hat, trinket, amulet } = value as Record<string, unknown>;
  const toys: unknown[] = Array.isArray(pockets) ? pockets : [];
  const knownHat = oneOf(HAT_IDS, hat);
  const knownTrinket = oneOf(TRINKET_IDS, trinket);
  const knownAmulet = oneOf(AMULET_IDS, amulet);
  return {
    pockets: withoutRepeats(toys.flatMap((toy) => oneOf(TOY_IDS, toy) ?? [])),
    ...(knownHat && { hat: knownHat }),
    ...(knownTrinket && { trinket: knownTrinket }),
    ...(knownAmulet && { amulet: knownAmulet }),
  };
}
