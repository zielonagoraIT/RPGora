import { describe, expect, it } from 'vitest';
import {
  chronicler,
  planPieces,
  treasureDialogueAt,
  treasureHatch,
  treasureQuest,
  treasury,
  treasuryQuestions,
  whispers,
} from '../../src/content/treasury';
import {
  cellarsWithPieces,
  cellarsWithSigns,
  openCellarAt,
  usedIn,
} from '../../src/content/underground';
import { readRoom } from '../../src/core/room';
import { ASKING, drawCellar, fixturesOf, useFixture, WHISPERS } from '../../src/core/underground';

const pieces = Object.keys(planPieces);
const met = 'treasure-meet';

describe('the treasury', () => {
  it('opens after the talk with Pani Stefania and only with the whole plan', () => {
    const at = (done: readonly string[]) =>
      openCellarAt(treasureHatch.id, { done, visited: [] })?.id;
    expect(cellarsWithPieces).toHaveLength(pieces.length);
    expect(at(pieces)).toBeUndefined();
    expect(at([met, ...pieces.slice(1)])).toBeUndefined();
    expect(at([met, ...pieces])).toBe('treasury');
  });

  it('tells which pieces of the plan are missing', () => {
    const say = (place: typeof treasureHatch, done: readonly string[]) =>
      treasureDialogueAt(place, { done, visited: [] }, 'Łucja').lines.join(' ');
    const [first = '', ...others] = pieces;
    expect(say(chronicler, others)).toContain('pani Bogna');
    expect(say(chronicler, others)).not.toContain('pan Leon');
    expect(say(treasureHatch, [met, first])).toContain('pan Leon');
    expect(say(treasureHatch, [met, ...pieces])).toContain('wszystkie cztery');
    expect(say(treasureHatch, [])).toContain('korona');
    const all = [...treasureQuest.map(({ id }) => id), ...pieces];
    expect(say(chronicler, all.slice(0, 2).concat(pieces))).toContain('Kronika');
    expect(say(chronicler, all)).toContain('Zapisz ją');
  });

  const sorted = (word: string) => Array.from(word).sort().join('');

  it('has a password made of the glowing letters, each used once', () => {
    const letters = sorted(cellarsWithSigns.map(({ letter = '' }) => letter).join(''));
    for (const puzzle of Object.values(treasuryQuestions.M)) {
      if (puzzle.kind !== 'one') throw new Error('The password is one word');
      const words = puzzle.options.filter(({ text }) => sorted(text) === letters);
      expect(words).toEqual(puzzle.options.filter(({ right }) => right));
      expect(words).toHaveLength(1);
    }
  });

  it('lets the hero pass once the door and the ghost have their answers', () => {
    const tiles = (used: readonly string[]) =>
      readRoom(drawCellar(treasury, 'easy', used, true)).tiles.flat();
    expect(tiles([])).toEqual(expect.arrayContaining(['vault-door', 'merchant']));
    const answered = ASKING.reduce<readonly string[]>(useFixture, []);
    expect(tiles(answered)).not.toContain('vault-door');
    expect(tiles(answered)).not.toContain('merchant');
    expect(tiles(answered)).toContain('open-door');
  });

  it('whispers as often as the hero listens', () => {
    for (const sign of WHISPERS) {
      expect(useFixture(['1'], sign)).toEqual(['1']);
      expect(fixturesOf(treasury, []).map(({ id }) => id)).toContain(sign);
      expect(whispers[sign].length).toBeGreaterThan(0);
    }
    expect(usedIn('treasury', ['treasury:M'])).toEqual(['M']);
  });
});
