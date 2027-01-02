import { describe, expect, it } from 'vitest';
import { decodeCity } from '../../src/core/city-map';
import {
  directionsTowards,
  quicker,
  ridingPace,
  runningPace,
  steadyPace,
  step,
  stepAround,
  STEP_DURATION_MS,
  type PlayerPlace,
} from '../../src/core/movement';
import { drawMap } from './open-map';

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
  houses: ['-1x3', '-1x3', '-1x3'],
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

describe('stepAround', () => {
  const walk = (
    rows: readonly string[],
    from: PlayerPlace,
    facing: PlayerPlace['facing'],
    steps: number,
  ): PlayerPlace => {
    const drawn = drawMap(rows);
    return Array.from({ length: steps }).reduce<PlayerPlace>(
      (place) => stepAround(drawn, place, [facing]),
      from,
    );
  };

  it('passes someone standing in the way and goes on', () => {
    const rows = ['.....', '..#..', '.....'];
    expect(walk(rows, { x: 1, y: 1, facing: 'right' }, 'right', 1)).toMatchObject({ x: 1, y: 2 });
    expect(walk(rows, { x: 1, y: 1, facing: 'right' }, 'right', 4)).toMatchObject({ x: 4, y: 2 });
    expect(walk(rows, { x: 3, y: 1, facing: 'left' }, 'left', 4)).toMatchObject({ x: 0, y: 2 });
  });

  it('passes on the other side when the first one is taken', () => {
    const rows = ['.....', '..#..', '.#...'];
    expect(walk(rows, { x: 1, y: 1, facing: 'right' }, 'right', 4)).toMatchObject({ x: 4, y: 0 });
  });

  it('stops at a wall, also at its corner', () => {
    const rows = ['...', '..#', '..#', '..#'];
    const place = { x: 1, y: 1, facing: 'right' } as const;
    expect(walk(rows, place, 'right', 3)).toEqual(place);
  });

  it('passes a chess player and the table on the side that is free', () => {
    const rows = ['....', '..#.', '..#.', '....'];
    expect(walk(rows, { x: 1, y: 1, facing: 'right' }, 'right', 3)).toMatchObject({ x: 3, y: 0 });
    expect(walk(rows, { x: 1, y: 2, facing: 'right' }, 'right', 3)).toMatchObject({ x: 3, y: 3 });
  });

  it('stops when there is no room on either side', () => {
    const rows = ['.#.', '..#', '.#.'];
    const place = { x: 1, y: 1, facing: 'right' } as const;
    expect(walk(rows, place, 'right', 3)).toEqual(place);
  });

  it('is a common step where nothing stands in the way', () => {
    expect(stepAround(map, middle, ['left'])).toEqual(step(map, middle, ['left']));
    expect(stepAround(map, middle, [])).toBe(middle);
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

describe('pace', () => {
  it('starts slowly enough to stop on a chosen tile, then turns into a run', () => {
    expect(runningPace(0)).toBe(steadyPace(0));
    expect(runningPace(2)).toBe(steadyPace(2));
    expect(runningPace(3)).toBeLessThan(steadyPace(3));
    expect(runningPace(50)).toBe(runningPace(3));
  });

  it('is the quickest on the skateboard, after the same careful start', () => {
    expect(ridingPace(0)).toBe(steadyPace(0));
    expect(ridingPace(3)).toBeLessThan(runningPace(3));
  });

  it('stays the same where there is no room to run', () => {
    expect(steadyPace(50)).toBe(steadyPace(0));
  });
});

it('a quicker hero needs less time for every step', () => {
  expect(quicker(steadyPace, 0)(1)).toBe(STEP_DURATION_MS);
  expect(quicker(steadyPace, 0.2)(1)).toBeCloseTo(STEP_DURATION_MS / 1.2);
});
