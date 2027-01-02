import { grain, mix, paintOf, shadeOf, type Brush } from './brush';
import type { RoomTile } from './room';
import { sketch, type Sketch } from './sketch';

/** Walls and floors of the tower and the cellars. Our own drawings. Every one fills a tile. */

const SIDE = 16;
const INK = paintOf('#2e2440');
const IRON = '#8b94aa';
const WOOD = '#a8743f';
const DAYLIGHT = paintOf('#fff2c4');

/** Every cellar has bricks of its own colour. */
export const wallColours = {
  brick: '#a35a45',
  clay: '#ab8444',
  soot: '#70607a',
  wine: '#824f6c',
  moss: '#628464',
  slate: '#61788a',
} as const;
export type Walls = keyof typeof wallColours;

/** How many versions of a plain wall and floor there are, so that no pattern shows in a room. */
export const VERSIONS = 5;

/** The later versions are rare: a crack in every fourth stone would be a pattern too. */
export const versionAt = (x: number, y: number): number =>
  Math.floor(Math.min(0.99, grain(x, y)) ** 2 * VERSIONS);

type DrawBase = (brush: Brush, hex: string, version: number) => void;

/** Bricks in four rows. They fit to the tiles on both sides, whatever their version. */
const drawBricks: DrawBase = (brush, hex, version) => {
  brush.fill([0, 0, SIDE, SIDE], (x, y, mixing) => {
    const row = Math.floor(y / 4);
    const along = (x + (row % 2) * 4) % SIDE;
    const [across, down] = [along % 8, y % 4];
    if (down > 3.5 || across > 7.5) return shadeOf(hex, 0.04);
    // A brick cut by the edge of the tile has to look the same on both tiles.
    const isCut = row % 2 === 1 && along < 8;
    const brick = Math.floor(along / 8) + row * 2 + (isCut ? 0 : version * 11);
    const own = (grain(brick, 3) - 0.5) * 0.3;
    const edge = down < 0.5 || across < 0.5 ? 0.14 : down > 3 || across > 7 ? -0.12 : 0;
    const isChip = grain(x * 2 + brick * 5, y * 2) > 0.95;
    return shadeOf(hex, 0.5 + own + edge - (isChip ? 0.16 : 0) + mixing * 0.4);
  });
  // The wall is darker where it meets the floor.
  brush.glaze(0, 0, SIDE, 1, INK, 0.45).glaze(0, 13.5, SIDE, 1.5, INK, 0.2);
  brush.glaze(0, 15, SIDE, 1, INK, 0.5);
};

const STONE = '#8a8494';

/** Worn slabs, two rows in every tile. */
const drawFloor: DrawBase = (brush, _, version) => {
  brush.fill([0, 0, SIDE, SIDE], (x, y, mixing) => {
    const row = y < 8 ? 0 : 1;
    const along = (x + (row ? 4 : 0)) % SIDE;
    const [across, down] = [along % 8, y % 8];
    if (across > 7.5 || down > 7.5) return shadeOf(STONE, 0.16);
    const isCut = row === 1 && along < 8;
    const slab = Math.floor(along / 8) + row * 2 + (isCut ? 0 : version * 7);
    const own = (grain(slab, 21) - 0.5) * 0.16;
    const edge = across < 0.5 || down < 0.5 ? 0.14 : across > 7 || down > 7 ? -0.1 : 0;
    const speck = grain(x * 2 + slab * 3, y * 2 + 40);
    return shadeOf(STONE, 0.5 + own + edge + (speck > 0.95 ? -0.15 : 0) + mixing * 0.12);
  });
  if (version !== VERSIONS - 1) return;
  for (const [x, y] of [
    [9, 2],
    [9.5, 2.5],
    [10, 3],
    [10, 3.5],
    [10.5, 4],
    [11.5, 4.5],
    [11, 4.5],
  ] as const) {
    brush.rect(x, y, 0.5, 0.5, shadeOf(STONE, 0.05));
  }
};

/** The top of a wall, as dark as the earth around the room. */
const drawTop: DrawBase = (brush, _, version) => {
  brush.fill([0, 0, SIDE, SIDE], (x, y, mixing) => {
    const own = grain(x / 2 + version * 9, y / 1.5 + 13);
    const level = own > 0.9 ? 0.46 : own < 0.08 ? 0.16 : 0.3;
    return shadeOf('#4a4056', level + mixing * 0.1);
  });
};

/** Planks side by side with iron bands. */
function drawWoodenDoor(brush: Brush, [left, top, right, bottom]: readonly number[]): void {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = [left, top, right, bottom];
  brush.fill([x0, y0, x1, y1], (x, y, mixing) => {
    const across = (x - x0) % 2.5;
    const streak = grain((x - x0) * 1.5, y / 4) > 0.8 ? 0.12 : 0;
    return shadeOf(WOOD, (across < 0.5 ? 0.14 : 0.52) - streak + mixing * 0.5);
  });
  for (const y of [y0 + 1.5, y1 - 3]) {
    brush
      .rect(x0, y, x1 - x0, 1.5, shadeOf(IRON, 0.35))
      .rect(x0, y, x1 - x0, 0.5, shadeOf(IRON, 0.9));
    for (let x = x0 + 1; x < x1; x += 2.5) brush.rect(x, y + 0.5, 0.5, 0.5, shadeOf(IRON, 1));
  }
}

const drawDoor: DrawBase = (brush, hex, version) => {
  drawTop(brush, hex, version);
  brush.rect(1, 0, 14, 15, INK).rect(1.5, 0.5, 13, 14, shadeOf(STONE, 0.62));
  brush.rect(1.5, 0.5, 13, 0.5, shadeOf(STONE, 0.95)).rect(2.5, 1.5, 11, 13, INK);
  drawWoodenDoor(brush, [3, 2, 13, 14.5]);
  brush.ball(11.3, 8.4, 1, 1, '#e0b04a', { light: 0.1 });
};

/** Steps up to the street, lighter towards the open hatch. */
const drawStairs: DrawBase = (brush, hex, version) => {
  drawTop(brush, hex, version);
  brush.rect(1, 0, 14, SIDE, INK);
  for (let step = 0; step < 5; step += 1) {
    const y = step * 3.2;
    const light = 0.34 + step * 0.06;
    brush.fill([1.5, y, 14.5, y + 3.2], (x, py, mixing) => {
      const down = py - y;
      const level = down < 0.5 ? 0.3 : down < 2 ? 0.12 : -0.2;
      const worn = grain(x * 2, py * 2 + 60) > 0.94 ? -0.12 : 0;
      return mix(shadeOf(STONE, light + level + worn + mixing * 0.3), DAYLIGHT, step * 0.09);
    });
  }
};

const drawCrack: DrawBase = (brush, hex, version) => {
  drawBricks(brush, hex, version);
  const path = [8, 8.5, 7.5, 7, 7.5, 8.5, 9.5, 9, 8, 7, 6.5, 7.5, 8.5, 9, 8, 8.5, 8];
  path.slice(0, -1).forEach((x, y) => {
    const wide = y > 3 && y < 12 ? 1.5 : 1;
    brush.rect(x - wide / 2 + 0.5, y, 0.5, 1, shadeOf(hex, 0.95));
    brush.rect(x - wide / 2, y, wide, 1, INK);
  });
  for (const [x, y, width] of [
    [9.5, 6.5, 2.5],
    [11.5, 7, 1],
    [4.5, 10, 2.5],
    [4, 10.5, 1],
    [5.5, 3.5, 2],
  ] as const) {
    brush.rect(x, y, width, 0.5, INK);
  }
  // Crumbs on the floor give the weak place away.
  for (const x of [6, 8.5, 10.5]) brush.ball(x, 15.2, 0.9, 0.7, hex, { light: 0.1 });
};

/** A round stone set in the floor, where a barrel belongs. */
const drawPlate: DrawBase = (brush, hex, version) => {
  drawFloor(brush, hex, version);
  brush.disc(8, 8, 7.5, 7.5, INK);
  brush.fill([1, 1, 15, 15], (x, y, mixing) => {
    const away = Math.hypot(x - 8, y - 8);
    if (away > 7) return undefined;
    const slope = (x + y - 16) / 14;
    if (away > 6) return shadeOf('#d9cda8', 0.66 - slope * 0.5 + mixing * 0.3);
    if (away > 5.4) return shadeOf('#d9cda8', 0.1);
    return shadeOf('#d9cda8', 0.5 + slope * 0.14 + mixing * 0.5);
  });
  // The outline of the bottom of a barrel.
  brush.fill([3, 3, 13, 13], (x, y) => {
    const away = Math.hypot(x - 8, y - 8);
    return away > 3.2 && away < 3.9 ? shadeOf('#b98a3e', 0.45) : undefined;
  });
};

/** A mark on the bricks. Glowing paint also lights the wall around it. */
const drawSign =
  (paint: string, glows: boolean): DrawBase =>
  (brush, hex, version) => {
    drawBricks(brush, hex, version);
    const [cx, cy] = [8, 8];
    const isMark = (x: number, y: number): boolean => {
      const [dx, dy] = [Math.abs(x - cx), Math.abs(y - cy)];
      const isRay = (dx < 0.55 || dy < 0.55 || Math.abs(dx - dy) < 0.6) && Math.hypot(dx, dy) < 4.6;
      return isRay || Math.hypot(dx, dy) < 2;
    };
    const copy = brush.pixels.slice();
    brush.fill([1, 1, 15, 15], (x, y) => {
      if (isMark(x, y)) {
        const away = Math.hypot(x - cx, y - cy);
        return shadeOf(paint, glows ? 1 - away * 0.09 : 0.5);
      }
      const away = Math.hypot(x - cx, y - cy);
      if (!glows || away > 7) return undefined;
      const at = (Math.floor(y * 2) * brush.width + Math.floor(x * 2)) * 4;
      const [r = 0, g = 0, b = 0] = copy.subarray(at, at + 3);
      return mix([r, g, b], paintOf(paint), 0.42 * (1 - away / 7));
    });
  };

/** A little hole in the bricks, with waves of sound around it. */
const drawWhisper: DrawBase = (brush, hex, version) => {
  drawBricks(brush, hex, version);
  brush.disc(8, 8, 2.3, 2.3, shadeOf(hex, 0.95)).disc(8.1, 8.2, 1.9, 1.9, INK);
  brush.fill([1, 1, 15, 15], (x, y) => {
    const [dx, dy] = [x - 8, y - 8];
    const away = Math.hypot(dx, dy);
    const isWave = Math.abs(away - 4) < 0.35 || Math.abs(away - 6) < 0.35;
    return isWave && Math.abs(dy) < Math.abs(dx) * 0.9 ? paintOf('#fff2d8') : undefined;
  });
};

/** A metal door with a screen that waits for a password. */
const drawPasswordDoor =
  (metal: string): DrawBase =>
  (brush) => {
    brush.rect(0, 0, SIDE, SIDE, INK);
    brush.fill([0.5, 0.5, 15.5, 15.5], (x, y, mixing) => {
      const aside = Math.min(x - 0.5, y - 0.5, 15.5 - x, 15.5 - y);
      const isLit = x - 0.5 === aside || y - 0.5 === aside;
      if (aside < 1.2) return shadeOf(metal, isLit ? 0.9 : 0.36);
      if (aside < 1.7) return shadeOf(metal, 0.08);
      const gleam = (x + y) % 15 < 2 ? 0.14 : 0;
      return shadeOf(metal, 0.46 - y * 0.008 + gleam + mixing * 0.4);
    });
    for (const x of [1, 14.5]) {
      for (const y of [1, 14.5]) brush.rect(x, y, 0.5, 0.5, shadeOf(metal, 0));
    }
    brush.rect(3, 3, 10, 5, INK).rect(3.5, 3.5, 9, 4, paintOf('#1f4a78'));
    brush.rect(3.5, 3.5, 9, 0.5, paintOf('#3f86c5'));
    // Four places for the signs of the password.
    for (const x of [4.5, 6.5, 8.5, 10.5]) brush.rect(x, 6, 1.5, 0.5, paintOf('#a9f0ff'));
    brush.rect(4.5, 4.5, 1.5, 1, paintOf('#a9f0ff'));
    for (const y of [9.2, 11, 12.8]) {
      for (const x of [3.8, 6, 8.2]) {
        brush.rect(x, y, 1.5, 1.2, paintOf('#efe9dc')).rect(x, y + 1, 1.5, 0.5, paintOf('#8f8796'));
      }
    }
    brush.rect(11, 9.2, 1.5, 4.8, INK).rect(11, 9.2, 1, 4.3, shadeOf(metal, 1));
  };

/** Into the dark. */
const drawPassage: DrawBase = (brush, hex, version) => {
  drawBricks(brush, hex, version);
  brush.fill([0.5, 0, 15.5, SIDE], (x, y, mixing) => {
    const isInside = (margin: number) =>
      Math.abs(x - 8) < 5.5 + margin &&
      (y > 6 - margin || Math.hypot(x - 8, (y - 6) * 1.05) < 5.5 + margin);
    if (isInside(0)) {
      const level = y < 9 ? 0 : (y - 9) / 9;
      return mix(INK, shadeOf(STONE, 0.5 + mixing), Math.max(0, level * 0.9 + mixing));
    }
    if (!isInside(1.8)) return undefined;
    // Stones set around the opening.
    const turn = y > 6 ? y / 3 : Math.atan2(y - 6, x - 8) * 2.2 + 20;
    return turn % 1 < 0.14 ? INK : shadeOf(STONE, 0.72 - (x - 8) * 0.03 + mixing * 0.4);
  });
};

const drawBase: Partial<Record<RoomTile, DrawBase>> = {
  floor: drawFloor,
  'wall-top': drawTop,
  'wall-face': drawBricks,
  'cracked-wall': drawCrack,
  door: drawDoor,
  stairs: drawStairs,
  plate: drawPlate,
  'glowing-sign': drawSign('#7fe8d2', true),
  'read-sign': drawSign('#5faf5a', false),
  'password-door': drawPasswordDoor(IRON),
  'whispering-wall': drawWhisper,
  // Golden, so that it looks like something worth opening.
  'vault-door': drawPasswordDoor('#e3ae3c'),
  passage: drawPassage,
};

/** Tiles drawn here. Under every other one lies the floor. */
export const baseTiles = Object.keys(drawBase) as RoomTile[];

/** The whole tile, or the floor under a thing that stands on it. */
export const baseArt = (tile: RoomTile, walls: Walls, version: number): Sketch =>
  sketch(
    SIDE,
    SIDE,
    (brush) => {
      (drawBase[tile] ?? drawFloor)(brush, wallColours[walls], version);
    },
    { outlined: false },
  );
