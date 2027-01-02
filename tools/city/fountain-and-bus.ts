import { Brush, DETAIL, paintOf, shadeOf } from '../../src/core/brush.ts';
import { glass, toPixels } from './landmark-sprites.ts';
import type { Pixels } from './pixels.ts';

/*
 * The fountain and what belongs to its quest, the bus with its stop, and our Bacchus. They have 32
 * pixels for each metre, and coordinates are units of a sixteenth of a metre. Our own drawings.
 */

const IRON = '#4b5160';
const PIPE = '#8d93a6';
const BRONZE = '#a97a45';
const GOLD = '#e8b93f';
const WATER = '#9fd6ee';
const FOAM = paintOf('#f4fcff');
const WHITE = paintOf('#fff8ec');
const INK = paintOf('#35243a');

/** Our own cheerful Bacchus with a cup, not a copy of the sculptor's work. */
function bacchus(): Brush {
  const brush = new Brush(40, 52);
  const stone = '#b9b2ab';
  brush.fill([6, 38, 34, 47], (x, y, mixing) =>
    shadeOf(stone, 0.66 - (x - 20) * 0.014 - (y > 45 ? 0.12 : 0) + mixing * 0.5),
  );
  brush.rect(5, 37, 30, 1.5, shadeOf(stone, 0.95)).rect(5, 38.5, 30, 0.5, shadeOf(stone, 0.2));
  brush.rect(4, 47, 32, 4, shadeOf(stone, 0.4)).rect(4, 47, 32, 0.5, shadeOf(stone, 0.9));
  brush.rect(13, 40.5, 14, 4, paintOf('#d8b25a')).rect(13, 40.5, 14, 0.5, paintOf('#fff0b8'));
  brush.rect(15, 42, 10, 0.5, paintOf('#7a5c30')).rect(16, 43, 7, 0.5, paintOf('#7a5c30'));
  // He sits on a barrel with crossed legs.
  brush.ball(20, 32, 10, 6, '#8a5a3c');
  for (const x of [13, 20, 27]) brush.rect(x - 0.5, 27, 1, 10, shadeOf('#8a5a3c', 0.15));
  brush.limb([16, 31], [24, 35], [2.6, 1.9], BRONZE, { light: 0.05 });
  brush.limb([24, 31], [16, 35], [2.6, 1.9], BRONZE);
  brush.ball(25.5, 35.4, 2.4, 1.4, BRONZE).ball(14.5, 35.4, 2.4, 1.4, BRONZE);
  brush.ball(20, 25.5, 7.4, 7, BRONZE);
  // A cloth over one shoulder.
  brush.limb([14.5, 20.5], [25, 30], [1.8, 2.2], '#8a5ab0');
  brush.limb([13.4, 21.5], [10.5, 27], [2.1, 1.6], BRONZE, { light: 0.06 });
  brush.ball(11.5, 28, 1.7, 1.6, BRONZE, { light: 0.06 });
  brush.limb([26.6, 21.5], [30, 17.5], [2.1, 1.5], BRONZE);
  // The cup, with a drop over the brim.
  brush.fill([27, 9.5, 34, 15], (x, y, mixing) => {
    if (Math.abs(x - 30.5) > 3.2 - (y - 9.5) * 0.28) return undefined;
    return shadeOf(GOLD, 0.66 - (x - 30.5) * 0.13 + mixing * 0.5);
  });
  brush.rect(30, 15, 1, 2, paintOf(GOLD)).rect(28.5, 16.5, 4, 1, shadeOf(GOLD, 0.35));
  brush.rect(27.3, 9, 6.4, 1, paintOf('#7a2f5a')).ball(27.2, 11, 0.7, 1.1, '#8a3a6a');
  brush.ball(20, 14, 6, 6, BRONZE, { light: 0.06 });
  brush.ball(20, 18, 4.6, 3.6, '#8a6238').ball(20, 15.4, 1.2, 1, BRONZE, { light: 0.26 });
  brush.rect(17, 12.5, 1.5, 2, INK).rect(21.5, 12.5, 1.5, 2, INK);
  brush.rect(17, 12.5, 0.5, 0.5, WHITE).rect(21.5, 12.5, 0.5, 0.5, WHITE);
  brush.rect(18, 17.5, 4, 1, INK).rect(18.5, 17.5, 3, 0.5, WHITE);
  for (const x of [16, 24]) brush.ball(x, 15.8, 1.2, 0.8, '#d08a58', { light: 0.05 });
  for (let i = 0; i < 9; i += 1) {
    const rise = Math.sin((i / 8) * Math.PI) * 2.6;
    const light = i % 2 ? 0.1 : -0.06;
    brush.ball(13.6 + i * 1.6, 10.4 - rise, 2, 1.6, i % 2 ? '#6fa755' : '#4c8a42', { light });
  }
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 6; i += 1) {
      const x = 20 + side * (6.4 + (i % 2) * 1.5);
      brush.ball(x, 11.5 + Math.floor(i / 2) * 1.7, 1.2, 1.2, '#8a5ab0', { light: 0.05 });
    }
  }
  return brush.outline();
}

/** A glass shelter with a bench and a pole with the sign of a bus. */
function busStop(): Brush {
  const brush = new Brush(52, 44);
  brush.fill([12, 10, 50, 14], (x, y, mixing) =>
    shadeOf(IRON, (y < 10.5 ? 1 : 0.55) - (x - 30) * 0.005 + mixing * 0.4),
  );
  brush.rect(12, 13.5, 38, 0.5, shadeOf(IRON, 0.05));
  for (const x of [13, 30, 47]) {
    brush.rect(x, 14, 2, 28, shadeOf(IRON, 0.5)).rect(x, 14, 0.5, 28, shadeOf(IRON, 0.95));
    brush.rect(x - 0.5, 41, 3, 1.5, shadeOf(IRON, 0.3));
  }
  for (const x of [20, 40]) brush.rect(x, 33, 1.5, 9, shadeOf(IRON, 0.4));
  for (const [y, light] of [
    [31, 0.85],
    [33, 0.6],
  ] as const) {
    brush.rect(17, y, 28, 1.5, shadeOf('#c07a48', light));
    brush.rect(17, y + 1.5, 28, 0.5, shadeOf('#c07a48', 0.1));
  }
  // A timetable on the glass.
  brush.rect(34, 17, 9, 11, WHITE).rect(34, 17, 9, 2, paintOf('#2f62b0'));
  for (let y = 20.5; y < 27; y += 1.5) brush.rect(35, y, 7, 0.5, paintOf('#8d86a0'));
  brush.rect(5, 12, 2, 30, shadeOf(PIPE, 0.55)).rect(5, 12, 0.5, 30, shadeOf(PIPE, 1));
  brush.rect(4, 41, 4, 1.5, shadeOf(PIPE, 0.2));
  brush.rect(1, 2, 10, 11, paintOf('#2f62b0')).rect(1, 2, 10, 0.5, paintOf('#8fb4ea'));
  // A bus from the front: its windscreen, lights and wheels.
  brush.rect(3, 4, 6, 6.5, WHITE).rect(3.5, 5, 5, 2.5, paintOf('#3b5f92'));
  brush.rect(3.5, 8.5, 1, 1, paintOf('#e2a53c')).rect(7.5, 8.5, 1, 1, paintOf('#e2a53c'));
  brush.rect(3.5, 10.5, 1.5, 1, WHITE).rect(7, 10.5, 1.5, 1, WHITE);
  brush.outline();
  // Half transparent, so that somebody waiting behind it can be seen.
  return brush.fill([15, 14, 47, 36], (x, y) => {
    const at = (Math.floor(y * DETAIL) * brush.width + Math.floor(x * DETAIL)) * 4;
    const isBeam = (x + y) % 17 < 4;
    if (!brush.pixels[at + 3]) {
      brush.pixels.set(isBeam ? [226, 242, 250, 165] : [169, 205, 226, 130], at);
    }
    return undefined;
  });
}

/** Our own bus, without the colours or marks of any company. It is seen from the side. */
function bus(): Brush {
  const brush = new Brush(104, 46);
  const body = '#e2b13c';
  brush.fill([2, 2, 102, 39], (x, y, mixing) => {
    // Rounded corners at the roof.
    const [dx, dy] = [Math.max(6 - x, x - 98, 0), Math.max(6 - y, 0)];
    if (Math.hypot(dx, dy) > 4) return undefined;
    const level = y < 4 ? 0.9 : y < 7 ? 0.7 : 0.58 - (y - 20) * 0.008;
    return shadeOf(body, level + mixing * 0.5);
  });
  brush.rect(3, 29, 98, 3, WHITE).rect(3, 31.5, 98, 0.5, paintOf('#cdbfae'));
  brush.rect(3, 32, 98, 1, paintOf('#c8553f'));
  brush.rect(3, 36, 98, 3, shadeOf(body, 0.14)).rect(3, 36, 98, 0.5, shadeOf(body, 0.5));
  // The roof carries a flat box with the air conditioning.
  brush.rect(40, 1, 26, 2, paintOf('#e9e2d6')).rect(40, 1, 26, 0.5, WHITE);
  const frame = '#3c4254';
  glass(brush, [3, 9, 12, 26], frame);
  for (const x of [27, 42, 71, 86]) {
    glass(brush, [x, 9, x + 12, 22], frame);
    // A window that tilts, and the head of a passenger's seat.
    brush.rect(x, 12, 12, 0.5, paintOf(frame));
    for (const seat of [2, 7.5]) brush.ball(x + seat + 1, 21, 1.7, 2, '#8a4a5a', { light: -0.1 });
    brush.rect(x - 1, 22, 14, 1, paintOf(frame));
  }
  // The driver.
  brush.ball(8.5, 18.5, 2, 2.2, '#f0c09a').ball(8.8, 17, 2.2, 1.3, '#5a3a2c');
  brush
    .ball(9, 24, 2.8, 3.4, '#4a78b0', { within: (_, y) => y < 25.5 })
    .rect(3, 25.5, 9, 1, paintOf(frame));
  for (const x of [14, 57]) {
    brush.rect(x, 7.5, 11, 29, paintOf(frame));
    for (const side of [1, 6]) {
      glass(brush, [x + side, 9.5, x + side + 4, 34.5], frame);
      brush.rect(x + side + (side > 1 ? 0 : 3.5), 20, 0.5, 6, paintOf('#ffd45e'));
    }
  }
  // Strokes that stand for the sign with the destination.
  brush.rect(27, 5, 20, 2.5, paintOf('#2b2636'));
  for (let i = 0; i < 9; i += 1) {
    if (i !== 3) brush.rect(28.5 + i * 2, 5.7, 1.2, 1, paintOf('#ffb84a'));
  }
  brush
    .ball(3.4, 28, 1.3, 1.6, '#ffe9a0', { light: 0.2 })
    .rect(2.5, 33.5, 1.5, 1.2, paintOf('#e88a3c'));
  brush.rect(100.5, 26, 1, 4, paintOf('#d8403c')).rect(1, 11, 1.5, 5, paintOf(frame));
  for (const x of [34, 84]) {
    brush.fill([x - 7.5, 29, x + 7.5, 39], (px, py) =>
      Math.hypot(px - x, py - 38) < 7.5 ? shadeOf(frame, 0.1) : undefined,
    );
    brush.ball(x, 38.5, 6, 6, '#3a3446').disc(x, 38.5, 3.8, 3.8, paintOf('#6d6a7c'));
    brush.ball(x, 38.5, 3.3, 3.3, '#c9c6d0');
    for (let bolt = 0; bolt < 5; bolt += 1) {
      const turn = (bolt / 5) * 2 * Math.PI;
      const [bx, by] = [x + Math.sin(turn) * 2, 38.5 - Math.cos(turn) * 2];
      brush.rect(bx - 0.25, by - 0.25, 0.5, 0.5, INK);
    }
    brush.disc(x, 38.5, 0.8, 0.8, INK);
  }
  return brush.outline();
}

/** One stream: it rises in the middle and falls in an arc on both sides. */
function jet(brush: Brush, x: number, top: number, foot: number, reach: number): void {
  const height = foot - top;
  for (let i = 0; i <= 1; i += 0.02) {
    for (const side of [-1, 1]) {
      const [px, py] = [x + side * i * reach, top + i * i * height];
      // The water breaks into drops on its way down.
      if (i > 0.55 && Math.round(i * 50) % 4 === 0) continue;
      brush.rect(px - 0.4, py, 0.5, 2.5 - i, shadeOf(WATER, side < 0 ? 0.9 : 0.5));
      if (i < 0.5) brush.rect(px + side * 0.6, py + 1.5, 0.5, 2, shadeOf(WATER, 0.62));
    }
  }
  brush.fill([x - 1.5, top, x + 1.5, foot], (px, py) => {
    const isStrand = Math.sin(py * 0.9 + px * 4) > 0.2;
    return Math.abs(px - x) < 0.5 ? FOAM : shadeOf(WATER, isStrand ? 0.95 : 0.6);
  });
  brush.ball(x, top + 0.8, 1.8, 1.4, WATER, { light: 0.35 });
}

/** Foam and a ring where the water lands. */
function splash(brush: Brush, x: number, y: number, reach: number): void {
  brush.disc(x, y, reach, 2, shadeOf(WATER, 0.45)).disc(x, y, reach - 1, 1.4, shadeOf(WATER, 0.75));
  for (let i = -2; i <= 2; i += 1) {
    brush.ball(x + (i * reach) / 2.6, y - 1 + (i % 2 ? 0.5 : 0), 1.3, 1, WATER, { light: 0.4 });
  }
}

/** A small one, which needs no outline. */
function fountain(): Brush {
  const brush = new Brush(20, 28);
  splash(brush, 10, 24.5, 7.5);
  jet(brush, 10, 4, 24, 5.5);
  return brush;
}

/** A wheel on a pipe that comes out of the ground and goes back. */
function valve(colour: string): Brush {
  const brush = new Brush(20, 24);
  for (const x of [5, 15]) {
    brush.limb([x, 15.5], [x, 22], [2, 2], PIPE, { within: (_, y) => y < 22.5 });
  }
  brush.limb([5, 15.5], [15, 15.5], [2.2, 2.2], PIPE, { light: 0.05 });
  // Collars where the parts of the pipe meet.
  for (const x of [3, 13]) {
    brush
      .rect(x - 0.5, 19, 5, 1.5, shadeOf(PIPE, 0.35))
      .rect(x - 0.5, 19, 5, 0.5, shadeOf(PIPE, 1));
  }
  brush.rect(8, 11.5, 4, 4, shadeOf(IRON, 0.5)).rect(8, 11.5, 1, 4, shadeOf(IRON, 0.9));
  brush.fill([3.5, 0.5, 16.5, 12.5], (x, y, mixing) => {
    const [dx, dy] = [(x - 10) / 6.2, (y - 6.5) / 5.6];
    const reach = Math.hypot(dx, dy);
    if (reach > 1) return undefined;
    if (reach > 0.68) return shadeOf(colour, 0.58 - dx * 0.22 - dy * 0.28 + mixing * 0.4);
    const isSpoke = Math.abs(dx) < 0.13 || Math.abs(dy) < 0.14;
    return isSpoke ? shadeOf(colour, 0.5) : shadeOf(colour, 0.02);
  });
  return brush.ball(10, 6.5, 1.7, 1.6, GOLD).outline();
}

/** Nozzles in the middle of the real basin, with one lonely drop or with water. */
function bigFountain(running: boolean): Brush {
  const brush = new Brush(84, 72);
  const jets = [
    { x: 14, top: 44 },
    { x: 70, top: 44 },
    { x: 28, top: 28 },
    { x: 56, top: 28 },
    { x: 42, top: 6 },
  ];
  for (const { x, top } of jets) {
    if (running) splash(brush, x, 67, (66 - top) / 7 + 3);
  }
  for (const { x, top } of jets) {
    if (running) jet(brush, x, top, 64, (66 - top) / 7);
    brush.rect(x - 2.5, 64, 5, 4, shadeOf(IRON, 0.45)).rect(x - 2.5, 64, 5, 0.5, shadeOf(IRON, 1));
    brush
      .rect(x - 1, 61.5, 2, 2.5, shadeOf(GOLD, 0.45))
      .rect(x - 1, 61.5, 0.5, 2.5, shadeOf(GOLD, 0.9));
  }
  if (!running) brush.ball(42, 59.5, 0.9, 1.3, WATER, { light: 0.2 });
  return brush;
}

/** As big as a bucket. */
function cork(): Brush {
  const brush = new Brush(18, 20);
  const body = '#d9a066';
  brush.fill([2, 1, 16, 19], (x, y, mixing) => {
    const half = y < 8 ? 7 : 5.2 - (y - 8) * 0.06;
    const across = (x - 9) / half;
    if (Math.abs(across) >= 1 || (y > 17.5 && Math.abs(across) > 0.8)) return undefined;
    if (y < 8 && Math.hypot(Math.max(0, Math.abs(x - 9) - 5), Math.max(0, 3 - y)) > 2)
      return undefined;
    const rim = y > 7 && y < 8 ? -0.3 : y > 8 && y < 9.5 ? -0.2 : y < 3 ? 0.2 : 0;
    return shadeOf(body, 0.6 - across * 0.24 + rim + mixing * 0.5);
  });
  for (const [x, y, width] of [
    [4.5, 4, 2],
    [10, 2.5, 1.5],
    [13, 5.5, 1],
    [8, 6, 1],
    [5.5, 11, 1.5],
    [9, 13, 2],
    [6, 15.5, 1],
    [12, 11, 1],
    [11, 16, 1.5],
  ] as const) {
    brush.rect(x, y, width, 1, shadeOf(body, 0.08)).rect(x, y + 1, width, 0.5, shadeOf(body, 0.9));
  }
  return brush.outline();
}

export function fountainAndBusSprites(): Record<string, Pixels> {
  const drawings: Readonly<Record<string, Brush>> = {
    bacchus: bacchus(),
    fountain: fountain(),
    'bus-stop': busStop(),
    // Not in the map: the game shows it when the hero arrives.
    bus: bus(),
    'valve-red': valve('#d8504d'),
    'valve-blue': valve('#4a86c5'),
    'valve-yellow': valve('#ecb73f'),
    'fountain-wheel': valve(BRONZE),
    // Not in the map either: they come and go with the quest about the fountain.
    'fountain-dry': bigFountain(false),
    'fountain-running': bigFountain(true),
    cork: cork(),
  };
  return Object.fromEntries(
    Object.entries(drawings).map(([name, brush]) => [name, toPixels(brush)]),
  );
}
