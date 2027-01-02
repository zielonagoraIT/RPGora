import { Brush, DETAIL, grain, mix, paintOf, shadeOf, type Paint } from '../../src/core/brush.ts';
import { Pixels } from './pixels.ts';
import { TILE } from './tileset.ts';

/*
 * What walls and roofs of houses are made of, with 32 pixels for each metre. Every texture is one
 * metre wide and high and fits next to itself. Coordinates are units of a sixteenth of a metre.
 */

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

const ROOFS = {
  red: '#c24a45',
  orange: '#d97845',
  brown: '#99603c',
  slate: '#62758c',
  flat: '#9a98a3',
  glass: '#a9c9dc',
} as const;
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
export type RoofPart = 'light' | 'dark' | 'hatch';

type Box = readonly [left: number, top: number, right: number, bottom: number];

const WHITE = paintOf('#fff8e8');
const STONE = paintOf('#fffaf0');
const DARK = paintOf('#3a2436');
const GLASS = '#6f9fc4';
const LAMP = '#e9b85e';
const LEAVES = ['#5f9a45', '#437a3f'] as const;
const PETALS = ['#e2455c', '#ff8aa0', '#ffd45e'] as const;
const PLINTH_SHADE = paintOf('#6d5470');

/** A number from 0 to 1 that looks random, for numbered things of one kind. */
export const roll = (index: number, kind: number): number => grain(index * 7 + 3, kind * 13 + 5);

/** Random numbers that change smoothly from place to place. */
export function cloud(x: number, y: number, seed: number): number {
  const [column, row] = [Math.floor(x), Math.floor(y)];
  const ease = (share: number) => share * share * (3 - 2 * share);
  const [u, v] = [ease(x - column), ease(y - row)];
  const at = (dx: number, dy: number) => grain(column + dx + seed * 31, row + dy + seed * 57);
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
}

/** Clay tiles of a roof: each row lies over the one below, and every tile is round. */
export function roofTiles(hex: string, x: number, y: number, mixing: number, light: number): Paint {
  const size = 4;
  const row = Math.floor(y / size);
  const shifted = x + (row % 2) * 2;
  const column = Math.floor(shifted / size);
  const [u, v] = [shifted / size - column, y / size - row];
  const own = grain(column % 4, (row % 4) + 40) - 0.5;
  const level = 0.56 + light + own * 0.16 + mixing * 0.25;
  // The edge of a tile is round, with the shadow it throws below and a bright lip above.
  const edge = 0.72 + 0.28 * Math.cos((u - 0.5) * Math.PI);
  if (v > edge - 0.02) return shadeOf(hex, level - 0.3);
  const bulge = 0.16 * Math.cos((u - 0.38) * Math.PI * 1.6) - (v < 0.25 ? 0.12 : 0);
  const lip = v > edge - 0.27 && u > 0.2 && u < 0.62 ? 0.12 : 0;
  return shadeOf(hex, level + bulge + lip);
}

/** `period` is the width after which the pattern comes back. */
export function plaster(brush: Brush, box: Box, hex: string, period = TILE): void {
  brush.fill(box, (x, y) => {
    const isPatch = Math.abs(cloud(((x % period) / period) * (period / 4), y / 5, 3) - 0.5) > 0.3;
    const isDot = grain((x % period) * DETAIL, y * DETAIL + 90) > 0.965;
    return shadeOf(hex, 0.56 - (isPatch ? 0.09 : 0) - (isDot ? 0.1 : 0));
  });
}

/** Stones along the foot of a wall. */
export function plinth(brush: Brush, box: Box, hex: string, stone = 8): void {
  const [left, top] = box;
  brush.fill(box, (x, y) => {
    if (y - top < 0.5) return shadeOf(hex, 0.62);
    if ((x - left) % stone < 0.5) return shadeOf(hex, 0.12);
    const own = roll(Math.floor((x - left) / stone) % 2, 3) * 0.1;
    return shadeOf(hex, 0.34 + own + (y - top < 1 ? 0.12 : 0));
  });
}

export interface WindowPlace {
  /** The middle, from left to right. */
  readonly x: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly round?: boolean;
}

/** A window with curtains in a moulded frame, above a sill. */
export function drawWindow(brush: Brush, place: WindowPlace, seed = 0): void {
  const { x: middle, top, width, height, round = false } = place;
  const left = middle - width / 2;
  const isInside = (x: number, y: number, margin: number): boolean => {
    const half = width / 2 + margin;
    if (Math.abs(x - middle) >= half || y >= top + height + Math.min(margin, 0.9)) return false;
    if (!round) return y > top - margin;
    const spring = top + width / 2;
    return y > spring || ((x - middle) / half) ** 2 + ((y - spring) / half) ** 2 < 1;
  };
  const layer = (margin: number, colour: (x: number, y: number, mixing: number) => Paint) =>
    brush.fill(
      [left - margin, top - margin, left + width + margin, top + height + margin],
      (x, y, mixing) => (isInside(x, y, margin) ? colour(x, y, mixing) : undefined),
    );
  const [lit, shaded, side] = [paintOf('#d8bd98'), paintOf('#a98b72'), paintOf('#d9cdbd')];
  layer(2, (x) => (x > middle ? shaded : lit));
  layer(1.5, (x) => (x > middle + width / 2 ? side : WHITE));
  layer(0, (x, y, mixing) => {
    const down = (y - top) / height;
    const beam = (x - left + (y - top) * 0.9 + seed * 3) % 9;
    const isBright = (beam > 4 && beam < 6) || (beam > 6.8 && beam < 7.4);
    const level = down < 0.12 ? 0.12 : 0.3 + down * 0.3 + (isBright ? 0.22 : 0);
    return shadeOf(GLASS, level + mixing * 0.2);
  });
  const folds = [paintOf('#dccfd0'), paintOf('#f5ecdf')] as const;
  brush.fill([left, top, left + width, top + height], (x, y) => {
    const down = (y - top) / height;
    const aside = Math.min(x - left, left + width - x);
    const isCurtain = aside < width * (0.34 - 0.24 * Math.sin(down * 2.6));
    if (!isInside(x, y, 0) || down < 0.14 || !isCurtain) return undefined;
    return folds[Math.floor(aside * 2) % 2 ? 1 : 0];
  });
  brush.rect(middle - 0.5, top + (round ? 0.5 : 0), 1, height, WHITE);
  brush.rect(left, top + height * 0.42, width, 0.5, WHITE);
  brush.rect(left - 2, top + height + 0.5, width + 4, 1.5, WHITE);
  brush.rect(left - 2, top + height + 2, width + 4, 0.8, paintOf('#a3836f'));
}

/** A box with flowers below a window. */
export function flowerBox(
  brush: Brush,
  middle: number,
  y: number,
  width: number,
  seed: number,
): void {
  const left = middle - width / 2;
  brush.rect(left, y + 1.5, width, 2, paintOf('#9a5b41'));
  brush.rect(left, y + 1.5, width, 0.5, paintOf('#c98560'));
  for (let i = 0; i < width * 1.4; i += 1) {
    const x = left + 0.6 + roll(i, seed) * (width - 1.2);
    brush.ball(x, y + roll(i, seed + 1) * 2.2, 1.5, 1.3, LEAVES[i % 2 ? 0 : 1]);
  }
  const count = Math.round(width / 1.3);
  for (let i = 0; i < count; i += 1) {
    const petal = PETALS[Math.floor(roll(i, seed + 3) * PETALS.length)] ?? PETALS[0];
    const x = left + ((i + 0.5) * width) / count;
    brush.ball(x, y - 0.6 + roll(i, seed + 2) * 2.4, 1, 1, petal, { light: 0.12 });
  }
}

/** A double wooden door with panels, and a lit window above it. */
export function drawDoor(
  brush: Brush,
  middle: number,
  top: number,
  width: number,
  height: number,
): void {
  const wood = '#7c4a34';
  const left = middle - width / 2;
  const light = height * 0.2;
  const panel = height * 0.27;
  brush.rect(left - 2, top - 2, width + 4, height + 2, WHITE);
  brush.rect(left + width + 1, top - 1, 1, height + 1, paintOf('#cdbda9'));
  brush.rect(left - 0.5, top - 0.5, width + 1, height + 0.5, DARK);
  brush.fill([left, top, left + width, top + height], (x, y, mixing) => {
    const half = width / 2;
    const across = x < middle ? x - left : x - middle;
    const down = y - top;
    if (Math.abs(x - middle) < 0.35) return shadeOf(wood, 0);
    if (down < light) {
      const isFrame = across < 0.5 || across > half - 0.7 || down > light - 0.6;
      return isFrame ? shadeOf(wood, 0.3) : shadeOf(LAMP, 0.7 - down / height + mixing * 0.3);
    }
    const inPanel = (down - light) % panel;
    const edge = Math.min(across, half - across, inPanel, panel - inPanel);
    if (edge < 0.9) return shadeOf(wood, 0.55);
    if (edge < 1.35) return shadeOf(wood, inPanel < panel / 2 ? 0.2 : 0.8);
    return shadeOf(wood, 0.42);
  });
  brush.disc(middle + 1.3, top + height * 0.58, 0.7, 0.7, paintOf('#ffd45e'));
  brush.rect(left - 2.5, top + height - 1.5, width + 5, 1.5, paintOf('#d9d2cb'));
  brush.rect(left - 2.5, top + height - 0.5, width + 5, 0.5, paintOf('#8f8894'));
}

/** A sign and a striped awning. */
function shopTop(brush: Brush): void {
  brush.rect(0, 1, TILE, 5, paintOf('#3f4f6b')).rect(0, 1, TILE, 0.5, paintOf('#8296b0'));
  brush.rect(0, 5.5, TILE, 0.5, paintOf('#26304a'));
  // Strokes that stand for letters.
  for (const [x, width] of [
    [2, 2],
    [4.5, 1],
    [6, 2.5],
    [9, 1.5],
    [11, 3],
  ] as const) {
    brush.rect(x, 3, width, 1, paintOf('#f3d98c'));
  }
  brush.fill([0, 6, TILE, TILE], (x, y, mixing) => {
    const edge = 14 + Math.sqrt(Math.max(0, 1 - ((x % 2) - 1) ** 2)) * 1.6;
    if (y > edge + 1.2) return shadeOf(GLASS, 0.35);
    if (y > edge) return paintOf('#39485f');
    const level = 0.72 - (y - 6) * 0.035 - (y > 13.2 ? 0.14 : 0);
    return shadeOf(Math.floor(x / 2) % 2 ? '#fbf3e4' : '#d9605a', level + mixing * 0.2);
  });
}

/** A shop window with a few things on display. */
function shopBase(brush: Brush): void {
  brush.fill([0, 0, TILE, 12], (x, y, mixing) =>
    shadeOf(GLASS, 0.3 + ((x + y) % 11 > 7 ? 0.26 : 0) + y * 0.014 + mixing * 0.2),
  );
  const print = paintOf('#9a7468');
  brush.rect(0, 11, TILE, 1.5, WHITE).rect(0, 0, 1, 12, WHITE);
  brush.rect(1, 0, 0.5, 11, paintOf('#8b98a8')).rect(1.5, 6, 14.5, 0.5, paintOf('#c6d6df'));
  brush.ball(4.5, 9.3, 1.7, 1.8, '#d9605a').rect(4, 7, 1, 0.8, paintOf(LEAVES[0]));
  brush.ball(8.5, 9.6, 1.6, 1.5, '#e8ae48').ball(12.5, 9, 1.6, 2.1, '#7d62ad');
  brush.ball(4, 5, 1.1, 1, '#6bb08a').ball(7.4, 5, 1, 1, '#f0c8d8');
  brush.rect(10.5, 3.5, 3.5, 2.5, WHITE).rect(11, 4, 2.5, 0.5, print).rect(11, 5, 1.5, 0.5, print);
}

const asHex = (paint: Paint): string =>
  `#${paint.map((part) => part.toString(16).padStart(2, '0')).join('')}`;

function drawWall(wall: Wall, part: WallPart): Brush {
  const brush = new Brush(TILE);
  const hex = WALLS[wall];
  const whole = [0, 0, TILE, TILE] as const;
  if (wall === 'brick') {
    brush.fill(whole, (x, y) => {
      const row = Math.floor(y / 2);
      const along = x + (row % 2) * 2;
      if (y % 2 < 0.5 || along % 4 < 0.5) return shadeOf(hex, 0.25);
      return shadeOf(hex, 0.42 + roll(Math.floor(along / 4) % 4, row) * 0.25);
    });
  } else {
    plaster(brush, whole, hex);
  }
  if (wall === 'timber') {
    const beam = paintOf('#75493c');
    brush.rect(0, 0, TILE, 2, beam).rect(0, 0, 2, TILE, beam).rect(0, 8, TILE, 1, beam);
  }
  if (part.endsWith('base') || part === 'base-window') {
    plinth(brush, [0, 12.5, TILE, TILE], asHex(mix(paintOf(hex), PLINTH_SHADE, 0.35)));
  }
  switch (part) {
    case 'cornice':
      brush.rect(0, 2, TILE, 1, STONE).rect(0, 3, TILE, 1.5, paintOf('#eadfcd'));
      brush.rect(0, 4.5, TILE, 1, paintOf('#a58a7c'));
      for (let x = 0.5; x < TILE; x += 2) brush.rect(x, 4, 1, 1, STONE);
      break;
    case 'window':
      drawWindow(brush, { x: 8, top: 3, width: 7, height: 8.5 }, 1);
      // Walls of different colours have different flowers.
      flowerBox(brush, 8, 10.5, 9, hex.charCodeAt(3));
      break;
    case 'base-window':
      drawWindow(brush, { x: 8, top: 2, width: 7, height: 8 }, 2);
      break;
    case 'tall-window-top':
      drawWindow(brush, { x: 8, top: 3, width: 7, height: 16, round: true });
      break;
    case 'tall-window-base':
      drawWindow(brush, { x: 8, top: -13, width: 7, height: 22 });
      break;
    case 'door-top':
      drawDoor(brush, 8, 7, 8, 25);
      break;
    case 'door-base':
      drawDoor(brush, 8, -9, 8, 25);
      break;
    case 'shop-top':
      shopTop(brush);
      break;
    case 'shop-base':
      shopBase(brush);
      break;
    default:
  }
  return brush;
}

function drawRoof(roof: Roof, part: RoofPart): Brush {
  const brush = new Brush(TILE);
  const hex = ROOFS[roof];
  const light = part === 'dark' ? -0.2 : 0.03;
  brush.fill([0, 0, TILE, TILE], (x, y, mixing) => {
    if (roof !== 'flat' && roof !== 'glass') return roofTiles(hex, x, y, mixing, light);
    const speck = (grain(x, y + 70) - 0.5) * 0.14;
    return shadeOf(hex, 0.5 + light * 0.4 + speck + mixing * 0.2);
  });
  if (roof === 'glass') {
    const steel = paintOf('#5d7488');
    brush.rect(0, 0, TILE, 1, steel).rect(0, 0, 1, TILE, steel).rect(0, 8, TILE, 0.5, steel);
  }
  if (roof === 'flat') brush.rect(0, 0, TILE, 0.5, paintOf('#85838f'));
  if (part === 'hatch') {
    brush.rect(3, 2, 10, 12, DARK).rect(3.5, 2.5, 9, 11, paintOf('#d8cbb4'));
    brush.rect(4.5, 3.5, 7, 8.5, paintOf('#5d83a8'));
    brush.polygon(
      [
        [4.5, 9],
        [10, 3.5],
        [11.5, 3.5],
        [4.5, 10.5],
      ],
      paintOf('#a8d0e2'),
    );
    brush.rect(3.5, 12.5, 9, 1, paintOf('#a08f80'));
  }
  return brush;
}

const toPixels = ({ width, height, pixels }: Brush): Pixels =>
  new Pixels(width, height, new Uint8Array(pixels));

export const wallTexture = (wall: Wall, part: WallPart): Pixels => toPixels(drawWall(wall, part));
export const roofTexture = (roof: Roof, part: RoofPart): Pixels => toPixels(drawRoof(roof, part));
/** The light line along the top of a roof. */
export const ridgeColour = (roof: Roof): Paint => shadeOf(ROOFS[roof], 0.8);
