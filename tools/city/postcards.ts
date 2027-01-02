import { Brush, grain, mix, paintOf, shadeOf } from '../../src/core/brush.ts';
import type { PostcardId } from '../../src/content/postcards.ts';
import { cloud, drawWindow, plaster, plinth, roofTiles } from './house-textures.ts';
import { bricks, ledge, toPixels } from './landmark-sprites.ts';
import { hex, type Pixels } from './pixels.ts';
import type { SpriteSheet } from './sprites.ts';

/** Coordinates are units of a sixteenth of a metre, like in the city, so every unit has 2 pixels. */
const WIDTH = 240;
const HEIGHT = 160;
const GROUND = 138;
const PAPER = hex('#fff8e6');
const BRICK = '#a25a44';
const STONE = paintOf('#fffaf0');
const SHADOW = paintOf('#46285a');

type Draw = (brush: Brush) => void;
/** A sprite with its upper left corner here. `height` leaves out what stands below that line. */
type Placed = readonly [name: string, x: number, y: number, height?: number];

interface Card {
  /** Colours of the sky above and near the ground. */
  readonly sky: readonly [string, string];
  /** Houses behind the landmark. */
  readonly behind?: Draw;
  readonly sprites: readonly Placed[];
  readonly inFront?: Draw;
}

const cards: Readonly<Record<PostcardId, Card>> = {
  'town-hall': {
    sky: ['#7cc0e6', '#e2f4f8'],
    behind: (brush) => {
      drawRoof(brush, [30, 126, 210, 160], '#b9603c');
    },
    sprites: [['town-hall-tower', 84, 5, 150]],
    // Only the rooftops in front, or the clock would be hidden.
    inFront: (brush) => {
      drawRoof(brush, [10, 149, 230, 176], '#d06a42');
    },
  },
  'baths-tower': {
    sky: ['#efb076', '#fdeecb'],
    behind: (brush) => {
      drawHouse(brush, 4, 98, '#e8c578', '#99603c');
      drawHouse(brush, 176, 92, '#dfa4a0', '#62758c');
    },
    sprites: [
      // The building with its door stands on the far side of the tower.
      ['baths-tower', 62, 10, 128],
      ['young-tree-1', 30, 84],
      ['young-tree-3', 162, 86],
    ],
  },
  'timber-church': {
    sky: ['#7cc0e6', '#eaf6f4'],
    behind: (brush) => {
      drawTimberWall(brush, [26, 88, 214, GROUND]);
      drawRoof(brush, [20, 60, 220, 91], '#d97845');
    },
    sprites: [
      ['church-tower', 86, 15, 123],
      ['young-tree-2', 2, 84],
      ['young-tree-1', 188, 82],
    ],
  },
  cathedral: {
    sky: ['#a794cf', '#fbdccf'],
    behind: (brush) => {
      bricks(brush, [102, 88, 226, GROUND], BRICK);
      for (let x = 112; x < 222; x += 22) {
        // Buttresses between tall windows.
        brush.rect(x - 8, 92, 4, GROUND - 92, shadeOf(BRICK, 0.72));
        brush.rect(x - 4, 92, 1, GROUND - 92, shadeOf(BRICK, 0.05));
        drawWindow(brush, { x: x + 5, top: 97, width: 8, height: 28, round: true }, x % 3);
      }
      brush.glaze(102, 88, 124, 4, SHADOW, 0.3);
      plinth(brush, [102, 133, 226, GROUND], '#9a8d92');
      drawRoof(brush, [98, 46, 230, 91], '#d97845');
    },
    sprites: [
      ['cathedral-tower', 34, 18, 120],
      ['young-tree-3', 2, 80],
    ],
  },
  theatre: {
    sky: ['#3f5088', '#f0ae90'],
    sprites: [
      ['theatre-front', 36, GROUND - 117],
      ['lamp', 8, 84],
      ['lamp', 204, 84],
    ],
  },
  philharmonic: {
    sky: ['#7cc0e6', '#f8eed4'],
    behind: (brush) => {
      drawRoof(brush, [12, 48, 228, 92], '#d97845');
    },
    sprites: [
      ['gable', 2, GROUND - 110],
      ['gable', 78, GROUND - 110],
      ['gable', 154, GROUND - 110],
      ['planter', 71, 130],
      ['planter', 149, 130],
    ],
  },
  'palm-house': {
    sky: ['#7cc0e6', '#eaf6f4'],
    sprites: [
      ['palm-house-glass', -8, GROUND - 130],
      ['palm-house-cottage', 78, GROUND - 106],
      ['young-tree-2', 2, 84],
      ['young-tree-3', 186, 84],
    ],
  },
};

/** The pictures on the postcards: the landmarks from the city, seen from the street. */
export function drawPostcards({ image, frames }: SpriteSheet): Record<PostcardId, Pixels> {
  const draw = ({ sky, behind, sprites, inFront }: Card): Pixels => {
    const board = toPixels(drawView(sky));
    if (behind) board.draw(layer(behind), 0, 0);
    for (const [name, x, y, height] of sprites) {
      const frame = frames[name];
      if (!frame) throw new Error(`There is no sprite called ${name}`);
      const shown = height === undefined ? frame.height : height * 2;
      board.draw(image.crop(frame.x, frame.y, frame.width, shown), x * 2, y * 2);
    }
    if (inFront) board.draw(layer(inFront), 0, 0);
    // The white edge of the paper.
    for (let edge = 0; edge < 10; edge += 1) {
      board.frame(edge, edge, board.width - edge * 2, board.height - edge * 2, PAPER);
    }
    return board;
  };
  const drawn = Object.entries(cards).map(([id, card]) => [id, draw(card)] as const);
  return Object.fromEntries(drawn) as Record<PostcardId, Pixels>;
}

/** Things drawn together, with a dark line around them. */
function layer(draw: Draw): Pixels {
  const brush = new Brush(WIDTH, HEIGHT);
  draw(brush);
  return toPixels(brush.outline());
}

/** Sky, clouds and a paved foreground. */
function drawView([top, bottom]: readonly [string, string]): Brush {
  const brush = new Brush(WIDTH, HEIGHT);
  const [from, to] = [paintOf(top), paintOf(bottom)];
  const bands = 12;
  brush.fill([0, 0, WIDTH, GROUND], (_, y, mixing) => {
    const band = Math.floor((y / GROUND + mixing * 0.55) * bands) / (bands - 1);
    return mix(from, to, Math.max(0, Math.min(1, band)));
  });
  const [lit, shaded] = [mix(to, STONE, 0.85), mix(to, from, 0.25)];
  for (const [x, y, size] of [
    [40, 30, 10],
    [204, 22, 8],
    [150, 52, 5],
  ] as const) {
    for (const [colour, drop] of [
      [shaded, 1.5],
      [lit, 0],
    ] as const) {
      for (const [dx, dy, rx, ry] of [
        [0, 0, 1.9, 0.5],
        [-0.7, -0.35, 0.8, 0.55],
        [0.3, -0.6, 0.95, 0.75],
        [1.1, -0.2, 0.7, 0.45],
      ] as const) {
        brush.disc(x + dx * size, y + dy * size + drop, rx * size, ry * size, colour);
      }
    }
  }
  // Rows of slabs get taller towards the viewer.
  const rows = [GROUND, 141, 145, 150.5, 158, 168];
  brush.fill([0, GROUND, WIDTH, HEIGHT], (x, y, mixing) => {
    const row = rows.filter((start) => y >= start).length - 1;
    const start = rows[row] ?? GROUND;
    const wide = 12 + row * 4;
    const along = x - WIDTH / 2 + (row % 2) * (wide / 2) + wide * 20;
    if (y - start < 0.5 || along % wide < 0.5) return shadeOf('#b0a8b4', 0.24);
    const own = (grain(Math.floor(along / wide), row + 3) - 0.5) * 0.18;
    return shadeOf('#b0a8b4', 0.56 + own + (cloud(x / 9, y / 4, 2) - 0.5) * 0.1 + mixing * 0.3);
  });
  return brush.rect(0, GROUND, WIDTH, 0.5, shadeOf('#b0a8b4', 0.1));
}

/** A roof seen from the front: its slopes at both ends lean inwards. */
function drawRoof(
  brush: Brush,
  [left, top, right, bottom]: readonly [number, number, number, number],
  tiles: string,
): void {
  brush.fill([left, top, right, bottom], (x, y, mixing) => {
    const slope = (bottom - y) * 0.5;
    if (x < left + slope || x > right - slope) return undefined;
    return roofTiles(tiles, x, y, mixing, x > right - slope - 10 ? -0.1 : 0.02);
  });
  const ridge = (bottom - top) * 0.5;
  brush.rect(left + ridge, top, right - left - ridge * 2, 1, shadeOf(tiles, 0.9));
  brush.rect(left, bottom - 1, right - left, 1, shadeOf(tiles, 0.12));
}

/** White panels between dark beams. */
function drawTimberWall(
  brush: Brush,
  [left, top, right, bottom]: readonly [number, number, number, number],
): void {
  plaster(brush, [left, top, right, bottom], '#f2eee4', 64);
  const beam = '#7a4a3a';
  for (let x = left; x < right; x += 12) {
    brush.rect(x, top, 2, bottom - top, shadeOf(beam, 0.5));
    brush.rect(x, top, 0.5, bottom - top, shadeOf(beam, 0.8));
    brush.rect(x + 2, top, 0.5, bottom - top, paintOf('#c9bcae'));
  }
  for (let y = top; y < bottom; y += 12) {
    brush.rect(left, y, right - left, 2, shadeOf(beam, 0.5));
    brush.rect(left, y, right - left, 0.5, shadeOf(beam, 0.8));
    brush.rect(left, y + 2, right - left, 0.5, paintOf('#c9bcae'));
  }
  for (const x of [left + 19, left + 43, right - 43, right - 19]) {
    drawWindow(brush, { x, top: top + 12, width: 8, height: 21, round: true }, x % 3);
  }
  brush.glaze(left, top, right - left, 5, SHADOW, 0.25);
  plinth(brush, [left, bottom - 5, right, bottom], '#a89f9c');
}

function drawHouse(brush: Brush, left: number, top: number, front: string, tiles: string): void {
  const right = left + 60;
  plaster(brush, [left, top, right, GROUND], front, 64);
  ledge(brush, left, top, 60, 3);
  for (let index = 0; index < 3; index += 1) {
    drawWindow(brush, { x: left + 12 + index * 18, top: top + 9, width: 8, height: 13 }, index);
  }
  plinth(brush, [left, GROUND - 6, right, GROUND], '#a08a8c');
  drawRoof(brush, [left - 2, top - 20, right + 2, top + 1], tiles);
}
