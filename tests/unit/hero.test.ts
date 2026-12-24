import { describe, expect, it } from 'vitest';
import {
  defaultLook,
  findNameProblem,
  lookOptions,
  lookParts,
  randomLook,
  tidyName,
  toLook,
} from '../../src/core/hero';

describe('tidyName', () => {
  it('removes the spaces around a name and doubled spaces inside it', () => {
    expect(tidyName('  Bystra   Łucja ')).toBe('Bystra Łucja');
  });

  it('joins a letter and a separate accent, so both ways of typing "ó" are equal', () => {
    expect(tidyName('Zo\u0301zia')).toBe('Zózia');
  });
});

describe('findNameProblem', () => {
  it.each(['Ed', 'Łucja', 'Anna-Maria', "D'Artagnan", 'Żółw 007', 'Абвгд', 'A'.repeat(16)])(
    'accepts "%s"',
    (name) => {
      expect(findNameProblem(name)).toBeUndefined();
    },
  );

  it.each([
    ['', 'too-short'],
    ['A', 'too-short'],
    ['A'.repeat(17), 'too-long'],
    ['007', 'wrong-characters'],
    ['<b>Ala</b>', 'wrong-characters'],
    ['ala@example.com', 'wrong-characters'],
  ])('rejects "%s" as %s', (name, problem) => {
    expect(findNameProblem(name)).toBe(problem);
  });
});

describe('toLook', () => {
  it('keeps every known choice', () => {
    const look = {
      skin: 'cocoa',
      hairStyle: 'long',
      hairColour: 'pink',
      top: 'white',
      trousers: 'olive',
    };
    expect(toLook(look)).toEqual(look);
  });

  it('replaces only the unknown and missing parts with their defaults', () => {
    expect(toLook({ hairStyle: 'bob', skin: 'glitter', top: 7 })).toEqual({
      ...defaultLook,
      hairStyle: 'bob',
    });
  });
});

describe('randomLook', () => {
  it('can reach the first and the last option of every part', () => {
    const lowest = randomLook(() => 0);
    const highest = randomLook(() => 0.999);
    for (const part of lookParts) {
      expect(lowest[part]).toBe(lookOptions[part][0]);
      expect(highest[part]).toBe(lookOptions[part].at(-1));
    }
  });
});
