import { describe, expect, it } from 'vitest';
import {
  chooseRoomZoom,
  chooseZoom,
  MIN_VISIBLE_TILES,
  MIN_VISIBLE_TILES_LONG,
  TILE_SIZE,
} from '../../src/core/viewport';

const minimumSide = MIN_VISIBLE_TILES * TILE_SIZE;

describe('chooseZoom', () => {
  it.each([
    { screen: 'laptop', width: 1280, height: 720, zoom: 2 },
    { screen: 'full HD monitor', width: 1920, height: 1080, zoom: 4 },
    { screen: 'phone held upright', width: 412, height: 915, zoom: 2 },
    { screen: 'phone held sideways', width: 915, height: 412, zoom: 2 },
  ])('picks zoom $zoom on a $screen', ({ width, height, zoom }) => {
    expect(chooseZoom({ width, height })).toBe(zoom);
  });

  it('steps up exactly when the minimum number of tiles still fits', () => {
    expect(chooseZoom({ width: 2000, height: 2 * minimumSide - 1 })).toBe(1);
    expect(chooseZoom({ width: 2000, height: 2 * minimumSide })).toBe(2);
  });

  it('zooms out on a wide screen until the longer side shows enough too', () => {
    const minimumLength = MIN_VISIBLE_TILES_LONG * TILE_SIZE;
    expect(chooseZoom({ width: 3 * minimumLength - 1, height: 1000 })).toBe(2);
    expect(chooseZoom({ width: 3 * minimumLength, height: 1000 })).toBe(3);
  });

  it('never drops below 1, even before the page has a size', () => {
    expect(chooseZoom({ width: 100, height: 100 })).toBe(1);
    expect(chooseZoom({ width: 0, height: 0 })).toBe(1);
  });
});

describe('chooseRoomZoom', () => {
  const room = { width: 17, height: 13 };

  it('shows the whole room as large as it fits', () => {
    expect(chooseRoomZoom({ width: 1280, height: 720 }, room)).toBe(3);
    expect(chooseRoomZoom({ width: 412, height: 839 }, room)).toBe(1);
  });

  it('never shrinks pixel art below its own size', () => {
    expect(chooseRoomZoom({ width: 200, height: 200 }, room)).toBe(1);
  });
});
