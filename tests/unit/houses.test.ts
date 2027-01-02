import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Position } from '../../src/core/city-map';
import { drawHouses, wallPart } from '../../tools/city/houses';
import { axisOf, sidesOf, simplify } from '../../tools/city/outline';
import { hex, Pixels } from '../../tools/city/pixels';
import { planCity, type Building, type CityPlan } from '../../tools/city/plan';
import { drawTileset, OUTLINE, TILE, tileOf } from '../../tools/city/tileset';

const line = (...points: readonly (readonly [number, number])[]): Position[] =>
  points.map(([x, y]) => ({ x, y }));
const square = line([2, 2], [12, 2], [12, 12], [2, 12], [2, 2]);
/** A square standing on its corner. */
const diamond = line([10, 1], [19, 10], [10, 19], [1, 10], [10, 1]);

describe('the outline of a building', () => {
  it('loses small bends and keeps corners', () => {
    const bent = line([2, 2], [7, 2.3], [12, 2], [12, 12], [2, 12], [2, 2]);
    expect(simplify(bent, 0.8)).toEqual(square);
    expect(simplify(bent, 0.1)).toEqual(bent);
  });

  it('has sides that face outwards, also around a courtyard', () => {
    const yard = line([5, 5], [9, 5], [9, 9], [5, 9], [5, 5]);
    const faces = sidesOf([square, yard]).map(({ normal: { x, y } }) => [x + 0, y + 0]);
    const [north, east, south, west] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ];
    expect(faces).toEqual([north, east, south, west, south, west, north, east]);
  });

  it('is turned like its long walls', () => {
    const slanted = line([0, 0], [8, 6], [5, 10], [-3, 4], [0, 0]);
    const { direction, length, width } = axisOf(sidesOf([slanted]));
    expect(Math.abs(direction.y / direction.x)).toBeCloseTo(6 / 8);
    expect([length, width].map(Math.round)).toEqual([10, 5]);
  });
});

describe('a wall', () => {
  const wall = { cells: 9, shops: false };
  it('has one door, in the middle', () => {
    const ground = (hasDoor: boolean) =>
      Array.from({ length: 9 }, (_, cell) => wallPart(wall, cell, 0, 4, {}, hasDoor));
    expect(ground(true).filter((part) => part === 'door-base')).toHaveLength(1);
    expect(ground(true)[4]).toBe('door-base');
    expect(ground(false)).not.toContain('door-base');
  });

  it('has shops by a pedestrian street, but not in public buildings', () => {
    const shops = { ...wall, shops: true };
    expect(wallPart(shops, 1, 0, 4, {}, true)).toBe('shop-base');
    expect(wallPart(shops, 1, 0, 4, { windows: 'plain' }, true)).not.toBe('shop-base');
  });

  it('has no windows outside its places for them', () => {
    for (const cell of [-1, 9]) expect(wallPart(wall, cell, 2, 4, {}, false)).toBe('plain');
  });
});

describe('painted houses', () => {
  const tiles = drawTileset(Pixels.load('art/kenney/rpg-urban-pack.png'), []);
  const region = { left: 500, top: 500, width: 20, height: 24 };
  const planWith = (rings: Position[], passages: CityPlan['passages'] = []): CityPlan => {
    const house: Building = {
      ...{ id: 7, levels: 2, rings: [rings] },
      ...{ minX: 1, minY: 1, maxX: 18, maxY: 18 },
    };
    return { ...planCity([], region), buildings: new Map([[7, house]]), passages };
  };
  const paint = (plan: CityPlan) => {
    const houses = drawHouses(plan, tiles);
    const colourAt = (x: number, y: number) => {
      const tile = houses.at(Math.floor(x / TILE), Math.floor(y / TILE));
      return tile ? tileOf(houses.image, tile.number).get(x % TILE, y % TILE) : [0, 0, 0, 0];
    };
    return { houses, colourAt };
  };
  const isSolid = (colour: readonly (number | undefined)[]) => colour[3] === 255;

  it('have straight walls at an angle to the grid', () => {
    const { colourAt } = paint(planWith(diamond));
    const feet = Array.from({ length: 200 }, (_, column) => {
      const x = 30 + column;
      let y = region.height * TILE - 1;
      while (y > 0 && !isSolid(colourAt(x, y))) y -= 1;
      expect(colourAt(x, y)).toEqual([...OUTLINE, 255]);
      return y;
    });
    // At 45 degrees the wall goes down by the same one pixel in every column, left of the corner.
    const steps = feet.slice(1, 120).map((y, index) => y - (feet[index] ?? 0));
    expect(new Set(steps)).toEqual(new Set([1]));
  });

  it('take a part of the tiles at their edges', () => {
    const { houses } = paint(planWith(diamond));
    expect(houses.at(10, 10)).toMatchObject({ open: false, share: 1 });
    expect(houses.at(1, 1)).toBeUndefined();
    const shares = [5, 14].map((x) => houses.at(x, 5)?.share ?? 0);
    for (const share of shares) {
      expect(share).toBeGreaterThan(0.3);
      expect(share).toBeLessThan(0.7);
    }
  });

  it('let people through a passage', () => {
    const { houses } = paint(planWith(square, [line([7, 0], [7, 20])]));
    expect(houses.at(7, 7)).toBeUndefined();
    expect(houses.at(3, 7)?.share).toBe(1);
  });

  it('keep equal tiles once', () => {
    const { houses } = paint(planWith(square));
    expect(houses.image.height).toBe(TILE);
    expect(houses.image.width).toBeLessThanOrEqual(4096);
  });
});

describe('a picture with a palette', () => {
  it('is read back the same, and refuses too many colours', () => {
    const folder = mkdtempSync(join(tmpdir(), 'rpgora-'));
    const path = join(folder, 'picture.png');
    try {
      const picture = new Pixels(5, 3).rect(1, 0, 3, 2, hex('#a9643c')).set(4, 2, hex('#3f3851'));
      picture.saveWithPalette(path);
      const read = Pixels.load(path);
      expect([read.width, read.height]).toEqual([5, 3]);
      expect(Buffer.compare(read.data, picture.data)).toBe(0);
      const colourful = new Pixels(300, 1);
      for (let x = 0; x < 300; x += 1) colourful.set(x, 0, [x % 256, x > 255 ? 1 : 0, 0]);
      expect(() => {
        colourful.saveWithPalette(path);
      }).toThrow('300 colours');
    } finally {
      rmSync(folder, { recursive: true });
    }
  });
});
