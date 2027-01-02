/** Builds everything in public/city from data/osm and art. Run it with `npm run city:build`. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { encodeRow, type CityFile, type Prop } from '../../src/core/city-map.ts';
import { oldTown, wineHill, type District, type DistrictId } from '../../src/content/districts.ts';
import { isInside, type Region } from '../../src/core/districts.ts';
import { chance, dressCity } from './dress.ts';
import { LANDMARK_PROPS } from './landmarks.ts';
import type { OsmElement } from './osm.ts';
import { drawMarket } from './market.ts';
import { drawOverview } from './overview.ts';
import { Pixels } from './pixels.ts';
import { planCity, type CityPlan, type Spot, type Terrain } from './plan.ts';
import { drawPostcards } from './postcards.ts';
import { cellarSign, drawSprites, type Frame } from './sprites.ts';
import { drawTileset, roofTile } from './tileset.ts';
import { drawTownHall } from './town-hall.ts';
import { closeMap, insideOf, WALKING_AREAS } from './walking-area.ts';

/** Furniture of the street that a player walks around. A parasol table takes three tiles. */
const HALF_WIDTHS: Readonly<Record<string, number>> = {
  parasol: 1,
  bacchus: 1,
  'pretzel-stall': 1,
  'cellar-hatch': 1,
  'theatre-front': 5,
  'palm-house-cottage': 2,
  'bus-stop': 1,
};
const PLANTER_SPACING = 14;
const OBSTACLES = new Set<Terrain | undefined>(['water', 'vines']);

const KINDS: Readonly<Record<Spot['kind'], string>> = {
  tree: 'tree',
  bench: 'bench',
  lamp: 'lamp',
  bin: 'bin',
  cafe: 'parasol',
  figure: 'figure',
  fountain: 'fountain',
};

const family = (kind: string) => kind.replace(/-\d$/, '');

function placeProps(plan: CityPlan): { props: Prop[]; blocked: number[][] } {
  const { left, top } = plan.region;
  const blocked = plan.buildingAt.map((row, y) =>
    row.map((id, x) => (id || OBSTACLES.has(plan.terrain[y]?.[x]) ? 1 : 0)),
  );
  const props: Prop[] = [];

  const add = (kind: string, column: number, row: number, force = false): void => {
    const reach = HALF_WIDTHS[family(kind)] ?? 0;
    const tiles = Array.from({ length: reach * 2 + 1 }, (_, i) => column - reach + i);
    const free = tiles.every((x) => blocked[row]?.[x] === 0);
    if (!free && !force) return;
    for (const x of tiles) {
      const line = blocked[row];
      if (line?.[x] !== undefined) line[x] = 1;
    }
    props.push({ kind, x: column + left, y: row + top });
  };

  for (const { kind, x, y } of LANDMARK_PROPS.filter((prop) => isInside(plan.region, prop)))
    add(kind, x - left, y - top, true);
  for (const { kind, x, y } of plan.spots) {
    const variant = Math.floor(chance(x, y) * (kind === 'tree' ? 3 : 2)) + 1;
    const name =
      kind === 'tree' || kind === 'cafe' ? `${KINDS[kind]}-${String(variant)}` : KINDS[kind];
    add(name, x, y, kind === 'fountain');
  }
  // Flower boxes stand along the promenade but are missing from OpenStreetMap.
  plan.terrain.forEach((row, y) => {
    row.forEach((kind, x) => {
      if (kind !== 'slabs' || y % PLANTER_SPACING !== 0 || chance(x, y, 9) > 0.03) return;
      const open = [-2, -1, 0, 1, 2].every((d) => plan.terrain[y]?.[x + d] === 'slabs');
      if (open) add('planter', x, y);
    });
  });
  props.sort((a, b) => a.y - b.y || a.x - b.x || a.kind.localeCompare(b.kind));
  return { props, blocked };
}

export interface CityFiles {
  readonly maps: Readonly<Record<DistrictId, CityFile>>;
  /** Each district from far above. */
  readonly overviews: Readonly<Record<DistrictId, Pixels>>;
  readonly tiles: Pixels;
  readonly sprites: Pixels;
  readonly frames: Readonly<Record<string, Frame>>;
  readonly postcards: Readonly<Record<string, Pixels>>;
  /** What marks every wine cellar, for the maps in the interface. */
  readonly cellarSign: Pixels;
  /** The market square on the home page. */
  readonly market: Pixels;
}

function walkingAreaOf(id: DistrictId, region: Region) {
  const outline = WALKING_AREAS[id];
  return outline && insideOf(outline, region);
}

export function buildCity(): CityFiles {
  const sheet = Pixels.load('art/kenney/rpg-urban-pack.png');
  const tileset = drawTileset(sheet, [drawTownHall(roofTile(sheet, 'orange', 'light'))]);
  const sheetOfSprites = drawSprites(sheet);
  const { image, frames } = sheetOfSprites;
  const buildMap = ({ id, start, left, top, width, height }: District): CityFile => {
    const region = { left, top, width, height };
    const { elements } = JSON.parse(readFileSync(`data/osm/${id}.json`, 'utf8')) as {
      elements: OsmElement[];
    };
    const walkingArea = walkingAreaOf(id, region);
    const plan = planCity(elements, region, walkingArea);
    const { props, blocked } = placeProps(plan);
    const access = walkingArea && closeMap(plan, blocked, walkingArea, start);
    return {
      ...region,
      start,
      ...dressCity(plan, tileset, access),
      blocked: blocked.map(encodeRow),
      props,
    };
  };
  const maps = { 'old-town': buildMap(oldTown), 'wine-hill': buildMap(wineHill) };
  return {
    maps,
    overviews: {
      'old-town': drawOverview(maps['old-town'], tileset.image, walkingAreaOf('old-town', oldTown)),
      'wine-hill': drawOverview(maps['wine-hill'], tileset.image),
    },
    tiles: tileset.image,
    sprites: image,
    frames,
    postcards: drawPostcards(sheetOfSprites),
    cellarSign: cellarSign(),
    market: drawMarket(maps['old-town'], tileset.image, sheetOfSprites),
  };
}

/** One row of the map on each line, so a changed street shows up as a few changed lines. */
export function formatMap(map: CityFile): string {
  const list = (items: readonly unknown[]) =>
    `[\n${items.map((item) => `    ${JSON.stringify(item)}`).join(',\n')}\n  ]`;
  const fields = Object.entries({
    attribution: '© OpenStreetMap contributors',
    licence: 'https://opendatacommons.org/licenses/odbl/1-0/',
    ...map,
  }).map(
    ([key, value]) =>
      `  ${JSON.stringify(key)}: ${Array.isArray(value) ? list(value) : JSON.stringify(value)}`,
  );
  return `{\n${fields.join(',\n')}\n}\n`;
}

if (import.meta.main) {
  const { maps, overviews, tiles, sprites, frames, postcards, cellarSign, market } = buildCity();
  mkdirSync('public/city/postcards', { recursive: true });
  writeFileSync('public/city/sprites.json', `${JSON.stringify(frames, null, 2)}\n`);
  tiles.save('public/city/tiles.png');
  sprites.save('public/city/sprites.png');
  cellarSign.save('public/city/cellar-sign.png');
  market.save('public/city/market.png');
  for (const [id, picture] of Object.entries(postcards)) {
    picture.save(`public/city/postcards/${id}.png`);
  }
  for (const [id, picture] of Object.entries(overviews)) {
    picture.save(`public/city/${id}-overview.png`);
  }
  for (const [id, map] of Object.entries(maps)) {
    writeFileSync(`public/city/${id}.json`, formatMap(map));
    console.log(`Built ${id}: ${String(map.width)} × ${String(map.height)} tiles`);
  }
}
