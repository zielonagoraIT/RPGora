import { parseSave, serialiseSave, type ParsedSave, type SaveGame } from '../core/save';

/** Far above any real save. Stops a wrongly picked film from being read into memory. */
const MAX_FILE_BYTES = 1_000_000;

/** Hands the player a copy of the save through the browser's normal download. */
export function downloadSave(save: SaveGame, today: Date): void {
  const url = URL.createObjectURL(new Blob([serialiseSave(save)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  // The hero's name stays out of the file name, where other people could see it.
  link.download = `rpgora-zapis-${today.toISOString().slice(0, 10)}.json`;
  link.click();
  // Safari reads the address only after the click has been handled.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}

export async function readSaveFile(file: File): Promise<ParsedSave> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, problem: 'not-a-save' };
  try {
    return parseSave(await file.text());
  } catch {
    return { ok: false, problem: 'not-a-save' };
  }
}
