import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { oldTown } from '../../src/content/districts';
import { decodeCity, isWalkable, type CityFile, type Position } from '../../src/core/city-map';
import { buildCity, formatMap } from '../../tools/city/build';
import { storeys } from '../../tools/city/dress';
import { Pixels } from '../../tools/city/pixels';
import { fillPolygon, strokeLine } from '../../tools/city/raster';
import { reachableIn, tileKey } from './reachable';

const tilesOf = (draw: (visit: (x: number, y: number) => void) => void): string[] => {
  const tiles: string[] = [];
  draw((x, y) => tiles.push(`${String(x)},${String(y)}`));
  return tiles;
};
const square = (from: number, to: number): Position[] => [
  { x: from, y: from },
  { x: to, y: from },
  { x: to, y: to },
  { x: from, y: to },
  { x: from, y: from },
];

describe('drawing shapes on tiles', () => {
  it('fills tiles whose centre is inside', () => {
    expect(
      tilesOf((visit) => {
        fillPolygon([square(-1, 1)], visit);
      }),
    ).toHaveLength(4);
  });

  it('leaves a courtyard empty', () => {
    const tiles = tilesOf((visit) => {
      fillPolygon([square(0, 5), square(1, 4)], visit);
    });
    expect(tiles).toHaveLength(25 - 9);
    expect(tiles).not.toContain('2,2');
  });

  it('draws a street as wide as asked', () => {
    const line = [
      { x: 0, y: 2 },
      { x: 10, y: 2 },
    ];
    const column = tilesOf((visit) => {
      strokeLine(line, 4, visit);
    }).filter((t) => t.startsWith('5,'));
    expect(column).toEqual(['5,0', '5,1', '5,2', '5,3']);
  });
});

describe('storeys of a building', () => {
  // The market square is about 130 tiles right of and 410 tiles below the corner of the map.
  const at = (levels: number, x: number, y: number) => ({
    id: 1,
    levels,
    minX: x,
    maxX: x + 10,
    minY: y,
    maxY: y + 10,
    rings: [],
  });

  it('are at most three in the centre', () => {
    expect(storeys(at(5, 150, 410), oldTown)).toBe(3);
    expect(storeys(at(1, 150, 410), oldTown)).toBe(1);
  });

  it('follow OpenStreetMap elsewhere', () => {
    expect(storeys(at(5, 330, 40), oldTown)).toBe(5);
  });
});

describe('the city in the repository', () => {
  const built = buildCity();
  const maps: readonly (readonly [string, CityFile])[] = Object.entries(built.maps);

  it('is what the builder makes from the data (run `npm run city:build` after a change)', () => {
    for (const [id, map] of maps) {
      expect(formatMap(map) === readFileSync(`public/city/${id}.json`, 'utf8'), id).toBe(true);
    }
    expect(JSON.parse(readFileSync('public/city/sprites.json', 'utf8'))).toEqual(built.frames);
    for (const name of ['tiles', 'sprites'] as const) {
      const saved = Pixels.load(`public/city/${name}.png`);
      expect(Buffer.compare(saved.data, built[name].data), name).toBe(0);
    }
    const sign = Pixels.load('public/city/cellar-sign.png');
    expect(Buffer.compare(sign.data, built.cellarSign.data)).toBe(0);
    for (const [id, picture] of Object.entries(built.postcards)) {
      const saved = Pixels.load(`public/city/postcards/${id}.png`);
      expect(Buffer.compare(saved.data, picture.data), id).toBe(0);
    }
    const market = Pixels.load('public/city/market.png');
    expect(Buffer.compare(market.data, built.market.data)).toBe(0);
    for (const [id, picture] of Object.entries(built.overviews)) {
      const saved = Pixels.load(`public/city/${id}-overview.png`);
      expect(Buffer.compare(saved.data, picture.data), id).toBe(0);
    }
  });

  it('has the sign with grapes over the doors of every wine cellar', () => {
    const { cellarSign, frames, sprites } = built;
    const hatch = frames['cellar-hatch'];
    if (!hatch) throw new Error('There is no hatch');
    const left = hatch.x + (hatch.width - cellarSign.width) / 2;
    const top = sprites.crop(left, hatch.y, cellarSign.width, cellarSign.height);
    expect(Buffer.compare(top.data, cellarSign.data)).toBe(0);
  });

  it('has a town hall with straight walls where the hero stops', () => {
    const city = decodeCity(built.maps['old-town']);
    const free = (y: number, from: number, to: number) =>
      Array.from({ length: to - from + 1 }, (_, i) => isWalkable(city, { x: from + i, y }));
    expect(free(26, -9, 5)).not.toContain(true);
    expect(free(27, -9, 5)).not.toContain(false);
    expect(free(23, 6, 13)).not.toContain(true);
    expect(free(24, 6, 13)).not.toContain(false);
  });

  it.each(maps)('has a picture for every prop in %s', (_, map) => {
    expect(map.props.filter(({ kind }) => !built.frames[kind])).toEqual([]);
  });

  it.each([
    {
      id: 'old-town',
      places: {
        'Bacchus monument': { x: 90, y: -174 },
        'Baths Tower': { x: 71, y: 64 },
        'church square': { x: -70, y: -120 },
        cathedral: { x: 130, y: -54 },
        theatre: { x: 105, y: -207 },
        philharmonic: { x: -80, y: -150 },
        museum: { x: 205, y: -365 },
      },
    },
    {
      id: 'wine-hill',
      places: {
        'palm house': { x: 546, y: 50 },
        'path between the vines': { x: 478, y: 85 },
        'northern park': { x: 470, y: -10 },
      },
    },
  ] as const)('lets the player walk from the start to every landmark of $id', ({ id, places }) => {
    const reached = reachableIn(decodeCity(built.maps[id]));
    for (const [name, place] of Object.entries<Position>(places)) {
      expect(reached, name).toContain(tileKey(place));
    }
  });
});
