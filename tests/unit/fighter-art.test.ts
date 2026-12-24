import { describe, expect, it } from 'vitest';
import { paintDrawing, type Drawing } from '../../src/core/drawing';
import {
  boomerang,
  bubble,
  chameleon,
  dart,
  fighterArt,
  fighterColours,
  letter,
  paperPlane,
  toyIcons,
} from '../../src/core/fighter-art';
import { MASKS } from '../../src/core/impostor';

const drawings: Drawing[] = [
  ...Object.values(fighterArt).flat(2),
  ...Object.values(toyIcons),
  ...[boomerang, dart, bubble, chameleon, letter, paperPlane],
];

describe('fighter drawings', () => {
  it('include every mask', () => {
    expect(fighterArt.impostor).toHaveLength(MASKS);
  });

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
