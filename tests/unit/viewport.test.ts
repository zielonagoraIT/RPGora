import { describe, expect, it } from 'vitest';
import {
  chooseRoomZoom,
  chooseZoom,
  MIN_VISIBLE_TILES,
  MIN_VISIBLE_TILES_LONG,
  MIN_ZOOM,
  roomView,
  TILE_SIZE,
} from '../../src/core/viewport';

const minimumSide = MIN_VISIBLE_TILES * TILE_SIZE;

describe('chooseZoom', () => {
  it.each([
    { screen: 'laptop', width: 1280, height: 720, zoom: 2 },
    { screen: 'full HD monitor', width: 1920, height: 1080, zoom: 4 },
    { screen: 'tablet', width: 768, height: 1024, zoom: 2 },
    // The address bar of the browser takes a part of the height.
    { screen: 'phone held upright', width: 411, height: 800, zoom: 2 },
    { screen: 'phone held sideways', width: 800, height: 340, zoom: 2 },
    { screen: 'small phone', width: 360, height: 560, zoom: 2 },
  ])('picks zoom $zoom on a $screen', ({ width, height, zoom }) => {
    expect(chooseZoom({ width, height })).toBe(zoom);
  });

  it('steps up exactly when the minimum number of tiles still fits', () => {
    expect(chooseZoom({ width: 2000, height: 3 * minimumSide - 1 })).toBe(2);
    expect(chooseZoom({ width: 2000, height: 3 * minimumSide })).toBe(3);
  });

  it('zooms out on a wide screen until the longer side shows enough too', () => {
    const minimumLength = MIN_VISIBLE_TILES_LONG * TILE_SIZE;
    expect(chooseZoom({ width: 3 * minimumLength - 1, height: 1000 })).toBe(2);
    expect(chooseZoom({ width: 3 * minimumLength, height: 1000 })).toBe(3);
  });

  it('never makes the hero tiny, even before the page has a size', () => {
    expect(chooseZoom({ width: 100, height: 100 })).toBe(MIN_ZOOM);
    expect(chooseZoom({ width: 0, height: 0 })).toBe(MIN_ZOOM);
  });
});

describe('chooseRoomZoom', () => {
  const room = { width: 17, height: 13 };

  it('shows the whole room as large as it fits', () => {
    expect(chooseRoomZoom({ width: 1280, height: 720 }, room)).toBe(3);
    expect(chooseRoomZoom({ width: 1920, height: 1080 }, room)).toBe(5);
  });

  it('prefers a visible hero to a whole room on a phone', () => {
    expect(chooseRoomZoom({ width: 411, height: 800 }, room)).toBe(MIN_ZOOM);
  });
});

describe('roomView', () => {
  const room = { width: 17, height: 13 };

  it('puts a room that fits in the middle', () => {
    expect(roomView({ width: 1280, height: 720 }, room, 2)).toEqual({
      left: -184,
      top: -76,
      width: 640,
      height: 360,
    });
  });

  it('ends at the walls on the side that does not fit', () => {
    expect(roomView({ width: 400, height: 800 }, room, 2)).toEqual({
      left: 0,
      top: -96,
      width: 272,
      height: 400,
    });
  });
});
