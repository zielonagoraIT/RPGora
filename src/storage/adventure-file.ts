import {
  MAX_ADVENTURE_LENGTH,
  parseAdventure,
  refuseAdventure,
  type ParsedAdventure,
} from '../core/adventure';

/** A character takes at most four bytes. Stops a wrongly picked film from being read into memory. */
const MAX_FILE_BYTES = 4 * MAX_ADVENTURE_LENGTH;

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
