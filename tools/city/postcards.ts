import type { PostcardId } from '../../src/content/postcards.ts';
import { hex, Pixels, shade, type Colour } from './pixels.ts';
import type { SpriteSheet } from './sprites.ts';
import { OUTLINE } from './tileset.ts';

const WIDTH = 240;
const HEIGHT = 160;
const PAPER = hex('#fff8e6');
const WHITE = hex('#f2eee6');
const TIMBER = hex('#7a4a3a');
const GLASS = hex('#a9c9dc');
const GROUND = 138;

/** The pictures on the postcards: the landmarks from the city, seen from the street. */
export function drawPostcards({ image, frames }: SpriteSheet): Record<PostcardId, Pixels> {
  const sprite = (name: string): Pixels => {
    const frame = frames[name];
    if (!frame) throw new Error(`There is no sprite called ${name}`);
    // Postcards have 16 pixels for each metre.
    return image.crop(frame.x, frame.y, frame.width, frame.height).halved();
  };
  // Big trees would hide the landmarks.
  const trees = (board: Pixels, ...places: readonly (readonly [number, number, number])[]) => {
    for (const [kind, x, y] of places) board.draw(sprite(`young-tree-${String(kind)}`), x, y);
  };

  const townHall = view('#8fcdea', '#d8f0fa');
  const rooftops = hex('#d97742');
  roof(townHall, 30, 132, 180, 28, shade(rooftops, 0.85));
  townHall.draw(sprite('town-hall-tower'), 84, 5);
  // Only the rooftops in front, or the clock would be hidden.
  roof(townHall, 14, 149, 212, 11, rooftops);
  frame(townHall);

  const bathsTower = view('#f3c58b', '#fbe9c6');
  house(bathsTower, 4, 98, 62, '#e8c578', '#8a5538');
  house(bathsTower, 176, 92, 62, '#e3a5a0', '#5d6d80');
  bathsTower.draw(sprite('baths-tower'), 62, 10);
  trees(bathsTower, [1, 34, 100], [3, 164, 102]);
  frame(bathsTower);

  const timberChurch = view('#8fcdea', '#e4f4f6');
  roof(timberChurch, 22, 58, 196, 32, hex('#cd7f4a'));
  timberWall(timberChurch, 26, 90, 188, GROUND - 90);
  timberChurch.draw(sprite('church-tower').crop(0, 0, 68, 134), 86, 5);
  trees(timberChurch, [2, 0, 92], [1, 194, 90]);
  frame(timberChurch);

  const cathedral = view('#b9a7d6', '#f7d9cf');
  cathedral.draw(sprite('cathedral-tower').crop(0, 0, 68, 132), 34, 7);
  roof(cathedral, 98, 48, 128, 42, hex('#cd7f4a'));
  brickWall(cathedral, 102, 90, 122, GROUND - 90);
  windows(cathedral, 114, 96, 5, 23, 9, 32);
  trees(cathedral, [3, 2, 90]);
  frame(cathedral);

  const theatre = view('#4d5f94', '#e9a98f');
  theatre.draw(sprite('theatre-front'), 36, GROUND - 118);
  theatre.draw(sprite('lamp'), 10, 82).draw(sprite('lamp'), 206, 82);
  frame(theatre);

  const philharmonic = view('#8fcdea', '#f6ecd0');
  roof(philharmonic, 12, 50, 216, 40, hex('#cd7f4a'));
  for (const x of [2, 78, 154]) {
    philharmonic.draw(sprite('gable'), x, GROUND - 110);
  }
  philharmonic.draw(sprite('planter'), 72, 128).draw(sprite('planter'), 150, 128);
  frame(philharmonic);

  const palmHouse = view('#8fcdea', '#e4f4f6');
  palmHouse.draw(sprite('palm-house-glass').crop(20, 0, 216, 132), 18, GROUND - 124);
  palmHouse.draw(sprite('palm-house-cottage'), 92, GROUND - 100);
  trees(palmHouse, [2, 4, 94], [3, 188, 92]);
  frame(palmHouse);

  return {
    'town-hall': townHall,
    'baths-tower': bathsTower,
    'timber-church': timberChurch,
    cathedral,
    theatre,
    philharmonic,
    'palm-house': palmHouse,
  };
}

/** Sky in flat bands, two clouds and a paved foreground. */
function view(top: string, bottom: string): Pixels {
  const board = new Pixels(WIDTH, HEIGHT);
  const [from, to] = [hex(top), hex(bottom)];
  const bands = 7;
  const depth = Math.ceil(GROUND / bands);
  for (let band = 0; band < bands; band += 1) {
    board.rect(0, band * depth, WIDTH, depth, blend(from, to, band / (bands - 1)));
  }
  for (const [x, y, size] of [
    [44, 32, 12],
    [198, 22, 9],
  ] as const) {
    const cloud = blend(to, WHITE, 0.7);
    board.ellipse(x, y, size * 1.8, size * 0.45, cloud);
    board.ellipse(x - 3, y - 3, size * 0.8, size * 0.5, cloud);
  }
  const paving = hex('#b7b0b8');
  board.rect(0, GROUND, WIDTH, HEIGHT - GROUND, paving);
  for (let y = GROUND; y < HEIGHT; y += 6) board.rect(0, y, WIDTH, 1, shade(paving, 0.88));
  return board;
}

function blend([r, g, b]: Colour, [r2, g2, b2]: Colour, share: number): Colour {
  const mix = (a: number, c: number) => Math.round(a + (c - a) * share);
  return [mix(r, r2), mix(g, g2), mix(b, b2)];
}

function roof(board: Pixels, x: number, y: number, width: number, height: number, tiles: Colour) {
  const cx = x + width / 2;
  board.taper(cx, y - 1, y + height, width - height, width + 2, OUTLINE);
  board.taper(cx, y, y + height - 1, width - height - 2, width, tiles);
  for (let row = y + 4; row < y + height; row += 5) {
    for (let column = x + height; column < x + width - height; column += 8) {
      board.rect(column + (row % 2) * 4, row, 4, 1, shade(tiles, 0.82));
    }
  }
}

function wall(board: Pixels, x: number, y: number, width: number, height: number, colour: Colour) {
  board.rect(x - 1, y, width + 2, height, OUTLINE).rect(x, y, width, height, colour);
  board.rect(x, y, width, 2, shade(colour, 0.8));
}

function windows(
  board: Pixels,
  x: number,
  y: number,
  count: number,
  gap: number,
  width: number,
  height: number,
) {
  for (let index = 0; index < count; index += 1) {
    const left = x + index * gap;
    board.rect(left - 1, y - 1, width + 2, height + 2, WHITE).rect(left, y, width, height, GLASS);
    board.rect(left + Math.floor(width / 2), y, 1, height, WHITE);
  }
}

/** White panels between dark beams. */
function timberWall(board: Pixels, x: number, y: number, width: number, height: number) {
  wall(board, x, y, width, height, WHITE);
  for (let column = x; column < x + width; column += 12) board.rect(column, y, 2, height, TIMBER);
  for (let row = y; row < y + height; row += 12) board.rect(x, row, width, 2, TIMBER);
  windows(board, x + 16, y + 10, 2, 24, 8, 22);
  windows(board, x + width - 48, y + 10, 2, 24, 8, 22);
}

function brickWall(board: Pixels, x: number, y: number, width: number, height: number) {
  const brick = hex('#9c5540');
  wall(board, x, y, width, height, brick);
  for (let row = 3; row < height; row += 4) {
    board.rect(x, y + row, width, 1, shade(brick, 0.86));
    for (let column = (row % 8) + 2; column < width; column += 10) {
      board.rect(x + column, y + row - 3, 1, 3, shade(brick, 0.86));
    }
  }
}

function house(board: Pixels, x: number, y: number, width: number, front: string, top: string) {
  roof(board, x, y - 18, width, 18, hex(top));
  wall(board, x, y, width, GROUND - y, hex(front));
  windows(board, x + 8, y + 9, 3, 18, 9, 14);
}

/** The white edge of the paper. */
function frame(board: Pixels) {
  for (let edge = 0; edge < 5; edge += 1) {
    board.frame(edge, edge, WIDTH - edge * 2, HEIGHT - edge * 2, PAPER);
  }
}
