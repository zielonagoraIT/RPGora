import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { adventurePlaces } from '../../src/content/adventure';
import { promptExample } from '../../src/content/adventure-prompt';
import { parseAdventure, serialiseAdventure, type Adventure } from '../../src/core/adventure';
import {
  codeNumber,
  openLink,
  parseTeacherKeys,
  signAdventure,
} from '../../src/core/adventure-link';
import { exampleAdventure } from '../example-adventure';
import { createTeacherCode, type TeacherCode } from '../teacher-code';

function read(file: unknown): Adventure {
  const parsed = parseAdventure(JSON.stringify(file), adventurePlaces);
  if (!parsed.ok) throw new Error('The example is wrong');
  return parsed.adventure;
}

const adventure = read(exampleAdventure());
let teacher: TeacherCode;
let stranger: TeacherCode;

beforeAll(async () => {
  [teacher, stranger] = await Promise.all([createTeacherCode(), createTeacherCode()]);
});

async function link(from = teacher, what = adventure): Promise<string> {
  const made = await signAdventure(what, from.code, [from.key]);
  if (!made.ok) throw new Error(made.problem);
  return made.hash;
}

describe('a link to an adventure', () => {
  it('opens as the same adventure', async () => {
    const opened = await openLink(await link(), [stranger.key, teacher.key]);
    expect(opened).toEqual({ ok: true, text: serialiseAdventure(adventure) });
  });

  it('holds only characters that every messenger keeps in a link', async () => {
    expect(await link()).toMatch(/^#lekcja=[\w.-]+[0-9a-f]$/);
  });

  it('is short enough for the adventure from the prompt', async () => {
    expect((await link(teacher, read(promptExample))).length).toBeLessThan(4000);
  });

  it('does not open when its code is not on the list, or no longer', async () => {
    const refused = { ok: false, problem: 'unknown-code' };
    expect(await openLink(await link(stranger), [teacher.key])).toEqual(refused);
    expect(await openLink(await link(), [])).toEqual(refused);
  });

  it('does not open when a stranger signs it with the number of a teacher', async () => {
    const [content, signature] = (await link(stranger)).split('.');
    const forged = [content, signature, codeNumber(teacher.key)].join('.');
    expect(await openLink(forged, [teacher.key])).toEqual({ ok: false, problem: 'broken' });
  });

  it('does not open with another content, or cut short', async () => {
    const [, ...rest] = (await link()).split('.');
    const [other] = (await link(teacher, { ...adventure, title: 'Inna' })).split('.');
    for (const hash of [[other, ...rest].join('.'), (await link()).slice(0, -20), '#lekcja=']) {
      expect(await openLink(hash, [teacher.key])).toEqual({ ok: false, problem: 'broken' });
    }
  });

  it('never unpacks more than an adventure can hold', async () => {
    const huge = { ...adventure, title: 'a'.repeat(5_000_000) };
    const hash = await link(teacher, huge);
    expect(hash.length).toBeLessThan(8000);
    expect(await openLink(hash, [teacher.key])).toEqual({ ok: false, problem: 'broken' });
  });
});

describe('a code of a teacher', () => {
  it('works also with spaces and capital letters added on the way', async () => {
    const typed = ` ${teacher.code.slice(0, 30).toUpperCase()}\n${teacher.code.slice(30)} `;
    expect(await signAdventure(adventure, typed, [teacher.key])).toMatchObject({ ok: true });
  });

  it('is refused with a typing mistake', async () => {
    const last = teacher.code.endsWith('0') ? '1' : '0';
    for (const typed of ['', 'kod', teacher.code.slice(0, -1) + last]) {
      const made = await signAdventure(adventure, typed, [teacher.key]);
      expect(made).toEqual({ ok: false, problem: 'bad-code' });
    }
  });

  it('is refused when it is not on the list', async () => {
    const made = await signAdventure(adventure, stranger.code, [teacher.key]);
    expect(made).toEqual({ ok: false, problem: 'unknown-code' });
  });

  it('makes no link that would be too long', async () => {
    const noise = crypto.getRandomValues(new Uint8Array(9000));
    const title = Array.from(noise, (byte) => byte.toString(36)).join('');
    const made = await signAdventure({ ...adventure, title }, teacher.code, [teacher.key]);
    expect(made).toEqual({ ok: false, problem: 'too-long' });
  });
});

describe('the list of the game', () => {
  it('holds only correct keys with different numbers, and never a code', () => {
    const text = readFileSync('public/teacher-keys.json', 'utf8');
    const { keys } = JSON.parse(text) as { keys: string[] };
    expect(parseTeacherKeys(text)).toEqual(keys);
    expect(new Set(keys.map(codeNumber)).size).toBe(keys.length);
    expect(text).not.toContain('rpgora-');
  });

  it('leaves out what is not a key, and is nothing when it cannot be read', () => {
    expect(parseTeacherKeys(JSON.stringify({ keys: [teacher.key, 'x', 7] }))).toEqual([
      teacher.key,
    ]);
    for (const text of ['<html>', 'null', '{}']) expect(parseTeacherKeys(text)).toBeUndefined();
  });
});
