import { describe, expect, it } from 'vitest';
import { decodeCity } from '../../src/core/city-map';
import { directionsTowards, step, type PlayerPlace } from '../../src/core/movement';

/** An open square with a wall at 1, 0. */
const map = decodeCity({
  left: -1,
  top: -1,
  width: 3,
  height: 3,
  start: { x: 0, y: 0 },
  ground: ['0x3', '0x3', '0x3'],
  buildings: ['-1x3', '-1x3', '-1x3'],
  edges: ['-1x3', '-1x3', '-1x3'],
  blocked: ['0x3', '0 0 1', '0x3'],
  props: [],
});
const middle: PlayerPlace = { x: 0, y: 0, facing: 'down' };

describe('step', () => {
  it('moves one tile and turns', () => {
    expect(step(map, middle, ['left'])).toEqual({ x: -1, y: 0, facing: 'left' });
    expect(step(map, middle, ['up'])).toEqual({ x: 0, y: -1, facing: 'up' });
  });

  it('turns towards a wall without entering it', () => {
    expect(step(map, middle, ['right'])).toEqual({ x: 0, y: 0, facing: 'right' });
  });

  it('slides along a wall when a second direction is wanted', () => {
    expect(step(map, middle, ['right', 'down'])).toEqual({ x: 0, y: 1, facing: 'down' });
  });

  it('stays at the edge of the map', () => {
    expect(step(map, { ...middle, x: -1 }, ['left'])).toMatchObject({ x: -1, y: 0 });
  });

  it('does nothing when nothing is wanted', () => {
    expect(step(map, middle, [])).toBe(middle);
  });
});

describe('directionsTowards', () => {
  it.each([
    { dx: 5, dy: 2, expected: ['right', 'down'] },
    { dx: -2, dy: -5, expected: ['up', 'left'] },
    { dx: 4, dy: 0.2, expected: ['right'] },
    { dx: 0.1, dy: 3, expected: ['down'] },
    { dx: 0.3, dy: -0.3, expected: [] },
  ])('goes $expected for $dx, $dy', ({ dx, dy, expected }) => {
    expect(directionsTowards(dx, dy)).toEqual(expected);
  });
});
