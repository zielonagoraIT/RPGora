import { parseTeacherKeys, type TeacherKey } from '../core/adventure-link';

/**
 * The public halves of the codes that work now. It is a file of its own, always asked for anew, so
 * that a code switched off stops working also in a game opened long ago. Nothing without a
 * connection: then the game cannot know whether a code still works.
 */
export async function loadTeacherKeys(): Promise<readonly TeacherKey[] | undefined> {
  try {
    const response = await fetch('./teacher-keys.json', { cache: 'no-store' });
    return response.ok ? parseTeacherKeys(await response.text()) : undefined;
  } catch {
    return undefined;
  }
}
