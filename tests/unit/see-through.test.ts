import { describe, expect, it } from 'vitest';
import { fade, hides, SEE_THROUGH, type StandingThing } from '../../src/core/see-through';

/** A crown 80 wide and 60 high on a trunk 8 wide. Its foot is at 40, 100. */
const tree: StandingThing = {
  left: 0,
  top: 0,
  width: 80,
  height: 100,
  covers: (x, y) => y < 60 || Math.abs(x - 40) < 4,
};

describe('a tree', () => {
  it('hides the hero behind its crown', () => {
    expect(hides(tree, { x: 40, y: 50 })).toBe(true);
    expect(hides(tree, { x: 70, y: 50 })).toBe(true);
  });

  it('does not hide a hero behind its trunk, beside it or in front of it', () => {
    expect(hides(tree, { x: 40, y: 92 })).toBe(false);
    expect(hides(tree, { x: 90, y: 50 })).toBe(false);
    expect(hides({ ...tree, covers: () => true }, { x: 40, y: 116 })).toBe(false);
  });

  it('can be seen through in a moment, and comes back', () => {
    const steps = [1];
    for (let i = 0; i < 20; i += 1) steps.push(fade(steps.at(-1) ?? 1, true, 16));
    expect(steps[1]).toBeLessThan(1);
    expect(steps[1]).toBeGreaterThan(SEE_THROUGH);
    expect(steps.at(-1)).toBe(SEE_THROUGH);
    expect(fade(SEE_THROUGH, false, 1000)).toBe(1);
  });
});
