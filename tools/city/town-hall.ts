import type { Position } from '../../src/core/city-map.ts';
import { hex, Pixels, shade, type Colour } from './pixels.ts';
import { OUTLINE, TILE, type CityPicture } from './tileset.ts';

const CREAM = hex('#f0dfb8');
const WHITE = hex('#fbf7ee');
const GLASS = hex('#8fb0c8');
const GLASS_LIGHT = hex('#d8e8f0');
const WOOD = hex('#6e4530');
const LEAF = hex('#5f9a4c');
const LEAF_DARK = hex('#3f7040');
const FLOWER = hex('#d8404a');
const SHADOW: Colour = [40, 30, 60, 70];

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
const LIGHT: Readonly<Record<Slope, number>> = { left: 1.06, front: 0.95, right: 0.8 };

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

/** A climbing plant: loose leaves over darker ones, fewer towards the top and the sides. */
function creeper(board: Pixels, x: number, foot: number, height: number, width: number): void {
  const leaves = height * 4;
  for (const [colour, size, every] of [
    [LEAF_DARK, 5, 1],
    [LEAF, 3, 2],
    [shade(LEAF, 1.25), 2, 9],
  ] as const) {
    for (let leaf = 0; leaf < leaves; leaf += every) {
      // Remainders scatter the leaves the same way in every build.
      const up = ((leaf * 29) % height) * (0.6 + ((leaf * 17) % 41) / 100);
      const aside = ((leaf * leaf * 13 + leaf * 7) % 101) / 50 - 1;
      const reach = (width / 2) * (1 - (up / height) * 0.7);
      const left = Math.round(x + Math.sin(up / 12) * 4 + aside * reach - size / 2);
      board.rect(left, Math.round(foot - up) - size + 1, size, size - 1, colour);
    }
  }
}

/** A window with a white frame. The round one has the fan of bars known from the real front. */
function window(board: Pixels, cx: number, top: number, height: number, round: boolean): void {
  const left = cx - 6;
  if (round) board.ellipse(cx, top + 5, 8, 7, WHITE).ellipse(cx, top + 6, 6, 6, GLASS);
  const from = round ? top + 6 : top;
  board.rect(left - 2, from - (round ? 0 : 2), 16, top + height - from + 3, WHITE);
  board.rect(left, from, 12, top + height - from, GLASS).rect(left, from, 12, 3, GLASS_LIGHT);
  board.rect(cx, top, 1, height, WHITE).rect(left, top + Math.floor(height / 2), 12, 1, WHITE);
  board.rect(left - 3, top + height + 1, 18, 2, shade(CREAM, 0.72));
}

function flowerBox(board: Pixels, cx: number, y: number): void {
  board.rect(cx - 9, y, 18, 4, LEAF_DARK).rect(cx - 8, y - 1, 16, 2, LEAF);
  for (let x = cx - 8; x < cx + 8; x += 4) {
    board.rect(x, y - 2, 2, 2, FLOWER).rect(x + 2, y + 1, 2, 2, FLOWER);
  }
}

interface Front {
  readonly round: readonly number[];
  readonly upper: readonly number[];
  readonly lower: readonly number[];
  readonly door?: number;
}

/** A plastered wall of two storeys with the cornice between them. */
function wall(width: number, { round, upper, lower, door }: Front): Pixels {
  const board = new Pixels(width, WALL * TILE);
  board.rect(0, 0, width, board.height, CREAM);
  for (let y = 60; y < 90; y += 8) board.rect(0, y, width, 1, shade(CREAM, 0.92));
  board.rect(0, 0, 5, 90, shade(CREAM, 1.05)).rect(width - 5, 0, 5, 90, shade(CREAM, 0.9));
  board.rect(0, 47, width, 3, WHITE).rect(0, 50, width, 1, shade(CREAM, 0.72));
  board.rect(0, 90, width, 6, shade(CREAM, 0.7));
  for (const x of round) window(board, x, 15, 24, true);
  for (const x of upper) window(board, x, 17, 22, false);
  for (const x of lower) window(board, x, 60, 22, false);
  for (const x of [...round, ...upper]) flowerBox(board, x, 41);
  if (door !== undefined) {
    board.rect(door - 10, 57, 20, 39, WHITE).rect(door - 8, 59, 16, 35, WOOD);
    board.rect(door - 8, 59, 16, 7, GLASS).rect(door, 59, 1, 35, shade(WOOD, 0.65));
    board.rect(door + 3, 78, 1, 3, hex('#e8c050')).rect(door - 10, 94, 20, 2, hex('#b9b2ab'));
  }
  board.rect(0, 0, width, 4, WHITE).rect(0, 4, width, 4, SHADOW);
  return board.frame(0, 0, width, board.height, OUTLINE);
}

/** The low triangle above the three round windows. */
function pediment(board: Pixels, cx: number, bottom: number): void {
  const [half, height] = [66, 21];
  for (let row = 0; row <= height; row += 1) {
    const reach = Math.round((half * row) / height);
    const y = bottom - height + row;
    board.rect(cx - reach - 3, y, reach * 2 + 7, 1, OUTLINE);
    board.rect(cx - reach, y, reach * 2 + 1, 1, WHITE);
    const inner = reach - 11;
    if (inner > 0 && row < height - 2) board.rect(cx - inner, y, inner * 2 + 1, 1, CREAM);
  }
  board.ellipse(cx, bottom - 7, 5, 4, hex('#4b5160'));
}

/** A small dormer shaped like an eyelid. */
function eye(board: Pixels, cx: number, y: number, tiles: Colour): void {
  board.ellipse(cx, y, 12, 6, shade(tiles, 0.62)).ellipse(cx, y + 2, 9, 4, OUTLINE);
  board.rect(cx - 13, y + 3, 27, 4, shade(tiles, 0.95)).rect(cx - 5, y + 1, 3, 1, GLASS_LIGHT);
}

/**
 * The town hall drawn as one picture after photographs listed in docs/city-map.md, because tiles
 * shared with other houses cannot show its front. `roofTile` gives the usual pattern of a roof.
 */
export function drawTownHall(roofTile: Pixels): CityPicture {
  const { left, top, width, height } = AREA;
  const board = new Pixels(width * TILE, height * TILE);
  const column = (x: number) => Math.round((x - left) * TILE);
  const row = (y: number) => Math.round((y - top) * TILE);
  // The same pattern as on other roofs, a little closer to the red of the real one.
  const tiles = roofTile.map(([r, g, b]) => [r, g * 0.86, b * 0.82]);

  const kindAt = (px: number, py: number) => {
    const { part, slope } = slopeAt(left + (px + 0.5) / TILE, top + (py + 0.5) / TILE);
    return `${part}-${slope}`;
  };
  for (let py = 0; py < board.height; py += 1) {
    for (let px = 0; px < board.width; px += 1) {
      const [x, y] = [left + (px + 0.5) / TILE, top + (py + 0.5) / TILE];
      if (!contains(TOWN_HALL_OUTLINE, x, y)) continue;
      const colour = shade(tiles.get(px % TILE, py % TILE), LIGHT[slopeAt(x, y).slope]);
      const ends = [1, 2, 3].map((d) =>
        [
          [d, 0],
          [-d, 0],
          [0, d],
          [0, -d],
        ].some(([dx = 0, dy = 0]) => !contains(TOWN_HALL_OUTLINE, x + dx / TILE, y + dy / TILE)),
      );
      if (ends[0]) board.set(px, py, OUTLINE);
      else if (ends[2]) board.set(px, py, hex('#efe3c4'));
      else {
        const kind = kindAt(px, py);
        const folds = [1, 2].some(
          (d) => kindAt(px + d, py) !== kind || kindAt(px, py + d) !== kind,
        );
        const behind = kind.startsWith('long') && kindAt(px, py + 2).startsWith('hip');
        const fold = behind ? OUTLINE : shade(tiles.get(0, 0), 1.3);
        board.set(px, py, folds ? fold : colour);
      }
    }
  }

  const place = ({ x, foot }: typeof FRONT | typeof WING | typeof BACK, picture: Pixels) =>
    board.draw(picture, column(x), row(foot - WALL));
  place(BACK, wall(BACK.width * TILE, { round: [], upper: [24], lower: [24] }));
  const wing = { round: [], upper: [20, 50, 80, 110], lower: [20, 50, 80, 110] };
  place(WING, wall(WING.width * TILE, wing).rect(1, 1, 7, 94, SHADOW));
  const front = { round: [96, 120, 144], upper: [28, 212], lower: [28, 74, 120, 166], door: 212 };
  place(FRONT, wall(FRONT.width * TILE, front));

  const [x, y] = [column(FRONT.x), row(FRONT.foot)];
  const middle = x + (FRONT.width * TILE) / 2;
  pediment(board, middle, y - WALL * TILE + 2);
  eye(board, middle, y - WALL * TILE - 44, tiles.get(0, 0));
  creeper(board, x + 51, y - 2, 82, 24);
  creeper(board, x + 188, y - 2, 50, 14);
  return { building: TOWN_HALL, left, top, image: board };
}
