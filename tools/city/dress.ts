import { encodeRow } from '../../src/core/city-map.ts';
import type { Region } from '../../src/core/districts.ts';
import type { Houses } from './houses.ts';
import { LANDMARK_LOOKS, THREE_STOREY_CENTRE, type Look } from './landmarks.ts';
import type { Building, CityPlan, Terrain } from './plan.ts';
import { SIDE, type EdgeStyle, type Roof, type Tileset, type Wall } from './tileset.ts';
import type { Access } from './walking-area.ts';

/** In the order in which the ground next to a house is looked for: first in front of it. */
const NEIGHBOURS = [
  [0, 1],
  [1, 0],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/** A stable number from 0 to 1. The same house looks the same after every rebuild. */
export function chance(...seeds: readonly number[]): number {
  let hash = 2166136261;
  for (const seed of seeds) {
    hash = Math.imul(hash ^ (seed & 0xffff), 16777619);
    hash = Math.imul(hash ^ (seed >>> 16), 16777619);
  }
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4294967296;
}

function pick<Item>(items: readonly [Item, ...Item[]], roll: number): Item {
  return items[Math.floor(roll * items.length)] ?? items[0];
}

/** OpenStreetMap has no colours for ordinary houses, so they are drawn from the usual ones. */
export function lookOf(building: Building, region: Region): Look {
  const { id } = building;
  const known = LANDMARK_LOOKS[id];
  if (known) return known;
  const levels = storeys(building, region);
  const wall = pick<Wall>(
    ['cream', 'cream', 'yellow', 'yellow', 'peach', 'pink', 'mint', 'blue', 'grey', 'white'],
    chance(id, 1),
  );
  if (levels >= 4 && chance(id, 3) < 0.45) return { wall, roof: 'flat' };
  return {
    wall,
    roof: pick<Roof>(['red', 'red', 'orange', 'orange', 'brown', 'slate'], chance(id, 2)),
  };
}

/** Storeys to draw. Sheds and houses with fewer than three keep their own number. */
export function storeys({ levels, minX, maxX, minY, maxY }: Building, region: Region): number {
  const x = region.left + (minX + maxX) / 2;
  const y = region.top + (minY + maxY) / 2;
  const { left, top, right, bottom } = THREE_STOREY_CENTRE;
  const central = x >= left && x <= right && y >= top && y <= bottom;
  return central ? Math.min(levels, 3) : levels;
}

export interface Layers {
  readonly ground: string[];
  readonly houses: string[];
  readonly buildings: string[];
  readonly edges: string[];
}

/**
 * Turns the plan into tiles: which picture lies on each square metre. A low fence stands where
 * closed ground meets the part that is open to the hero.
 */
export function dressCity(
  plan: CityPlan,
  tiles: Tileset,
  houses: Houses,
  access: readonly (readonly Access[])[] = [],
): Layers {
  const { region, terrain, buildingAt } = plan;
  const height = terrain.length;
  const width = terrain[0]?.length ?? 0;
  const idAt = (x: number, y: number) => buildingAt[y]?.[x] ?? 0;
  const terrainAt = (x: number, y: number) => (idAt(x, y) ? undefined : terrain[y]?.[x]);

  const sides = (differs: (x: number, y: number) => boolean, x: number, y: number) =>
    (differs(x, y - 1) ? SIDE.north : 0) +
    (differs(x + 1, y) ? SIDE.east : 0) +
    (differs(x, y + 1) ? SIDE.south : 0) +
    (differs(x - 1, y) ? SIDE.west : 0);
  const edge = (style: EdgeStyle, mask: number) =>
    mask ? tiles.number(`edge-${style}-${String(mask)}`) : -1;

  const groundTile = (x: number, y: number): number => {
    const kind = terrain[y]?.[x] ?? 'yard';
    // Light bands cross the grey slabs of the market square and the promenade.
    const band = kind === 'slabs' && (x % 7 === 0 || y % 7 === 0);
    return tiles.number(band ? 'slabs-band' : kind);
  };

  const groundEdge = (x: number, y: number): number => {
    const kind = terrain[y]?.[x];
    const bordered: Partial<Record<Terrain, EdgeStyle>> = {
      asphalt: 'kerb',
      grass: 'grass',
      flowers: 'grass',
      water: 'shore',
    };
    if (access[y]?.[x] === 'closed') {
      const fence = sides((nx, ny) => access[ny]?.[nx] === 'open', x, y);
      if (fence) return edge('fence', fence);
    }
    const hedges = sides((nx, ny) => terrainAt(nx, ny) === 'hedge', x, y);
    if (kind === 'grass' && hedges) return edge('hedge', hedges);
    const style = kind && bordered[kind];
    if (!style) return -1;
    // A hedge grows out of the grass, so there is no border between them.
    const differs = (other: Terrain | undefined) =>
      other !== undefined && other !== kind && !(kind === 'grass' && other === 'hedge');
    return edge(
      style,
      sides((nx, ny) => differs(terrainAt(nx, ny)), x, y),
    );
  };

  /** What the ground is like below the edge of a house: the same as next to it. */
  const beside = (x: number, y: number): readonly [number, number] =>
    NEIGHBOURS.map(([dx, dy]) => [x + dx, y + dy] as const).find(
      ([nx, ny]) => buildingAt[ny]?.[nx] === 0,
    ) ?? [x, y];

  const layers: Layers = { ground: [], houses: [], buildings: [], edges: [] };
  for (let y = 0; y < height; y += 1) {
    const cells = Array.from({ length: width }, (_, x) => {
      const id = idAt(x, y);
      const house = houses.at(x, y);
      const painted = tiles.pictureAt(x + region.left, y + region.top);
      // A painted wall may reach a part of a metre further than the building, but not over others.
      const picture = painted && [0, painted.building].includes(id) ? painted : undefined;
      const isHidden = house?.open === false || picture?.open === false;
      const [groundX, groundY] = id ? beside(x, y) : [x, y];
      return {
        ground: isHidden ? -1 : groundTile(groundX, groundY),
        houses: house?.number ?? -1,
        buildings: picture?.number ?? -1,
        edges: id || isHidden ? -1 : groundEdge(x, y),
      };
    });
    for (const layer of ['ground', 'houses', 'buildings', 'edges'] as const) {
      layers[layer].push(encodeRow(cells.map((cell) => cell[layer])));
    }
  }
  return layers;
}
