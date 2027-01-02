import { grain, paintOf, shadeOf, type Brush } from './brush';
import { chestArt } from './find-art';
import { GATE_COLOURS, KEY_COLOURS, type RoomTile } from './room';
import { sketch, type Sketch } from './sketch';

/** What stands on the floor of the tower and the cellars. Our own drawings. */

const SIDE = 16;
const INK = paintOf('#2e2440');
const IRON = '#8b94aa';
const WOOD = '#a8743f';
const PAPER = paintOf('#f6ecd0');
const SCRIBBLE = paintOf('#8d8094');
const GOLD = '#e0b04a';

type GateColour = (typeof GATE_COLOURS)[number];

const PAINTS: Readonly<Record<GateColour, string>> = {
  red: '#d8504d',
  green: '#5faf5a',
  blue: '#4a86c5',
  yellow: '#ecb73f',
  white: '#ece7da',
};

/**
 * Every colour has its own shape too, for players who do not tell the colours apart. Says how far
 * a place is from the middle: below 1 it is inside.
 */
export const badgeShapes: Readonly<Record<GateColour, (x: number, y: number) => number>> = {
  red: (x, y) => Math.hypot(x, y),
  green: (x, y) => Math.max(Math.abs(x), Math.abs(y)) / 0.92,
  blue: (x, y) => Math.max((Math.abs(x) * 1.75 - y + 0.2) / 1.1, (y + 0.05) / 0.92),
  yellow: (x, y) => (Math.abs(x) + Math.abs(y)) / 1.15,
  white: (x, y) => {
    const [along, across] = [Math.abs(x + y) / Math.SQRT2, Math.abs(x - y) / Math.SQRT2];
    return Math.max(Math.max(along, across) / 1.2, Math.min(along, across) / 0.42);
  },
};

function drawBadge(brush: Brush, colour: GateColour, cy: number, size = 3.6): void {
  const shape = badgeShapes[colour];
  const reach = size + 1.5;
  const within = (x: number, y: number) => shape((x - 8) / size, (y - cy) / size) < 1;
  brush.fill([8 - reach, cy - reach, 8 + reach, cy + reach], (x, y, mixing) => {
    if (within(x, y)) {
      const isLit = !within(x - 0.5, y) || !within(x, y - 0.5);
      const isDark = !within(x + 0.5, y) || !within(x, y + 0.5);
      const edge = isLit ? 0.36 : isDark ? -0.26 : 0;
      return shadeOf(PAINTS[colour], 0.54 - (x - 8 + y - cy) * 0.02 + edge + mixing * 0.3);
    }
    const isNear = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx = 0, dy = 0]) => within(x + dx, y + dy));
    return isNear ? INK : undefined;
  });
}

/** An iron beam from one side of a gate to the other. */
function drawRail(brush: Brush, y: number, height: number): void {
  brush.rect(0, y, SIDE, height, INK);
  brush.fill([0.5, y + 0.5, 15.5, y + height - 0.5], (_, py, mixing) =>
    shadeOf(IRON, 0.86 - ((py - y) / height) * 0.6 + mixing * 0.3),
  );
  for (const x of [1.5, 5.5, 10, 14]) brush.rect(x, y + height / 2 - 0.25, 0.5, 0.5, INK);
}

const gate = (colour: GateColour): Sketch =>
  sketch(
    SIDE,
    SIDE,
    (brush) => {
      for (const x of [2, 6, 10, 14]) {
        brush.rect(x - 1, 2, 2, 13, INK);
        brush
          .rect(x - 0.5, 2, 1, 13, shadeOf(IRON, 0.55))
          .rect(x - 0.5, 2, 0.5, 13, shadeOf(IRON, 0.95));
        // Every bar ends in a point.
        brush.rect(x - 0.5, 15, 1, 1, INK);
      }
      drawRail(brush, 0, 3);
      drawRail(brush, 11.5, 2.5);
      drawBadge(brush, colour, 7);
    },
    { outlined: false },
  );

function drawPosts(brush: Brush): void {
  for (const x of [0, 13.5]) {
    brush.rect(x, 2, 2.5, 14, INK);
    brush.fill([x + 0.5, 2, x + 2, 15.5], (px, _, mixing) =>
      shadeOf(IRON, 0.84 - (px - x) * 0.28 + mixing * 0.3),
    );
  }
}

/** Only the frame is left, so the hero is seen in it. The points of the bars show where they went. */
const raisedGate = (colour: GateColour): Sketch =>
  sketch(
    SIDE,
    SIDE,
    (brush) => {
      drawPosts(brush);
      for (const x of [6, 10])
        brush.rect(x - 1, 2, 2, 1.5, INK).rect(x - 0.5, 2, 1, 1, shadeOf(IRON, 0.7));
      drawRail(brush, 0, 3);
      drawBadge(brush, colour, 3.2, 2.6);
    },
    { outlined: false },
  );

const doorFrame = sketch(
  SIDE,
  SIDE,
  (brush) => {
    drawPosts(brush);
    drawRail(brush, 0, 3);
  },
  { outlined: false },
);

/** The colour is on the badge, in the shape that the same colour has on a gate. */
const lockedDoor = (colour: GateColour): Sketch =>
  sketch(
    SIDE,
    SIDE,
    (brush) => {
      drawPosts(brush);
      brush.rect(2, 2, 12, 14, INK);
      brush.fill([2.5, 3, 13.5, 15.5], (x, y, mixing) => {
        const streak = grain((x - 2.5) * 1.5, y / 4) > 0.8 ? 0.12 : 0;
        return shadeOf(WOOD, ((x - 2.5) % 2.75 < 0.5 ? 0.14 : 0.52) - streak + mixing * 0.5);
      });
      drawRail(brush, 0, 3);
      drawBadge(brush, colour, 8);
      brush.disc(8, 13.6, 0.9, 0.9, INK).rect(7.75, 13.6, 0.5, 1.6, INK);
    },
    { outlined: false },
  );

const key = (paint: string): Sketch =>
  sketch(SIDE, SIDE, (brush) => {
    const isBow = (x: number, y: number) => Math.hypot(x - 4.5, y - 8) > 1.5;
    brush.limb([7, 8], [14, 8], [0.9, 0.9], paint);
    brush
      .rect(11, 8.5, 1.2, 2.2, shadeOf(paint, 0.4))
      .rect(13.2, 8.5, 1.2, 2.8, shadeOf(paint, 0.4));
    brush
      .rect(11, 8.5, 0.5, 2.2, shadeOf(paint, 0.75))
      .rect(13.2, 8.5, 0.5, 2.8, shadeOf(paint, 0.75));
    brush.ball(4.5, 8, 3.5, 3.5, paint, { light: 0.06, within: isBow });
    brush.limb([8, 6.8], [8, 9.2], [0.7, 0.7], paint, { light: 0.1 });
    brush.rect(2.5, 6, 1, 0.5, paintOf('#fff8e8'));
  });

/** A barrel that can be pushed has painted hoops, and they change colour when it is in place. */
const barrel = (hoops: string): Sketch =>
  sketch(SIDE, SIDE, (brush) => {
    const halfAt = (y: number) => 5 + 1.9 * Math.sin(((y - 1) / 14) * Math.PI);
    brush.fill([1, 2.5, 15, 15], (x, y, mixing) => {
      const half = halfAt(y);
      const across = (x - 8) / half;
      // The bottom is round.
      if (Math.abs(across) >= 1 || y > 13.4 + 1.5 * Math.sqrt(1 - across * across))
        return undefined;
      const isHoop = (y > 5 && y < 6.5) || (y > 11 && y < 12.5);
      const level = 0.6 - across * 0.3 - (across < -0.8 ? 0.14 : 0);
      if (isHoop) {
        const edge = y % 6 < 5.5 && y % 6 >= 5 ? 0.2 : 0;
        return shadeOf(hoops, level + edge + mixing * 0.4);
      }
      const stave = ((Math.asin(across) / Math.PI + 0.5) * 7) % 1;
      const streak = grain(Math.asin(across) * 9, y / 3) > 0.84 ? 0.1 : 0;
      return shadeOf(WOOD, level - (stave < 0.13 ? 0.24 : 0) - streak + mixing * 0.5);
    });
    brush.disc(8, 2.9, 5.6, 2.1, shadeOf(hoops, 0.5)).disc(8, 2.9, 4.9, 1.6, shadeOf(WOOD, 0.3));
    for (const x of [5.5, 8, 10.5]) brush.rect(x - 0.25, 1.9, 0.5, 2, shadeOf(WOOD, 0.1));
    brush.ball(8, 3, 0.8, 0.5, '#d9a066');
  });

const lever = (isPulled: boolean): Sketch =>
  sketch(SIDE, SIDE, (brush) => {
    const at = (x: number) => (isPulled ? SIDE - x : x);
    brush.limb([at(8), 11], [at(4), 4], [0.8, 0.8], IRON);
    brush.ball(at(3.6), 3, 2, 2, '#d8504d', { light: 0.06 });
    brush.fill([3, 8.5, 13, 12], (x, y, mixing) =>
      Math.hypot((x - 8) / 4, (y - 12) / 3.2) < 1
        ? shadeOf(IRON, 0.62 - (x - 8) * 0.05 - (y - 9) * 0.05 + mixing * 0.4)
        : undefined,
    );
    brush.fill([2, 11.5, 14, 15], (x, y, mixing) => {
      const streak = grain(x / 3, y * 2) > 0.8 ? 0.12 : 0;
      return shadeOf(WOOD, (y < 12 ? 0.86 : 0.5) - streak - (y > 14.5 ? 0.2 : 0) + mixing * 0.5);
    });
    for (const x of [3, 12.5]) brush.rect(x, 13, 0.5, 0.5, shadeOf(IRON, 1));
  });

const note = sketch(SIDE, SIDE, (brush) => {
  brush.limb([8, 10], [8, 14.4], [0.9, 0.9], WOOD);
  brush.fill([1.5, 1.5, 14.5, 11], (x, y, mixing) => {
    const isLit = x < 2 || y < 2;
    return shadeOf(WOOD, (isLit ? 0.85 : 0.45) + mixing * 0.5);
  });
  brush.rect(2.5, 2.5, 11, 7.5, PAPER).rect(2.5, 9.5, 11, 0.5, paintOf('#cdbb92'));
  for (const [y, width] of [
    [4, 8],
    [5.5, 9],
    [7, 7.5],
    [8.5, 4],
  ] as const) {
    brush.rect(3.5, y, width, 0.5, SCRIBBLE);
  }
  brush.ball(8, 2.3, 0.9, 0.9, '#d8504d', { light: 0.1 });
});

/** A torn piece of an old plan on a stone. */
const plan = sketch(SIDE, SIDE, (brush) => {
  brush.fill([1, 9, 15, 15], (x, y, mixing) => {
    const [dx, dy] = [Math.max(2.5 - x, x - 13.5, 0), Math.max(10.5 - y, y - 13.5, 0)];
    if (Math.hypot(dx, dy) > 1.5) return undefined;
    const speck = grain(x * 2, y * 2 + 9) > 0.93 ? 0.14 : 0;
    return shadeOf('#8a8494', (y < 11.5 ? 0.72 : 0.38) - speck - (x - 8) * 0.01 + mixing * 0.4);
  });
  const torn = (y: number) => 13 + Math.sin(y * 2.3) * 0.7;
  brush.fill([2, 2, 14, 11.5], (x, y) => {
    if (x > torn(y) || y > 10.5 + Math.sin(x * 1.9) * 0.6) return undefined;
    const isFold = Math.abs(x - 7.5) < 0.25 || Math.abs(y - 6.5) < 0.25;
    return isFold ? paintOf('#d9c592') : x > torn(y) - 0.7 ? paintOf('#cdb684') : PAPER;
  });
  const line = paintOf('#9c5540');
  // Rooms, passages and a cross.
  brush.rect(3.5, 3.5, 3, 0.5, line).rect(3.5, 3.5, 0.5, 2.5, line).rect(3.5, 5.5, 3, 0.5, line);
  brush.rect(6.5, 4.5, 3, 0.5, line).rect(9, 4.5, 0.5, 3.5, line).rect(5.5, 7.5, 4, 0.5, line);
  brush.rect(5.5, 7.5, 0.5, 2, line);
  for (const shift of [0, 0.5, 1, 1.5]) {
    brush.rect(10 + shift, 7.5 + shift, 0.5, 0.5, paintOf('#d8403c'));
    brush.rect(11.5 - shift, 7.5 + shift, 0.5, 0.5, paintOf('#d8403c'));
  }
});

/** The ghost of the legend: round, polite and in a very good hat. */
const merchant = sketch(SIDE, 20, (brush) => {
  const body = '#e6e2f2';
  brush.fill([1, 5, 15, 19.5], (x, y, mixing) => {
    const half =
      y < 11 ? 5.4 * Math.sqrt(Math.max(0, 1 - ((y - 11) / 6) ** 2)) : 5.4 + (y - 11) * 0.05;
    const hem = 17.6 + Math.sin(x * 1.75) * 1.3;
    if (Math.abs(x - 8) > half || y > hem) return undefined;
    const fold = y > 13 ? Math.sin(x * 1.75) * 0.1 : 0;
    return shadeOf(body, 0.72 - (x - 8) * 0.05 - (y - 8) * 0.018 + fold + mixing * 0.5);
  });
  // Hands held together, and a waistcoat with a chain.
  brush.fill([4, 13, 12, 17], (x, y, mixing) =>
    Math.abs(x - 8) < 3.8 - (y - 13) * 0.25 && Math.abs(x - 8) > (y - 13) * 0.1
      ? shadeOf('#8a5ab0', 0.56 - (x - 8) * 0.06 + mixing * 0.4)
      : undefined,
  );
  brush.rect(5.5, 15, 1, 0.5, paintOf(GOLD)).rect(6.5, 15.5, 2, 0.5, paintOf(GOLD));
  for (const y of [13.8, 15.8]) brush.rect(7.75, y, 0.5, 0.5, paintOf('#ffe9a0'));
  for (const x of [2.9, 13.1]) brush.ball(x, 14, 1.5, 1.3, body, { light: 0.16 });
  // A kind face with a moustache.
  for (const x of [5.9, 10.1]) {
    brush.disc(x, 9.4, 0.9, 1.2, INK).rect(x - 0.5, 8.6, 0.5, 0.5, PAPER);
    brush.disc(x + (x < 8 ? -1.2 : 1.2), 11, 0.9, 0.5, paintOf('#f0b8c8'));
  }
  brush
    .limb([7.8, 11.4], [5.6, 12], [0.7, 0.4], '#9a8fae')
    .limb([8.2, 11.4], [10.4, 12], [0.7, 0.4], '#9a8fae');
  // The hat.
  brush.fill([4, 0.5, 12, 5.5], (x, y, mixing) =>
    shadeOf('#5a4468', 0.62 - (x - 8) * 0.07 + (y < 1 ? 0.2 : 0) + mixing * 0.4),
  );
  brush.rect(4, 3.6, 8, 1.4, paintOf(GOLD)).rect(4, 3.6, 8, 0.5, paintOf('#ffe9a0'));
  brush.ball(8, 5.8, 6.6, 1.2, '#5a4468', { light: 0.08 });
  brush.limb([11, 4.5], [12.8, 1.6], [0.6, 0.9], '#d8504d');
});

/** An oil lamp on a stand: a bowl, and a flame when it is lit. */
const lamp = (isLit: boolean): Sketch =>
  sketch(SIDE, SIDE, (brush) => {
    brush.limb([8, 8], [8, 13.5], [0.9, 1.1], IRON);
    brush
      .ball(8, 14, 3.6, 1.2, IRON, { light: -0.06 })
      .ball(8, 10.8, 1.4, 0.8, IRON, { light: 0.1 });
    brush.fill([3, 6, 13, 9.5], (x, y, mixing) => {
      const half = 4.8 * Math.sqrt(Math.max(0, 1 - ((y - 6) / 3.4) ** 2));
      if (Math.abs(x - 8) > half) return undefined;
      return shadeOf(
        isLit ? '#b98a4a' : IRON,
        0.7 - (x - 8) * 0.07 - (y - 6) * 0.08 + mixing * 0.4,
      );
    });
    brush.disc(8, 6.2, 4.7, 0.9, shadeOf(isLit ? '#ffd96b' : IRON, 0.18));
    if (!isLit) {
      brush.rect(7.75, 4.5, 0.5, 1.5, INK);
      return;
    }
    brush.fill([4.5, 0.5, 11.5, 6.8], (x, y) => {
      const flameOf = (size: number) => {
        const down = (y - (6.6 - 6 * size)) / (6 * size);
        if (down <= 0 || down >= 1) return false;
        const half = 2.9 * size * Math.sin(down ** 0.9 * Math.PI) ** 0.9 * (0.5 + down * 0.6);
        return Math.abs(x - 8 - Math.sin(y * 1.1) * 0.3) < half;
      };
      if (flameOf(0.5)) return paintOf('#fff8d8');
      if (flameOf(0.76)) return paintOf('#ffd96b');
      return flameOf(1) ? paintOf('#f0913c') : undefined;
    });
  });

/** Drawn separately from the floor, so the hero can pass behind them. */
export const standingArt: Partial<Record<RoomTile, Sketch>> = {
  barrel: barrel(IRON),
  'loose-barrel': barrel(PAINTS.yellow),
  'placed-barrel': barrel(PAINTS.green),
  lever: lever(false),
  'pulled-lever': lever(true),
  note,
  plan,
  chest: chestArt.closed,
  'open-chest': chestArt.open,
  merchant,
  lamp: lamp(false),
  'lit-lamp': lamp(true),
  'open-door': doorFrame,
  ...Object.fromEntries(
    KEY_COLOURS.flatMap((colour) => [
      [`${colour}-door`, lockedDoor(colour)],
      [`${colour}-key`, key(PAINTS[colour])],
    ]),
  ),
  ...Object.fromEntries(
    GATE_COLOURS.flatMap((colour) => [
      [`${colour}-gate`, gate(colour)],
      [`open-${colour}-gate`, raisedGate(colour)],
    ]),
  ),
};
