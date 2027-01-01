import { MAX_ADVENTURE_LENGTH, serialiseAdventure, type Adventure } from './adventure';

/**
 * Links to adventures. The whole adventure travels in the link, signed with the personal code of a
 * teacher. The game knows only the public half of each code, so nobody can read a code out of the
 * game, and taking that half off the list switches off every link made with the code.
 */

/** The public half of a code: a point on the curve P-256, x and then y, as 128 hex digits. */
export type TeacherKey = string;

export interface TeacherCode {
  /** Secret. Whoever has it can make links. */
  readonly code: string;
  /** Goes on the list of the game, and everybody may see it. */
  readonly key: TeacherKey;
}

export type SignedLink =
  | { readonly ok: true; readonly hash: string }
  | { readonly ok: false; readonly problem: 'bad-code' | 'unknown-code' | 'too-long' };

export type OpenedLink =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly problem: 'broken' | 'unknown-code' };

/** What the address of the game ends with. */
export const LINK_START = '#lekcja=';
/** In characters. Longer links get cut by some messengers; such an adventure goes as a file. */
export const MAX_LINK_LENGTH = 8000;

const CURVE = { name: 'ECDSA', namedCurve: 'P-256' } as const;
const SIGNING = { name: 'ECDSA', hash: 'SHA-256' } as const;
const KEY = /^[0-9a-f]{128}$/;
const CODE = /^rpgora-([0-9a-f]{8})-([0-9a-f]{64})$/;
/** The number of the code comes last: some programs leave a final "-" or "_" out of a link. */
const LINK = /^#lekcja=([\w-]+)\.([\w-]{86})\.([0-9a-f]{8})$/;

/** Names a code without giving it away, for example in a note about who has got it. */
export const codeNumber = (key: TeacherKey): string => key.slice(0, 8);

const findKey = (keys: readonly TeacherKey[], number: string): TeacherKey | undefined =>
  keys.find((key) => codeNumber(key) === number);

/** Reads the list of the game. Nothing means that it is not a list at all. */
export function parseTeacherKeys(text: string): readonly TeacherKey[] | undefined {
  try {
    const data = JSON.parse(text) as { readonly keys?: unknown } | null;
    if (!Array.isArray(data?.keys)) return undefined;
    return data.keys.filter((key): key is string => typeof key === 'string' && KEY.test(key));
  } catch {
    return undefined;
  }
}

export async function createTeacherCode(): Promise<TeacherCode> {
  const pair = await crypto.subtle.generateKey(CURVE, true, ['sign', 'verify']);
  const { d, x, y } = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const [secret, ...open] = [d, x, y].map((part) => toHex(fromBase64(part ?? '')));
  const key = open.join('');
  return { code: `rpgora-${codeNumber(key)}-${secret ?? ''}`, key };
}

export async function signAdventure(
  adventure: Adventure,
  typed: string,
  keys: readonly TeacherKey[],
): Promise<SignedLink> {
  // E-mails break long words, and phones begin with a capital letter.
  const [, number, secret] = CODE.exec(typed.replace(/\s/g, '').toLowerCase()) ?? [];
  if (!number || !secret) return { ok: false, problem: 'bad-code' };
  const key = findKey(keys, number);
  if (!key) return { ok: false, problem: 'unknown-code' };

  const content = toBase64(await compress(serialiseAdventure(adventure)));
  const signature = await sign(content, secret, key);
  if (!signature) return { ok: false, problem: 'bad-code' };
  const hash = `${LINK_START}${content}.${signature}.${number}`;
  return hash.length > MAX_LINK_LENGTH ? { ok: false, problem: 'too-long' } : { ok: true, hash };
}

/**
 * Gives the text of the adventure, which still has to go through the same checks as a file. Nothing
 * is unpacked before the signature proves that the link comes from a teacher.
 */
export async function openLink(hash: string, keys: readonly TeacherKey[]): Promise<OpenedLink> {
  const [, content, signature, number] = LINK.exec(hash) ?? [];
  if (!content || !signature || !number || hash.length > MAX_LINK_LENGTH) {
    return { ok: false, problem: 'broken' };
  }
  const key = findKey(keys, number);
  if (!key) return { ok: false, problem: 'unknown-code' };
  try {
    if (!(await verify(content, signature, key))) return { ok: false, problem: 'broken' };
    return { ok: true, text: await unpack(fromBase64(content)) };
  } catch {
    return { ok: false, problem: 'broken' };
  }
}

/** The first words keep a signature from ever being used for anything else. */
const signed = (content: string): Uint8Array<ArrayBuffer> =>
  new TextEncoder().encode(`rpgora-adventure-link-1:${content}`);

const publicPart = (key: TeacherKey): JsonWebKey => ({
  kty: 'EC',
  crv: CURVE.namedCurve,
  x: toBase64(fromHex(key.slice(0, 64))),
  y: toBase64(fromHex(key.slice(64))),
});

/** Nothing when the secret does not belong to the key, for example after a typing mistake. */
async function sign(content: string, secret: string, key: TeacherKey): Promise<string | undefined> {
  try {
    const jwk = { ...publicPart(key), d: toBase64(fromHex(secret)) };
    const own = await crypto.subtle.importKey('jwk', jwk, CURVE, false, ['sign']);
    const made = await crypto.subtle.sign(SIGNING, own, signed(content));
    const signature = toBase64(new Uint8Array(made));
    return (await verify(content, signature, key)) ? signature : undefined;
  } catch {
    return undefined;
  }
}

async function verify(content: string, signature: string, key: TeacherKey): Promise<boolean> {
  const open = await crypto.subtle.importKey('jwk', publicPart(key), CURVE, false, ['verify']);
  return crypto.subtle.verify(SIGNING, open, fromBase64(signature), signed(content));
}

async function compress(text: string): Promise<Uint8Array<ArrayBuffer>> {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Stops at the size of the longest adventure, because a tiny link could unpack into gigabytes. */
async function unpack(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    text += decoder.decode(value, { stream: true });
    if (text.length > MAX_ADVENTURE_LENGTH) {
      await reader.cancel();
      throw new Error('This link unpacks into more than an adventure');
    }
  }
}

const toHex = (bytes: Uint8Array): string =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const fromHex = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(text.match(/../g) ?? [], (pair) => parseInt(pair, 16));

/** The variant for addresses, without "+", "/" and "=". */
const toBase64 = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

const fromBase64 = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (letter) =>
    letter.charCodeAt(0),
  );
