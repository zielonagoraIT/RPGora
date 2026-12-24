import { describe, expect, it } from 'vitest';
import type { PlayerPlace } from '../../src/core/movement';
import { seenAt, standAt, walk } from '../../src/core/walker';

const start: PlayerPlace = { x: 0, y: 0, facing: 'down' };
const goRight = (from: PlayerPlace): PlayerPlace => ({ x: from.x + 1, y: from.y, facing: 'right' });

describe('walk', () => {
  it('glides to the next tile', () => {
    const begun = walk(standAt(start), 16, 100, goRight);
    expect(begun.place.x).toBe(1);
    expect(seenAt(begun, 100).x).toBe(0);
    expect(seenAt(walk(begun, 50, 100, goRight), 100).x).toBe(0.5);
  });

  it('carries leftover time to the next step', () => {
    const begun = walk(standAt(start), 16, 100, goRight);
    const second = walk(begun, 130, 100, goRight);
    expect(second.place.x).toBe(2);
    expect(seenAt(second, 100).x).toBeCloseTo(1.3);
  });

  it('stands when there is nowhere to go, but still turns', () => {
    const turned = walk(standAt(start), 16, 100, (from) => ({ ...from, facing: 'up' }));
    expect(turned).toEqual(standAt({ ...start, facing: 'up' }));
    expect(seenAt(turned, 100)).toEqual({ x: 0, y: 0 });
  });
});
