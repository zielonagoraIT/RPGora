import { Brush, grain, paintOf, shadeOf, type Paint } from '../../src/core/brush.ts';
import { Pixels } from './pixels.ts';

/*
 * Things on the streets with 32 pixels for each metre, like the people. Coordinates are units of a
 * sixteenth of a metre, and every thing stands on the bottom of its board. Our own drawings.
 */

const IRON = '#4a4658';
const IRON_LIGHT = paintOf('#8a86a0');
const WOOD = '#c07a48';
const WOOD_DARK = '#86583a';
const LEAVES = ['#5f9a45', '#437a3f'] as const;
const PETALS = ['#e2455c', '#ffd45e', '#ff8aa0', '#fff0e0'] as const;
const GOLD = '#e0b04a';
const CREAM = paintOf('#fffaf0');
const BRONZE = '#a97a45';
const INK = paintOf('#35243a');

const toPixels = ({ width, height, pixels }: Brush): Pixels =>
  new Pixels(width, height, new Uint8Array(pixels));

const pick = (colours: readonly string[], index: number): string =>
  colours[index % colours.length] ?? GOLD;

/** A grain that differs also between kinds of things. */
const roll = (index: number, kind: number): number => grain(index * 7 + 3, kind * 13 + 5);

/** A flat thing with a shade of its own in every place. */
const shaded =
  (hex: string, level: (x: number, y: number) => number, mixing = 0.5) =>
  (x: number, y: number, order: number): Paint =>
    shadeOf(hex, level(x, y) + order * mixing);

/**
 * A crown of many clumps of leaves, lighter at the upper left. A tree of `size` 1 is 3.9 metres
 * tall. Leaves of a bigger one are as small, so there are more of them.
 */
export function tree(leaf: string, seed: number, size = 1): Pixels {
  const brush = new Brush(Math.round(52 * size), Math.round(62 * size));
  const middle = 26 * size;
  const bark = (x: number, y: number) => {
    const isGroove = grain(x * 1.6 + Math.sin(y / 3), y / 5 + seed) > 0.62;
    return 0.62 - ((x - middle) / size) * 0.075 - (isGroove ? 0.2 : 0) - (y < 46 * size ? 0.2 : 0);
  };
  brush.polygon(
    (
      [
        [-3, 38],
        [3, 38],
        [3.4, 55],
        [6.5, 60.5],
        [2, 59.2],
        [0, 61.4],
        [-2.4, 59.2],
        [-6.5, 60.5],
        [-3.4, 55],
      ] as const
    ).map(([x, y]) => [middle + x * size, y * size] as const),
    shaded('#8a6046', bark),
  );
  const puffs = [
    [26, 23, 16, 15],
    [13, 29, 10.5, 10],
    [39, 28, 11, 10.5],
    [26, 35, 14, 8.5],
    [18.5, 16.5, 9.5, 8.5],
    [34.5, 16.5, 9.5, 8.5],
    [26, 11, 8.5, 7],
  ] as const;
  for (const [x, y, rx, ry] of puffs) {
    const [left, top] = [x * size + 0.5, y * size + 1.8];
    brush.ball(left, top, rx * size, ry * size, leaf, { light: -0.28, mixing: 0 });
  }
  const clumps = Array.from({ length: Math.round(300 * size ** 2) }, (_, index) => {
    const [x, y, rx, ry] = puffs[index % puffs.length] ?? puffs[0];
    const turn = roll(index, seed) * 2 * Math.PI;
    const away = Math.sqrt(roll(index, seed + 20)) * 0.96;
    const [dx, dy] = [Math.cos(turn) * away, Math.sin(turn) * away];
    const inCrown = -((x + dx * rx - 26) / 25) * 0.1 - ((y + dy * ry - 23) / 22) * 0.17;
    const light = inCrown - dx * 0.1 - dy * 0.13 + (roll(index, seed + 40) - 0.5) * 0.14;
    return { x: (x + dx * rx) * size, y: (y + dy * ry) * size, light };
  });
  // The upper ones lie over the lower ones, so each shows its light side.
  clumps.sort((one, other) => other.y - one.y);
  for (const { x, y, light } of clumps) brush.ball(x, y, 2.4, 1.7, leaf, { light, mixing: 0.1 });
  return toPixels(brush.outline());
}

/** A heap of leaves with flowers, `width` wide. */
function flowers(brush: Brush, left: number, top: number, width: number, seed: number): void {
  for (let i = 0; i < width * 1.5; i += 1) {
    const x = left + 0.8 + roll(i, seed) * (width - 1.6);
    brush.ball(x, top + roll(i, seed + 1) * 3, 1.5, 1.3, pick(LEAVES, i));
  }
  const count = Math.round(width / 1.5);
  for (let i = 0; i < count; i += 1) {
    const x = left + ((i + 0.5) * width) / count;
    const colour = pick(PETALS, Math.floor(roll(i, seed + 2) * PETALS.length));
    brush.ball(x, top - 0.6 + roll(i, seed + 3) * 2.6, 1.1, 1.1, colour, { light: 0.12 });
  }
}

/** Black cast-iron lamp with two lights and a basket of flowers, as on the promenade. */
export function lamp(): Pixels {
  const brush = new Brush(30, 68);
  const iron = paintOf(IRON);
  brush.limb([15, 14], [15, 60], [1.1, 1.4], IRON);
  brush.rect(11.5, 61, 7, 2, paintOf('#57536a')).rect(10.5, 63, 9, 4, paintOf('#3d394b'));
  brush.rect(10.5, 63, 9, 0.5, IRON_LIGHT);
  for (const y of [29, 56]) brush.rect(13, y, 4, 1, paintOf('#77738c'));
  // The arms bend down to the pole.
  brush.fill([4, 15, 26, 22], (x, y) => {
    const reach = Math.hypot(Math.abs(x - 15) - 5, y - 15);
    return reach > 3.6 && reach < 4.5 ? iron : undefined;
  });
  brush.rect(5, 16, 20, 1.3, iron).rect(5, 16, 20, 0.5, IRON_LIGHT).ball(15, 12.5, 1.6, 1.6, GOLD);
  for (const x of [5.5, 24.5]) {
    brush.polygon(
      [
        [x - 3.6, 7],
        [x + 3.6, 7],
        [x + 2.4, 15.5],
        [x - 2.4, 15.5],
      ],
      shaded('#f6cf68', (px, py) => 0.95 - Math.hypot(px - x, (py - 11) * 0.7) * 0.11, 0.3),
    );
    brush.rect(x - 0.25, 7, 0.5, 8.5, paintOf('#8b6a3a')).disc(x, 11, 0.9, 1.6, CREAM);
    brush.polygon(
      [
        [x - 4.5, 7],
        [x, 2.5],
        [x + 4.5, 7],
      ],
      shaded(IRON, (px) => 0.66 - (px - x) * 0.07),
    );
    brush.rect(x - 0.5, 1, 1, 2, iron).rect(x - 2.6, 15.5, 5.2, 1, iron);
  }
  flowers(brush, 10, 23, 10, 3);
  return toPixels(brush.outline());
}

/** Planks in one direction, each with a light upper edge and a few darker streaks. */
function plank(brush: Brush, [x, y, w, h]: readonly number[], hex: string, level: number): void {
  const [left = 0, top = 0, width = 0, height = 0] = [x, y, w, h];
  brush.fill([left, top, left + width, top + height], (px, py, order) => {
    const edge = py < top + 0.5 ? 0.14 : py > top + height - 0.6 ? -0.2 : 0;
    const streak = grain(px / 2.5, py * 2 + top * 9) > 0.82 ? -0.12 : 0;
    return shadeOf(hex, level + edge + streak + order * 0.5);
  });
}

/** Two metres long, so that two people can sit on it. */
export function bench(): Pixels {
  const brush = new Brush(34, 22);
  const iron = paintOf('#3d394b');
  for (const x of [4, 28]) brush.rect(x, 1, 2, 19, iron).rect(x - 1, 19, 4, 2, iron);
  for (const [y, height, level] of [
    [1.5, 2.5, 0.62],
    [4.5, 2.5, 0.55],
    [7.5, 2.5, 0.5],
    [11.5, 2.5, 0.78],
    [14, 2.5, 0.7],
  ] as const) {
    plank(brush, [1, y, 32, height], WOOD, level);
  }
  for (const x of [4.5, 29]) {
    for (const y of [2.5, 5.5, 8.5, 12.5]) brush.rect(x, y, 0.5, 0.5, paintOf('#ffe2b0'));
  }
  return toPixels(brush.outline());
}

/** A round metal bin with wooden slats. */
export function bin(): Pixels {
  const brush = new Brush(14, 18);
  brush.fill([2, 4, 12, 16], (x, y, order) => {
    const isGap = (x - 2) % 2.5 < 0.5;
    return shadeOf(
      WOOD,
      (isGap ? 0.2 : 0.62) - (x - 7) * 0.035 - (y > 15 ? 0.15 : 0) + order * 0.4,
    );
  });
  const iron = paintOf(IRON);
  brush.rect(1.5, 7, 11, 1, iron).rect(1.5, 13, 11, 1, iron).rect(3, 16, 8, 1, paintOf('#3d394b'));
  brush.ball(7, 3.7, 6, 2.2, IRON, { light: 0.1 }).disc(7, 3.6, 4.2, 1.2, paintOf('#2b2636'));
  return toPixels(brush.outline());
}

export function planter(): Pixels {
  const brush = new Brush(20, 20);
  brush.fill([2, 10, 18, 19], (x, y, order) => {
    const isGap = (x + 2) % 4 < 0.5;
    const level = 0.6 - Math.abs(x - 7) * 0.02 - (y > 17 ? 0.2 : 0) - (isGap ? 0.25 : 0);
    return shadeOf('#a7745a', level + order * 0.2);
  });
  brush.rect(1, 9, 18, 2, paintOf('#c99672')).rect(1, 10.5, 18, 0.5, paintOf('#7a4d42'));
  flowers(brush, 2, 4.5, 16, 5);
  flowers(brush, 4, 3, 12, 9);
  return toPixels(brush.outline());
}

/** A café table with two chairs and cups under a striped cloth. */
export function parasol(cloth: string): Pixels {
  const brush = new Brush(40, 44);
  const middle = 20;
  const [leg, seat] = [paintOf('#6a4534'), paintOf(WOOD)];
  brush.rect(middle - 0.7, 14, 1.4, 27, paintOf('#a8836a'));
  brush.rect(middle - 4, 41, 8, 2, paintOf('#6b6478'));
  for (const side of [-1, 1] as const) {
    const x = middle + side * 13;
    brush
      .rect(x - 3, 34, 6, 1.5, seat)
      .rect(x - 2.5, 35.5, 1, 7, leg)
      .rect(x + 1.5, 35.5, 1, 7, leg);
    brush.rect(middle + side * 15.4 - 0.5, 27, 1, 8, paintOf('#8a5a3c'));
  }
  brush
    .disc(middle, 31, 9.5, 2.8, paintOf('#8a5a3c'))
    .disc(middle, 30.3, 9.5, 2.6, paintOf('#dba06a'));
  brush.rect(middle - 5, 27.8, 2, 2, CREAM).rect(middle - 5, 27.8, 2, 0.5, leg);
  brush
    .rect(middle + 3, 27.4, 1.6, 2.6, paintOf('#f0c04a'))
    .disc(middle + 3.8, 27.2, 1, 0.6, CREAM);
  brush.fill([2, 1, 38, 20], (x, y, order) => {
    const across = (x - middle) / 17;
    const scallop = 15 + 1.8 * Math.abs(Math.cos(across * Math.PI * 2.5));
    if (Math.abs(across) > 1 || y < 2.5 + across * across * 11 || y > scallop) return undefined;
    // The stripes meet at the top.
    const spread = across / Math.max(0.12, Math.sqrt((y - 2) / 13)) + 1.25;
    const isSeam = spread % 0.5 < 0.05;
    const level = 0.66 - (spread - 1.25) * 0.16 - (y > 13.5 ? 0.12 : 0) - (isSeam ? 0.12 : 0);
    return shadeOf(Math.floor(spread / 0.5) % 2 ? '#fdf4e3' : cloth, level + order * 0.25);
  });
  brush.ball(middle, 2.2, 1.2, 1.4, GOLD);
  return toPixels(brush.outline());
}

/** A small bronze imp with a cup, standing in for the city's Bacchus figures. */
export function figure(): Pixels {
  const brush = new Brush(22, 30);
  const middle = 11;
  brush.rect(3, 22, 16, 6, paintOf('#b3adb8')).rect(3, 22, 16, 1, paintOf('#e2dde4'));
  brush.rect(2, 27, 18, 2, paintOf('#8d8796')).rect(7, 24, 8, 2, paintOf('#d8b25a'));
  brush.rect(8, 25, 6, 0.5, paintOf('#7a5c30'));
  for (const [x, foot, light] of [
    [9, 8.6, -0.05],
    [13, 13.4, -0.1],
  ] as const) {
    brush.limb([x, 18], [foot, 21], [1.5, 1.3], BRONZE, { light });
    brush.ball(foot - 0.3, 21.4, 1.9, 1, BRONZE);
  }
  brush.ball(middle, 15.5, 4.3, 4.6, BRONZE);
  brush.limb([7.6, 13], [6, 17], [1.2, 1], BRONZE, { light: 0.05 });
  brush.limb([14.4, 13], [17, 10.5], [1.2, 1], BRONZE);
  brush.ball(middle, 8, 4, 3.9, BRONZE, { light: 0.05 });
  brush.rect(15.8, 6.5, 3, 4, paintOf(GOLD)).rect(15.8, 6.5, 3, 1, paintOf('#8a3a5a'));
  brush.rect(9, 7.5, 1, 1, INK).rect(12, 7.5, 1, 1, INK).rect(9.5, 10, 3, 0.5, INK);
  brush.ball(11, 9, 0.7, 0.6, BRONZE, { light: 0.2 });
  for (let i = 0; i < 8; i += 1) {
    const rise = Math.sin((i / 7) * Math.PI) * 1.8;
    brush.ball(7 + i * 1.15, 5.2 - rise, 1.4, 1.1, pick(LEAVES, i));
  }
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 3; i += 1) {
      brush.ball(middle + side * (4.2 + (i % 2) * 0.7), 6 + i * 1.3, 1, 1, '#8a5ab0');
    }
  }
  return toPixels(brush.outline());
}

/** A stone table with a chessboard on top. Low enough to show who sits behind it. */
export function chessTable(): Pixels {
  const brush = new Brush(22, 20);
  brush.polygon(
    [
      [8.5, 12],
      [13.5, 12],
      [14.5, 17.5],
      [7.5, 17.5],
    ],
    shaded('#aaa294', (x) => 0.6 - (x - 10) * 0.08),
  );
  brush.rect(6, 17, 10, 2, paintOf('#beb6a7'));
  brush.rect(1, 1, 20, 11, paintOf('#dcd4c2')).rect(1, 1, 20, 0.5, CREAM);
  brush.rect(1, 11, 20, 2, paintOf('#9b9284'));
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < 8; column += 1) {
      const colour = paintOf((row + column) % 2 ? '#8a5340' : '#fbeccb');
      brush.rect(3 + column * 2, 2.5 + row * 2, 2, 2, colour);
    }
  }
  const piece = (column: number, row: number, hex: string) => {
    const [x, y] = [4 + column * 2, 2.6 + row * 2];
    brush.rect(x - 0.5, y, 1, 1.5, paintOf(hex)).ball(x, y, 0.8, 0.8, hex);
  };
  for (const [column, row] of [
    [0, 0],
    [2, 0],
    [4, 1],
    [7, 0],
  ] as const)
    piece(column, row, '#3c3148');
  for (const [column, row] of [
    [1, 3],
    [3, 3],
    [5, 2],
    [6, 3],
  ] as const)
    piece(column, row, '#fffaf0');
  return toPixels(brush.outline());
}

/** A bunch of grapes on a light board. The same at every wine cellar, and on both maps. */
export function cellarSign(): Pixels {
  // Without an empty row below, or the posts of a hatch would show through it.
  const brush = new Brush(28, 25.5);
  brush.rect(1, 1, 26, 24, paintOf(WOOD_DARK)).rect(1, 1, 26, 0.5, paintOf('#b98558'));
  brush.rect(3, 3, 22, 20, paintOf('#fbf0cf')).rect(3, 3, 22, 0.5, paintOf('#cdb78c'));
  brush.limb([14, 4], [14, 7.5], [0.8, 0.8], '#7a5236');
  brush.ball(18.5, 6.3, 3.8, 2.2, LEAVES[0]).ball(9.7, 6.8, 3.4, 2, LEAVES[0]);
  brush.rect(16, 6, 5, 0.5, paintOf('#3f7040')).rect(7.5, 6.5, 4.5, 0.5, paintOf('#3f7040'));
  for (const [y, row] of [
    [10, [7, 11.5, 16, 20.5]],
    [13.7, [9.2, 13.8, 18.4]],
    [17.3, [11.5, 16]],
    [20.4, [13.8]],
  ] as const) {
    for (const x of row) {
      brush.ball(x, y, 2.6, 2.4, '#8a4bb5').rect(x - 1.2, y - 1.4, 0.5, 0.5, paintOf('#f3e2ff'));
    }
  }
  return toPixels(brush.outline());
}

const BRICK = '#a85f48';

/** Two wooden doors in a low brick frame, one of them ajar, below the sign on its posts. */
export function cellarHatch(): Pixels {
  const brush = new Brush(32, 54);
  for (const x of [5.5, 26.5]) brush.limb([x, 20], [x, 34], [1.5, 1.5], WOOD_DARK);
  brush.fill([1, 32, 31, 53], (x, y, order) => {
    const row = Math.floor(y / 3);
    const along = x + (row % 2) * 3;
    if (y % 3 < 0.5 || along % 6 < 0.5) return shadeOf(BRICK, 0.18);
    const own = (roll(Math.floor(along / 6), row) - 0.5) * 0.3;
    return shadeOf(BRICK, 0.5 + own + (y < 34 ? 0.2 : 0) + order * 0.5);
  });
  brush.rect(3.5, 35, 25, 16.5, paintOf('#2e2236'));
  for (const [left, width, light] of [
    [4, 11, 0],
    [19.5, 8.5, -0.14],
  ] as const) {
    brush.fill([left, 35.5, left + width, 51.5], (x, y, order) => {
      const isGap = (x - left) % 3 < 0.5;
      const streak = grain((x - left) * 1.5, y / 4) > 0.8 ? 0.1 : 0;
      return shadeOf('#b67c45', 0.56 + light - (isGap ? 0.3 : 0) - streak + order * 0.5);
    });
    for (const y of [38, 47.5]) {
      brush.rect(left, y, width, 1.5, paintOf(IRON)).rect(left, y, width, 0.5, IRON_LIGHT);
    }
  }
  brush.ball(13.3, 43.5, 1.1, 1.3, GOLD);
  return toPixels(brush.outline()).draw(cellarSign(), 2 * 2, 0);
}

/** Low, so that the baker behind it can be seen: a striped cloth, a board and a pile of pretzels. */
export function pretzelStall(): Pixels {
  const brush = new Brush(48, 22);
  brush.fill([2, 11, 46, 21], (x, y, order) => {
    const isStripe = Math.floor((x - 2) / 4) % 2 === 0;
    const fold = Math.sin(((x - 2) / 4) * Math.PI) * 0.08;
    return shadeOf(isStripe ? '#d9605a' : '#fdf4e3', 0.58 + fold - (y - 11) * 0.02 + order * 0.3);
  });
  plank(brush, [1, 8.5, 46, 3], WOOD, 0.66);
  for (const [row, y] of [6.8, 4.4].entries()) {
    for (let i = 0; i < 6 - row; i += 1) {
      const x = 5.5 + row * 3.7 + i * 7.4;
      brush.ball(x, y, 3.4, 2.5, '#b8692f', { light: 0.05 });
      for (const side of [-1, 1]) brush.disc(x + side * 1.3, y - 0.2, 0.8, 0.8, paintOf('#6b3a22'));
      brush.rect(x - 2, y - 1.5, 0.5, 0.5, CREAM).rect(x + 1, y + 1.2, 0.5, 0.5, CREAM);
      brush.rect(x, y - 1.8, 0.5, 0.5, CREAM).rect(x + 2.3, y + 0.3, 0.5, 0.5, CREAM);
    }
  }
  return toPixels(brush.outline());
}

/** An information board on two posts. */
export function plaque(): Pixels {
  const brush = new Brush(22, 24);
  for (const x of [5, 17]) brush.limb([x, 13], [x, 22], [1, 1], WOOD_DARK);
  plank(brush, [1, 2, 20, 13], '#9a6644', 0.55);
  brush.rect(2.5, 3.5, 17, 10, paintOf('#f3e6c4')).rect(2.5, 3.5, 17, 0.5, paintOf('#c9b68c'));
  // A small picture and lines that stand for the text.
  brush.rect(4, 5, 5, 4.5, paintOf('#9fcbe0')).rect(4, 8, 5, 1.5, paintOf('#6fa755'));
  brush.rect(5.5, 6, 2, 2.5, paintOf('#c9744a'));
  const text = paintOf('#6d5a62');
  for (const [x, y, width] of [
    [10.5, 5, 7.5],
    [10.5, 6.5, 6],
    [10.5, 8, 7],
    [4, 10.5, 14],
    [4, 12, 9],
  ] as const) {
    brush.rect(x, y, width, 0.5, text);
  }
  return toPixels(brush.outline());
}

/** A little horse on a spring. */
export function seesaw(): Pixels {
  const brush = new Brush(22, 24);
  const [red, yellow] = ['#d8504d', '#ecb73f'];
  for (const y of [16, 18, 20]) brush.ball(10, y, 3, 1.2, '#8d93a6');
  brush.rect(6, 21.5, 8, 1.5, paintOf('#57536a'));
  brush.limb([5, 12], [14, 12], [3, 3], red).limb([14, 11], [16.5, 6], [2, 1.9], red);
  brush.ball(18, 6.4, 2.6, 1.7, red).ball(15.6, 3.6, 0.8, 1.3, red);
  brush.limb([3.4, 11], [2, 14.5], [1, 0.7], yellow);
  for (const [x, y] of [
    [14.4, 4.6],
    [13.6, 6.6],
    [13, 8.6],
  ] as const)
    brush.ball(x, y, 1.2, 1.3, yellow);
  brush.ball(9, 9.2, 3.2, 1.3, yellow).rect(13, 7.5, 4.5, 1, paintOf(IRON));
  brush.rect(17, 5.5, 1, 1, INK).rect(19.5, 6.8, 0.5, 0.5, INK);
  return toPixels(brush.outline());
}

/** A ladder, a platform under a small roof, and a chute to the right. */
export function slide(): Pixels {
  const brush = new Brush(46, 44);
  const post = '#b78a5c';
  for (const x of [5, 15]) brush.limb([x, 11], [x, 41.5], [1.1, 1.1], post);
  for (const y of [27, 31.5, 36]) brush.limb([5, y], [15, y], [0.7, 0.7], '#e0b27c');
  const chute = '#4a86c5';
  brush.fill([16, 20, 45, 43], (x, y, order) => {
    const along = (x - 16) / 27;
    const bottom = 22 + Math.min(1, along * 1.15) ** 1.15 * 19;
    const depth = y - bottom + 3.5;
    if (along > 1 || depth < 0 || depth > 4.5) return undefined;
    return shadeOf(chute, (depth < 1 ? 0.9 : depth > 3.5 ? 0.25 : 0.55) + order * 0.3);
  });
  brush.limb([38, 37], [38, 42], [0.8, 0.8], post);
  plank(brush, [3, 21, 15, 2.5], WOOD, 0.66);
  for (const x of [7.5, 10, 12.5]) brush.rect(x, 15, 1, 6, paintOf('#e0b27c'));
  brush.rect(4, 14.5, 12, 1, paintOf('#e0b27c'));
  brush.polygon(
    [
      [1, 12],
      [10, 2],
      [19, 12],
    ],
    shaded('#d8504d', (x, y) => 0.68 - (x > 10 ? 0.22 : 0) - (y % 3 < 0.5 ? 0.15 : 0), 0.3),
  );
  brush.ball(10, 2.4, 1.1, 1.1, GOLD);
  return toPixels(brush.outline());
}
