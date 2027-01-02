import { hex, Pixels, shade, type Colour } from './pixels.ts';

export const TILE = 16;
export const TILE_COLUMNS = 32;
export const OUTLINE = hex('#3f3851');

const WALLS = {
  cream: '#efe0b9',
  yellow: '#e8c878',
  peach: '#e8b48f',
  pink: '#dfa4a0',
  mint: '#b4cfae',
  blue: '#aebfd4',
  grey: '#c9c6c4',
  white: '#ece9e4',
  brick: '#a8604a',
  timber: '#eeeae0',
} as const;
export type Wall = keyof typeof WALLS;

const ROOFS = { red: 1, orange: 1, brown: 0.62, slate: 1, flat: 1, glass: 1 } as const;
export type Roof = keyof typeof ROOFS;

export type WallPart =
  | 'plain'
  | 'cornice'
  | 'window'
  | 'tall-window-top'
  | 'tall-window-base'
  | 'base'
  | 'base-window'
  | 'door-top'
  | 'door-base'
  | 'shop-top'
  | 'shop-base';
export type RoofPart = 'light' | 'dark' | 'ridge-h' | 'ridge-v' | 'hatch';
export type EdgeStyle = 'roof' | 'wall' | 'eave' | 'kerb' | 'grass' | 'shore' | 'fence' | 'hedge';

/** Sides of a tile that carry a line. Add them up to get a mask. */
export const SIDE = { north: 1, east: 2, south: 4, west: 8 } as const;

const WALL_PARTS: readonly WallPart[] = [
  'plain',
  'cornice',
  'window',
  'tall-window-top',
  'tall-window-base',
  'base',
  'base-window',
  'door-top',
  'door-base',
  'shop-top',
  'shop-base',
];
const ROOF_PARTS: readonly RoofPart[] = ['light', 'dark', 'ridge-h', 'ridge-v', 'hatch'];
const EDGE_STYLES: readonly EdgeStyle[] = ['roof', 'wall', 'eave', 'kerb', 'grass', 'shore'];

const GLASS = hex('#a9c9dc');
const GLASS_LIGHT = hex('#d8e8f0');
const FRAME = hex('#fbf7ee');
const WOOD = hex('#6e4530');
const HEDGE_TOP = hex('#4f8a48');
const HEDGE_FRONT = hex('#35633a');
const STEEL = hex('#5d7488');

const blank = () => new Pixels(TILE, TILE);

function wallBase(wall: Wall): Pixels {
  const colour = hex(WALLS[wall]);
  const tile = blank().rect(0, 0, TILE, TILE, colour);
  if (wall === 'brick') {
    const mortar = shade(colour, 0.8);
    for (let y = 3; y < TILE; y += 4) tile.rect(0, y, TILE, 1, mortar);
    for (let y = 0; y < TILE; y += 4) {
      const shift = (y / 4) % 2 ? 4 : 0;
      tile.rect(3 + shift, y, 1, 3, mortar).rect(11 + shift, y, 1, 3, mortar);
    }
    tile.rect(5, 4, 3, 2, shade(colour, 1.14)).rect(12, 9, 3, 2, shade(colour, 0.88));
  }
  if (wall === 'timber') {
    const beam = hex('#75493c');
    tile.rect(0, 0, TILE, 2, beam).rect(0, 0, 2, TILE, beam).rect(0, 8, TILE, 1, beam);
  }
  return tile;
}

function pane(tile: Pixels, x: number, y: number, width: number, height: number): Pixels {
  return tile
    .rect(x - 1, y - 1, width + 2, height + 2, FRAME)
    .rect(x, y, width, height, GLASS)
    .rect(x, y, width, 2, GLASS_LIGHT)
    .rect(x + Math.floor(width / 2), y, 1, height, FRAME)
    .frame(x - 2, y - 2, width + 4, height + 4, [40, 30, 60, 70]);
}

function wallTile(wall: Wall, part: WallPart): Pixels {
  const tile = wallBase(wall);
  const plinth = shade(hex(WALLS[wall]), 0.72);
  if (part.endsWith('base') || part === 'base-window') tile.rect(0, 13, TILE, 3, plinth);
  switch (part) {
    case 'cornice':
      return tile.rect(0, 3, TILE, 2, FRAME).rect(0, 5, TILE, 1, plinth);
    case 'window':
      return pane(tile, 5, 4, 7, 8);
    case 'base-window':
      return pane(tile, 5, 2, 7, 7);
    case 'tall-window-top':
      return pane(tile, 5, 4, 7, 12).rect(4, 15, 9, 1, FRAME).rect(5, 2, 7, 1, FRAME);
    case 'tall-window-base':
      return pane(tile, 5, 0, 7, 9);
    case 'door-top':
      return tile.rect(3, 6, 10, 10, FRAME).rect(4, 7, 8, 9, WOOD).rect(4, 7, 8, 4, GLASS);
    case 'door-base':
      return tile
        .rect(3, 0, 10, 16, FRAME)
        .rect(4, 0, 8, 16, WOOD)
        .rect(7, 0, 1, 16, shade(WOOD, 0.7))
        .rect(9, 5, 1, 2, hex('#e8c050'))
        .rect(3, 14, 10, 2, hex('#b9b2ab'));
    case 'shop-top':
      return tile.rect(0, 5, TILE, 6, hex('#4c5a70')).rect(0, 11, TILE, 5, GLASS_LIGHT);
    case 'shop-base':
      return tile
        .rect(0, 0, TILE, 12, GLASS)
        .rect(0, 0, TILE, 2, GLASS_LIGHT)
        .rect(0, 0, 1, 12, FRAME)
        .rect(0, 12, TILE, 1, FRAME)
        .rect(4, 8, 3, 4, hex('#c86a5a'))
        .rect(9, 7, 4, 5, hex('#d9a441'));
    default:
      return tile;
  }
}

/** Roof tiles come from the Kenney sheet. Brown and slate are the same tiles, recoloured. */
export function roofTile(sheet: Pixels, roof: Roof, part: RoofPart): Pixels {
  if (roof === 'glass') {
    const pane = shade(GLASS, part === 'dark' ? 0.8 : 1);
    const tile = blank().rect(0, 0, TILE, TILE, pane);
    // Palms show through as green shadows.
    tile.ellipse(5, 11, 3, 2, shade(hex('#8fc0a0'), part === 'dark' ? 0.8 : 1));
    for (let i = 0; i < 5; i += 1) tile.rect(9 + i, 6 - i, 1, 2, shade(pane, 1.15));
    tile.rect(0, 0, TILE, 1, STEEL).rect(0, 8, TILE, 1, STEEL);
    tile.rect(0, 0, 1, TILE, STEEL).rect(8, 0, 1, TILE, STEEL);
    if (part === 'ridge-h') tile.rect(0, 6, TILE, 4, shade(STEEL, 0.7));
    if (part === 'ridge-v') tile.rect(6, 0, 4, TILE, shade(STEEL, 0.7));
    return tile;
  }
  if (roof === 'flat') {
    const felt = hex('#9a98a3');
    const tile = blank().rect(0, 0, TILE, TILE, part === 'dark' ? shade(felt, 0.95) : felt);
    tile.rect(3, 5, 2, 1, shade(felt, 1.1)).rect(10, 11, 3, 1, shade(felt, 0.9));
    if (part === 'hatch') {
      tile.rect(3, 3, 10, 9, hex('#c6c5cc')).rect(3, 12, 10, 2, hex('#6d6b78'));
      tile.frame(2, 2, 12, 13, OUTLINE);
    }
    return tile;
  }
  const source = roof === 'red' ? sheet.crop(18 * TILE, 2 * TILE, TILE, TILE) : undefined;
  const orange = sheet.crop(18 * TILE, 6 * TILE, TILE, TILE);
  const tinted = (source ?? orange).map((colour) => {
    if (roof === 'slate') {
      const light = (colour[0] + colour[1] + colour[2]) / 3;
      return [light * 0.72, light * 0.82, light * 0.95];
    }
    return shade(colour, ROOFS[roof]);
  });
  const tile = tinted.map((colour) => shade(colour, part === 'dark' ? 0.82 : 1.04));
  const ridge = shade(tinted.get(0, 0), 1.35);
  if (part === 'ridge-h') tile.rect(0, 10, TILE, 6, shade(tinted.get(0, 0), 0.82));
  if (part === 'ridge-h') tile.rect(0, 6, TILE, 4, ridge).rect(0, 10, TILE, 1, OUTLINE);
  if (part === 'ridge-v') tile.rect(10, 0, 6, TILE, shade(tinted.get(0, 0), 0.82));
  if (part === 'ridge-v') tile.rect(6, 0, 4, TILE, ridge).rect(10, 0, 1, TILE, OUTLINE);
  if (part === 'hatch') {
    tile.rect(4, 3, 8, 10, hex('#8f6a5e')).rect(5, 4, 6, 3, hex('#4a3b44'));
    tile.frame(3, 2, 10, 12, OUTLINE);
  }
  return tile;
}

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
    case 'roof':
      line(2, hex('#efe3c4'), 1);
      line(1, OUTLINE);
      break;
    case 'eave':
      tile.rect(0, 0, TILE, 2, FRAME).rect(0, 2, TILE, 3, [40, 30, 60, 90]);
      line(1, OUTLINE);
      tile.rect(0, 0, TILE, 1, OUTLINE);
      break;
    case 'wall':
      line(1, OUTLINE);
      break;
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

/** A building painted as a whole instead of being put together from shared tiles. */
export interface CityPicture {
  /** The OpenStreetMap id of the building. */
  readonly building: number;
  /** The corner of the picture, in metres from the anchor. */
  readonly left: number;
  readonly top: number;
  readonly image: Pixels;
}

export interface PictureTile {
  readonly building: number;
  readonly number: number;
  /** The ground shows through. */
  readonly open: boolean;
}

/** Cuts a picture into tiles. Equal ones, like those in the middle of a roof, are kept once. */
function cutPicture(
  { building, left, top, image }: CityPicture,
  tiles: Map<string, Pixels>,
  pictures: Map<string, PictureTile>,
): void {
  const known = new Map<string, number>();
  for (let y = 0; y < image.height / TILE; y += 1) {
    for (let x = 0; x < image.width / TILE; x += 1) {
      const tile = image.crop(x * TILE, y * TILE, TILE, TILE);
      const alphas = tile.data.filter((_, index) => index % 4 === 3);
      if (alphas.every((alpha) => alpha === 0)) continue;
      const key = Buffer.from(tile.data).toString('base64');
      const number = known.get(key) ?? tiles.size;
      if (!known.has(key)) tiles.set(`picture-${String(building)}-${String(number)}`, tile);
      known.set(key, number);
      const open = alphas.some((alpha) => alpha < 255);
      pictures.set(`${String(left + x)},${String(top + y)}`, { building, number, open });
    }
  }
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
  /** What a painted building shows at a place given in metres from the anchor. */
  readonly pictureAt: (x: number, y: number) => PictureTile | undefined;
  /** The OpenStreetMap ids of painted buildings. */
  readonly painted: ReadonlySet<number>;
  /** The drawing of a tile, by name. */
  readonly picture: (name: string) => Pixels;
}

export function drawTileset(sheet: Pixels, painted: readonly CityPicture[]): Tileset {
  const tiles = new Map<string, Pixels>(groundTiles(sheet));
  for (const wall of Object.keys(WALLS) as Wall[]) {
    for (const part of WALL_PARTS) tiles.set(`wall-${wall}-${part}`, wallTile(wall, part));
  }
  const addRoof = (roof: Roof): void => {
    for (const part of ROOF_PARTS) tiles.set(`roof-${roof}-${part}`, roofTile(sheet, roof, part));
  };
  for (const roof of Object.keys(ROOFS) as Roof[]) if (roof !== 'glass') addRoof(roof);
  const addEdge = (style: EdgeStyle): void => {
    for (let mask = 0; mask < 16; mask += 1) {
      tiles.set(`edge-${style}-${String(mask)}`, edgeTile(style, mask));
    }
  };
  for (const style of EDGE_STYLES) addEdge(style);
  // New tiles go to the end, so the numbers in finished maps stay the same.
  tiles.set('vines', vinesTile(sheet));
  addRoof('glass');
  addEdge('fence');
  tiles.set('hedge', hedgeTile(sheet));
  tiles.set('sand', sandTile());
  addEdge('hedge');
  const pictures = new Map<string, PictureTile>();
  for (const picture of painted) cutPicture(picture, tiles, pictures);
  const image = new Pixels(TILE_COLUMNS * TILE, Math.ceil(tiles.size / TILE_COLUMNS) * TILE);
  const numbers = new Map<string, number>();
  for (const [name, tile] of tiles) {
    const number = numbers.size;
    numbers.set(name, number);
    image.draw(tile, (number % TILE_COLUMNS) * TILE, Math.floor(number / TILE_COLUMNS) * TILE);
  }
  return {
    image,
    pictureAt: (x, y) => pictures.get(`${String(x)},${String(y)}`),
    painted: new Set(painted.map(({ building }) => building)),
    picture: (name) => {
      const tile = tiles.get(name);
      if (!tile) throw new Error(`There is no tile called ${name}`);
      return tile;
    },
    number: (name) => {
      const number = numbers.get(name);
      if (number === undefined) throw new Error(`There is no tile called ${name}`);
      return number;
    },
  };
}
