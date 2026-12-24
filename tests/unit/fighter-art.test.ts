import { describe, expect, it } from 'vitest';
import { paintDrawing, type Drawing } from '../../src/core/drawing';
import {
  bubble,
  chameleon,
  fighterArt,
  fighterColours,
  letter,
  maskFrames,
  paperPlane,
} from '../../src/core/fighter-art';

const drawings: Drawing[] = [
  ...Object.values(fighterArt).flat(),
  ...maskFrames.flat(),
  ...[bubble, chameleon, letter, paperPlane],
];

describe('fighter drawings', () => {
  it('have straight edges and use only known colours', () => {
    for (const drawing of drawings) {
      for (const row of drawing) {
        expect(row).toHaveLength(drawing[0]?.length ?? 0);
        for (const sign of row) expect(sign === '.' || sign in fighterColours, sign).toBe(true);
      }
    }
  });

  it('are painted pixel by pixel', () => {
    expect([...paintDrawing(['.w'], { w: '#0102ff' })]).toEqual([0, 0, 0, 0, 1, 2, 255, 255]);
  });
});
