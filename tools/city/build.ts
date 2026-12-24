/** Builds everything in public/city from data/osm and art. Run it with `npm run city:build`. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { encodeRow, type CityFile, type Position, type Prop } from '../../src/core/city-map.ts';
import { chance, dressCity } from './dress.ts';
import { LANDMARK_PROPS } from './landmarks.ts';
import { REGION, type OsmElement } from './osm.ts';
import { Pixels } from './pixels.ts';
import { planCity, type CityPlan, type Spot } from './plan.ts';
import { drawPostcards } from './postcards.ts';
import { drawSprites, type Frame } from './sprites.ts';
import { drawTileset } from './tileset.ts';

/** In front of the southern wall of the town hall. */
const START: Position = { x: 2, y: 33 };
/** Furniture of the street that a player walks around. A parasol table takes three tiles. */
const HALF_WIDTHS: Readonly<Record<string, number>> = {
  parasol: 1,
  bacchus: 1,
  'cellar-hatch': 1,
  'theatre-front': 5,
};
const PLANTER_SPACING = 14;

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
  const { left, top } = REGION;
  const blocked = plan.buildingAt.map((row, y) =>
    row.map((id, x) => (id || plan.terrain[y]?.[x] === 'water' ? 1 : 0)),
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

  for (const { kind, x, y } of LANDMARK_PROPS) add(kind, x - left, y - top, true);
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
  readonly map: CityFile;
  readonly tiles: Pixels;
  readonly sprites: Pixels;
  readonly frames: Readonly<Record<string, Frame>>;
  readonly postcards: Readonly<Record<string, Pixels>>;
}

export function buildCity(): CityFiles {
  const { elements } = JSON.parse(readFileSync('data/osm/old-town.json', 'utf8')) as {
    elements: OsmElement[];
  };
  const sheet = Pixels.load('art/kenney/rpg-urban-pack.png');
  const plan = planCity(elements);
  const tileset = drawTileset(sheet);
  const sheetOfSprites = drawSprites(sheet);
  const { image, frames } = sheetOfSprites;
  const { props, blocked } = placeProps(plan);
  const map: CityFile = {
    ...REGION,
    start: START,
    ...dressCity(plan, tileset),
    blocked: blocked.map(encodeRow),
    props,
  };
  return {
    map,
    tiles: tileset.image,
    sprites: image,
    frames,
    postcards: drawPostcards(sheetOfSprites),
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
  const { map, tiles, sprites, frames, postcards } = buildCity();
  mkdirSync('public/city/postcards', { recursive: true });
  writeFileSync('public/city/map.json', formatMap(map));
  writeFileSync('public/city/sprites.json', `${JSON.stringify(frames, null, 2)}\n`);
  tiles.save('public/city/tiles.png');
  sprites.save('public/city/sprites.png');
  for (const [id, picture] of Object.entries(postcards)) {
    picture.save(`public/city/postcards/${id}.png`);
  }
  console.log(`Built ${String(map.width)} × ${String(map.height)} tiles`);
}
