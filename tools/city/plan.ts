import type { Position } from '../../src/core/city-map.ts';
import type { Region } from '../../src/core/districts.ts';
import { LANDMARK_OUTLINES } from './landmarks.ts';
import { project, type OsmElement } from './osm.ts';
import { drawMaze, isInMaze } from './maze.ts';
import { fillPolygon, strokeLine, type Visit } from './raster.ts';

export type Terrain =
  | 'yard'
  | 'slabs'
  | 'sett'
  | 'asphalt'
  | 'steps'
  | 'grass'
  | 'flowers'
  | 'vines'
  | 'water'
  | 'hedge'
  | 'sand';

export interface Building {
  readonly id: number;
  readonly levels: number;
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
  /** The real outline in metres from the region corner, with any courtyards. */
  readonly rings: readonly (readonly Position[])[];
}

export interface Spot extends Position {
  readonly kind:
    'tree' | 'bench' | 'lamp' | 'bin' | 'cafe' | 'figure' | 'fountain' | 'seesaw' | 'slide';
}

/** What stands where, before anything is said about how it looks. Indexed from the region corner. */
export interface CityPlan {
  readonly region: Region;
  readonly terrain: Terrain[][];
  /** True where cars drive, apart from lanes to yards. */
  readonly roadAt: readonly (readonly boolean[])[];
  /** The OpenStreetMap id of the building on each tile, or 0. */
  readonly buildingAt: number[][];
  readonly buildings: ReadonlyMap<number, Building>;
  /** The middle of every way through a building, in metres from the region corner. */
  readonly passages: readonly (readonly Position[])[];
  readonly spots: readonly Spot[];
}

/** Metres, for streets drawn in OpenStreetMap as a line without a width. */
const STREET_WIDTHS: Readonly<Record<string, number>> = {
  pedestrian: 6,
  living_street: 5,
  residential: 6,
  service: 4,
  tertiary: 8,
  secondary: 9,
  footway: 2,
  path: 2,
  steps: 3,
  cycleway: 2,
};
/** Later entries are drawn over earlier ones. */
const STREET_ORDER = Object.keys({
  footway: 0,
  path: 0,
  cycleway: 0,
  service: 0,
  residential: 0,
  tertiary: 0,
  secondary: 0,
  living_street: 0,
  pedestrian: 0,
  steps: 0,
});
const ROADS = new Set(['residential', 'tertiary', 'secondary', 'living_street']);
const GREENERY = new Set(['grass', 'park', 'garden', 'scrub', 'wood', 'village_green', 'meadow']);
const SETT = new Set(['sett', 'cobblestone', 'unhewn_cobblestone']);
/** Other playgrounds have rubber or grass, which OpenStreetMap does not say. */
const SANDY_PLAYGROUNDS = new Set([8900735]);
const SMALLEST_BUILDING = 6;
/** Vines grow in rows from west to east, with room to walk between them and through gaps. */
const VINE_ROW_SPACING = 3;
const VINE_ROW_LENGTH = 14;
const VINE_GAP = 2;
/** Metres between a café and its tables. */
const CAFE_REACH = 16;

function spotKind(tags: OsmElement['tags']): Spot['kind'] | undefined {
  if (tags.natural === 'tree') return 'tree';
  if (tags.highway === 'street_lamp') return 'lamp';
  if (tags.artwork_type === 'statue' && tags.name?.startsWith('Bachusik')) return 'figure';
  if (tags.playground === 'seesaw' || tags.playground === 'slide') return tags.playground;
  switch (tags.amenity) {
    case 'bench':
      return 'bench';
    case 'waste_basket':
      return 'bin';
    case 'cafe':
    case 'restaurant':
    case 'ice_cream':
      return 'cafe';
    case 'fountain':
      return 'fountain';
    default:
      return undefined;
  }
}

function streetTerrain(tags: OsmElement['tags']): Terrain {
  if (tags.highway === 'steps') return 'steps';
  if (tags.surface && SETT.has(tags.surface)) return 'sett';
  if (tags.surface === 'asphalt') return 'asphalt';
  if (tags.surface === 'paving_stones') return 'slabs';
  return ['residential', 'tertiary', 'secondary', 'service'].includes(tags.highway ?? '')
    ? 'asphalt'
    : 'slabs';
}

function ringsOf(id: number, lines: OsmElement['lines']): (readonly Position[])[] {
  const corrected = LANDMARK_OUTLINES[id];
  return corrected ? [corrected] : lines.map((line) => line.map(project));
}

/** The closest tile that passes the test, or nothing when it is too far away. */
function nearest(x: number, y: number, test: (x: number, y: number) => boolean) {
  let best: Position | undefined;
  let bestDistance = CAFE_REACH ** 2 + 1;
  for (let dy = -CAFE_REACH; dy <= CAFE_REACH; dy += 1) {
    for (let dx = -CAFE_REACH; dx <= CAFE_REACH; dx += 1) {
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance && test(x + dx, y + dy)) {
        best = { x: x + dx, y: y + dy };
        bestDistance = distance;
      }
    }
  }
  return best;
}

/** Asphalt without traffic inside `walkingArea` is paved, so that nothing there looks like a street. */
export function planCity(
  elements: readonly OsmElement[],
  region: Region,
  walkingArea?: readonly (readonly boolean[])[],
): CityPlan {
  const { left, top, width, height } = region;
  const terrain = Array.from({ length: height }, () => new Array<Terrain>(width).fill('yard'));
  const buildingAt = Array.from({ length: height }, () => new Array<number>(width).fill(0));
  const roadAt = Array.from({ length: height }, () => new Array<boolean>(width).fill(false));
  const inside = (visit: Visit): Visit => {
    return (x, y) => {
      if (x >= left && y >= top && x < left + width && y < top + height) visit(x - left, y - top);
    };
  };
  const paint = (kind: Terrain): Visit =>
    inside((x, y) => {
      const row = terrain[y];
      if (row) row[x] = kind;
    });

  const paintStreet = (tags: OsmElement['tags']): Visit => {
    const isRoad = ROADS.has(tags.highway ?? '');
    const surface = streetTerrain(tags);
    return inside((x, y) => {
      const [ground, line] = [terrain[y], roadAt[y]];
      if (!ground || !line) return;
      const isPaved = !isRoad && surface === 'asphalt' && walkingArea?.[y]?.[x];
      ground[x] = isPaved ? 'slabs' : surface;
      line[x] = isRoad;
    });
  };

  const shapes = elements
    .filter(({ type }) => type !== 'node')
    // Underground car parks and other things a walker cannot see.
    .filter(({ tags }) => tags.location !== 'underground' && !tags.layer?.startsWith('-'))
    .map(({ id, tags, lines }) => ({ id, tags, rings: ringsOf(id, lines) }))
    // The maze is drawn with its own ways.
    .filter(({ tags, rings }) => !tags.highway || !rings.flat().every(isInMaze));
  const isArea = ({ tags, rings }: (typeof shapes)[number]) =>
    tags.area === 'yes' || rings.length > 1;

  for (const shape of shapes) {
    const { tags, rings } = shape;
    if ([tags.landuse, tags.leisure, tags.natural].some((tag) => tag && GREENERY.has(tag))) {
      fillPolygon(rings, paint('grass'));
    }
  }
  for (const { id, rings } of shapes) {
    if (SANDY_PLAYGROUNDS.has(id)) fillPolygon(rings, paint('sand'));
  }
  const [grass, vines] = [paint('grass'), paint('vines')];
  for (const { tags, rings } of shapes) {
    if (tags.landuse !== 'vineyard') continue;
    fillPolygon(rings, (x, y) => {
      const inRow = y % VINE_ROW_SPACING === 0 && Math.abs(x) % VINE_ROW_LENGTH >= VINE_GAP;
      (inRow ? vines : grass)(x, y);
    });
  }
  for (const shape of shapes) {
    if (shape.tags.highway && isArea(shape)) {
      fillPolygon(shape.rings, paintStreet(shape.tags));
    }
  }
  for (const kind of STREET_ORDER) {
    for (const shape of shapes) {
      if (shape.tags.highway !== kind || isArea(shape) || shape.tags.tunnel) continue;
      const lineWidth = Number(shape.tags.width) || (STREET_WIDTHS[kind] ?? 3);
      for (const line of shape.rings) strokeLine(line, lineWidth, paintStreet(shape.tags));
    }
  }
  // Where a corrected building leaves a strip that OpenStreetMap covers, the paving goes on.
  for (const { id, lines } of elements) {
    if (LANDMARK_OUTLINES[id])
      fillPolygon(
        lines.map((line) => line.map(project)),
        paint('slabs'),
      );
  }
  for (const { tags, rings } of shapes) {
    if (tags.landuse === 'flowerbed') fillPolygon(rings, paint('flowers'));
    if (tags.natural === 'water' || tags.amenity === 'fountain') fillPolygon(rings, paint('water'));
  }

  drawMaze(grass, paint('hedge'));

  const fromCorner = (line: readonly Position[]) =>
    line.map(({ x, y }) => ({ x: x - left, y: y - top }));
  const buildings = new Map<number, Building>();
  const passages: Position[][] = [];
  for (const { id, tags, rings } of shapes) {
    // A roof on posts covers a bus stop or a stall, and one can walk under it.
    if (!tags.building || tags.building === 'roof') continue;
    const tiles: [number, number][] = [];
    fillPolygon(
      rings,
      inside((x, y) => tiles.push([x, y])),
    );
    if (tiles.length < SMALLEST_BUILDING) continue;
    for (const [x, y] of tiles) {
      const row = buildingAt[y];
      if (row) row[x] = id;
    }
    const xs = tiles.map(([x]) => x);
    const ys = tiles.map(([, y]) => y);
    buildings.set(id, {
      id,
      // Without data: sheds and garages have one floor, tenement houses here mostly three.
      levels: Math.round(Number(tags['building:levels'])) || (tiles.length < 60 ? 1 : 3),
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys),
      rings: rings.map(fromCorner),
    });
  }
  // Passages through buildings: the ground floor is open, so the walker gets a gap in the wall.
  for (const { tags, rings } of shapes) {
    if (!tags.highway || !tags.tunnel) continue;
    for (const line of rings) {
      passages.push(fromCorner(line));
      strokeLine(
        line,
        3,
        inside((x, y) => {
          const row = buildingAt[y];
          if (row) row[x] = 0;
        }),
      );
    }
  }

  const isOpen = (x: number, y: number) => buildingAt[y]?.[x] === 0;
  const spots: Spot[] = [];
  for (const { type, tags, lines } of elements) {
    const point = lines[0]?.[0];
    const kind = spotKind(tags);
    if (type !== 'node' || !point || !kind) continue;
    const { x, y } = project(point);
    // A bench would close a way of the maze.
    if (isInMaze({ x, y })) continue;
    inside((column, row) => {
      if (kind === 'cafe') {
        // A café is marked inside its building. Its tables stand on the nearest open slabs.
        const table = nearest(column, row, (tx, ty) => {
          return [-1, 0, 1].every((d) => terrain[ty]?.[tx + d] === 'slabs' && isOpen(tx + d, ty));
        });
        if (table) spots.push({ kind, ...table });
      } else if (isOpen(column, row)) {
        spots.push({ kind, x: column, y: row });
      }
    })(Math.floor(x), Math.floor(y));
  }
  return { region, terrain, roadAt, buildingAt, buildings, passages, spots };
}
