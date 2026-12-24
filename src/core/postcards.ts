/**
 * Postcards are kept as ids, in the order they were found. An id in the save can belong to a card
 * from another version of the game, so it is kept but never counted on.
 */
export type FoundPostcards = readonly string[];

export function addPostcard(found: FoundPostcards, id: string): FoundPostcards {
  return found.includes(id) ? found : [...found, id];
}

export function splitPostcards<Card extends { readonly id: string }>(
  cards: readonly Card[],
  found: FoundPostcards,
): { readonly found: readonly Card[]; readonly missing: readonly Card[] } {
  return {
    found: cards.filter(({ id }) => found.includes(id)),
    missing: cards.filter(({ id }) => !found.includes(id)),
  };
}

/** Reads the cards from a save. Anything unreadable is dropped rather than guessed. */
export function parsePostcards(value: unknown): FoundPostcards | undefined {
  if (!Array.isArray(value)) return undefined;
  return [...new Set(value.filter((id): id is string => typeof id === 'string'))];
}
