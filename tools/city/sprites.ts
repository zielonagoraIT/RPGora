import { hex, Pixels, shade, type Colour } from './pixels.ts';
import { OUTLINE } from './tileset.ts';

/** Where a sprite lies in the sheet. Its bottom centre stands on the bottom of its tile. */
export interface Frame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const CREAM = hex('#ead9b0');
const SLATE = hex('#4b5160');
const COPPER = hex('#7fb39a');
const DARK = hex('#3a3340');
const WHITE = hex('#f2eee6');
const BRONZE = hex('#8a6a48');
const GOLD = hex('#e8c050');

/** A window with a round top. */
function arch(board: Pixels, x: number, y: number, width: number, height: number, colour: Colour) {
  board.rect(x, y + 1, width, height - 1, colour).rect(x + 1, y, width - 2, 1, colour);
}

function clock(board: Pixels, cx: number, cy: number, radius: number): void {
  board
    .ellipse(cx, cy, radius + 1, radius + 1, SLATE)
    .ellipse(cx, cy, radius, radius, WHITE)
    .rect(cx, cy - radius + 2, 1, radius - 1, DARK)
    .rect(cx, cy, radius - 2, 1, DARK);
}

/** One storey of an open lantern: a roof, dark openings between posts, and a balcony. */
function lantern(
  board: Pixels,
  cx: number,
  top: number,
  width: number,
  height: number,
  colour: Colour,
) {
  const left = cx - Math.floor(width / 2);
  board.rect(left, top, width, height, colour);
  const gap = Math.max(3, Math.floor(width / 4));
  for (let x = left + 2; x + gap - 1 <= left + width - 2; x += gap + 1) {
    arch(board, x, top + 2, gap - 1, height - 4, DARK);
  }
  board.rect(left - 2, top + height - 1, width + 4, 2, shade(colour, 1.35));
}

/** Octagonal cream shaft with a clock under a tall dark helmet of stacked lanterns. */
function townHallTower(): Pixels {
  const board = new Pixels(84, 252);
  board.rect(8, 188, 68, 62, CREAM).rect(6, 184, 72, 5, shade(CREAM, 1.08));
  board.rect(14, 104, 56, 82, CREAM).rect(11, 101, 62, 4, shade(CREAM, 1.1));
  for (const y of [198, 222]) for (const x of [20, 40, 58]) arch(board, x, y, 6, 12, SLATE);
  for (const x of [22, 34, 46, 58]) arch(board, x, 138, 5, 40, shade(CREAM, 0.78));
  board.rect(28, 104, 1, 80, shade(CREAM, 0.85)).rect(56, 104, 1, 80, shade(CREAM, 0.75));
  clock(board, 42, 119, 10);
  board.taper(42, 86, 100, 40, 66, SLATE).rect(9, 99, 66, 2, shade(SLATE, 1.4));
  lantern(board, 42, 70, 38, 17, SLATE);
  board.taper(42, 60, 70, 24, 42, SLATE);
  lantern(board, 42, 45, 24, 15, SLATE);
  board.taper(42, 35, 45, 10, 28, shade(SLATE, 1.1));
  lantern(board, 42, 25, 12, 10, COPPER);
  board.taper(42, 10, 25, 2, 14, COPPER).rect(42, 3, 1, 8, GOLD).rect(43, 3, 4, 2, GOLD);
  return board.shadeRight(57, 0.82).outline(OUTLINE);
}

/** Rough red brick, few openings, and a small green spire on a dark hood. */
function bathsTower(): Pixels {
  const board = new Pixels(116, 206);
  const brick = hex('#9c5540');
  board.rect(6, 66, 104, 138, brick);
  for (let y = 68; y < 204; y += 4) {
    board.rect(6, y, 104, 1, shade(brick, 0.86));
    for (let x = 6 + ((y / 4) % 2) * 5; x < 108; x += 10) {
      board.rect(x, y + 1, 1, 3, shade(brick, 0.86));
      if ((x * 13 + y * 7) % 11 < 3) board.rect(x + 1, y + 1, 8, 3, shade(brick, 1.15));
      if ((x * 5 + y * 11) % 13 < 2) board.rect(x + 1, y + 1, 8, 3, shade(brick, 0.75));
    }
  }
  for (const [x, y] of [
    [34, 84],
    [78, 104],
    [36, 132],
  ] as const) {
    arch(board, x, y, 6, 14, DARK);
  }
  // At the left end, because another building stands right in front of the rest of this wall.
  board.rect(7, 178, 16, 26, shade(brick, 0.6));
  arch(board, 9, 180, 12, 24, hex('#5a3a2c'));
  board.rect(17, 192, 2, 2, GOLD);
  board.taper(58, 48, 66, 44, 112, SLATE).rect(3, 65, 110, 3, shade(SLATE, 1.3));
  lantern(board, 58, 30, 32, 19, SLATE);
  board.taper(58, 20, 30, 8, 36, COPPER).taper(58, 8, 20, 2, 7, COPPER);
  board.rect(58, 2, 1, 7, GOLD);
  return board.shadeRight(76, 0.8).outline(OUTLINE);
}

function churchTower(): Pixels {
  const board = new Pixels(68, 190);
  board.rect(6, 92, 56, 96, WHITE).rect(4, 90, 60, 3, shade(WHITE, 0.85));
  board.rect(12, 56, 44, 34, WHITE).rect(9, 53, 50, 4, shade(WHITE, 0.88));
  arch(board, 29, 62, 11, 22, DARK);
  clock(board, 34, 106, 7);
  for (const y of [126, 154]) arch(board, 30, y, 9, 16, SLATE);
  board.taper(34, 12, 53, 2, 42, hex('#5f9488')).rect(34, 3, 1, 10, GOLD).rect(32, 6, 5, 1, GOLD);
  return board.shadeRight(45, 0.85).outline(OUTLINE);
}

function cathedralTower(): Pixels {
  const board = new Pixels(68, 160);
  const dome = hex('#8791a5');
  board.rect(7, 66, 54, 92, WHITE).rect(3, 62, 62, 5, shade(WHITE, 0.86));
  for (const x of [15, 46]) board.rect(x, 68, 4, 88, shade(WHITE, 0.9));
  arch(board, 27, 78, 14, 28, DARK);
  board.rect(27, 90, 14, 1, WHITE);
  arch(board, 29, 124, 10, 18, SLATE);
  board.ellipse(34, 50, 22, 17, dome).rect(10, 58, 48, 4, shade(dome, 0.85));
  board.ellipse(27, 44, 6, 6, shade(dome, 1.2));
  lantern(board, 34, 22, 14, 12, dome);
  board.taper(34, 13, 22, 3, 16, dome).rect(34, 3, 1, 11, GOLD).rect(32, 6, 5, 1, GOLD);
  return board.shadeRight(45, 0.85).outline(OUTLINE);
}

/**
 * The rounded white front with a pillared entrance. In reality it faces the promenade to the west;
 * it is turned towards the viewer, who would otherwise see only the roof.
 */
function theatreFront(): Pixels {
  const board = new Pixels(168, 118);
  const wall = hex('#e6e2e6');
  const stone = hex('#a9a2b8');
  board.taper(88, 3, 18, 120, 152, hex('#c8553f')).rect(12, 18, 152, 4, shade(wall, 0.8));
  board.rect(14, 22, 148, 94, wall);
  // The rounded corners catch less light.
  board.rect(14, 22, 5, 94, shade(wall, 0.84)).rect(19, 22, 5, 94, shade(wall, 0.93));
  board.rect(157, 22, 5, 94, shade(wall, 0.78)).rect(152, 22, 5, 94, shade(wall, 0.88));
  // The tall slab with a strip of glass at the northern end.
  board.rect(2, 8, 13, 108, shade(wall, 0.95)).rect(6, 24, 5, 88, SLATE);
  for (let y = 32; y < 110; y += 9) board.rect(6, y, 5, 1, wall);
  for (const x of [36, 62, 88, 114, 138]) {
    board.rect(x, 30, 11, 26, hex('#7a6a5c')).rect(x + 1, 31, 9, 24, SLATE);
    board.rect(x + 5, 31, 1, 24, hex('#7a6a5c')).rect(x + 1, 42, 9, 1, hex('#7a6a5c'));
  }
  for (let y = 88; y < 114; y += 5) board.rect(24, y, 126, 1, shade(wall, 0.9));
  board.rect(28, 92, 14, 24, hex('#6e3b34')).rect(27, 91, 16, 1, stone);
  board.rect(56, 62, 78, 6, stone).rect(58, 68, 74, 48, hex('#4a4656'));
  for (let x = 58; x < 132; x += 17) board.rect(x, 68, 6, 48, stone).rect(x + 5, 68, 1, 48, DARK);
  for (let x = 65; x < 126; x += 17) {
    board.rect(x, 70, 9, 22, hex('#6d7f98')).rect(x, 95, 9, 21, hex('#6e3b34'));
  }
  return board.outline(OUTLINE);
}

/** The low triangle above the southern wall of the town hall. */
function pediment(): Pixels {
  const board = new Pixels(100, 28);
  board.taper(50, 3, 22, 6, 94, hex('#efe0b9')).rect(3, 22, 94, 4, WHITE);
  for (let i = 0; i < 20; i += 1) {
    const reach = Math.round(3 + (i * 44) / 19);
    board.rect(50 - reach, 3 + i, 4, 2, WHITE).rect(46 + reach, 3 + i, 4, 2, WHITE);
  }
  board.ellipse(50, 15, 5, 4, SLATE);
  return board.outline(OUTLINE);
}

/** One of the three pointed white gables of the philharmonic. */
function gable(): Pixels {
  const board = new Pixels(84, 112);
  board.taper(42, 6, 52, 3, 74, WHITE).rect(5, 52, 74, 58, hex('#cfcac2'));
  board.rect(5, 50, 74, 3, WHITE);
  for (const x of [17, 37, 57]) {
    board.rect(x - 1, 58, 11, 48, hex('#6e3f38'));
    for (const y of [60, 84]) board.rect(x, y, 9, 18, WHITE).rect(x + 1, y + 1, 7, 16, SLATE);
  }
  board.rect(37, 28, 9, 14, DARK).rect(38, 29, 7, 12, hex('#a9c9dc'));
  return board.outline(OUTLINE);
}

/** Our own cheerful Bacchus with a cup, not a copy of the sculptor's work. */
function bacchus(): Pixels {
  const board = new Pixels(40, 52);
  board.rect(6, 38, 28, 12, hex('#b9b2ab')).rect(4, 47, 32, 4, hex('#9a949c'));
  board.ellipse(20, 30, 9, 10, BRONZE).ellipse(18, 27, 5, 5, shade(BRONZE, 1.2));
  board.ellipse(20, 15, 6, 6, shade(BRONZE, 1.1)).rect(16, 18, 9, 5, shade(BRONZE, 0.8));
  board.rect(13, 8, 15, 4, hex('#6c8a5c')).ellipse(13, 12, 2, 3, hex('#7b5a94'));
  board.ellipse(28, 12, 2, 3, hex('#7b5a94')).rect(28, 18, 3, 9, BRONZE);
  board.rect(27, 12, 6, 5, GOLD).rect(29, 17, 2, 3, GOLD);
  board.rect(17, 14, 2, 2, DARK).rect(22, 14, 2, 2, DARK);
  return board.outline(OUTLINE);
}

function tree(crown: Colour, seed: number): Pixels {
  const board = new Pixels(48, 58);
  board.rect(21, 40, 6, 17, hex('#7a5540')).rect(25, 40, 2, 17, hex('#5c3f34'));
  const puffs = [
    [24, 22, 17, 15],
    [13, 29, 10, 10],
    [35, 28, 10, 11],
    [24, 34, 13, 9],
  ] as const;
  for (const [x, y, rx, ry] of puffs) board.ellipse(x, y + 2, rx, ry, shade(crown, 0.78));
  for (const [x, y, rx, ry] of puffs) board.ellipse(x - 1, y - 1, rx - 2, ry - 2, crown);
  for (let i = 0; i < 16; i += 1) {
    const x = 9 + ((i * 17 + seed * 5) % 28);
    const y = 10 + ((i * 11 + seed * 3) % 26);
    if (board.get(x, y)[0] === crown[0]) board.rect(x, y, 3, 2, shade(crown, 1.18));
  }
  return board.outline(OUTLINE);
}

/** Black cast-iron lamp with two lights, as on the promenade. */
function lamp(): Pixels {
  const board = new Pixels(28, 50);
  const iron = hex('#38343f');
  board.rect(13, 14, 2, 34, iron).rect(11, 44, 6, 5, iron).rect(5, 17, 18, 2, iron);
  for (const x of [2, 19]) {
    board
      .rect(x, 7, 7, 9, hex('#f5dc8c'))
      .rect(x - 1, 5, 9, 2, iron)
      .rect(x + 2, 3, 3, 2, iron);
    board.rect(x + 3, 7, 1, 9, iron);
  }
  board.ellipse(14, 25, 4, 3, hex('#d8506a')).rect(11, 26, 7, 1, hex('#5fa64f'));
  return board.outline(OUTLINE);
}

function planter(): Pixels {
  const board = new Pixels(18, 18);
  board.rect(1, 9, 16, 8, hex('#5a4038')).rect(1, 9, 16, 1, hex('#80604f'));
  board.rect(2, 5, 14, 4, hex('#4f9450'));
  for (const x of [2, 6, 10, 13]) board.rect(x, 3 + (x % 3), 3, 3, hex('#dc4a5e'));
  return board.outline(OUTLINE);
}

function parasol(cloth: Colour): Pixels {
  const board = new Pixels(36, 42);
  board.rect(17, 14, 2, 24, hex('#8b7466')).rect(9, 28, 18, 3, hex('#a8785a'));
  board.rect(11, 31, 2, 7, hex('#6e4530')).rect(23, 31, 2, 7, hex('#6e4530'));
  board.taper(18, 3, 16, 4, 32, cloth).taper(18, 3, 16, 2, 11, WHITE);
  for (let x = 2; x < 34; x += 6) board.rect(x, 16, 4, 2, cloth);
  return board.outline(OUTLINE);
}

/** A small bronze imp with a barrel, standing in for the city's Bacchus figures. */
function figure(): Pixels {
  const board = new Pixels(18, 24);
  board.rect(3, 18, 12, 5, hex('#a9a3ab')).rect(6, 10, 6, 8, BRONZE);
  board.ellipse(8.5, 7, 3.5, 3.5, shade(BRONZE, 1.2)).rect(5, 2, 8, 2, hex('#6c8a5c'));
  board.rect(11, 12, 4, 5, shade(BRONZE, 0.75)).rect(11, 14, 4, 1, GOLD);
  board.rect(7, 7, 1, 1, DARK).rect(10, 7, 1, 1, DARK);
  return board.outline(OUTLINE);
}

/** An information board on two posts. */
function plaque(): Pixels {
  const board = new Pixels(22, 24);
  board.rect(4, 14, 2, 9, hex('#6e4530')).rect(16, 14, 2, 9, hex('#6e4530'));
  board.rect(1, 2, 20, 13, hex('#8a5a3c')).rect(3, 4, 16, 9, CREAM);
  for (const y of [5, 7, 9, 11]) board.rect(5, y, y === 11 ? 7 : 12, 1, DARK);
  return board.outline(OUTLINE);
}

/** A stone table with a chessboard on top. Low enough to show who sits behind it. */
function chessTable(): Pixels {
  const table = new Pixels(20, 18);
  table.rect(8, 11, 4, 5, hex('#8d8779')).rect(5, 15, 10, 2, hex('#a39c8c'));
  table.rect(1, 1, 18, 10, hex('#cfc8b6')).rect(1, 10, 18, 2, hex('#a39c8c'));
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const dark = (row + column) % 2 === 1;
      table.rect(2 + column * 2, 2 + row * 2, 2, 2, dark ? hex('#7a4a35') : CREAM);
    }
  }
  return table.outline(OUTLINE);
}

/** Two slanting wooden doors in a low brick frame, one of them ajar. */
function cellarHatch(): Pixels {
  const wood = hex('#a8743f');
  const board = new Pixels(32, 24);
  board.rect(1, 3, 30, 20, hex('#9c5540')).rect(1, 3, 30, 2, hex('#b56a50'));
  for (const y of [8, 13, 18]) board.rect(1, y, 30, 1, hex('#83452f'));
  board.rect(4, 6, 24, 15, DARK).rect(4, 6, 11, 15, wood).rect(20, 6, 8, 15, shade(wood, 0.8));
  for (const x of [7, 11, 23]) board.rect(x, 6, 1, 15, shade(wood, 0.65));
  for (const y of [9, 17]) board.rect(4, y, 11, 1, SLATE).rect(20, y, 8, 1, SLATE);
  return board.rect(13, 13, 1, 2, GOLD).outline(OUTLINE);
}

function fountain(): Pixels {
  const board = new Pixels(20, 28);
  const spray = hex('#d8f0fa');
  board.rect(9, 4, 2, 20, spray).rect(5, 8, 2, 12, spray).rect(13, 8, 2, 12, spray);
  return board.rect(6, 5, 8, 2, spray).ellipse(10, 24, 7, 2, spray);
}

export interface SpriteSheet {
  readonly image: Pixels;
  readonly frames: Readonly<Record<string, Frame>>;
}

export function drawSprites(sheet: Pixels): SpriteSheet {
  const take = (column: number, row: number) => sheet.crop(column * 16, row * 16, 16, 16);
  const sprites: Record<string, Pixels> = {
    'town-hall-tower': townHallTower(),
    'baths-tower': bathsTower(),
    'church-tower': churchTower(),
    'cathedral-tower': cathedralTower(),
    'theatre-front': theatreFront(),
    pediment: pediment(),
    gable: gable(),
    bacchus: bacchus(),
    'tree-1': tree(hex('#6fae56'), 1),
    'tree-2': tree(hex('#86b951'), 2),
    'tree-3': tree(hex('#5a9c5c'), 3),
    lamp: lamp(),
    planter: planter(),
    'parasol-1': parasol(hex('#d85a55')),
    'parasol-2': parasol(hex('#4f9a70')),
    figure: figure(),
    fountain: fountain(),
    plaque: plaque(),
    'chess-table': chessTable(),
    'cellar-hatch': cellarHatch(),
    bench: take(3, 14),
    bin: take(9, 10),
  };
  const names = Object.keys(sprites);
  const width = 512;
  const frames: Record<string, Frame> = {};
  let [x, y, rowHeight] = [0, 0, 0];
  for (const name of names) {
    const sprite = sprites[name];
    if (!sprite) continue;
    if (x + sprite.width > width) {
      x = 0;
      y += rowHeight + 1;
      rowHeight = 0;
    }
    frames[name] = { x, y, width: sprite.width, height: sprite.height };
    x += sprite.width + 1;
    rowHeight = Math.max(rowHeight, sprite.height);
  }
  const image = new Pixels(width, y + rowHeight);
  for (const name of names) {
    const [sprite, frame] = [sprites[name], frames[name]];
    if (sprite && frame) image.draw(sprite, frame.x, frame.y);
  }
  return { image, frames };
}
