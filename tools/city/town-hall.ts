import { Brush, DETAIL, paintOf, shadeOf, type Paint } from '../../src/core/brush.ts';
import type { Position } from '../../src/core/city-map.ts';
import {
  cloud,
  drawDoor,
  drawWindow,
  flowerBox,
  plaster,
  plinth,
  roofTiles,
  roll,
} from './house-textures.ts';
import { TILE } from './tileset.ts';

const CREAM = '#f0dcae';
const ROOF = '#d06a42';
const LINE = paintOf('#3f3051');
const STONE = paintOf('#fffaf0');
const STONE_SHADE = paintOf('#a58670');
const SHADOW = paintOf('#46285a');
const LEAVES = ['#5f9a45', '#4c8a42'] as const;

/** Its OpenStreetMap id. */
export const TOWN_HALL = 251224507;

/**
 * The outline from OpenStreetMap in metres from the anchor. The building stands four degrees off
 * the grid, which broke its two southern fronts into steps, so these are squared to the grid here.
 * No corner moves by more than about a metre.
 */
export const TOWN_HALL_OUTLINE: readonly Position[] = (
  [
    [-7.5, 20],
    [-10.1, -13],
    [-13, -13],
    [-13.9, -24],
    // Close to the neighbouring building, so no gap is left between the two roofs.
    [4.4, -25.3],
    [4.4, -10.6],
    [11.1, -10.6],
    [14, 18],
    [14, 24],
    [6, 24],
    [6, 27],
    [-9, 27],
    [-9, 20],
    [-7.5, 20],
  ] as const
).map(([x, y]) => ({ x, y }));

/** The part of the map that the picture covers, in tiles. */
const AREA = { left: -15, top: -26, width: 30, height: 53 } as const;

/** Walls are as high as six tiles: two storeys. The third one is under the roof. */
const WALL = 6;
/** A wall seen from the front, in metres: its left end, its foot and its width. */
const FRONT = { x: -9, foot: 27, width: 15 } as const;
const WING = { x: 6, foot: 24, width: 8 } as const;
const BACK = { x: -13, foot: -13, width: 3 } as const;

/** Where the long roof is highest. It leans as the building does. */
const ridgeAt = (y: number) => 2.5 + (y - 8) * 0.085;
/** The roof over the southern block: its ridge, and where the front slope begins. */
const HIP = { x: -1.5, back: 9, peak: 14.5, eave: 21, reach: 7.9 } as const;

type Slope = 'left' | 'front' | 'right';
const LIGHT: Readonly<Record<Slope, number>> = { left: 0.06, front: -0.03, right: -0.19 };

function contains(shape: readonly Position[], x: number, y: number): boolean {
  let inside = false;
  shape.forEach((a, index) => {
    const b = shape[(index + 1) % shape.length] ?? a;
    if (a.y > y !== b.y > y && x < a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y)) inside = !inside;
  });
  return inside;
}

/** The roof over the southern block hides a part of the long one. */
function slopeAt(x: number, y: number): { readonly part: 'hip' | 'long'; readonly slope: Slope } {
  const aside = Math.abs(x - HIP.x);
  if (x < WING.x + 0.4 && y > HIP.back + aside * 0.45) {
    const front = y > HIP.peak + (aside / HIP.reach) * (HIP.eave - HIP.peak);
    return { part: 'hip', slope: front ? 'front' : x < HIP.x ? 'left' : 'right' };
  }
  const ridge = ridgeAt(y);
  const front = y > 8 + Math.abs(x - ridgeAt(8)) * 0.87;
  return { part: 'long', slope: front ? 'front' : x < ridge ? 'left' : 'right' };
}

/** A climbing plant: light leaves over darker ones, fewer towards the top and the sides. */
function creeper(brush: Brush, x: number, foot: number, height: number, width: number): void {
  const count = Math.round(height * width * 0.55);
  const placeOf = (leaf: number) => {
    const up = roll(leaf, 31) ** 1.25 * height;
    const aside = (roll(leaf, 32) * 2 - 1) * (width / 2) * (1 - (up / height) * 0.75);
    return { aside, left: x + Math.sin(up / 12) * 4 + aside, top: foot - up - 1 };
  };
  for (let leaf = 0; leaf < count; leaf += 1) {
    const { left, top } = placeOf(leaf);
    brush.ball(left + 0.8, top + 0.8, 2.4, 2.2, '#3a6b3c', { light: -0.14 });
  }
  for (let leaf = 0; leaf < count; leaf += 1) {
    const { aside, left, top } = placeOf(leaf * 3 + 1);
    const light = (-aside / width) * 0.35 + (roll(leaf, 5) - 0.4) * 0.2;
    brush.ball(left - 0.3, top, 1.8, 1.44, LEAVES[roll(leaf, 4) > 0.5 ? 0 : 1], { light });
  }
}

interface Front {
  readonly round: readonly number[];
  readonly upper: readonly number[];
  readonly lower: readonly number[];
  readonly door?: number;
}

function cornice(brush: Brush, y: number, width: number, height: number): void {
  brush.glaze(0, y + height, width, height, SHADOW, 0.24);
  brush.rect(0, y, width, 1, STONE).rect(0, y + 1, width, height - 1, paintOf('#f3e6cf'));
  brush.rect(0, y + height, width, 0.5, STONE_SHADE);
  for (let x = 1; x < width; x += 3) brush.rect(x, y + height, 1.5, 1, STONE);
}

/** A plastered wall of two storeys with the cornice between them. */
function wall(width: number, { round, upper, lower, door }: Front): Brush {
  const height = WALL * TILE;
  const brush = new Brush(width, height);
  plaster(brush, [0, 0, width, height], CREAM, 64);
  // Soft grooves of the ground floor.
  for (let y = 57; y < 89; y += 6) {
    brush
      .rect(0, y, width, 0.5, shadeOf(CREAM, 0.36))
      .rect(0, y + 0.5, width, 0.5, shadeOf(CREAM, 0.72));
  }
  // Corner stones, long and short in turn.
  for (let row = 2; row < 18; row += 1) {
    const y = row * 5;
    if (y > 44 && y < 54) continue;
    const length = Math.min(row % 2 ? 7 : 4.5, width / 5);
    for (const x of [1, width - 1 - length]) {
      brush
        .rect(x, y, length, 4.5, paintOf('#fbecc8'))
        .rect(x, y + 4, length, 0.5, paintOf('#c9a880'));
    }
  }
  cornice(brush, 46, width, 2.5);
  cornice(brush, 0, width, 3);
  plinth(brush, [0, 89, width, height], '#a98a80', 10);
  round.forEach((x, i) => {
    drawWindow(brush, { x, top: 14, width: 12, height: 25, round: true }, i);
  });
  upper.forEach((x, i) => {
    drawWindow(brush, { x, top: 17, width: 11, height: 22 }, i + 1);
  });
  lower.forEach((x, i) => {
    drawWindow(brush, { x, top: 61, width: 11, height: 21 }, i + 2);
    // A small roof over the window.
    brush.rect(x - 8.5, 57.5, 17, 1, STONE).rect(x - 7.5, 58.5, 15, 0.5, STONE_SHADE);
  });
  [...round, ...upper].forEach((x, i) => {
    flowerBox(brush, x, 40, 17, i + 3);
  });
  if (door !== undefined) {
    drawDoor(brush, door, 60, 15, 36);
    brush.rect(door - 11, 55, 22, 1.5, STONE).rect(door - 10, 56.5, 20, 1, STONE_SHADE);
  }
  const edge = 1 / DETAIL;
  brush.rect(0, 0, edge, height, LINE).rect(width - edge, 0, edge, height, LINE);
  return brush.rect(0, 0, width, edge, LINE).rect(0, height - edge, width, edge, LINE);
}

/** The low triangle above the three round windows. */
function pediment(brush: Brush, middle: number, bottom: number): void {
  const triangle = (half: number, height: number, foot: number, colour: Paint) =>
    brush.polygon(
      [
        [middle - half, foot],
        [middle, foot - height],
        [middle + half, foot],
      ],
      colour,
    );
  triangle(72, 23.5, bottom + 3.5, LINE);
  triangle(68, 21.5, bottom + 2.5, STONE);
  brush.rect(middle - 64, bottom + 0.5, 128, 2, paintOf('#cdb79c'));
  triangle(54, 13.5, bottom - 1.5, STONE_SHADE);
  triangle(51, 12.5, bottom - 1.5, shadeOf(CREAM, 0.5));
  brush
    .disc(middle, bottom - 6, 5.5, 4.8, STONE)
    .disc(middle, bottom - 6, 4, 3.5, paintOf('#3c4a63'));
  brush
    .rect(middle - 0.25, bottom - 9.5, 0.5, 7, STONE)
    .rect(middle - 4, bottom - 6, 8, 0.5, STONE);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i += 1) {
      const at = [middle + side * (11 + i * 2.6), bottom - 4.6 + Math.sin(i) * 0.8] as const;
      brush.ball(...at, 1.5, 1.2, i % 2 ? '#8a65a8' : '#7d9a5a');
    }
  }
}

/** A small dormer shaped like an eyelid. */
function eye(brush: Brush, middle: number, y: number): void {
  brush.disc(middle, y, 14, 7.5, LINE).disc(middle, y + 0.4, 13, 6.9, paintOf('#e0895a'));
  brush.disc(middle, y + 2, 10.5, 5, paintOf('#3c2a3c'));
  brush.disc(middle, y + 2.4, 9, 4, paintOf('#5d83a8'));
  const bar = paintOf('#e9d9bd');
  brush.disc(middle - 3, y + 1.2, 3, 1, paintOf('#a8d0e2')).rect(middle - 0.5, y - 1, 1, 7, bar);
  brush.rect(middle - 9, y + 2, 18, 0.5, bar);
  brush.fill([middle - 15, y + 4.5, middle + 15, y + 9], (px, py, mixing) =>
    roofTiles(ROOF, px, py, mixing, -0.03),
  );
}

/** A building painted as a whole, in pixels of houses. */
export interface PaintedBuilding {
  /** The OpenStreetMap id of the building. */
  readonly building: number;
  /** The corner of the picture, in metres from the anchor. */
  readonly left: number;
  readonly top: number;
  readonly image: Brush;
}

/**
 * The town hall drawn as one picture after photographs listed in docs/city-map.md, because
 * textures shared with other houses cannot show its front.
 */
export function drawTownHall(): PaintedBuilding {
  const { left, top, width, height } = AREA;
  const brush = new Brush(width * TILE, height * TILE);
  const aroundOf = (x: number, y: number, reach: number) =>
    [
      [x + reach, y],
      [x - reach, y],
      [x, y + reach],
      [x, y - reach],
    ] as const;
  const kindAt = (x: number, y: number) => Object.values(slopeAt(x, y)).join('-');
  brush.fill([0, 0, width * TILE, height * TILE], (px, py, mixing) => {
    const [x, y] = [left + px / TILE, top + py / TILE];
    if (!contains(TOWN_HALL_OUTLINE, x, y)) return undefined;
    const endsWithin = (reach: number) =>
      aroundOf(x, y, reach / TILE).some(([ax, ay]) => !contains(TOWN_HALL_OUTLINE, ax, ay));
    if (endsWithin(1 / DETAIL)) return LINE;
    if (endsWithin(1.5)) return paintOf('#fff0cf');
    if (endsWithin(2.5)) return paintOf('#b98f78');
    const kind = kindAt(x, y);
    const reach = 1.6 / TILE;
    if (aroundOf(x, y, reach).some(([ax, ay]) => kindAt(ax, ay) !== kind)) {
      // Long tiles along the folds of the roof.
      const isJoint = (py + px * 0.4) % 5 < 0.5;
      const isDark = kindAt(x + reach, y) === kind;
      return shadeOf('#d97045', 0.78 - (isJoint ? 0.45 : 0) - (isDark ? 0.16 : 0));
    }
    const patch = (cloud(x * 0.8, y * 0.8, 8) - 0.5) * 0.14;
    return roofTiles(ROOF, px, py, mixing, LIGHT[slopeAt(x, y).slope] + patch);
  });

  const column = (x: number) => (x - left) * TILE;
  const row = (y: number) => (y - top) * TILE;
  const place = ({ x, foot }: typeof FRONT | typeof WING | typeof BACK, picture: Brush) =>
    brush.paste(picture, column(x), row(foot - WALL));
  place(BACK, wall(BACK.width * TILE, { round: [], upper: [24], lower: [24] }));
  const wing = { round: [], upper: [20, 50, 80, 110], lower: [20, 50, 80, 110] };
  place(WING, wall(WING.width * TILE, wing).glaze(0.5, 0.5, 8, 95, SHADOW, 0.3));
  const front = { round: [96, 120, 144], upper: [28, 212], lower: [28, 74, 120, 166], door: 212 };
  place(FRONT, wall(FRONT.width * TILE, front));

  const [x, foot] = [column(FRONT.x), row(FRONT.foot)];
  const middle = x + (FRONT.width * TILE) / 2;
  pediment(brush, middle, foot - WALL * TILE);
  eye(brush, middle, foot - WALL * TILE - 46);
  creeper(brush, x + 51, foot - 1, 82, 25);
  creeper(brush, x + 188, foot - 1, 50, 15);
  return { building: TOWN_HALL, left, top, image: brush };
}
