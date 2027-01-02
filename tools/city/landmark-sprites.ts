import { Brush, DETAIL, grain, paintOf, shadeOf, type Paint } from '../../src/core/brush.ts';
import { cloud, drawDoor, drawWindow, plaster, plinth, roll, roofTiles } from './house-textures.ts';
import { Pixels } from './pixels.ts';

/*
 * Buildings people know by sight, or the parts of them that rise above the roofs. They have 32
 * pixels for each metre, and coordinates are units of a sixteenth of a metre. The photographs they
 * follow are listed in docs/city-map.md.
 */

const CREAM = '#ead9b0';
const WHITE = '#f0ebe2';
const SLATE = '#525a6e';
const COPPER = '#6fae94';
const GOLD = '#e8b93f';
const STEEL = '#566c80';
const BRICK = '#a25a44';
const STONE = paintOf('#fffaf0');
const STONE_SHADE = paintOf('#a58670');
const DARK = paintOf('#2f2640');
const SHADOW = paintOf('#46285a');
const SUN = paintOf('#fff3cf');

type Box = readonly [left: number, top: number, right: number, bottom: number];

export const toPixels = ({ width, height, pixels }: Brush): Pixels =>
  new Pixels(width, height, new Uint8Array(pixels));

interface Turned {
  readonly cx: number;
  readonly top: number;
  readonly bottom: number;
  /** Half of the width, from 0 at the top to 1 at the bottom. */
  readonly reach: (down: number) => number;
}

/** From one width to another in a straight line. */
const cone =
  (from: number, to: number) =>
  (down: number): number =>
    (from + (to - from) * down) / 2;

/** A roof of metal sheets around an axis: a spire, a hood or a dome. `sheets` are on its front. */
function metal(brush: Brush, { cx, top, bottom, reach }: Turned, hex: string, sheets = 6): Brush {
  const most = Math.max(...Array.from({ length: 21 }, (_, i) => reach(i / 20)));
  return brush.fill([cx - most, top, cx + most, bottom], (x, y, mixing) => {
    const half = reach((y - top) / (bottom - top));
    const across = (x - cx) / half;
    if (Math.abs(across) >= 1) return undefined;
    const turn = (Math.asin(across) / Math.PI + 0.5) * sheets;
    // A seam is a raised line, so it has a bright and a dark side.
    const seam = half > 4 ? (turn % 1) * (half / sheets) * 3 : 1;
    const streak = (cloud(x / 2, y / 14, 7) - 0.5) * 0.16;
    const light = 0.58 - across * 0.3 - (across < -0.8 ? 0.12 : 0) + streak;
    const edge = seam < 0.5 ? 0.2 : seam < 1 ? -0.16 : 0;
    return shadeOf(hex, light + edge + mixing * 0.5);
  });
}

/** A ball and a thin rod on the very top. */
function finial(brush: Brush, cx: number, top: number, bottom: number): void {
  brush.rect(cx - 0.5, top, 1, bottom - top, paintOf(GOLD));
  brush.ball(cx, bottom - 1, 1.9, 1.9, GOLD);
}

function cross(brush: Brush, cx: number, top: number, bottom: number): void {
  finial(brush, cx, top, bottom);
  brush.rect(cx - 2.5, top + 2.5, 5, 1, paintOf(GOLD)).rect(cx - 2.5, top + 2.5, 5, 0.5, SUN);
}

/** A moulding that sticks out of a wall and throws a shadow on it. */
export function ledge(brush: Brush, x: number, y: number, width: number, height = 3): void {
  brush.glaze(x, y + height, width, 2.5, SHADOW, 0.28);
  brush.rect(x, y, width, 1, STONE).rect(x, y + 1, width, height - 1, paintOf('#e6d8c2'));
  brush.rect(x, y + height - 0.5, width, 0.5, STONE_SHADE);
}

/** A round-topped hole in a wall. Without a colour it is a shallow niche. */
function niche(brush: Brush, [left, top, right, bottom]: Box, depth = 0.16): void {
  const radius = (right - left) / 2;
  const isInside = (x: number, y: number) =>
    x > left &&
    x < right &&
    (y > top + radius || Math.hypot(x - left - radius, y - top - radius) < radius);
  const copy = brush.pixels.slice();
  brush.fill([left, top, right, bottom], (x, y) => {
    if (!isInside(x, y)) return undefined;
    const at = (Math.floor(y * DETAIL) * brush.width + Math.floor(x * DETAIL)) * 4;
    const [r = 0, g = 0, b = 0] = copy.subarray(at, at + 3);
    // The light comes from the upper left, so that edge lies in the shade and the other shines.
    const isShaded = !isInside(x - 1, y) || !isInside(x, y - 1);
    const isBright = !isInside(x + 0.6, y) || y > bottom - 0.5;
    const share = isShaded ? 0.42 : isBright ? 0.3 : depth;
    const over = isShaded || !isBright ? SHADOW : SUN;
    return [
      r + (over[0] - r) * share,
      g + (over[1] - g) * share,
      b + (over[2] - b) * share,
    ] satisfies Paint;
  });
}

/** An opening for the sound of bells, with slanted boards. */
function louvre(brush: Brush, left: number, top: number, width: number, height: number): void {
  const radius = width / 2;
  const isInside = (x: number, y: number, margin: number) =>
    Math.abs(x - left - radius) < radius + margin &&
    (y > top + radius || Math.hypot(x - left - radius, y - top - radius) < radius + margin);
  brush.fill([left - 1.5, top - 1.5, left + width + 1.5, top + height], (x, y) =>
    isInside(x, y, 1.5) ? (x > left + width ? STONE_SHADE : STONE) : undefined,
  );
  brush.fill([left, top, left + width, top + height], (x, y) => {
    if (!isInside(x, y, 0)) return undefined;
    const board = (y - top) % 2.5;
    return shadeOf('#6a5a68', board < 0.5 ? 0.62 : board < 1.5 ? 0.34 : 0);
  });
  brush.rect(left - 2, top + height, width + 4, 1.2, STONE);
  brush.rect(left - 2, top + height + 1.2, width + 4, 0.5, STONE_SHADE);
}

/** It shows three. At the town hall this is the answer to a puzzle of the first quest. */
function clock(brush: Brush, cx: number, cy: number, radius: number): void {
  brush.disc(cx, cy, radius + 1.5, radius + 1.5, paintOf('#8f6a34'));
  brush.disc(cx - 0.3, cy - 0.3, radius + 1, radius + 1, paintOf(GOLD));
  brush
    .disc(cx, cy, radius, radius, paintOf('#6b5a62'))
    .disc(cx, cy, radius - 0.5, radius - 0.5, STONE);
  for (let hour = 0; hour < 12; hour += 1) {
    const turn = (hour / 12) * 2 * Math.PI;
    const size = hour % 3 ? 0.5 : 1;
    const [x, y] = [cx + Math.sin(turn) * (radius - 1.8), cy - Math.cos(turn) * (radius - 1.8)];
    brush.rect(x - size / 2, y - size / 2, size, size, DARK);
  }
  brush.rect(cx - 0.5, cy - radius + 2, 1, radius - 1.5, DARK);
  brush.rect(cx - 0.5, cy - 0.5, radius * 0.66, 1, DARK);
  brush.disc(cx, cy, 1, 1, paintOf(GOLD));
}

interface Lantern {
  readonly cx: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly posts: number;
  /** What is seen between the posts. */
  readonly behind: (x: number, y: number) => Paint;
}

/** An open storey: round-topped openings between posts, above a railing. */
function lantern(brush: Brush, hex: string, { cx, top, width, height, posts, behind }: Lantern) {
  const left = cx - width / 2;
  const step = (width - 2) / posts;
  brush.fill([left, top, left + width, top + height], (x, y, mixing) => {
    const along = (x - left - 2) % step;
    const gap = step - 2;
    const isGap = x > left + 2 && along < gap;
    const [dx, dy] = [along - gap / 2, y - top - 2 - gap / 2];
    const isOpen = isGap && y < top + height - 5.5 && (dy > 0 || Math.hypot(dx, dy) < gap / 2);
    if (isOpen) return behind(x, y);
    const across = ((x - cx) / width) * 2;
    return shadeOf(hex, 0.56 - across * 0.24 - (along < 0.6 ? 0.18 : 0) + mixing * 0.4);
  });
  // The railing.
  const rail = top + height - 5;
  brush.rect(left - 1, rail, width + 2, 0.5, shadeOf(hex, 0.9));
  brush.fill([left, rail + 0.5, left + width, rail + 4], (x) =>
    (x - left) % 1.5 < 0.5 ? shadeOf(hex, 0.72) : shadeOf(hex, 0.06),
  );
  brush.rect(left - 2, top + height - 1, width + 4, 1, shadeOf(hex, 0.85));
  brush.rect(left - 2, top + height, width + 4, 1, shadeOf(hex, 0.25));
}

const sky = (x: number, y: number): Paint =>
  shadeOf('#a9c6da', 0.62 + ((x + y) % 7 < 2 ? 0.14 : 0));
const gloom = (): Paint => DARK;

/** Octagonal cream shaft with a clock under a dark helmet of open lanterns. */
function townHallTower(): Brush {
  const brush = new Brush(72, 300);
  plaster(brush, [10, 112, 62, 298], CREAM, 64);
  // A wide middle side and two narrower ones that turn away.
  brush.glaze(10, 112, 12, 186, SUN, 0.28).glaze(50, 112, 12, 186, SHADOW, 0.26);
  brush.glaze(21.5, 112, 0.5, 186, SHADOW, 0.25).glaze(50, 112, 0.5, 186, SHADOW, 0.3);
  // Cut stones on the corners between the sides.
  for (let y = 116; y < 290; y += 8) {
    for (const x of [22, 46]) {
      brush.rect(x, y, 4, 3.5, shadeOf(CREAM, 0.74)).rect(x, y + 3.5, 4, 0.5, shadeOf(CREAM, 0.3));
    }
  }
  for (const top of [168, 222]) {
    niche(brush, [27.5, top, 34.5, top + 36]);
    niche(brush, [37.5, top, 44.5, top + 36]);
    niche(brush, [13, top, 18.5, top + 36]);
    niche(brush, [53.5, top, 59, top + 36]);
    drawWindow(brush, { x: 31, top: top + 10, width: 3, height: 14, round: true });
    drawWindow(brush, { x: 41, top: top + 10, width: 3, height: 14, round: true });
  }
  for (const y of [156, 210, 263]) ledge(brush, 8, y, 56, 4);
  brush.rect(23.5, 119.5, 25, 25, STONE_SHADE).rect(23.5, 119.5, 24.5, 24.5, STONE);
  brush.rect(24.5, 120.5, 23, 23, shadeOf(CREAM, 0.66));
  clock(brush, 36, 132, 10);
  plinth(brush, [9, 290, 63, 298], '#b9a894');
  drawDoor(brush, 36, 276, 9, 20);

  metal(brush, { cx: 36, top: 97, bottom: 108, reach: (d) => 21 + 9 * d ** 1.6 }, SLATE, 8);
  ledge(brush, 7, 108, 58, 5);
  lantern(brush, SLATE, { cx: 36, top: 79, width: 38, height: 18, posts: 4, behind: sky });
  const bulge = (from: number, most: number, to: number) => (down: number) =>
    from + (to - from) * down + Math.sin(down * Math.PI) ** 0.8 * (most - (from + to) / 2);
  metal(brush, { cx: 36, top: 65, bottom: 79, reach: bulge(12, 20, 21.5) }, SLATE, 7);
  lantern(brush, SLATE, { cx: 36, top: 47, width: 24, height: 18, posts: 3, behind: sky });
  metal(brush, { cx: 36, top: 37, bottom: 47, reach: bulge(6, 13, 14.5) }, SLATE, 5);
  lantern(brush, SLATE, { cx: 36, top: 24, width: 13, height: 13, posts: 2, behind: sky });
  metal(brush, { cx: 36, top: 16, bottom: 25, reach: bulge(1.5, 8, 7.5) }, COPPER, 4);
  metal(brush, { cx: 36, top: 8, bottom: 17, reach: (d) => 0.6 + d * d * 2 }, COPPER, 2);
  finial(brush, 36, 1.5, 10);
  brush.rect(36.5, 2, 5, 2.5, paintOf(GOLD)).rect(36.5, 2, 5, 0.5, SUN);
  return brush;
}

/** Old hand-made bricks. Some are burnt darker, and the mortar is worn. */
export function bricks(brush: Brush, [left, top, right, bottom]: Box, hex: string): void {
  brush.fill([left, top, right, bottom], (x, y, mixing) => {
    const row = Math.floor((y - top) / 2.5);
    const along = x - left + (row % 2) * 2.5;
    const brick = Math.floor(along / 5);
    if ((y - top) % 2.5 < 0.5 || along % 5 < 0.5) return shadeOf(hex, 0.2);
    const own = roll(brick * 3 + row * 17, 11);
    const burnt = own > 0.9 ? -0.24 : own < 0.1 ? 0.22 : (own - 0.5) * 0.24;
    const weather = (cloud(x / 18, y / 18, 5) - 0.5) * 0.3;
    const lip = (y - top) % 2.5 < 1 ? 0.07 : 0;
    return shadeOf(hex, 0.5 + burnt + weather + lip + mixing * 0.4);
  });
}

/** Rough red brick, few openings, and a small green spire on a dark hood. */
function bathsTower(): Brush {
  const brush = new Brush(116, 206);
  bricks(brush, [6, 66, 110, 204], BRICK);
  for (const [x, y] of [
    [34, 86],
    [78, 106],
    [36, 134],
  ] as const) {
    // Bricks that stand on end over the opening.
    brush.fill([x - 3, y - 3, x + 9, y + 4], (px, py) => {
      const [dx, dy] = [px - x - 3, py - y - 3];
      const reach = Math.hypot(dx, dy);
      if (reach < 3 || reach > 6 || dy > 0) return undefined;
      const turn = Math.atan2(dy, dx) * 5;
      return shadeOf(BRICK, turn - Math.floor(turn) < 0.25 ? 0.15 : 0.72);
    });
    brush.fill([x, y, x + 6, y + 15], (px, py) => {
      if (py < y + 3 && Math.hypot(px - x - 3, py - y - 3) > 3) return undefined;
      return px < x + 1.5 ? shadeOf(BRICK, 0) : DARK;
    });
    brush.rect(x - 1, y + 15, 8, 1.5, shadeOf(BRICK, 0.8));
  }
  // The brick cornice: small blocks below the eaves, and the shadow under them.
  brush.glaze(6, 66, 104, 9, SHADOW, 0.3);
  for (let x = 7; x < 108; x += 5) {
    brush.rect(x, 69, 3, 4, shadeOf(BRICK, 0.7)).rect(x, 72.5, 3, 0.5, shadeOf(BRICK, 0.1));
  }
  // The foot of the wall is of field stones.
  brush.fill([6, 192, 110, 204], (x, y, mixing) => {
    const row = Math.floor((y - 192) / 4);
    const along = x + row * 3.5;
    const [u, v] = [(along % 7) / 7 - 0.5, ((y - 192) % 4) / 4 - 0.5];
    if (Math.abs(u) ** 3 + Math.abs(v) ** 3 > 0.085) return shadeOf('#8d8088', 0.08);
    const own = roll(Math.floor(along / 7) + row * 31, 2) * 0.3;
    return shadeOf('#9a8d92', 0.36 + own - v * 0.25 - u * 0.15 + mixing * 0.4);
  });
  // At the left end, because another building stands right in front of the rest of this wall.
  drawDoor(brush, 15, 180, 11, 24);
  // Two sides of the eight turn away from the light.
  brush.glaze(6, 66, 22, 138, SUN, 0.1).glaze(80, 66, 30, 138, SHADOW, 0.3);

  const hood = { cx: 58, top: 48, bottom: 66, reach: (d: number) => 21 + 35 * d ** 1.25 };
  metal(brush, hood, SLATE, 9);
  brush.rect(3, 65, 110, 1, shadeOf(SLATE, 0.9)).rect(3, 66, 110, 2, shadeOf(SLATE, 0.3));
  lantern(brush, SLATE, { cx: 58, top: 30, width: 32, height: 19, posts: 4, behind: gloom });
  metal(brush, { cx: 58, top: 20, bottom: 31, reach: (d) => 3.5 + 15 * d ** 1.4 }, COPPER, 6);
  metal(brush, { cx: 58, top: 8, bottom: 20.5, reach: cone(1.2, 7) }, COPPER, 3);
  finial(brush, 58, 1.5, 9);
  return brush;
}

/** A white wall of a tower with the light from the left. */
function whiteShaft(brush: Brush, [left, top, right, bottom]: Box): void {
  plaster(brush, [left, top, right, bottom], WHITE, 64);
  const [width, height] = [right - left, bottom - top];
  brush.glaze(right - width * 0.3, top, width * 0.3, height, SHADOW, 0.17);
  brush.glaze(left, top, 2, height, SUN, 0.4);
}

function churchTower(): Brush {
  const brush = new Brush(68, 190);
  whiteShaft(brush, [6, 92, 62, 188]);
  whiteShaft(brush, [12, 56, 56, 91]);
  for (const x of [12, 52]) brush.rect(x, 56, 4, 34, shadeOf(WHITE, x < 20 ? 0.8 : 0.32));
  for (const x of [6, 57]) brush.rect(x, 92, 5, 96, shadeOf(WHITE, x < 20 ? 0.8 : 0.32));
  louvre(brush, 28.5, 63, 11, 20);
  clock(brush, 34, 106, 7.5);
  drawWindow(brush, { x: 34, top: 127, width: 8, height: 15, round: true });
  drawWindow(brush, { x: 34, top: 156, width: 8, height: 15, round: true }, 1);
  ledge(brush, 9, 53, 50, 4);
  ledge(brush, 4, 89, 60, 4);
  plinth(brush, [6, 181, 62, 188], '#b5a9a4');
  metal(brush, { cx: 34, top: 12, bottom: 53, reach: (d) => 0.8 + 20.4 * d ** 1.1 }, '#5f9f8d', 6);
  cross(brush, 34, 2, 13);
  return brush;
}

function cathedralTower(): Brush {
  const brush = new Brush(68, 160);
  const dome = '#8791ad';
  whiteShaft(brush, [7, 66, 61, 158]);
  // Flat pillars, each with a light and a dark edge and a capital.
  for (const x of [9, 17, 47, 55]) {
    brush.rect(x, 70, 4, 84, shadeOf(WHITE, x < 30 ? 0.78 : 0.56));
    brush.rect(x, 70, 0.5, 84, STONE).rect(x + 4, 70, 0.5, 84, STONE_SHADE);
    brush.rect(x - 1, 70, 6, 2, STONE).rect(x - 1, 72, 6, 0.5, STONE_SHADE);
  }
  louvre(brush, 27.5, 79, 13, 26);
  ledge(brush, 7, 112, 54, 3);
  drawWindow(brush, { x: 34, top: 124, width: 9, height: 17, round: true }, 2);
  ledge(brush, 3, 62, 62, 5);
  plinth(brush, [7, 152, 61, 158], '#b5a9a4');
  // An onion: it swells above its foot and closes into the neck of the lantern.
  const swell = (down: number) => 6.5 + 16.5 * Math.sin(Math.min(1, down * 1.25) * (Math.PI / 2));
  const onion = (down: number) => swell(down) - Math.max(0, down - 0.72) * 9;
  metal(brush, { cx: 34, top: 34, bottom: 59, reach: onion }, dome, 8);
  metal(brush, { cx: 34, top: 58, bottom: 62.5, reach: cone(44, 54) }, dome, 8);
  lantern(brush, dome, { cx: 34, top: 21, width: 14, height: 14, posts: 3, behind: gloom });
  metal(brush, { cx: 34, top: 12, bottom: 22, reach: (d) => 1 + 8 * d ** 1.2 }, dome, 4);
  cross(brush, 34, 2, 13);
  return brush;
}

/** A glass door or window in a thin frame, with the light falling across it. */
export function glass(brush: Brush, [left, top, right, bottom]: Box, frame: string): void {
  brush.rect(left - 1, top - 1, right - left + 2, bottom - top + 2, paintOf(frame));
  brush.fill([left, top, right, bottom], (x, y, mixing) => {
    const beam = (x - left + (y - top) * 0.7) % 11;
    const level = 0.3 + ((y - top) / (bottom - top)) * 0.25 + (beam > 5 && beam < 8 ? 0.24 : 0);
    return shadeOf('#7098bb', level + mixing * 0.3);
  });
}

/**
 * The rounded white front with a pillared entrance. In reality it faces the promenade to the west;
 * it is turned towards the viewer, who would otherwise see only the roof.
 */
function theatreFront(): Brush {
  const brush = new Brush(168, 118);
  const wall = '#e8e3e6';
  const frame = '#7a6253';
  brush.fill([8, 3, 168, 19], (x, y, mixing) => {
    const half = 60 + (y - 3);
    return Math.abs(x - 88) < half ? roofTiles('#c8553f', x, y, mixing, 0.02) : undefined;
  });
  brush.rect(28, 2.5, 120, 1, shadeOf('#c8553f', 0.9));
  plaster(brush, [14, 22, 162, 116], wall, 64);
  // The rounded corners catch less light.
  for (const [x, width, share] of [
    [14, 4, 0.1],
    [18, 4, 0.05],
    [146, 5, 0.08],
    [151, 5, 0.16],
    [156, 6, 0.26],
  ] as const) {
    brush.glaze(x, 22, width, 94, SHADOW, share);
  }
  // Long grooves of the ground floor.
  for (let y = 72; y < 112; y += 6) {
    brush.glaze(14, y, 148, 0.5, SHADOW, 0.3).glaze(14, y + 0.5, 148, 0.5, SUN, 0.5);
  }
  ledge(brush, 12, 18, 152, 4);
  ledge(brush, 14, 62, 148, 2.5);
  for (const x of [41, 67, 93, 119, 143]) {
    brush.rect(x - 7, 28, 14, 2, STONE).rect(x - 7, 30, 14, 0.5, STONE_SHADE);
    glass(brush, [x - 5, 32, x + 5, 56], frame);
    brush.rect(x - 0.5, 32, 1, 24, paintOf(frame)).rect(x - 5, 40, 10, 1, paintOf(frame));
    brush.rect(x - 7, 57, 14, 1.5, STONE).rect(x - 7, 58.5, 14, 0.5, STONE_SHADE);
  }
  // The tall slab with a strip of glass at the northern end.
  plaster(brush, [2, 8, 15, 116], wall, 64);
  brush.rect(2, 8, 13, 1, STONE).rect(14.5, 9, 0.5, 107, STONE_SHADE);
  brush.glaze(15, 23, 2, 93, SHADOW, 0.25);
  glass(brush, [6, 24, 11, 110], frame);
  for (let y = 32; y < 110; y += 8) brush.rect(6, y, 5, 1, STONE);
  plinth(brush, [2, 111, 162, 116], '#a79db0');
  drawDoor(brush, 35, 94, 12, 22);
  // The entrance: a hall in the shade with lit doors, pillars in front and a flat roof.
  brush.rect(58, 67, 74, 49, shadeOf('#4a4358', 0.45));
  for (let x = 65; x < 126; x += 17) {
    glass(brush, [x + 0.5, 72, x + 9, 89], '#3c3448');
    drawDoor(brush, x + 4.75, 93, 6, 22);
  }
  brush.glaze(58, 67, 74, 7, SHADOW, 0.5);
  for (let x = 58; x < 132; x += 17) {
    brush.fill([x, 67, x + 6, 114], (px, _, mixing) =>
      shadeOf('#b9b1c6', 0.86 - ((px - x) / 6) * 0.6 + mixing * 0.5),
    );
    brush.rect(x - 1, 67, 8, 1.5, paintOf('#dcd6e4')).rect(x - 1, 112.5, 8, 2, paintOf('#cfc8d8'));
  }
  brush.rect(54, 60, 82, 1, STONE).rect(54, 61, 82, 5, paintOf('#beb6ca'));
  brush.rect(54, 66, 82, 1, paintOf('#75698a'));
  // Strokes that stand for the letters of a sign.
  for (const [x, width] of [
    [76, 2],
    [79, 2],
    [82, 3],
    [86, 1],
    [88, 3],
    [92, 2],
    [95, 3],
    [99, 2],
    [102, 3],
    [106, 2],
    [109, 3],
  ] as const) {
    brush.rect(x, 62.5, width, 2, paintOf('#5d4f74'));
  }
  brush.rect(50, 114.5, 90, 1, paintOf('#e4dfe6')).rect(50, 115.5, 90, 0.5, paintOf('#8a8096'));
  return brush;
}

/** One of the three pointed white gables of the philharmonic. */
function gable(): Brush {
  const brush = new Brush(84, 112);
  plaster(brush, [5, 52, 79, 110], '#d3cdc6', 64);
  brush.fill([2, 5, 82, 53], (x, y) => {
    const half = 1.5 + ((y - 5) / 48) * 36.5;
    const away = Math.abs(x - 42);
    if (away > half + 1.5) return undefined;
    // Sheet metal along both slopes.
    if (away > half - 1) return x < 42 ? paintOf('#fffdf6') : paintOf('#a9a0a6');
    const isDot = grain(x * DETAIL, y * DETAIL + 90) > 0.965;
    return shadeOf(WHITE, (away > half - 2.5 ? 0.3 : 0.62) - (isDot ? 0.1 : 0));
  });
  ledge(brush, 3, 50, 78, 3);
  for (const x of [21.5, 42, 62.5]) {
    brush.rect(x - 6, 57, 12, 49, paintOf('#7a463c')).rect(x - 6, 57, 0.5, 49, paintOf('#b57562'));
    brush.rect(x - 4, 79.8, 8, 2.6, paintOf('#96594a')).rect(x - 4, 82, 8, 0.5, paintOf('#55302e'));
    drawWindow(brush, { x, top: 60.5, width: 6.5, height: 14 }, x % 3);
    drawWindow(brush, { x, top: 86, width: 6.5, height: 14 }, (x + 1) % 3);
  }
  drawWindow(brush, { x: 42, top: 28, width: 8, height: 12 }, 2);
  brush.glaze(64, 53, 15, 57, SHADOW, 0.12);
  plinth(brush, [5, 106, 79, 110], '#a89f9c');
  return brush;
}

const PANE = '#a5cfe2';

/** A palm with long feathery leaves. */
function palm(brush: Brush, x: number, top: number, bottom: number): void {
  brush.fill([x - 2, top, x + 2, bottom], (px, py, mixing) => {
    if (Math.abs(px - x) > 1.2 + ((py - top) / (bottom - top)) * 0.7) return undefined;
    return shadeOf('#9a7656', 0.56 - (px - x) * 0.14 - (py % 3 < 0.7 ? 0.24 : 0) + mixing * 0.3);
  });
  for (const [dx, rise, light] of [
    [-10, 9, -0.16],
    [10, 9, -0.2],
    [-15, 4, -0.05],
    [15, 4, -0.12],
    [-13, -3, 0.06],
    [13, -3, -0.02],
    [-6, -7, 0.14],
    [6, -7, 0.06],
  ] as const) {
    for (let i = 0; i <= 30; i += 1) {
      const along = i / 30;
      const [px, py] = [x + dx * along, top + rise * along + along ** 2 * 7];
      const length = 3.4 * Math.sin(Math.min(1, along * 1.15 + 0.12) * Math.PI) + 0.5;
      // Leaflets hang from the rib.
      const end = [px + Math.sign(dx) * 1.2, py + length] as const;
      brush.limb([px, py], end, [0.5, 0.3], '#4f9a5c', { light: light - along * 0.08 });
      brush.rect(px, py, 0.5, 0.5, shadeOf('#8fca78', 0.6 + light));
    }
  }
}

/** The tall middle of the palm house: a glass pyramid cut off by a long box on top. */
function palmHouseGlass(): Brush {
  const brush = new Brush(256, 132);
  const halfAt = (y: number): number => {
    if (y < 40) return y > 6 ? 62 : 0;
    return y < 100 ? 60 + ((y - 40) / 60) * 63 : 122.5;
  };
  const isGlass = (x: number, y: number) => Math.abs(x - 128) < halfAt(y);
  brush.fill([4, 6, 252, 130], (x, y, mixing) => {
    if (!isGlass(x, y)) return undefined;
    return shadeOf(PANE, 0.74 - y * 0.0028 + mixing * 0.4);
  });
  for (let i = 0; i < 150; i += 1) {
    // Bushes along the foot.
    const x = 10 + roll(i, 51) * 236;
    const light = (roll(i, 53) - 0.5) * 0.3;
    brush.ball(x, 126 - roll(i, 52) * 7, 4, 3.4, i % 3 ? '#4f9a5c' : '#7db65a', { light });
  }
  for (const [x, top] of [
    [44, 90],
    [84, 64],
    [128, 24],
    [170, 58],
    [212, 88],
  ] as const) {
    palm(brush, x, top, 130);
  }
  // The glass lies over the plants.
  brush.glaze(0, 0, 256, 130, paintOf('#bfe0ee'), 0.3);
  const shine = (x: number, y: number) => (x + y * 0.8) % 46;
  const before = brush.pixels.slice();
  brush.fill([4, 6, 252, 130], (x, y) => {
    if (!isGlass(x, y)) return undefined;
    const bars: readonly [boolean, number][] = [
      [x % 9 < 1 || (y + 5) % 9 < 1, 0.34],
      // Every bar has a lit edge.
      [x % 9 < 1.5 || (y + 5) % 9 < 1.5, 0.95],
    ];
    const bar = bars.find(([isBar]) => isBar);
    if (bar) return shadeOf(STEEL, bar[1]);
    const at = (Math.floor(y * DETAIL) * brush.width + Math.floor(x * DETAIL)) * 4;
    const [r = 0, g = 0, b = 0] = before.subarray(at, at + 3);
    const gleam = shine(x, y) < 7 ? 0.34 : shine(x, y) > 10 && shine(x, y) < 12 ? 0.26 : 0;
    return [r + (255 - r) * gleam, g + (255 - g) * gleam, b + (255 - b) * gleam];
  });
  // The side that turns away from the light.
  brush.fill([172, 6, 252, 130], (x, y) => {
    const edge = y < 40 ? 172 : y < 100 ? 172 + (y - 40) * 0.5 : 202;
    if (x < edge || !isGlass(x, y)) return undefined;
    const at = (Math.floor(y * DETAIL) * brush.width + Math.floor(x * DETAIL)) * 4;
    const [r = 0, g = 0, b = 0] = brush.pixels.subarray(at, at + 3);
    return [r * 0.84, g * 0.85, b * 0.9];
  });
  for (const [x, y, width] of [
    [64, 4, 128],
    [64, 38.5, 128],
    [4, 99, 248],
  ] as const) {
    brush.rect(x, y, width, 3, shadeOf(STEEL, 0.5)).rect(x, y, width, 0.5, shadeOf(STEEL, 1));
    brush.rect(x, y + 3, width, 0.5, shadeOf(STEEL, 0.05));
  }
  brush.rect(4, 127.5, 248, 3, shadeOf('#b9b2ab', 0.5)).rect(4, 127.5, 248, 0.5, STONE);
  return brush;
}

/** The winemaker's cottage from 1818 with a terrace and an iron sign on its roof. */
function palmHouseCottage(): Brush {
  const brush = new Brush(84, 118);
  const iron = '#4b5160';
  const trim = '#8a4a38';
  plaster(brush, [8, 66, 76, 116], '#eeeadd', 64);
  brush.fill([2, 36, 82, 66], (x, y, mixing) => {
    const half = 24 + ((y - 36) / 30) * 15.5;
    if (Math.abs(x - 42) > half) return undefined;
    return roofTiles('#cd7f4a', x, y, mixing, x > 42 + half * 0.72 ? -0.16 : 0.03);
  });
  ledge(brush, 2, 64, 80, 3);
  // The terrace with its railing.
  brush.rect(17, 34, 50, 1, shadeOf(iron, 0.9)).rect(17, 35, 50, 2, shadeOf(iron, 0.35));
  for (let x = 18; x < 66; x += 2.5) brush.rect(x, 27, 0.5, 7, shadeOf(iron, 0.5));
  brush.rect(17, 26, 50, 1, shadeOf(iron, 0.7)).rect(17, 26, 50, 0.5, shadeOf(iron, 1));
  for (const x of [18, 66]) brush.limb([x, 6], [x, 34], [1, 1], iron);
  // The letters of the sign are too small to read, so green strokes stand for them.
  for (const y of [10, 21.5]) brush.rect(17, y, 50, 1, shadeOf(iron, 0.6));
  for (let i = 0; i < 10; i += 1) {
    const x = 20.5 + i * 4.4;
    const green = paintOf('#4f9a70');
    brush.rect(x, 12, 1, 8.5, green).rect(x, 12, 0.5, 8.5, paintOf('#9fe0b4'));
    brush.rect(x + 1, i % 2 ? 12 : 15.5, 2, 1, green);
    if (i % 3 === 0) brush.rect(x + 2, 12, 1, 8.5, green);
  }
  for (const x of [21.5, 62.5]) {
    drawWindow(brush, { x, top: 74, width: 8, height: 12 }, x % 3);
    for (const side of [-1, 1]) {
      // Shutters.
      brush.fill([x + side * 7.5 - 2, 73, x + side * 7.5 + 2, 87], (_, y) =>
        shadeOf(trim, y % 1.5 < 0.5 ? 0.2 : 0.62),
      );
    }
  }
  drawWindow(brush, { x: 42, top: 72, width: 8, height: 12 }, 1);
  // A vine climbs from one side of the door to the other.
  for (const [x, y, width, seed] of [
    [30, 112, 6, 61],
    [55, 112, 6, 64],
  ] as const) {
    for (let i = 0; i < 46; i += 1) {
      const up = roll(i, seed) * 20;
      const left = x + (roll(i, seed + 1) - 0.5) * width;
      const light = (roll(i, seed + 2) - 0.5) * 0.3;
      brush.ball(left, y - up, 1.7, 1.4, i % 2 ? '#5f9a45' : '#437a3f', { light });
    }
    for (let i = 0; i < 4; i += 1) {
      brush.ball(x - 1.5 + i, y - 13 + (i % 2) * 1.6, 0.9, 0.9, '#8a4bb5', { light: 0.1 });
    }
  }
  for (const x of [17, 59]) {
    glass(brush, [x, 98, x + 8, 105], trim);
    brush.rect(x + 3.5, 98, 1, 7, paintOf(trim));
  }
  drawDoor(brush, 42, 94, 10, 22);
  brush.glaze(64, 67, 12, 49, SHADOW, 0.15);
  plinth(brush, [8, 112, 34, 116], '#a89f92');
  plinth(brush, [50, 112, 76, 116], '#a89f92');
  return brush;
}

/** Drawn with 32 pixels for each metre. */
export function landmarkSprites(): Record<string, Pixels> {
  const drawings: Readonly<Record<string, Brush>> = {
    'town-hall-tower': townHallTower(),
    'baths-tower': bathsTower(),
    'church-tower': churchTower(),
    'cathedral-tower': cathedralTower(),
    'theatre-front': theatreFront(),
    gable: gable(),
    'palm-house-glass': palmHouseGlass(),
    'palm-house-cottage': palmHouseCottage(),
  };
  return Object.fromEntries(
    Object.entries(drawings).map(([name, brush]) => [name, toPixels(brush.outline())]),
  );
}
