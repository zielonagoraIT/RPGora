import {
  MAX_ADVENTURE_LENGTH,
  parseAdventure,
  refuseAdventure,
  serialiseAdventure,
  type Adventure,
  type ParsedAdventure,
} from '../core/adventure';
import { downloadJson } from './download';

/** A character takes at most four bytes. Stops a wrongly picked film from being read into memory. */
const MAX_FILE_BYTES = 4 * MAX_ADVENTURE_LENGTH;

export function downloadAdventure(adventure: Adventure, today: Date): void {
  downloadJson(
    serialiseAdventure(adventure),
    `rpgora-przygoda-${today.toISOString().slice(0, 10)}.json`,
  );
}

/** The file is only read here, in the browser. It is never sent anywhere. */
export async function readAdventureFile(
  file: File,
  places: readonly string[],
): Promise<ParsedAdventure> {
  if (file.size > MAX_FILE_BYTES) return refuseAdventure('too-large');
  try {
    return parseAdventure(await file.text(), places);
  } catch {
    return refuseAdventure('not-json');
  }
}
