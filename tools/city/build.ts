/** Builds everything in public/city from data/osm and art. Run it with `npm run city:build`. */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { encodeRow, type CityFile, type Prop } from '../../src/core/city-map.ts';
import { oldTown, wineHill, type District, type DistrictId } from '../../src/content/districts.ts';
import { isInside, type Region } from '../../src/core/districts.ts';
import { chance, dressCity } from './dress.ts';
import { drawHouses, type Houses } from './houses.ts';
import { LANDMARK_PROPS } from './landmarks.ts';
import type { OsmElement } from './osm.ts';
import { drawMarket } from './market.ts';
import { drawOverview } from './overview.ts';
import { Pixels } from './pixels.ts';
import { planCity, type CityPlan, type Spot, type Terrain } from './plan.ts';
import { drawPostcards } from './postcards.ts';
import { drawSprites, type Frame } from './sprites.ts';
import { cellarSign } from './street-things.ts';
import { drawTileset } from './tileset.ts';
import { drawTownHall } from './town-hall.ts';
import { closeMap, insideOf, WALKING_AREAS } from './walking-area.ts';

/** Tiles taken by furniture of the street that a player walks around. Other things take one. */
const WIDTHS: Readonly<Record<string, number>> = {
  bench: 2,
  parasol: 3,
  bacchus: 3,
  'pretzel-stall': 3,
  'cellar-hatch': 3,
  'theatre-front': 11,
  'palm-house-cottage': 5,
  'bus-stop': 3,
};
const PLANTER_SPACING = 14;
/** Nobody can stand on a tile when houses take more of it than this. */
const MOST = 0.5;
const OBSTACLES = new Set<Terrain | undefined>(['water', 'vines', 'hedge']);

const KINDS: Readonly<Record<Spot['kind'], string>> = {
  tree: 'tree',
  bench: 'bench',
  lamp: 'lamp',
  bin: 'bin',
  cafe: 'parasol',
  figure: 'figure',
  fountain: 'fountain',
  seesaw: 'seesaw',
  slide: 'slide',
};

/** Trees that stay small, because something to find stands behind them. A test names missing ones. */
const YOUNG_TREES = new Set([
  '461,52',
  '6,-29',
  '-15,0',
  '90,-182',
  '93,-181',
  '-101,-143',
  '-4,-29',
]);

const family = (kind: string) => kind.replace(/-\d$/, '');

function placeProps(plan: CityPlan, houses: Houses): { props: Prop[]; blocked: number[][] } {
  const { left, top } = plan.region;
  const blocked = plan.buildingAt.map((row, y) =>
    row.map((id, x) => {
      // A corner of a house at an angle can take most of a tile whose middle is free.
      const isCovered = (houses.at(x, y)?.share ?? 0) > MOST;
      return id || isCovered || OBSTACLES.has(plan.terrain[y]?.[x]) ? 1 : 0;
    }),
  );
  const props: Prop[] = [];

  const add = (kind: string, column: number, row: number, force = false): void => {
    const width = WIDTHS[family(kind)] ?? 1;
    const reach = Math.floor((width - 1) / 2);
    // A thing two tiles wide goes to the side where there is a place.
    const starts = width % 2 ? [column - reach] : [column - reach - 1, column - reach];
    const tilesFrom = (start: number) => Array.from({ length: width }, (_, i) => start + i);
    const free = starts.find((start) => tilesFrom(start).every((x) => blocked[row]?.[x] === 0));
    const start = free ?? (force ? starts[0] : undefined);
    if (start === undefined) return;
    for (const x of tilesFrom(start)) {
      const line = blocked[row];
      if (line?.[x] !== undefined) line[x] = 1;
    }
    // Between two tiles when the width is even.
    props.push({ kind, x: start + (width - 1) / 2 + left, y: row + top });
  };

  for (const { kind, x, y } of LANDMARK_PROPS.filter((prop) => isInside(plan.region, prop)))
    add(kind, x - left, y - top, true);
  for (const { kind, x, y } of plan.spots) {
    const variant = Math.floor(chance(x, y) * (kind === 'tree' ? 3 : 2)) + 1;
    const isYoung = kind === 'tree' && YOUNG_TREES.has(`${String(x + left)},${String(y + top)}`);
    const look = isYoung ? 'young-tree' : KINDS[kind];
    const name = kind === 'tree' || kind === 'cafe' ? `${look}-${String(variant)}` : look;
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
  /** The houses of each district, cut into pieces. */
  readonly houses: Readonly<Record<DistrictId, Houses['pieces']>>;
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

const walkingAreaOf = (id: DistrictId, region: Region) => insideOf(WALKING_AREAS[id], region);

export function buildCity(): CityFiles {
  const sheet = Pixels.load('art/kenney/rpg-urban-pack.png');
  const tileset = drawTileset(sheet);
  const sheetOfSprites = drawSprites();
  const { image, frames } = sheetOfSprites;
  const townHall = drawTownHall();
  const buildMap = ({
    id,
    start,
    left,
    top,
    width,
    height,
  }: District): { readonly map: CityFile; readonly houses: Houses } => {
    const region = { left, top, width, height };
    const { elements } = JSON.parse(readFileSync(`data/osm/${id}.json`, 'utf8')) as {
      elements: OsmElement[];
    };
    const walkingArea = walkingAreaOf(id, region);
    const plan = planCity(elements, region, walkingArea);
    const houses = drawHouses(plan, [townHall]);
    const { props, blocked } = placeProps(plan, houses);
    const access = closeMap(plan, blocked, walkingArea, start);
    const map = {
      ...region,
      start,
      ...dressCity(plan, tileset, houses, access),
      blocked: blocked.map(encodeRow),
      props,
    };
    return { map, houses };
  };
  const [town, hill] = [buildMap(oldTown), buildMap(wineHill)];
  const maps = { 'old-town': town.map, 'wine-hill': hill.map };
  return {
    maps,
    houses: { 'old-town': town.houses.pieces, 'wine-hill': hill.houses.pieces },
    overviews: {
      'old-town': drawOverview(
        town.map,
        tileset.image,
        town.houses,
        walkingAreaOf('old-town', oldTown),
      ),
      'wine-hill': drawOverview(
        hill.map,
        tileset.image,
        hill.houses,
        walkingAreaOf('wine-hill', wineHill),
      ),
    },
    tiles: tileset.image,
    sprites: image,
    frames,
    postcards: drawPostcards(sheetOfSprites),
    cellarSign: cellarSign(),
    market: drawMarket(town.map, tileset.image, town.houses, sheetOfSprites),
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
  const { maps, houses, overviews, tiles, sprites, frames, postcards, cellarSign, market } =
    buildCity();
  mkdirSync('public/city/postcards', { recursive: true });
  writeFileSync('public/city/sprites.json', `${JSON.stringify(frames, null, 2)}\n`);
  tiles.save('public/city/tiles.png');
  sprites.save('public/city/sprites.png');
  cellarSign.save('public/city/cellar-sign.png');
  market.save('public/city/market.png');
  for (const [id, picture] of Object.entries(postcards)) {
    picture.saveSmall(`public/city/postcards/${id}.png`);
  }
  // Pieces without houses have no file, so old ones must not stay.
  rmSync('public/city/houses', { recursive: true, force: true });
  for (const [id, pieces] of Object.entries(houses)) {
    mkdirSync(`public/city/houses/${id}`, { recursive: true });
    for (const [name, picture] of pieces) {
      picture.saveSmall(`public/city/houses/${id}/${name}.png`);
    }
  }
  for (const [id, picture] of Object.entries(overviews)) {
    picture.saveSmall(`public/city/${id}-overview.png`);
  }
  for (const [id, map] of Object.entries(maps)) {
    writeFileSync(`public/city/${id}.json`, formatMap(map));
    console.log(`Built ${id}: ${String(map.width)} × ${String(map.height)} tiles`);
  }
}
