import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeCity, isWalkable, type Position } from '../../src/core/city-map';
import { neighbour, type Facing } from '../../src/core/movement';
import { buildCity, formatMap } from '../../tools/city/build';
import { storeys } from '../../tools/city/dress';
import { Pixels } from '../../tools/city/pixels';
import { fillPolygon, strokeLine } from '../../tools/city/raster';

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
  });

  it('are at most three in the centre', () => {
    expect(storeys(at(5, 150, 410))).toBe(3);
    expect(storeys(at(1, 150, 410))).toBe(1);
  });

  it('follow OpenStreetMap elsewhere', () => {
    expect(storeys(at(5, 330, 40))).toBe(5);
  });
});

describe('the city in the repository', () => {
  const built = buildCity();
  const map = decodeCity(built.map);

  it('is what the builder makes from the data (run `npm run city:build` after a change)', () => {
    expect(formatMap(built.map) === readFileSync('public/city/map.json', 'utf8')).toBe(true);
    expect(JSON.parse(readFileSync('public/city/sprites.json', 'utf8'))).toEqual(built.frames);
    for (const name of ['tiles', 'sprites'] as const) {
      const saved = Pixels.load(`public/city/${name}.png`);
      expect(Buffer.compare(saved.data, built[name].data), name).toBe(0);
    }
    for (const [id, picture] of Object.entries(built.postcards)) {
      const saved = Pixels.load(`public/city/postcards/${id}.png`);
      expect(Buffer.compare(saved.data, picture.data), id).toBe(0);
    }
  });

  it('has a picture for every prop', () => {
    const missing = map.props.filter(({ kind }) => !built.frames[kind]);
    expect(missing).toEqual([]);
  });

  it('lets the player walk from the start to every landmark', () => {
    const reached = new Set<string>();
    const queue: Position[] = [map.start];
    const key = ({ x, y }: Position) => `${String(x)},${String(y)}`;
    for (let position = queue.pop(); position; position = queue.pop()) {
      if (reached.has(key(position)) || !isWalkable(map, position)) continue;
      reached.add(key(position));
      for (const facing of ['up', 'down', 'left', 'right'] satisfies Facing[]) {
        queue.push(neighbour(position, facing));
      }
    }
    for (const [name, place] of Object.entries({
      'Bacchus monument': { x: 90, y: -174 },
      'Baths Tower': { x: 71, y: 64 },
      'church square': { x: -70, y: -120 },
      cathedral: { x: 130, y: -54 },
      theatre: { x: 105, y: -207 },
      philharmonic: { x: -80, y: -150 },
      museum: { x: 205, y: -365 },
    })) {
      expect(reached, name).toContain(key(place));
    }
  });
});
