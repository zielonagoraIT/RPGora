import { parseSave, serialiseSave, type ParsedSave, type SaveGame } from '../core/save';
import { downloadJson } from './download';

/** Far above any real save. Stops a wrongly picked film from being read into memory. */
const MAX_FILE_BYTES = 1_000_000;

/** Hands the player a copy of the save through the browser's normal download. */
export function downloadSave(save: SaveGame, today: Date): void {
  // The hero's name stays out of the file name, where other people could see it.
  downloadJson(serialiseSave(save), `rpgora-zapis-${today.toISOString().slice(0, 10)}.json`);
}

export async function readSaveFile(file: File): Promise<ParsedSave> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, problem: 'not-a-save' };
  try {
    return parseSave(await file.text());
  } catch {
    return { ok: false, problem: 'not-a-save' };
  }
}
