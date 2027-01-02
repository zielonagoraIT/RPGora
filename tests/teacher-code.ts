import { codeNumber, type TeacherKey } from '../src/core/adventure-link';

export interface TeacherCode {
  /** Secret. Whoever has it can make links. */
  readonly code: string;
  /** Goes on the list of the game, and everybody may see it. */
  readonly key: TeacherKey;
}

const toHex = (text = ''): string => Buffer.from(text, 'base64url').toString('hex');

/** A new code for every run. Real ones come from tools/teacher-code.html. */
export async function createTeacherCode(): Promise<TeacherCode> {
  const curve = { name: 'ECDSA', namedCurve: 'P-256' };
  const pair = await crypto.subtle.generateKey(curve, true, ['sign', 'verify']);
  const { d, x, y } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const key = toHex(x) + toHex(y);
  return { code: `rpgora-${codeNumber(key)}-${toHex(d)}`, key };
}
