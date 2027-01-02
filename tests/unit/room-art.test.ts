import { describe, expect, it } from 'vitest';
import { DETAIL } from '../../src/core/brush';
import { GATE_COLOURS, readRoom } from '../../src/core/room';
import { baseArt, baseTiles, VERSIONS, wallColours, type Walls } from '../../src/core/room-art';
import { badgeShapes, standingArt } from '../../src/core/room-things-art';
import { paintSketch } from '../../src/core/sketch';

const SIDE = 16 * DETAIL;
const versions = Array.from({ length: VERSIONS }, (_, version) => version);
const everyWall = Object.keys(wallColours) as Walls[];

/** The colours of one column of pixels, from top to bottom. */
const columnOf = (pixels: Uint8ClampedArray, column: number): string[] =>
  Array.from({ length: SIDE }, (_, row) => {
    const at = (row * SIDE + column) * 4;
    return pixels.slice(at, at + 3).join();
  });

describe('a wall or a floor', () => {
  it.each(baseTiles)('%s fills a whole tile', (tile) => {
    for (const version of versions) {
      const { width, height, pixels } = paintSketch(baseArt(tile, 'brick', version));
      expect([width, height]).toEqual([SIDE, SIDE]);
      expect(pixels.filter((_, at) => at % 4 === 3).every((alpha) => alpha === 255)).toBe(true);
    }
  });

  it.each(['wall-face', 'floor'] as const)('%s has versions that fit together', (tile) => {
    const painted = versions.map((version) => paintSketch(baseArt(tile, 'brick', version)).pixels);
    expect(new Set(painted.map((pixels) => pixels.join())).size).toBe(VERSIONS);
    // The gap between two rows is as dark on the edge of one version as on the edge of another.
    const gaps = painted.flatMap((pixels) =>
      [0, SIDE - 1].map((column) => columnOf(pixels, column)[15]),
    );
    expect(new Set(gaps).size).toBe(1);
  });

  it('has bricks of another colour in every cellar', () => {
    const painted = everyWall.map((walls) => paintSketch(baseArt('wall-face', walls, 0)).pixels);
    expect(new Set(painted.map((pixels) => pixels.join())).size).toBe(everyWall.length);
  });
});

it.each(Object.entries(standingArt))('%s is as wide as a tile', (_, { width }) => {
  expect(width).toBe(16);
});

it('has a drawing for everything that can be in a room', () => {
  const [tiles = []] = readRoom(['.#DEblLSnmcoVWXYZvwxyzrguRGU/PABC>tTfF']).tiles;
  const drawn = new Set<string>([...baseTiles, ...Object.keys(standingArt)]);
  expect(tiles.filter((tile) => !drawn.has(tile))).toEqual([]);
});

it('gives every gate a badge of another shape, not only of another colour', () => {
  const steps = Array.from({ length: 15 }, (_, step) => (step - 7) / 6);
  const shapes = GATE_COLOURS.map((colour) =>
    steps
      .map((y) => steps.map((x) => (badgeShapes[colour](x, y) < 1 ? '*' : ' ')).join(''))
      .join('\n'),
  );
  expect(new Set(shapes).size).toBe(GATE_COLOURS.length);
  for (const shape of shapes) expect(shape.split('*').length).toBeGreaterThan(30);
});
