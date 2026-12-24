import { describe, expect, it } from 'vitest';
import { defaultLook } from '../../src/core/hero';
import { serialiseSave, type SaveGame } from '../../src/core/save';
import { createSaveStore } from '../../src/storage/save-store';

const save: SaveGame = { hero: { name: 'Ala', look: defaultLook } };

function fakeStorage(items = new Map<string, string>()): Storage {
  return {
    get length() {
      return items.size;
    },
    clear: () => {
      items.clear();
    },
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => {
      items.delete(key);
    },
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

describe('save store', () => {
  it('is empty on the first visit', () => {
    expect(createSaveStore(() => fakeStorage()).load()).toEqual({ kind: 'empty' });
  });

  it('finds the game again on the next visit', () => {
    const storage = fakeStorage();
    expect(createSaveStore(() => storage).store(save)).toBe(true);
    expect(createSaveStore(() => storage).load()).toEqual({ kind: 'found', save });
  });

  it('sets an unreadable save aside, so a new game does not destroy it', () => {
    const newer = serialiseSave(save).replace('"version": 1', '"version": 99');
    const items = new Map([['rpgora.save', newer]]);
    const store = createSaveStore(() => fakeStorage(items));

    expect(store.load()).toEqual({ kind: 'unreadable' });
    store.store(save);

    expect([...items.values()]).toContain(newer);
    expect(store.load()).toEqual({ kind: 'found', save });
  });

  it('reports a full storage instead of failing', () => {
    const full = fakeStorage();
    full.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    expect(createSaveStore(() => full).store(save)).toBe(false);
  });

  it('survives a browser that blocks storage altogether', () => {
    const store = createSaveStore(() => {
      throw new Error('SecurityError');
    });
    expect(store.load()).toEqual({ kind: 'empty' });
    expect(store.store(save)).toBe(false);
  });
});
