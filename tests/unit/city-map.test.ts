import { describe, expect, it } from 'vitest';
import {
  chooseStart,
  decodeCity,
  decodeRow,
  encodeRow,
  isWalkable,
  type CityFile,
} from '../../src/core/city-map';

const file: CityFile = {
  left: -1,
  top: -2,
  width: 3,
  height: 2,
  start: { x: 0, y: -2 },
  ground: ['4x3', '4 5 4'],
  buildings: ['-1x3', '-1 7 -1'],
  edges: ['-1x3', '-1x3'],
  houses: ['-1x3', '-1x3'],
  blocked: ['0x3', '0 1 0'],
  props: [],
};

describe('map rows', () => {
  it.each([[[7, 7, 7, 2]], [[-1, -1, 0]], [[3]]])('survive writing and reading: %j', (row) => {
    expect(decodeRow(encodeRow(row), row.length)).toEqual(row);
  });

  it('are written as runs', () => {
    expect(encodeRow([7, 7, 7, 2])).toBe('7x3 2');
  });

  it.each(['7x3', '7x4 oops', ''])('refuse damaged text "%s"', (text) => {
    expect(() => decodeRow(text, 5)).toThrow(/Damaged map row/);
  });
});

describe('city map', () => {
  const map = decodeCity(file);

  it('counts positions from the anchor, not from its corner', () => {
    expect(map.layers.buildings[1]).toEqual([-1, 7, -1]);
    expect(isWalkable(map, { x: 0, y: -1 })).toBe(false);
    expect(isWalkable(map, { x: 0, y: -2 })).toBe(true);
  });

  it.each([
    { x: -2, y: -2 },
    { x: 2, y: -2 },
    { x: 0, y: -3 },
    { x: 0, y: 0 },
    { x: 0.5, y: -2 },
  ])('has nothing to stand on at $x, $y', (position) => {
    expect(isWalkable(map, position)).toBe(false);
  });

  it('starts at the wanted place only when someone can stand there', () => {
    expect(chooseStart(map, { x: 1, y: -1 })).toEqual({ x: 1, y: -1 });
    expect(chooseStart(map, { x: 0, y: -1 })).toEqual(file.start);
    expect(chooseStart(map)).toEqual(file.start);
  });

  it('refuses a file with missing rows', () => {
    expect(() => decodeCity({ ...file, edges: ['-1x3'] })).toThrow(/wrong number of rows/);
  });
});
