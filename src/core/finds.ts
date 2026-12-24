/*
 * What the hero finds in the city: postcards, little figures and chests. They are kept as ids, in
 * the order they were found. An id in the save can belong to a thing from another version of the
 * game, so it is kept but never counted on.
 */
export type Found = readonly string[];

/** Stored in saves, so never rename or remove one. */
export const FIGURE_IDS = [
  'kite',
  'umbrella',
  'nightcap',
  'ice-cream',
  'snail',
  'balloon-seller',
  'cactus',
  'paper-hat',
] as const;
export type FigureId = (typeof FIGURE_IDS)[number];

/** Cards come from chests, so the save does not mention them. */
export const CARD_IDS = [
  'speedway',
  'basketball',
  'marathon',
  'swimming',
  'volleyball',
  'table-tennis',
] as const;
export type CardId = (typeof CARD_IDS)[number];

export function addFound(found: Found, id: string): Found {
  return found.includes(id) ? found : [...found, id];
}

export function splitFound<Thing extends { readonly id: string }>(
  things: readonly Thing[],
  found: Found,
): { readonly found: readonly Thing[]; readonly missing: readonly Thing[] } {
  return {
    found: things.filter(({ id }) => found.includes(id)),
    missing: things.filter(({ id }) => !found.includes(id)),
  };
}

/** Reads the ids from a save. Anything unreadable is dropped rather than guessed. */
export function parseFound(value: unknown): Found | undefined {
  if (!Array.isArray(value)) return undefined;
  return [...new Set(value.filter((id): id is string => typeof id === 'string'))];
}
