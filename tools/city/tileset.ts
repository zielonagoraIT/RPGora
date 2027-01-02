import { hex, Pixels, shade, type Colour } from './pixels.ts';

export const TILE = 16;
export const TILE_COLUMNS = 32;
export const OUTLINE = hex('#3f3851');

export type EdgeStyle = 'kerb' | 'grass' | 'shore' | 'fence' | 'hedge';

/** Sides of a tile that carry a line. Add them up to get a mask. */
export const SIDE = { north: 1, east: 2, south: 4, west: 8 } as const;

const EDGE_STYLES: readonly EdgeStyle[] = ['kerb', 'grass', 'shore', 'fence', 'hedge'];

const WOOD = hex('#6e4530');
const HEDGE_TOP = hex('#4f8a48');
const HEDGE_FRONT = hex('#35633a');

const blank = () => new Pixels(TILE, TILE);

/** A street railing. Seen from the front it is taller than from the side. */
function fence(tile: Pixels, mask: number): void {
  const [post, rail, light] = [hex('#2f4f4a'), hex('#4b766c'), hex('#8fb5a6')];
  for (const [side, x] of [
    [SIDE.west, 0],
    [SIDE.east, TILE - 3],
  ] as const) {
    if (mask & side) tile.rect(x, 0, 3, TILE, post).rect(x + 1, 0, 1, TILE, light);
  }
  for (const [side, y] of [
    [SIDE.north, 0],
    [SIDE.south, TILE - 9],
  ] as const) {
    if (!(mask & side)) continue;
    tile
      .rect(0, y + 2, TILE, 2, rail)
      .rect(0, y + 2, TILE, 1, light)
      .rect(0, y + 6, TILE, 1, rail);
    for (const x of [1, 9]) tile.rect(x, y, 2, 9, post).rect(x, y, 2, 1, light);
  }
}

/** Fills the corners between hedges on two sides, so that a diagonal hedge has no steps. */
function hedgeCorners(tile: Pixels, mask: number): void {
  const reach = 8;
  for (let i = 0; i < reach; i += 1) {
    const length = reach - i;
    for (const [side, x] of [
      [SIDE.west, 0],
      [SIDE.east, TILE - length],
    ] as const) {
      if (!(mask & side)) continue;
      if (mask & SIDE.north) tile.rect(x, i, length, 1, HEDGE_FRONT);
      if (mask & SIDE.south) tile.rect(x, TILE - 1 - i, length, 1, HEDGE_TOP);
    }
  }
}

function edgeTile(style: EdgeStyle, mask: number): Pixels {
  const tile = blank();
  const line = (thickness: number, colour: Colour, inset = 0) => {
    const length = TILE;
    if (mask & SIDE.north) tile.rect(0, inset, length, thickness, colour);
    if (mask & SIDE.south) tile.rect(0, TILE - inset - thickness, length, thickness, colour);
    if (mask & SIDE.west) tile.rect(inset, 0, thickness, length, colour);
    if (mask & SIDE.east) tile.rect(TILE - inset - thickness, 0, thickness, length, colour);
  };
  switch (style) {
    case 'kerb':
      line(2, hex('#c9c8d2'));
      line(1, hex('#8e8c9c'), 2);
      break;
    case 'grass':
      line(2, hex('#dccfa6'));
      line(1, hex('#7f9f62'), 2);
      break;
    case 'shore':
      line(3, hex('#b5b0c8'));
      line(1, hex('#6f7596'), 3);
      break;
    case 'hedge':
      hedgeCorners(tile, mask);
      break;
    case 'fence':
      fence(tile, mask);
      break;
  }
  return tile;
}

/** The Kenney greens lean to turquoise. A little less blue sits better next to brick and slabs. */
const grassTile = (sheet: Pixels): Pixels =>
  sheet.crop(TILE, TILE, TILE, TILE).map(([r, g, b]) => [r + 45, g - 20, b - 65]);

/** A row of vines on posts, with grass on both sides. */
function vinesTile(sheet: Pixels): Pixels {
  const vines = grassTile(sheet);
  vines.rect(0, 12, TILE, 2, [40, 30, 60, 70]);
  for (const x of [2, 10]) vines.rect(x, 1, 1, 12, WOOD);
  for (const [x, y, size] of [
    [1, 4, 4],
    [6, 3, 4],
    [11, 4, 4],
    [4, 7, 3],
    [9, 7, 4],
    [14, 7, 3],
  ] as const) {
    vines.ellipse(x, y + 1, size, 3, hex('#3f7040')).ellipse(x, y, size - 1, 2, hex('#5f9a4c'));
  }
  for (const [x, y] of [
    [3, 8],
    [12, 9],
  ] as const) {
    vines.rect(x, y, 3, 2, hex('#7b5a94')).rect(x + 1, y + 2, 1, 1, hex('#7b5a94'));
  }
  return vines;
}

/** A clipped hedge, lit from above, with its front in the shade. */
function hedgeTile(sheet: Pixels): Pixels {
  const hedge = grassTile(sheet)
    .rect(0, 0, TILE, TILE, HEDGE_FRONT)
    .rect(0, 0, TILE, 10, HEDGE_TOP);
  for (const [x, y] of [
    [2, 2],
    [8, 1],
    [12, 5],
    [5, 6],
    [1, 8],
    [10, 8],
  ] as const) {
    hedge.rect(x, y, 3, 1, hex('#6fa85a')).rect(x + 1, y + 5, 2, 1, hex('#2c5532'));
  }
  return hedge;
}

function sandTile(): Pixels {
  const sand = blank().rect(0, 0, TILE, TILE, hex('#e3cf9c'));
  for (const [x, y] of [
    [3, 4],
    [10, 2],
    [7, 9],
    [13, 12],
    [2, 13],
  ] as const) {
    sand.rect(x, y, 2, 1, hex('#cdb67f'));
  }
  return sand;
}

function groundTiles(sheet: Pixels): [string, Pixels][] {
  const take = (column: number, row: number) => sheet.crop(column * TILE, row * TILE, TILE, TILE);
  const grass = grassTile(sheet);
  const slab = hex('#b9b5b8');
  const slabs = blank()
    .rect(0, 0, TILE, TILE, slab)
    .rect(0, 15, TILE, 1, shade(slab, 0.88))
    .rect(15, 0, 1, TILE, shade(slab, 0.88))
    .rect(7, 0, 1, TILE, shade(slab, 0.94))
    .rect(0, 7, TILE, 1, shade(slab, 0.94));
  const band = slabs.map((colour) => shade(colour, 1.2));
  const stone = hex('#a7a2a8');
  const sett = blank().rect(0, 0, TILE, TILE, shade(stone, 0.8));
  for (let y = 0; y < TILE; y += 4) {
    for (let x = (y / 4) % 2 ? -2 : 0; x < TILE; x += 4) {
      sett.rect(x, y, 3, 3, shade(stone, (x * 7 + y * 3) % 5 === 0 ? 1.12 : 1));
    }
  }
  const flowers = grass.map((colour) => colour);
  for (const [x, y, colour] of [
    [2, 3, '#e0567a'],
    [9, 2, '#f2d15c'],
    [5, 8, '#f4f0ea'],
    [12, 9, '#e0567a'],
    [3, 13, '#f2d15c'],
    [10, 13, '#b77ad0'],
  ] as const) {
    flowers.rect(x, y + 1, 3, 1, hex(colour)).rect(x + 1, y, 1, 3, hex(colour));
  }
  const steps = blank();
  for (let y = 0; y < TILE; y += 4) {
    steps.rect(0, y, TILE, 3, shade(slab, 1.15)).rect(0, y + 3, TILE, 1, shade(slab, 0.65));
  }
  return [
    ['yard', take(1, 4)],
    ['slabs', slabs],
    ['slabs-band', band],
    ['sett', sett],
    ['asphalt', take(9, 17)],
    ['steps', steps],
    ['grass', grass],
    ['flowers', flowers],
    ['water', take(9, 7)],
  ];
}

/** One tile out of a picture with many, by its number. */
export function tileOf(picture: Pixels, number: number): Pixels {
  const columns = picture.width / TILE;
  const [column, row] = [number % columns, Math.floor(number / columns)];
  return picture.crop(column * TILE, row * TILE, TILE, TILE);
}

export interface Tileset {
  readonly image: Pixels;
  /** The number of a tile, by name. An unknown name is a mistake in the builder, so it throws. */
  readonly number: (name: string) => number;
}

/** What lies on the ground. Houses are painted in `houses.ts`. */
export function drawTileset(sheet: Pixels): Tileset {
  const tiles = new Map<string, Pixels>(groundTiles(sheet));
  tiles.set('vines', vinesTile(sheet));
  tiles.set('hedge', hedgeTile(sheet));
  tiles.set('sand', sandTile());
  for (const style of EDGE_STYLES) {
    for (let mask = 0; mask < 16; mask += 1) {
      tiles.set(`edge-${style}-${String(mask)}`, edgeTile(style, mask));
    }
  }
  const image = new Pixels(TILE_COLUMNS * TILE, Math.ceil(tiles.size / TILE_COLUMNS) * TILE);
  const numbers = new Map<string, number>();
  for (const [name, tile] of tiles) {
    const number = numbers.size;
    numbers.set(name, number);
    image.draw(tile, (number % TILE_COLUMNS) * TILE, Math.floor(number / TILE_COLUMNS) * TILE);
  }
  return {
    image,
    number: (name) => {
      const number = numbers.get(name);
      if (number === undefined) throw new Error(`There is no tile called ${name}`);
      return number;
    },
  };
}
