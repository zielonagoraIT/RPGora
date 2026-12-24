import { describe, expect, it } from 'vitest';
import { puzzles } from '../../src/content/clock-quest';
import { chests } from '../../src/content/finds';
import { impostorPuzzles } from '../../src/content/impostor-puzzles';
import { cleverHelp, isRightAnswer, logicHelp, type Puzzle } from '../../src/core/puzzle';

const text = { title: '', question: '', hints: [], explanation: [] };
const [good, bad] = [
  { text: 'good', right: true },
  { text: 'bad', right: false },
];

describe('isRightAnswer', () => {
  it('needs every right option and no wrong one', () => {
    const puzzle: Puzzle = { ...text, kind: 'many', options: [good, bad, good] };
    expect(isRightAnswer(puzzle, [2, 0])).toBe(true);
    expect(isRightAnswer(puzzle, [0])).toBe(false);
    expect(isRightAnswer(puzzle, [0, 1, 2])).toBe(false);
    expect(isRightAnswer(puzzle, '02')).toBe(false);
  });

  it.each(['10:15', '10.15', '1015', ' 10 15 '])('accepts a time typed as "%s"', (typed) => {
    const puzzle: Puzzle = { ...text, kind: 'number', label: '', answer: '10:15' };
    expect(isRightAnswer(puzzle, typed)).toBe(true);
  });

  it('refuses another number and marked options', () => {
    const puzzle: Puzzle = { ...text, kind: 'number', label: '', answer: '1487' };
    expect(isRightAnswer(puzzle, '1478')).toBe(false);
    expect(isRightAnswer(puzzle, [1, 4, 8, 7])).toBe(false);
  });
});

describe('logicHelp', () => {
  const number = (answer: string): Puzzle => ({ ...text, kind: 'number', label: '', answer });

  it('points at a wrong option, and at another one after the upgrade', () => {
    const puzzle: Puzzle = { ...text, kind: 'one', options: [bad, bad, good] };
    expect(logicHelp(puzzle)).toEqual([{ wrongOption: 1 }]);
    expect(logicHelp(puzzle, 2)).toEqual([{ wrongOption: 1 }, { wrongOption: 0 }]);
  });

  it('gives the last digit of a number, and then the last two', () => {
    expect(logicHelp(number('10:15'))).toEqual([{ lastDigits: '5' }]);
    expect(logicHelp(number('10:15'), 2)).toEqual([{ lastDigits: '5' }, { lastDigits: '15' }]);
  });

  it('never gives the whole of a two-digit number, only a limit', () => {
    expect(logicHelp(number('42'), 2)).toEqual([{ lastDigits: '2' }, { lessThan: 50 }]);
    expect(logicHelp(number('40'), 2)).toEqual([{ lastDigits: '0' }, { lessThan: 50 }]);
    expect(logicHelp(number('4'), 2)).toEqual([{ lastDigits: '4' }]);
  });

  it('gives nothing without the skill', () => {
    expect(logicHelp(number('42'), 0)).toEqual([]);
  });
});

describe('cleverHelp', () => {
  it('rules out wrong options, and leaves the last one to logic', () => {
    const puzzle: Puzzle = { ...text, kind: 'one', options: [bad, good, bad, bad] };
    expect(cleverHelp(puzzle, 0)).toEqual([]);
    expect(cleverHelp(puzzle, 1)).toEqual([{ wrongOption: 0 }]);
    expect(cleverHelp(puzzle, 9)).toEqual([{ wrongOption: 0 }, { wrongOption: 2 }]);
    expect(logicHelp(puzzle)).toEqual([{ wrongOption: 3 }]);
  });

  it('leaves both options that upgraded logic crosses out', () => {
    const puzzle: Puzzle = { ...text, kind: 'one', options: [bad, good, bad, bad] };
    expect(cleverHelp(puzzle, 2, 2)).toEqual([{ wrongOption: 0 }]);
    expect(logicHelp(puzzle, 2)).toEqual([{ wrongOption: 3 }, { wrongOption: 2 }]);
  });

  it('gives the first digits of a number, but never all of them', () => {
    const puzzle: Puzzle = { ...text, kind: 'number', label: '', answer: '10:15' };
    expect(cleverHelp(puzzle, 2)).toEqual([{ firstDigits: '1' }, { firstDigits: '10' }]);
    expect(cleverHelp(puzzle, 9)).toHaveLength(3);
  });

  it('has something to say in every puzzle of the game', () => {
    const all = [
      ...Object.values(puzzles),
      ...impostorPuzzles,
      ...chests.map((chest) => chest.puzzles),
    ].flatMap(Object.values<Puzzle>);
    expect(all.filter((puzzle) => cleverHelp(puzzle, 1).length === 0)).toEqual([]);
  });
});
