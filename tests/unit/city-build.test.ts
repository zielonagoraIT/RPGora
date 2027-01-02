import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { districts, oldTown } from '../../src/content/districts';
import { decodeCity, isWalkable, type CityFile, type Position } from '../../src/core/city-map';
import { chessResidents } from '../../src/content/chess';
import { cityOpponents } from '../../src/content/combat';
import { chests, figures } from '../../src/content/finds';
import { cityFood } from '../../src/content/food';
import { postcards } from '../../src/content/postcards';
import { questPlaces, residents } from '../../src/content/story';
import { streetSpots } from '../../src/content/street';
import { buildCity, formatMap } from '../../tools/city/build';
import { storeys } from '../../tools/city/dress';
import type { OsmElement } from '../../tools/city/osm';
import { drawMaze, isInMaze, MAZE_MIDDLE } from '../../tools/city/maze';
import { Pixels } from '../../tools/city/pixels';
import { fillPolygon, strokeLine } from '../../tools/city/raster';
import { closeMap, insideOf } from '../../tools/city/walking-area';
import { planCity } from '../../tools/city/plan';
import { FACINGS, neighbour } from '../../src/core/movement';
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

describe('the maze', () => {
  const ways = new Set<string>();
  const hedges = new Set<string>();
  drawMaze(
    (x, y) => ways.add(tileKey({ x, y })),
    (x, y) => hedges.add(tileKey({ x, y })),
  );
  const entrance = { x: 536, y: -12 };

  /** Steps from the entrance to every tile of the maze, without going around outside. */
  const stepsFrom = (start: Position) => {
    const steps = new Map([[tileKey(start), 0]]);
    const queue = [start];
    for (const from of queue) {
      for (const facing of FACINGS) {
        const next = neighbour(from, facing);
        if (steps.has(tileKey(next)) || !ways.has(tileKey(next))) continue;
        steps.set(tileKey(next), (steps.get(tileKey(from)) ?? 0) + 1);
        queue.push(next);
      }
    }
    return steps;
  };

  it('can be walked everywhere, and its middle is a long way from the entrance', () => {
    const steps = stepsFrom(entrance);
    expect(steps.size).toBe(ways.size);
    expect(steps.get(tileKey(MAZE_MIDDLE))).toBeGreaterThan(200);
  });

  it('has one entrance and no other gap in the outer hedge', () => {
    const gaps = [...ways].filter((key) => {
      const [x = 0, y = 0] = key.split(',').map(Number);
      return FACINGS.some((facing) => {
        const next = tileKey(neighbour({ x, y }, facing));
        return !ways.has(next) && !hedges.has(next);
      });
    });
    for (const key of gaps) {
      const [x = 0, y = 0] = key.split(',').map(Number);
      expect(Math.abs(x - entrance.x) + Math.abs(y - entrance.y), key).toBeLessThanOrEqual(3);
    }
    expect(gaps).not.toEqual([]);
    expect(isInMaze(MAZE_MIDDLE)).toBe(true);
    expect(isInMaze({ x: 520, y: -3 })).toBe(false);
  });
});

describe('storeys of a building', () => {
  // The market square is about 130 tiles right of and 382 tiles below the corner of the map.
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
    expect(storeys(at(5, 150, 382), oldTown)).toBe(3);
    expect(storeys(at(1, 150, 382), oldTown)).toBe(1);
  });

  it('follow OpenStreetMap elsewhere', () => {
    expect(storeys(at(5, 330, 40), oldTown)).toBe(5);
  });
});

describe('the walking area', () => {
  const region = { left: 10, top: 20, width: 8, height: 3 };
  const outline = [
    { x: 10, y: 20 },
    { x: 17, y: 20 },
    { x: 17, y: 23 },
    { x: 10, y: 23 },
    { x: 10, y: 20 },
  ];

  it('ends at the outline and at every road', () => {
    const plan = planCity([], region);
    const roadAt = plan.roadAt.map((row) => row.map((_, x) => x === 4));
    const blocked = plan.roadAt.map((row) => row.map(() => 0));
    // A tree on closed ground is neither open nor closed, so no railing goes around it.
    const tree = blocked[1];
    if (tree) tree[6] = 1;
    const access = closeMap({ ...plan, roadAt }, blocked, insideOf(outline, region), {
      x: 11,
      y: 21,
    });
    // Behind the road everything is closed, also what lies inside the outline.
    expect(blocked).toEqual(Array.from({ length: 3 }, () => [0, 0, 0, 0, 1, 1, 1, 1]));
    expect(access[1]).toEqual([
      ...new Array<string>(4).fill('open'),
      'closed',
      'closed',
      undefined,
      'closed',
    ]);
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

  it.each(['old-town', 'wine-hill'] as const)(
    'has the houses that the builder paints in %s',
    (id) => {
      const pieces = built.houses[id];
      const files = readdirSync(`public/city/houses/${id}`).sort();
      expect(files).toEqual([...pieces.keys()].map((name) => `${name}.png`).sort());
      for (const [name, picture] of pieces) {
        const saved = Pixels.load(`public/city/houses/${id}/${name}.png`);
        expect(Buffer.compare(saved.data, picture.data), name).toBe(0);
      }
    },
    // Reading two hundred pictures takes longer than other tests.
    60_000,
  );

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

  it.each(maps)('hides nothing to find behind a big tree in %s', (_, map) => {
    const places: Position[] = [
      ...[...cityFood, ...cityOpponents, ...figures, ...chests, ...postcards],
      ...[...residents, ...chessResidents, ...streetSpots, ...questPlaces],
    ];
    const hiding = map.props.filter(({ kind, x, y }) => {
      const frame = built.frames[kind];
      if (!kind.startsWith('tree') || !frame) return false;
      const [width, height] = [frame.width / 32, frame.height / 32];
      // The crown takes the upper two thirds of the picture.
      const middle = y + 1 - height * 0.63;
      return places.some(
        (place) =>
          place.y < y &&
          ((place.x - x) / (width / 2)) ** 2 + ((place.y + 0.5 - middle) / (height * 0.37)) ** 2 <
            1,
      );
    });
    // Add those to `YOUNG_TREES` in tools/city/build.ts.
    expect(hiding).toEqual([]);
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
        'northern promenade': { x: 150, y: -300 },
        philharmonic: { x: -80, y: -150 },
      },
    },
    {
      id: 'wine-hill',
      places: {
        'palm house': { x: 546, y: 50 },
        'path between the vines': { x: 478, y: 85 },
        'northern park': { x: 470, y: -10 },
        'middle of the maze': MAZE_MIDDLE,
        playground: { x: 570, y: -18 },
      },
    },
  ] as const)('lets the player walk from the start to every landmark of $id', ({ id, places }) => {
    const reached = reachableIn(decodeCity(built.maps[id]));
    for (const [name, place] of Object.entries<Position>(places)) {
      expect(reached, name).toContain(tileKey(place));
    }
  });

  it.each(districts)('keeps cars away in $id, and every open tile within reach', (district) => {
    const city = decodeCity(built.maps[district.id]);
    const { elements } = JSON.parse(readFileSync(`data/osm/${district.id}.json`, 'utf8')) as {
      elements: OsmElement[];
    };
    const { roadAt } = planCity(elements, district);
    const reached = reachableIn(city);
    // A save made on closed ground then starts on the market square or by the bus stop instead of behind a fence.
    const open = city.blocked.flatMap((row, y) =>
      row.flatMap((value, x) => (value === 0 ? [{ x, y }] : [])),
    );
    expect(open).toHaveLength(reached.size);
    expect(open.filter(({ x, y }) => roadAt[y]?.[x])).toEqual([]);
  });
});
