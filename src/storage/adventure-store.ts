import {
  parseAdventureGame,
  serialiseAdventureGame,
  type AdventureGame,
} from '../core/adventure-game';

const ADVENTURE_KEY = 'rpgora.adventure';

export interface AdventureStore {
  /** Nothing when there is no adventure, or it cannot be read. Its file can be opened again. */
  load(): AdventureGame | undefined;
  /** Returns false when the browser refused. */
  store(game: AdventureGame): boolean;
}

/** Keeps the last opened adventure beside the ordinary save and never touches that one. */
export function createAdventureStore(
  openStorage: () => Storage,
  places: readonly string[],
): AdventureStore {
  return {
    load() {
      try {
        const text = openStorage().getItem(ADVENTURE_KEY);
        return text === null ? undefined : parseAdventureGame(text, places);
      } catch {
        return undefined;
      }
    },
    store(game) {
      try {
        openStorage().setItem(ADVENTURE_KEY, serialiseAdventureGame(game));
        return true;
      } catch {
        return false;
      }
    },
  };
}
