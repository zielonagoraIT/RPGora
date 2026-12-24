import { TOY_IDS, type ToyId } from './toys';

/*
 * The backpack: toys, hats and trinkets won in the city. Which of them the hero owns follows from
 * the quest and the postcards, see `src/content/items.ts`. The save keeps only what is in use.
 */

/** Stored in saves, so never rename or remove one. */
export const HAT_IDS = ['postman-cap', 'vine-wreath', 'helmet', 'paper-crown'] as const;
export const TRINKET_IDS = ['compass', 'reflector'] as const;
export type HatId = (typeof HAT_IDS)[number];
export type TrinketId = (typeof TRINKET_IDS)[number];
export type ItemId = ToyId | HatId | TrinketId;

/** As many as there are keys to choose a toy, and room for buttons on a phone. */
export const POCKETS = 3;

export interface Gear {
  /** Toys at hand, in the order of their keys. */
  readonly pockets: readonly ToyId[];
  readonly hat?: HatId;
  readonly trinket?: TrinketId;
}

const oneOf = <Id extends string>(ids: readonly Id[], value: unknown): Id | undefined =>
  ids.find((id) => id === value);

const withoutRepeats = <Id>(ids: readonly Id[]): Id[] => [...new Set(ids)];

/** What the hero really uses: only owned things, and no pocket empty while there is a toy for it. */
export function gearInUse(saved: Gear | undefined, owned: readonly ItemId[]): Gear {
  const has = (id: ItemId | undefined): boolean => id !== undefined && owned.includes(id);
  const pockets = withoutRepeats([...(saved?.pockets ?? []), ...TOY_IDS]).filter(has);
  return {
    pockets: pockets.slice(0, POCKETS),
    ...(saved?.hat && has(saved.hat) && { hat: saved.hat }),
    ...(saved?.trinket && has(saved.trinket) && { trinket: saved.trinket }),
  };
}

/** Puts a toy in the pocket of the one it replaces. */
export function swapToy(gear: Gear, out: ToyId, into: ToyId): Gear {
  if (gear.pockets.includes(into)) return gear;
  return { ...gear, pockets: gear.pockets.map((toy) => (toy === out ? into : toy)) };
}

/** Puts a hat on, or takes it off when it is already worn. */
export function toggleHat({ pockets, hat, trinket }: Gear, chosen: HatId): Gear {
  return { pockets, ...(trinket && { trinket }), ...(hat !== chosen && { hat: chosen }) };
}

export function toggleTrinket({ pockets, hat, trinket }: Gear, chosen: TrinketId): Gear {
  return { pockets, ...(hat && { hat }), ...(trinket !== chosen && { trinket: chosen }) };
}

/** Reads the gear from a save. Anything unreadable is dropped rather than guessed. */
export function parseGear(value: unknown): Gear | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { pockets, hat, trinket } = value as Record<string, unknown>;
  const toys: unknown[] = Array.isArray(pockets) ? pockets : [];
  const [knownHat, knownTrinket] = [oneOf(HAT_IDS, hat), oneOf(TRINKET_IDS, trinket)];
  return {
    pockets: withoutRepeats(toys.flatMap((toy) => oneOf(TOY_IDS, toy) ?? [])),
    ...(knownHat && { hat: knownHat }),
    ...(knownTrinket && { trinket: knownTrinket }),
  };
}
