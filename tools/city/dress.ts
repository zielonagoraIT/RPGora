import { encodeRow } from '../../src/core/city-map.ts';
import type { Region } from '../../src/core/districts.ts';
import { LANDMARK_LOOKS, THREE_STOREY_CENTRE, type Look } from './landmarks.ts';
import type { Building, CityPlan, Terrain } from './plan.ts';
import {
  SIDE,
  type EdgeStyle,
  type Roof,
  type RoofPart,
  type Tileset,
  type Wall,
  type WallPart,
} from './tileset.ts';
import type { Access } from './walking-area.ts';

/** Walls take at most this share of a building, so it still looks like one from above. */
const LARGEST_WALL_SHARE = 0.67;
/** A house this close to a pedestrian street has shops on the ground floor. */
const SHOP_DISTANCE = 6;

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
function ordinaryLook(building: Building, region: Region): Look {
  const { id } = building;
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
    const style = kind && bordered[kind];
    if (!style) return -1;
    return edge(
      style,
      sides((nx, ny) => terrainAt(nx, ny) !== kind && terrainAt(nx, ny) !== undefined, x, y),
    );
  };

  /** How many tiles in a row belong to the same building, starting next to x, y. */
  const run = (x: number, y: number, dx: number, dy: number): number => {
    let length = 0;
    while (idAt(x + dx * (length + 1), y + dy * (length + 1)) === idAt(x, y)) length += 1;
    return length;
  };

  /** The building ends here to the south at open ground, not at a neighbour. */
  const facesSouth = (x: number, bottom: number, id: number) =>
    bottom + 1 < height && idAt(x, bottom) === id && idAt(x, bottom + 1) === 0;

  /** Walls that run steeply north to south would break into stripes, so they show only a roof. */
  const wallHeight = (x: number, bottom: number, levels: number): number => {
    const id = idAt(x, bottom);
    const continues = [-1, 1].some((side) =>
      [-1, 0, 1].some((shift) => facesSouth(x + side, bottom + shift, id)),
    );
    if (!facesSouth(x, bottom, id) || !continues) return 0;
    const depth = run(x, bottom, 0, -1) + 1;
    return Math.max(1, Math.min(levels + 1, Math.floor(depth * LARGEST_WALL_SHARE)));
  };

  const wallPart = (x: number, y: number, floor: number, visible: number, look: Look): WallPart => {
    const building = plan.buildings.get(idAt(x, y));
    const column = x - (building?.minX ?? 0);
    const bottom = y + floor;
    const isEnd = idAt(x - 1, y) !== idAt(x, y) || idAt(x + 1, y) !== idAt(x, y);
    const middle = Math.floor(((building?.maxX ?? 0) - (building?.minX ?? 0)) / 2);
    if (floor < 2 && visible >= 2) {
      if (column === middle) return floor === 0 ? 'door-base' : 'door-top';
      const nearStreet = Array.from({ length: SHOP_DISTANCE }, (_, i) => i + 1).some(
        (distance) => terrainAt(x, bottom + distance) === 'slabs',
      );
      if (!look.windows && nearStreet && !isEnd && Math.abs(column - middle) > 1) {
        return floor === 0 ? 'shop-base' : 'shop-top';
      }
    }
    const hasWindow = !isEnd && column % 2 === (middle + 1) % 2;
    if (look.windows === 'tall' && visible >= 3) {
      if (floor === 0) return 'base';
      if (isEnd || column % 3 !== (middle + 1) % 3) return 'plain';
      if (floor === visible - 1) return 'tall-window-top';
      return floor === visible - 2 ? 'tall-window-base' : 'plain';
    }
    // The ground floor is two tiles high, so a door fits. Only one of them has windows.
    if (floor === 1) return 'cornice';
    if (floor === 0) return hasWindow ? 'base-window' : 'base';
    return hasWindow ? 'window' : 'plain';
  };

  const roofPart = (x: number, y: number, building: Building, wall: number): RoofPart => {
    const north = run(x, y, 0, -1);
    const south = run(x, y, 0, 1) - wall;
    const west = run(x, y, -1, 0);
    const east = run(x, y, 1, 0);
    const wide = building.maxX - building.minX > building.maxY - building.minY;
    const [before, after] = wide ? [north, south] : [west, east];
    if (chance(x, y, building.id) < 0.01 && Math.min(before, after, north, south) >= 2) {
      return 'hatch';
    }
    if (before === after || before + 1 === after) return wide ? 'ridge-h' : 'ridge-v';
    return before < after ? 'light' : 'dark';
  };

  const houseTiles = (x: number, y: number): [number, number] => {
    const id = idAt(x, y);
    const building = plan.buildings.get(id);
    if (!building) throw new Error(`Building ${String(id)} is not in the plan`);
    const look = LANDMARK_LOOKS[id] ?? ordinaryLook(building, region);
    const floor = run(x, y, 0, 1);
    const visible = wallHeight(x, y + floor, look.levels ?? storeys(building, region));
    const outer = sides((nx, ny) => idAt(nx, ny) !== id, x, y);
    if (floor < visible) {
      const part = wallPart(x, y, floor, visible, look);
      const style = floor === visible - 1 ? 'eave' : 'wall';
      const wallEdge =
        style === 'eave' ? tiles.number(`edge-eave-${String(outer)}`) : edge('wall', outer);
      return [tiles.number(`wall-${look.wall}-${part}`), wallEdge];
    }
    const part = roofPart(x, y, building, visible);
    const flatPart = part === 'hatch' ? 'hatch' : 'light';
    const shown = look.roof === 'flat' ? flatPart : part;
    return [tiles.number(`roof-${look.roof}-${shown}`), edge('roof', outer)];
  };

  const ground: string[] = [];
  const buildings: string[] = [];
  const edges: string[] = [];
  for (let y = 0; y < height; y += 1) {
    const cells = Array.from({ length: width }, (_, x) => {
      const painted = tiles.pictureAt(x + region.left, y + region.top);
      // A painted wall may reach a part of a metre further than the building, but not over others.
      if (painted && [0, painted.building].includes(idAt(x, y))) {
        return [painted.open ? groundTile(x, y) : -1, painted.number, groundEdge(x, y)] as const;
      }
      if (!idAt(x, y)) return [groundTile(x, y), -1, groundEdge(x, y)] as const;
      return [-1, ...houseTiles(x, y)] as const;
    });
    ground.push(encodeRow(cells.map(([tile]) => tile)));
    buildings.push(encodeRow(cells.map(([, tile]) => tile)));
    edges.push(encodeRow(cells.map(([, , tile]) => tile)));
  }
  return { ground, buildings, edges };
}
