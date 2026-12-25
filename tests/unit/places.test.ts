import { describe, expect, it } from 'vitest';
import type { Position } from '../../src/core/city-map';
import { arrowTowards, bearing, distance, nearest, placeInReach } from '../../src/core/places';

const here = { x: -3, y: 2 };

describe('places', () => {
  it('measures whole metres in a straight line', () => {
    expect(distance(here, { x: 0, y: 6 })).toBe(5);
  });

  it('finds the nearest place, if there is any', () => {
    const near = { x: -4, y: 2 };
    const far = { x: 9, y: 9 };
    expect(nearest([far, near], here)).toBe(near);
    expect(nearest<Position>([], here)).toBeUndefined();
  });

  it('reaches two tiles in every direction and no further', () => {
    const place = { id: 'door', x: -5, y: 4 };
    expect(placeInReach([place], here)).toBe(place);
    expect(placeInReach([{ ...place, x: -6 }], here)).toBeUndefined();
  });

  it.each([
    [1, 0, '→'],
    [5, 5, '↘'],
    [0, 3, '↓'],
    [-4, 4, '↙'],
    [-9, 1, '←'],
    [-2, -2, '↖'],
    [0, -7, '↑'],
    [3, -3, '↗'],
  ])('points from the hero by %i, %i with %s', (dx: number, dy: number, arrow: string) => {
    const there = { x: here.x + dx, y: here.y + dy };
    expect(arrowTowards(here, there)).toBe(arrow);
  });
});

describe('the exact direction', () => {
  it.each([
    { x: 5, y: 0, degrees: 0 },
    { x: 0, y: 5, degrees: 90 },
    { x: -5, y: 0, degrees: 180 },
    { x: 3, y: -3, degrees: -45 },
  ])('to $x, $y is $degrees degrees', ({ x, y, degrees }) => {
    expect(bearing({ x: 0, y: 0 }, { x, y })).toBeCloseTo(degrees);
  });
});
