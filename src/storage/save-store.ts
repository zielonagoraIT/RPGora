import { parseSave, serialiseSave, type SaveGame } from '../core/save';

const SAVE_KEY = 'rpgora.save';
const UNREADABLE_KEY = 'rpgora.save.unreadable';

export type LoadedSave =
  | { readonly kind: 'empty' }
  | { readonly kind: 'unreadable' }
  | { readonly kind: 'found'; readonly save: SaveGame };

export interface SaveStore {
  load(): LoadedSave;
  /** Returns false when the browser refused, for example because its storage is full or blocked. */
  store(save: SaveGame): boolean;
}

/**
 * Keeps one save in the browser. `openStorage` is a function because in some privacy settings
 * merely touching `window.localStorage` throws.
 */
export function createSaveStore(openStorage: () => Storage): SaveStore {
  return {
    load() {
      try {
        const storage = openStorage();
        const text = storage.getItem(SAVE_KEY);
        if (text === null) return { kind: 'empty' };
        const parsed = parseSave(text);
        if (parsed.ok) return { kind: 'found', save: parsed.save };
        // Set aside instead of being overwritten by the next game, so it can still be rescued.
        storage.setItem(UNREADABLE_KEY, text);
        return { kind: 'unreadable' };
      } catch {
        return { kind: 'empty' };
      }
    },

    store(save) {
      try {
        openStorage().setItem(SAVE_KEY, serialiseSave(save));
        return true;
      } catch {
        return false;
      }
    },
  };
}
