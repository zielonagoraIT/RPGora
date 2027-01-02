import { paintOf, shadeOf, type Brush } from './brush';
import type { OpponentKind } from './combat';
import { sketch, type Sketch } from './sketch';

/*
 * Opponents drawn from shapes, like the people of the city. Our own drawings. All of them face
 * left. Two frames each: they alternate while the opponent moves.
 */

type Spot = readonly [number, number];
type Frame = 0 | 1;
export type FighterFrames = readonly [Sketch, Sketch];

const INK = paintOf('#35243a');
const WHITE = paintOf('#fffaf2');
const BLUSH = paintOf('#f08a8a');
const TOOTH = paintOf('#fff6dc');
const GOLD = '#ecb73f';
const RED = '#d8504d';
const BLUE = '#4a86c5';

const inFrames = (
  width: number,
  height: number,
  draw: (brush: Brush, frame: Frame) => void,
): FighterFrames => [
  sketch(width, height, (brush) => {
    draw(brush, 0);
  }),
  sketch(width, height, (brush) => {
    draw(brush, 1);
  }),
];

/** Dark with a spark of light, which makes an animal look awake. */
function drawEye(brush: Brush, x: number, y: number, size: number): void {
  brush.disc(x, y, size, size * 1.15, INK);
  brush.rect(x - size * 0.6, y - size * 0.8, 0.5, 0.5, WHITE);
}

const FEATHERS = '#8f97ad';
const FEATHERS_DARK = '#666d86';

/** `size` 1 is an ordinary pigeon, about 15 units long, whose feet stand at `x` and `ground`. */
function drawPigeon(brush: Brush, x: number, ground: number, size: number, frame: Frame): void {
  const at = (dx: number, dy: number): Spot => [x + dx * size, ground + dy * size];
  const ball = (
    [dx, dy]: Spot,
    [rx, ry]: Spot,
    hex: string,
    light = 0,
    within?: (px: number, py: number) => boolean,
  ) => {
    brush.ball(...at(dx, dy), rx * size, ry * size, hex, { light, ...(within && { within }) });
  };
  const flaps = frame === 1;
  const lift = flaps ? 1.4 / size : 0;
  const shape = (corners: readonly Spot[], hex: string, level: number) => {
    brush.polygon(
      corners.map(([dx, dy]) => at(dx, dy - lift)),
      (_, y, mixing) => shadeOf(hex, level + (ground - lift - y) / size / 60 + mixing),
    );
  };

  for (const [hip, foot] of flaps
    ? ([
        [-0.6, -2.4],
        [1.6, 3.2],
      ] as const)
    : ([
        [-0.6, -1],
        [1.6, 1.8],
      ] as const)) {
    brush.limb(at(hip, -3 - lift), at(foot, -0.8 - lift * 0.7), [0.5 * size, 0.45 * size], RED);
    for (const toe of [-1.5, 0.8]) {
      brush.limb(
        at(foot, -0.8 - lift * 0.7),
        at(foot + toe, -0.45 - lift * 0.5),
        [0.42 * size, 0.38 * size],
        RED,
      );
    }
  }
  // The tail, with a dark band at its end.
  shape(
    [
      [3, -7.6],
      [7.8, -5.4],
      [7.4, -3.8],
      [2.4, -4.2],
    ],
    FEATHERS,
    0.3,
  );
  shape(
    [
      [6.2, -6.1],
      [7.8, -5.4],
      [7.4, -3.8],
      [5.8, -3.9],
    ],
    FEATHERS_DARK,
    0.1,
  );
  ball([0.4, -5.4 - lift], [4.7, 3.3], FEATHERS, 0.04);
  ball([-1.9, -6 - lift], [2.9, 2.9], '#a99bb8', 0.02);
  // Neck feathers shine green above and violet below.
  brush.limb(at(-2.2, -7.2 - lift), at(-3.2, -10.6 - lift), [2.3 * size, 1.9 * size], '#4f9c86', {
    light: 0.04,
  });
  brush.limb(at(-3.7, -6.9 - lift), at(-1, -7.5 - lift), [0.75 * size, 0.7 * size], '#9468b0', {
    light: 0.1,
  });
  ball([-3.5, -11.2 - lift], [2.3, 2.15], FEATHERS, 0.06);
  shape(
    [
      [-5.3, -11.7],
      [-7.6, -10.5],
      [-5.2, -10.1],
    ],
    '#e9b25c',
    0.5,
  );
  ball([-5.3, -11.7 - lift], [0.7, 0.55], '#f4efe6', 0.2);
  brush.disc(...at(-4, -11.6 - lift), 0.95 * size, 0.95 * size, paintOf('#f08c3a'));
  drawEye(brush, ...at(-4, -11.6 - lift), 0.55 * size);
  if (flaps) {
    shape(
      [
        [-1.4, -6.4],
        [1, -13],
        [4.6, -14],
        [6.8, -12.8],
        [6.2, -11],
        [6.6, -10],
        [5.2, -8.8],
        [4.6, -6.6],
        [2.6, -5],
      ],
      '#7f879f',
      0.3,
    );
    for (const [from, to] of [
      [
        [1.6, -7],
        [4.8, -13],
      ],
      [
        [2.6, -6.6],
        [5.8, -10.8],
      ],
    ] as const) {
      brush.limb(
        at(from[0], from[1] - lift),
        at(to[0], to[1] - lift),
        [0.35 * size, 0.35 * size],
        FEATHERS_DARK,
      );
    }
    return;
  }
  // A folded wing with two dark bars.
  ball([1.9, -5.7], [4, 2.3], '#a3abc0', 0.04);
  shape(
    [
      [3.6, -7.1],
      [7, -4.9],
      [3.4, -3.7],
    ],
    '#7f879f',
    0.3,
  );
  for (const bar of [1.9, 3.7]) {
    brush.limb(at(bar + 0.5, -7), at(bar, -4.3), [0.45 * size, 0.4 * size], '#565c74');
  }
}

const pigeon = inFrames(16, 16, (brush, frame) => {
  drawPigeon(brush, 7.9, 15.4, 0.94, frame);
});

/** Twice as big as the others, with the cap he has taken from the baker. */
const pigeonChief = inFrames(24, 28, (brush, frame) => {
  drawPigeon(brush, 11.9, 27.4, 1.45, frame);
  const top = frame ? 26 : 27.4;
  const [x, y] = [6.8, top - 18.9];
  for (const [dx, dy, r] of [
    [-3, -2.6, 2.3],
    [3, -2.7, 2.4],
    [0, -3.4, 2.5],
  ] as const) {
    brush.ball(x + dx, y + dy, r, r, '#f4f1ea', { light: 0.06, mixing: 0.12 });
  }
  brush.fill([x - 3.3, y - 2, x + 3.3, y + 1], (px) => shadeOf('#e6e1ea', 0.66 - (px - x) * 0.06));
  for (const pleat of [-1.6, 0.2, 2])
    brush.rect(x + pleat, y - 2.6, 0.5, 2.6, shadeOf('#cfcad6', 0.3));
  brush.rect(x - 3.3, y + 0.5, 6.6, 0.5, shadeOf('#cfcad6', 0.3));
  // He is in charge, so he frowns.
  brush.limb([4.8, top - 17.9], [8, top - 17.7], [0.5, 0.45], FEATHERS_DARK, { light: -0.3 });
});

/** An unwanted letter: an envelope with a cross face and a red badge that asks to be looked at. */
const spam = inFrames(16, 16, (brush, frame) => {
  const top = frame ? 2 : 3;
  const paper = '#f1ece2';
  for (const [x, y] of frame
    ? ([
        [4.6, 14.6],
        [9, 13.9],
      ] as const)
    : ([
        [3.6, 14.6],
        [8.4, 14.6],
      ] as const)) {
    brush.limb([x + 0.4, top + 9], [x, y - 0.6], [0.55, 0.5], '#5b4a68');
    brush.ball(x - 0.5, y, 1.5, 0.85, RED);
  }
  brush.fill([1, top, 13, top + 10], (x, y, mixing) =>
    shadeOf(paper, 0.72 - (y - top) * 0.018 - (x - 7) * 0.016 + mixing * 0.5),
  );
  // Folds at the back of the envelope and the flap above them.
  for (const side of [0, 12] as const) {
    brush.limb(
      [1 + side, top + 9.8],
      [7 + (side ? 1.6 : -1.6), top + 5.4],
      [0.35, 0.35],
      '#c9c0b8',
    );
  }
  brush.polygon(
    [
      [1, top],
      [13, top],
      [7, top + 5.2],
    ],
    (_, y) => shadeOf('#fffaf0', 0.62 - (y - top) * 0.03),
  );
  for (const side of [1, 13] as const) {
    brush.limb([side, top + 0.3], [7, top + 5.3], [0.4, 0.4], '#b3a9ae');
  }
  for (const [x, slope] of [
    [4.4, 0.7],
    [9.6, -0.7],
  ] as const) {
    brush.disc(x, top + 5.5, 1.3, 1.5, WHITE);
    drawEye(brush, x - 0.3, top + 5.8, 0.75);
    brush.limb([x - 1.6, top + 3.9 - slope], [x + 1.6, top + 3.9 + slope], [0.5, 0.5], '#4a3450');
  }
  brush.disc(7, top + 8.3, 2.1, 1, INK);
  brush.rect(5.9, top + 7.5, 0.5, 0.8, TOOTH).rect(7.6, top + 7.5, 0.5, 0.8, TOOTH);
  brush.ball(12.6, top + 0.9, 2.4, 2.4, RED, { light: 0.08 });
  brush.rect(12.3, top - 0.5, 0.8, 1.9, WHITE).rect(12.3, top + 1.9, 0.8, 0.7, WHITE);
});

const FUR = '#8d6bb0';
const WING = '#5d4582';

const bat = inFrames(16, 16, (brush, frame) => {
  const up = frame === 0;
  const y = up ? 7 : 8.4;
  const wing: readonly Spot[] = up
    ? [
        [6.4, 6.4],
        [3.4, 3.4],
        [0.6, 1.8],
        [0.8, 6],
        [0.9, 8.6],
        [2.6, 7.9],
        [3.6, 9.8],
        [5, 8.6],
        [6.6, 10],
      ]
    : [
        [6.4, 7.2],
        [3.4, 6.2],
        [1.6, 7],
        [0.6, 9.6],
        [0.7, 12.4],
        [2, 11],
        [3.4, 12.4],
        [4.4, 10.8],
        [6.6, 11.2],
      ];
  const fingers = up
    ? ([
        [0.9, 8.4],
        [3.6, 9.6],
      ] as const)
    : ([
        [0.9, 12],
        [3.4, 12.1],
      ] as const);
  const wrist: Spot = up ? [3.4, 3.8] : [3.4, 6.6];
  for (const mirror of [false, true]) {
    const flip = ([px, py]: Spot): Spot => [mirror ? 16 - px : px, py];
    brush.polygon(wing.map(flip), (_, py, mixing) =>
      shadeOf(WING, 0.62 - Math.abs(py - y) * 0.04 - (mirror ? 0.1 : 0) + mixing),
    );
    for (const finger of fingers) {
      brush.limb(flip(wrist), flip(finger), [0.4, 0.3], FUR, { light: mirror ? -0.1 : 0.05 });
    }
    brush.limb(flip([6.4, y - 0.3]), flip(wrist), [0.6, 0.5], FUR, { light: mirror ? -0.1 : 0.05 });
    brush.polygon(
      (
        [
          [5.2, y - 2],
          [5.3, y - 5],
          [7.6, y - 3],
        ] as const
      ).map(flip),
      shadeOf(FUR, 0.45),
    );
    brush.polygon(
      (
        [
          [5.9, y - 2.6],
          [5.8, y - 4],
          [7, y - 2.9],
        ] as const
      ).map(flip),
      shadeOf('#e8a0b4', 0.5),
    );
  }
  brush.ball(8, y + 2.8, 2.2, 2.4, FUR, { light: -0.06 });
  brush.ball(8, y, 3.5, 3.2, FUR, { light: 0.05 });
  for (const x of [6.5, 9.5]) {
    brush.disc(x, y - 0.3, 1.25, 1.35, WHITE);
    drawEye(brush, x - 0.1, y - 0.1, 0.75);
  }
  brush.rect(7, y + 1.5, 2, 0.5, INK);
  brush.rect(7, y + 2, 0.5, 0.8, TOOTH).rect(8.5, y + 2, 0.5, 0.8, TOOTH);
  brush.rect(7.7, y + 0.8, 0.7, 0.5, paintOf('#e8a0b4'));
  for (const x of [7, 9]) brush.ball(x, y + 5.1, 0.6, 0.5, WING);
});

const RAT = '#a07a5a';
const RAT_SKIN = '#eba9a0';

const rat = inFrames(16, 16, (brush, frame) => {
  const y = frame ? 10 : 10.6;
  const tail: readonly Spot[] = frame
    ? [
        [13, 11.4],
        [14.6, 11.6],
        [14.9, 9.6],
        [14, 8.4],
      ]
    : [
        [13, 12],
        [14.8, 12.8],
        [15, 11],
        [14.4, 9.4],
      ];
  tail.slice(1).forEach((end, index) => {
    const start = tail[index] ?? end;
    brush.limb(start, end, [0.6 - index * 0.1, 0.5 - index * 0.1], RAT_SKIN);
  });
  const feet = frame ? [3.8, 6.6, 9.6, 13] : [5, 6.8, 10.2, 11.8];
  feet.forEach((x, index) => {
    brush.ball(x, 14.7, 1.2, 0.75, RAT_SKIN, { light: index % 2 ? 0.05 : -0.1 });
  });
  brush.ball(9.6, y + 0.9, 4.3, 3.6, RAT, { light: 0.02 });
  brush.ball(8.4, y + 2.7, 3.2, 1.4, '#cfae8c', { light: -0.04 });
  // A pointed head with a pink nose.
  brush.ball(5.2, y, 3.1, 2.7, RAT, { light: 0.06 });
  brush.limb([4.4, y + 0.7], [1.8, y + 1.3], [1.8, 0.9], RAT, { light: 0.08 });
  brush.ball(1.3, y + 1.1, 0.8, 0.75, '#e8788a', { light: 0.1 });
  brush.ball(7.5, y - 2.3, 1.7, 1.8, RAT, { light: -0.14 });
  brush.ball(5.4, y - 2.6, 2, 2, RAT, { light: 0.06 });
  brush.ball(5.5, y - 2.3, 1.25, 1.3, RAT_SKIN, { light: 0.04 });
  drawEye(brush, 3.8, y - 0.3, 0.75);
  brush.rect(2.4, y + 2, 1.8, 0.5, shadeOf(RAT, 0));
  brush.rect(2.4, y + 2.5, 0.8, 0.9, TOOTH);
  for (const end of [-0.1, 1, 2]) {
    brush.limb([3.6, y + 1.1], [5.5, y + 0.6 + end], [0.3, 0.25], '#5f4636');
  }
  for (const [dx, dy] of [
    [8, -1.2],
    [9.6, -1.7],
    [11, -0.8],
    [12, 0.6],
    [9.2, 0.2],
  ] as const) {
    brush.limb([dx, y + dy], [dx + 0.8, y + dy + 0.5], [0.3, 0.25], '#7c5b42');
  }
});

/** Round, blushing and a little startled: nobody should have a bad dream about it. */
const ghost = inFrames(16, 16, (brush, frame) => {
  const top = frame ? 2 : 1.2;
  const sheet = '#e9ecf8';
  const hem = (x: number) => 13.6 + Math.sin(x * 1.45 + frame * 2.2) * 1.1;
  const inSheet = (x: number, y: number): number => {
    const half =
      y < top + 6 ? 5.8 * Math.sqrt(1 - ((top + 6 - y) / 6) ** 2) : 5.8 + (y - top - 6) * 0.1;
    return (x - 8) / half;
  };
  for (const [x, lift] of [
    [1.9, frame ? -1 : 0.4],
    [14.1, frame ? 0.4 : -1],
  ] as const) {
    brush.ball(x, 9.4 + lift, 1.5, 1.2, sheet, { light: x < 8 ? 0.08 : -0.08 });
  }
  brush.fill([1, top, 15, 15.5], (x, y, mixing) => {
    const across = inSheet(x, y);
    if (!(Math.abs(across) < 1) || y > hem(x)) return undefined;
    const fold = y > 9.5 ? Math.sin(x * 1.45 + frame * 2.2) * 0.1 : 0;
    return shadeOf(sheet, 0.74 - across * 0.17 - Math.max(0, y - 8) * 0.035 + fold + mixing);
  });
  for (const x of [5.2, 9.2]) {
    brush.disc(x, top + 5.4, 1.15, 1.6, INK);
    brush.rect(x - 0.7, top + 4.4, 0.8, 0.8, WHITE);
    brush.rect(x + 0.2, top + 6, 0.5, 0.5, paintOf('#8f83b8'));
  }
  for (const x of [3.6, 11]) brush.disc(x, top + 7.6, 1.1, 0.7, BLUSH);
  brush.disc(7.2, top + 8.4, 0.9, 1.1, paintOf('#7a4460'));
  brush.rect(6.9, top + 8.8, 0.7, 0.5, BLUSH);
});

/** Twice as big as any other rat, first in a royal robe and then only in a paper crown. */
const ratKing = [true, false].map((robed) =>
  inFrames(20, 22, (brush, frame) => {
    const sway = frame ? 1 : 0;
    const head = 8.4 + sway;
    for (const [from, to] of [
      [
        [14, 18.4],
        [17.8, 18],
      ],
      [
        [17.8, 18],
        [18.6, 15.4],
      ],
    ] as const) {
      brush.limb(from, [to[0], to[1] - sway * 0.6], [0.9, 0.7], RAT_SKIN);
    }
    for (const x of [5, 11.4])
      brush.ball(x, 20.5, 2.6, 1, RAT_SKIN, { light: x < 8 ? 0.06 : -0.06 });
    if (robed) {
      const robe = '#7d56a8';
      brush.fill([0.5, 12, 16.5, 20.4], (x, y, mixing) => {
        const half = 4.6 + Math.sqrt(Math.max(0, y - 12 + sway * 0.4)) * 1.15;
        const across = (x - 8.2) / half;
        if (Math.abs(across) > 1) return undefined;
        const fold = Math.sin(x * 1.5) * 0.09 * ((y - 11) / 9);
        return shadeOf(robe, 0.56 - across * 0.24 + fold + mixing);
      });
      // Ermine at the neck, in front and along the hem.
      const ermine = (x: number, y: number) =>
        shadeOf('#f4efe4', 0.68 - (x - 8) * 0.025 - (y - 16) * 0.01);
      brush.fill([0.9, 18.6, 15.6, 20.4], ermine);
      brush.fill([6.9, 14.6, 9.3, 18.8], ermine);
      for (const [x, y] of [
        [2.4, 19.2],
        [5.2, 19.5],
        [11, 19.3],
        [13.6, 19.4],
        [7.8, 16.2],
        [8.4, 17.9],
      ] as const) {
        brush.rect(x, y, 0.5, 0.9, INK);
      }
    } else {
      brush.ball(8.3, 16.1, 6, 4.5, RAT, { light: 0.02 });
      brush.ball(7.6, 16.8, 4.1, 3.5, '#d8b894', { light: 0.05 });
      brush.rect(7.4, 17.8, 0.5, 0.5, shadeOf(RAT, 0.1));
    }
    const sleeve = robed ? '#7d56a8' : RAT;
    for (const [x, to] of [
      [3, 5.2],
      [13.4, 11],
    ] as const) {
      const light = x < 8 ? 0.1 : -0.06;
      brush.limb([x, 14], [to, 16 - sway * 0.5], [1.5, 1.2], sleeve, { light });
      brush.ball(to, 16.3 - sway * 0.5, 1.1, 1, RAT_SKIN, { light });
    }
    if (robed) {
      for (const [x, y] of [
        [4, 13],
        [6, 13.7],
        [8.1, 13.9],
        [10.2, 13.7],
        [12.2, 13],
      ] as const) {
        brush.ball(x, y, 1.5, 1.1, '#f4efe4', { light: 0.06, mixing: 0.1 });
      }
      brush.ball(8.1, 14.5, 0.9, 0.9, GOLD, { light: 0.12 });
    }
    for (const x of [2.7, 13.1]) {
      brush.ball(x, head - 1.9, 2.1, 2.1, RAT, { light: x < 8 ? 0.06 : -0.1 });
      brush.ball(x + 0.1, head - 1.7, 1.3, 1.3, RAT_SKIN);
    }
    brush.ball(7.9, head + 0.6, 5, 4.2, RAT, { light: 0.06 });
    brush.ball(6, head + 2.3, 3.4, 2.1, '#cfae8c', { light: 0.06 });
    brush.ball(3.4, head + 1.4, 1.1, 1, '#e8788a', { light: 0.1 });
    for (const x of [5.1, 9]) {
      brush.disc(x, head - 0.2, 1.2, 1.35, WHITE);
      drawEye(brush, x - 0.3, head, 0.75);
      brush.limb(
        [x - 1.3, head - 1.8 + (x < 7 ? -0.3 : 0.4)],
        [x + 1.3, head - 1.8 + (x < 7 ? 0.4 : -0.3)],
        [0.5, 0.45],
        '#5f4636',
      );
    }
    brush.limb([4, head + 3.1], [7.6, head + 3], [0.35, 0.35], '#5f3a36');
    brush.rect(5, head + 3.3, 0.8, 1, TOOTH).rect(6.1, head + 3.3, 0.8, 1, TOOTH);
    for (const end of [1.4, 2.6])
      brush.limb([7.6, head + 2.2], [10.6, head + end], [0.3, 0.25], '#5f4636');
    drawCrown(brush, 8, head - 2.6);
  }),
);

/** Cut out of yellow paper and coloured with crayons. */
function drawCrown(brush: Brush, x: number, bottom: number): void {
  brush.fill([x - 4, bottom - 4.6, x + 4, bottom + 0.6], (px, py, mixing) => {
    const wave = Math.abs((((px - x + 4) / 2.67) % 1) - 0.5) * 2;
    const arch = ((px - x) / 4) ** 2 * 0.6;
    if (py < bottom - 1.6 - (1 - wave) * 3 || py > bottom + 0.6 - arch) return undefined;
    return shadeOf(GOLD, 0.68 - (px - x) * 0.05 + mixing);
  });
  brush.rect(x - 4, bottom - 0.6, 8, 0.5, shadeOf(GOLD, 0.25));
  [RED, BLUE, RED].forEach((gem, index) => {
    brush.ball(x - 2.67 + index * 2.67, bottom - 1.9, 0.75, 0.75, gem, { light: 0.1 });
  });
}

const CLOAK = '#7553a0';

/** Below the mask Podszywacz is always the same purple cloak. The mask is a little too big. */
const masked = (drawMask: (brush: Brush, top: number) => void): FighterFrames =>
  inFrames(16, 23, (brush, frame) => {
    const top = frame ? 0 : 1;
    brush.fill([0.5, top + 11, 15.5, 22.4], (x, y, mixing) => {
      const half = Math.min(7, 3.6 + Math.sqrt(Math.max(0, y - top - 11)) * 1.3);
      const across = (x - 8) / half;
      // The hem is torn, and it swings with every step.
      const hem = 21.7 + Math.sin(x * 2 + frame * 2.4) * 0.6;
      if (Math.abs(across) > 1 || y > hem) return undefined;
      const fold = Math.sin(x * 1.5 + 0.6) * 0.12 * Math.min(1, (y - top - 11) / 5);
      return shadeOf(CLOAK, 0.56 - across * 0.24 + fold - (y - 14) * 0.012 + mixing);
    });
    // The dark opening, a collar and a clasp.
    brush.limb([8, top + 13.6], [8, 20.6], [0.45, 0.8], '#3f2c5c');
    brush.polygon(
      [
        [3.2, top + 10.4],
        [8, top + 14.6],
        [4.4, top + 14.4],
      ],
      shadeOf(CLOAK, 0.78),
    );
    brush.polygon(
      [
        [12.8, top + 10.4],
        [8, top + 14.6],
        [11.6, top + 14.4],
      ],
      shadeOf(CLOAK, 0.42),
    );
    brush.ball(8, top + 14.2, 1, 1, GOLD, { light: 0.1 });
    for (const x of [3.4, 12.6]) {
      brush.ball(x, 17.6 + (frame ? 0.5 : 0), 1.2, 1, '#f1ece2', { light: x < 8 ? 0.06 : -0.1 });
    }
    // A dark hood behind the mask.
    brush.ball(8.2, top + 7, 5.6, 5.4, '#4b3668', { light: -0.1 });
    drawMask(brush, top);
  });

const FACE = '#f7c79b';

function drawMaskFace(brush: Brush, top: number, hex = FACE): void {
  brush.ball(7.8, top + 7, 4.8, 4.7, hex, { light: 0.06, mixing: 0.12 });
  brush.ball(3.9, top + 7.8, 1, 0.9, hex, { light: 0.1 });
}

/** The holes of a mask, with real eyes behind them. */
function drawMaskEyes(brush: Brush, top: number): void {
  for (const x of [5.6, 9.6]) {
    brush.disc(x, top + 6.8, 1.2, 1.15, INK);
    brush.disc(x - 0.1, top + 6.8, 0.75, 0.75, paintOf('#a8e0a0'));
    brush.rect(x - 0.4, top + 6.5, 0.5, 0.8, INK);
  }
}

/** A clerk with a peaked cap and a moustache, like the message "from the town hall". */
const clerk = masked((brush, top) => {
  drawMaskFace(brush, top);
  drawMaskEyes(brush, top);
  brush.ball(7, top + 8.4, 0.9, 0.8, '#e59a78', { light: 0.1 });
  for (const side of [-1, 1]) {
    brush.limb([7.2 + side * 0.5, top + 9.5], [7.2 + side * 3, top + 9.9], [0.9, 0.4], '#5b3d33');
  }
  brush.ball(7.9, top + 4, 5.6, 3.4, BLUE, { light: 0.06, within: (_, y) => y < top + 4.4 });
  brush.rect(2.6, top + 3.8, 10.6, 1.1, shadeOf('#33628f', 0.4));
  brush.ball(6.6, top + 5.1, 5, 0.9, '#2c4a70', { light: 0.05 });
  brush.ball(7, top + 2.6, 1.2, 1.2, GOLD, { light: 0.12 });
});

/** The tower guard in a helmet with a red plume. */
const guard = masked((brush, top) => {
  const steel = '#a4adc0';
  for (const [x, y, r] of [
    [8, 2, 1.4],
    [9.8, 2.1, 1.5],
    [11.4, 3.3, 1.5],
    [12.5, 5, 1.4],
    [13, 6.9, 1.1],
  ] as const) {
    brush.ball(x, top + y, r, r, RED, { light: 0.04 });
  }
  brush.ball(7.8, top + 7, 5, 5, steel, { light: 0.06 });
  brush.limb([7.4, top + 2.2], [7.4, top + 5], [0.5, 0.5], '#e1e6f0', { light: 0.1 });
  brush.fill([3, top + 5.8, 12, top + 8], () => shadeOf('#3a3450', 0.4));
  drawMaskEyes(brush, top);
  brush.rect(2.9, top + 5.2, 9.9, 0.6, shadeOf(GOLD, 0.6));
  brush.rect(2.9, top + 8, 9.9, 0.5, shadeOf(GOLD, 0.35));
  for (const x of [4.6, 6.2, 7.8, 9.4]) brush.rect(x, top + 9.2, 0.5, 1.7, shadeOf('#4b4862', 0.4));
});

/** A false Bacchus with vine leaves and grapes. */
const falseBacchus = masked((brush, top) => {
  drawMaskFace(brush, top, '#f3b98d');
  drawMaskEyes(brush, top);
  for (const x of [4, 10.9]) brush.disc(x, top + 8.6, 1, 0.7, paintOf('#ec7f76'));
  brush.ball(7.2, top + 8.3, 1, 0.9, '#e2796c', { light: 0.1 });
  brush.disc(7.3, top + 10, 1.8, 0.8, paintOf('#7a3040'));
  brush.rect(6, top + 9.5, 2.6, 0.5, TOOTH);
  for (let leaf = 0; leaf < 9; leaf += 1) {
    const across = leaf / 4 - 1;
    const y = top + 3.4 + across * across * 2 - (leaf % 2) * 1.1;
    brush.ball(7.9 + across * 5.2, y, 1.6, 1.3, leaf % 2 ? '#437a3f' : '#6fa64f', { light: 0.06 });
  }
  for (const [x, y] of [
    [2, 6.2],
    [3.3, 6],
    [2.6, 7.2],
    [12.4, 6],
    [13.7, 6.2],
    [13, 7.3],
    [13.1, 8.4],
    [2.7, 8.3],
  ] as const) {
    brush.ball(x, top + y, 0.85, 0.85, '#8a5ab0', { light: 0.08 });
  }
});

/** Who was under the masks all along: a small shy chameleon. */
export const chameleon: Sketch = sketch(16, 16, (brush) => {
  const green = '#63b58c';
  for (const [from, to] of [
    [
      [11, 11.6],
      [14, 11.8],
    ],
    [
      [14, 11.8],
      [14.8, 13.4],
    ],
    [
      [14.8, 13.4],
      [13.4, 14.4],
    ],
    [
      [13.4, 14.4],
      [12.7, 13.4],
    ],
  ] as const) {
    brush.limb(from, to, [0.7, 0.55], green, { light: -0.06 });
  }
  for (const x of [6, 9.8]) {
    brush.limb([x, 12], [x - 0.2, 14.4], [0.9, 0.8], green, { light: -0.1 });
    brush.ball(x - 0.6, 14.7, 1.4, 0.7, green);
  }
  brush.ball(8.7, 10.9, 4, 3, green, { light: 0.02 });
  brush.ball(7.6, 12.2, 2.7, 1.5, '#cfe6a4', { light: 0.02 });
  // A crest, a big head and eyes that stick out.
  brush.polygon(
    [
      [6.4, 4.2],
      [10.4, 1.6],
      [12, 7.4],
    ],
    shadeOf(green, 0.36),
  );
  brush.ball(6.9, 6.7, 4.7, 3.8, green, { light: 0.06 });
  for (const x of [4.9, 8.8]) {
    brush.ball(x, 5.6, 1.9, 1.9, '#8fd0a2', { light: 0.06 });
    brush.disc(x - 0.1, 5.7, 1.1, 1.15, WHITE);
    drawEye(brush, x - 0.1, 5.9, 0.75);
  }
  for (const x of [3.6, 9.9]) brush.disc(x, 8, 0.9, 0.6, BLUSH);
  brush.limb([5.2, 8.7], [6.6, 9.1], [0.35, 0.35], '#2f6a56');
  brush.limb([6.6, 9.1], [8.2, 8.7], [0.35, 0.35], '#2f6a56');
  for (const [x, y] of [
    [10, 9.4],
    [11.4, 10.6],
    [9.4, 11.1],
    [10.9, 12.1],
    [10.4, 4.6],
  ] as const) {
    brush.ball(x, y, 0.65, 0.65, '#f0c95c', { light: 0.06 });
  }
});

/** What spam becomes when it gives up. */
export const paperPlane: Sketch = sketch(16, 16, (brush) => {
  brush.polygon(
    [
      [1.2, 2],
      [14.8, 6.8],
      [7, 8.2],
    ],
    (x) => shadeOf('#fffaf0', 0.56 + x * 0.014),
  );
  brush.polygon(
    [
      [1.2, 2],
      [7, 8.2],
      [5.6, 12.6],
    ],
    (_, y) => shadeOf('#d9d2dc', 0.6 - y * 0.02),
  );
  brush.polygon(
    [
      [7, 8.2],
      [5.6, 12.6],
      [8.8, 9.6],
    ],
    shadeOf('#a9a0b8', 0.4),
  );
  brush.polygon(
    [
      [7, 8.2],
      [14.8, 6.8],
      [9.6, 11.4],
    ],
    (x) => shadeOf('#efe9e4', 0.38 + x * 0.014),
  );
  brush.limb([1.6, 2.3], [7, 8.1], [0.3, 0.3], '#b9b0c0');
});

/** For each kind, how it looks with every number of masks taken off. */
export const fighterArt: Record<OpponentKind, readonly FighterFrames[]> = {
  pigeon: [pigeon],
  'pigeon-chief': [pigeonChief],
  spam: [spam],
  rat: [rat],
  bat: [bat],
  ghost: [ghost],
  'rat-king': ratKing,
  // The masks in the order in which they come off.
  impostor: [clerk, guard, falseBacchus],
};
