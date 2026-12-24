import { describe, expect, it } from 'vitest';
import { isRightAnswer, type Puzzle } from '../../src/core/puzzle';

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
