import { describe, expect, it } from 'vitest';
import { paintDrawing, type Drawing } from '../../src/core/drawing';
import {
  balloon,
  boomerang,
  bubble,
  chameleon,
  dart,
  disc,
  fighterArt,
  fighterColours,
  giantBubble,
  letter,
  paperPlane,
  toyIcons,
} from '../../src/core/fighter-art';
import { HAT_IDS } from '../../src/core/gear';
import { gearColours, hatArt, hatIcon, trinketIcons } from '../../src/core/gear-art';
import { skillColours, skillIcons } from '../../src/core/skill-art';
import { masksOf, type OpponentKind } from '../../src/core/combat';

const drawings: Drawing[] = [
  ...Object.values(fighterArt).flat(2),
  ...Object.values(toyIcons),
  ...[boomerang, dart, bubble, balloon, disc, giantBubble, chameleon, letter, paperPlane],
];

describe('fighter drawings', () => {
  it('include every mask of every boss', () => {
    for (const kind of Object.keys(fighterArt) as OpponentKind[]) {
      expect(fighterArt[kind], kind).toHaveLength(Math.max(1, masksOf(kind)));
    }
  });

  it('have straight edges and use only known colours', () => {
    for (const drawing of drawings) {
      for (const row of drawing) {
        expect(row).toHaveLength(drawing[0]?.length ?? 0);
        for (const sign of row) expect(sign === '.' || sign in fighterColours, sign).toBe(true);
      }
    }
  });

  it('of hats and trinkets are just as tidy', () => {
    const things = [
      ...Object.values(hatArt).flatMap((hat) => Object.values(hat)),
      ...Object.values(trinketIcons),
      ...HAT_IDS.map(hatIcon),
    ];
    for (const row of things.flat()) {
      expect(row).toHaveLength(16);
      for (const sign of row) expect(sign === '.' || sign in gearColours, sign).toBe(true);
    }
  });

  it('of skills are just as tidy', () => {
    for (const row of Object.values(skillIcons).flat()) {
      expect(row).toHaveLength(8);
      for (const sign of row) expect(sign === '.' || sign in skillColours, sign).toBe(true);
    }
  });

  it('are painted pixel by pixel', () => {
    expect([...paintDrawing(['.w'], { w: '#0102ff' })]).toEqual([0, 0, 0, 0, 1, 2, 255, 255]);
  });
});
