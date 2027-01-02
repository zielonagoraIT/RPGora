import { grain, paintOf, shadeOf, type Brush } from './brush';
import { sketch, type Sketch } from './sketch';

/* What belongs to the scenes on the street. Our own drawings. */

export type RunawayKind = 'dog' | 'robot';
export type StreetThing =
  'backpack' | 'guitar' | 'ice-cream-cart' | 'suitcase' | 'chalk' | 'poster';
export type Mood = 'calls' | 'happy';

type Spot = readonly [number, number];

const INK = paintOf('#35243a');
const WHITE = paintOf('#fffaf2');
const RED = '#d8504d';
const BLUE = '#4a86c5';
const GOLD = '#ecb73f';
const TEAL = '#3fb6a8';
const PINK = '#f0a0c8';
const IRON = '#8d93a6';
const WOOD = '#a8693c';
const COAT = '#e8b45c';
const EARS = '#a8642e';

function drawDog(brush: Brush, runs: boolean): void {
  const y = runs ? 9 : 9.6;
  const paws: readonly (readonly [Spot, Spot])[] = runs
    ? [
        [
          [6, 11.4],
          [3.2, 13.4],
        ],
        [
          [12.4, 11],
          [14.6, 13.6],
        ],
        [
          [5.4, 11.4],
          [2, 12.4],
        ],
        [
          [11.6, 11.4],
          [13.2, 14.2],
        ],
      ]
    : [
        [
          [6.6, 11.6],
          [6.8, 14.6],
        ],
        [
          [12.6, 11.6],
          [12.9, 14.6],
        ],
        [
          [5.2, 11.6],
          [5, 14.6],
        ],
        [
          [11.4, 11.6],
          [11.2, 14.6],
        ],
      ];
  paws.forEach(([from, to], index) => {
    const light = index < 2 ? -0.16 : 0.02;
    brush.limb(from, to, [1.3, 0.85], COAT, { light });
    brush.ball(to[0] - 0.3, to[1], 1, 0.8, '#f6efe0', { light });
  });
  brush.limb([13, y - 0.4], [14.2, y - (runs ? 3.4 : 4.4)], [1, 0.7], COAT, { light: 0.02 });
  brush.ball(14.3, y - (runs ? 3.8 : 4.8), 0.8, 0.9, '#f6efe0', { light: 0.06 });
  brush.limb([5.6, y + 0.4], [12, y + 0.7], [2.9, 2.5], COAT, { light: 0.02 });
  brush.ball(4.9, y + 1.1, 1.8, 2, '#f6efe0', { light: 0.06 });
  const head = y - 4;
  brush.limb([5.4, y - 0.8], [5, head + 1], [2, 2.1], COAT);
  brush.ball(5, head, 3.3, 3, COAT, { light: 0.08 });
  brush.ball(2.8, head + 1, 2.1, 1.4, '#f6efe0', { light: 0.08 });
  brush.ball(1.4, head + 0.3, 0.8, 0.7, '#4a3344', { light: 0.1 });
  brush.disc(4, head - 0.6, 0.75, 0.9, INK);
  brush.rect(3.5, head - 1.2, 0.5, 0.5, WHITE);
  brush.rect(2.2, head + 1.9, 2, 0.5, INK);
  brush.ball(3.2, head + 2.6, 0.8, 0.8, '#ee7f8c', { light: 0.1 });
  brush.limb([6.8, head - 1.6], [8, head + (runs ? 0.2 : 1.6)], [1.2, 1.4], EARS, { light: 0.04 });
  brush.limb([3.6, y - 1], [7.4, y - 0.7], [0.65, 0.65], RED, { light: 0.06 });
  brush.ball(4.5, y + 0.1, 0.75, 0.75, GOLD, { light: 0.14 });
}

/** A round vacuum cleaner that has set out to see the world. */
function drawRobot(brush: Brush, runs: boolean): void {
  const up = runs ? 0.5 : 0;
  for (const x of [3.6, 8, 12.4]) brush.ball(x, 14.5, 1.2, 1, '#4a4658', { light: 0.06 });
  for (const [x, side] of [
    [1.9, -1],
    [14.1, 1],
  ] as const) {
    for (const dx of [-0.6, 0.2, 0.9]) {
      const swing = runs ? -0.5 : 0.3;
      brush.limb([x - side, 13], [x + dx + swing * side * 0.6, 14.9], [0.35, 0.3], GOLD);
    }
  }
  brush.ball(8, 11.2 - up, 7.2, 3.4, '#b9c0d0', { light: -0.1 });
  brush.fill([0.9, 11.2 - up, 15.1, 13.2 - up], (x, y) => {
    const across = (x - 8) / 7.1;
    return Math.abs(across) < 1 - (y - 11.2 + up) * 0.04
      ? shadeOf(BLUE, 0.6 - across * 0.24 - (y - 12 + up) * 0.1)
      : undefined;
  });
  brush.ball(8, 9.6 - up, 7, 3.9, '#eef0f6', { light: 0.02, mixing: 0.16 });
  brush.ball(8, 7, 3.1, 1.7, '#cfd4e2', { light: 0.06 });
  brush.ball(8, 6.3 - up, 1.5, 1, runs ? RED : '#59c8ea', { light: 0.2 });
  // Two lights that look like eyes, and a surprised mouth.
  for (const x of [4.6, 8.2]) {
    brush.disc(x, 10 - up, 1.1, 1.2, INK);
    brush.rect(x - 0.5, 9.4 - up, 0.6, 0.8, paintOf('#8ff0ff'));
  }
  brush.rect(5.9, 11 - up, 1, 0.5, INK);
  brush.rect(11.4, 9.6 - up, 2, 0.5, shadeOf('#8d93a6', 0.4));
  brush.rect(11.4, 10.5 - up, 2, 0.5, shadeOf('#8d93a6', 0.4));
}

const inFrames = (draw: (brush: Brush, runs: boolean) => void): readonly [Sketch, Sketch] => [
  sketch(16, 16, (brush) => {
    draw(brush, false);
  }),
  sketch(16, 16, (brush) => {
    draw(brush, true);
  }),
];

/** Two frames each, looking to the left. */
export const runawayArt: Record<RunawayKind, readonly [Sketch, Sketch]> = {
  dog: inFrames(drawDog),
  robot: inFrames(drawRobot),
};

const CHALK = ['#f4f1ea', '#f7d86a', '#f0a0c8', '#8fc8f0'] as const;

/** A line of chalk has gaps, because the ground is rough. */
function chalkLine(brush: Brush, corners: readonly Spot[], hex: string, closed = true): void {
  const ends = closed ? [...corners.slice(1), corners[0] ?? [0, 0]] : corners.slice(1);
  ends.forEach((end, index) => {
    const [x1, y1] = corners[index] ?? end;
    const steps = Math.ceil(Math.hypot(end[0] - x1, end[1] - y1) * 2);
    for (let step = 0; step <= steps; step += 1) {
      if ((step * 7 + index * 5) % 11 === 0) continue;
      const share = step / steps;
      const [x, y] = [x1 + (end[0] - x1) * share, y1 + (end[1] - y1) * share];
      brush.rect(x - 0.25, y - 0.25, 0.5, 0.5, shadeOf(hex, step % 3 ? 0.66 : 0.45));
    }
  });
}

const aroundOval = (x: number, y: number, rx: number, ry: number): Spot[] =>
  Array.from({ length: 12 }, (_, index) => {
    const turn = (index / 12) * 2 * Math.PI;
    return [x + Math.cos(turn) * rx, y + Math.sin(turn) * ry] as const;
  });

const chalk = sketch(
  16,
  16,
  (brush) => {
    const [white, yellow, pink, blue] = CHALK;
    chalkLine(brush, aroundOval(4, 6, 2.6, 2.6), yellow);
    for (let ray = 0; ray < 8; ray += 1) {
      const turn = (ray / 8) * 2 * Math.PI;
      const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
      const corners = [
        [4 + dx * 3.2, 6 + dy * 3.2],
        [4 + dx * 3.9, 6 + dy * 3.9],
      ] as const;
      chalkLine(brush, corners, yellow, false);
    }
    chalkLine(
      brush,
      [
        [9.4, 8],
        [14.4, 8],
        [14.4, 4.8],
        [9.4, 4.8],
      ],
      white,
    );
    chalkLine(
      brush,
      [
        [9, 4.8],
        [11.9, 2.2],
        [14.8, 4.8],
      ],
      pink,
      false,
    );
    chalkLine(
      brush,
      [
        [11.2, 8],
        [11.2, 6.2],
        [12.6, 6.2],
        [12.6, 8],
      ],
      blue,
      false,
    );
    for (const [x, hex] of [
      [3, pink],
      [7.4, blue],
      [11.8, yellow],
    ] as const) {
      for (let petal = 0; petal < 5; petal += 1) {
        const turn = (petal / 5) * 2 * Math.PI - 0.3;
        brush.disc(x + Math.cos(turn) * 1.2, 11.4 + Math.sin(turn) * 1.1, 0.7, 0.7, paintOf(hex));
      }
      brush.disc(x, 11.4, 0.6, 0.6, paintOf(white));
      const stem = [
        [x, 12.9],
        [x + 0.3, 15],
      ] as const;
      chalkLine(brush, stem, '#9ad08a', false);
    }
  },
  { outlined: false },
);

export const thingArt: Record<StreetThing, Sketch> = {
  backpack: sketch(16, 16, (brush) => {
    brush.limb([5.8, 2.4], [6.6, 1.2], [0.5, 0.5], '#8c3038');
    brush.limb([6.6, 1.2], [9.4, 1.2], [0.5, 0.5], '#8c3038');
    brush.limb([9.4, 1.2], [10.2, 2.4], [0.5, 0.5], '#8c3038');
    for (const x of [1.8, 14.2]) brush.ball(x, 11.6, 1.3, 2.7, RED, { light: x < 8 ? 0 : -0.16 });
    brush.fill([2.3, 2, 13.7, 15.5], (x, y, mixing) => {
      const across = Math.abs(x - 8) / 5.7;
      const top = 2.2 + across ** 4 * 3.4;
      if (y < top || across > 1 || (y > 14.9 && across > 0.9)) return undefined;
      return shadeOf(RED, 0.66 - (x - 8) * 0.035 - (y - 8) * 0.014 + mixing);
    });
    brush.limb([3, 7.4], [13, 7.4], [0.3, 0.3], '#8c3038');
    for (const x of [5, 11]) {
      brush.rect(x - 0.5, 4, 1, 5.4, shadeOf('#8c3038', 0.45));
      brush.rect(x - 0.7, 7, 1.4, 1.4, shadeOf(GOLD, 0.66));
    }
    brush.fill([4, 9.6, 12, 14.6], (x, y, mixing) => {
      const isCorner = (x < 4.6 || x > 11.4) && (y < 10.2 || y > 14);
      return isCorner ? undefined : shadeOf(BLUE, 0.66 - (x - 8) * 0.04 - (y - 12) * 0.04 + mixing);
    });
    brush.rect(4.5, 10.8, 7, 0.5, shadeOf(BLUE, 0.05));
    brush.rect(10.2, 10.6, 0.7, 1.6, shadeOf(GOLD, 0.7));
    brush.limb([4, 4.8], [5.4, 3.2], [0.4, 0.35], '#f6b0a0', { light: 0.2 });
  }),
  guitar: sketch(16, 16, (brush) => {
    brush.ball(8, 8.9, 3.5, 2.7, '#e09a4c', { light: 0.05 });
    brush.ball(8, 12.3, 4.6, 3.1, '#e09a4c', { light: 0.02 });
    brush.ball(8, 10.5, 3, 2.2, '#e09a4c', { light: 0.06 });
    brush.disc(8, 10.4, 1.5, 1.4, shadeOf('#f4d8a0', 0.5));
    brush.disc(8, 10.4, 1.1, 1, INK);
    brush.rect(7, 2.6, 2, 7, shadeOf('#6b4330', 0.5));
    for (const y of [3.6, 4.8, 6, 7.2, 8.4]) brush.rect(7, y, 2, 0.5, shadeOf(IRON, 0.66));
    brush.fill([6.7, 0.5, 9.3, 2.8], () => shadeOf(WOOD, 0.4));
    for (const y of [0.9, 1.9]) {
      brush.rect(6, y, 0.7, 0.5, shadeOf(GOLD, 0.66)).rect(9.3, y, 0.7, 0.5, shadeOf(GOLD, 0.5));
    }
    brush.rect(6, 13, 4, 0.8, shadeOf('#6b4330', 0.45));
    brush.rect(7.7, 2.6, 0.5, 10.6, shadeOf('#fff4d8', 0.5));
  }),
  'ice-cream-cart': sketch(16, 16, (brush) => {
    for (const x of [2, 13.5]) brush.rect(x, 4, 0.5, 5, shadeOf(IRON, 0.5));
    for (const [x, hex] of [
      [5, PINK],
      [7.4, '#fff0cc'],
      [9.8, '#8a5a44'],
    ] as const) {
      brush.ball(x, 7.9, 1.4, 1.4, hex, { light: 0.06 });
    }
    brush.polygon(
      [
        [11.2, 6.2],
        [12.8, 6.2],
        [12, 9],
      ],
      shadeOf('#e0aa5e', 0.5),
    );
    brush.ball(12, 5.6, 1, 1, '#a8e0c0', { light: 0.1 });
    brush.fill([0.5, 0.5, 15.5, 4.9], (x, y, mixing) => {
      const across = (x - 8) / 7.5;
      const top = 0.6 + across ** 2 * 1.9;
      const stripe = Math.floor((x - 0.5) / 2.5);
      const scallop =
        4.1 + Math.sqrt(Math.max(0, 1 - ((((x - 0.5) % 2.5) - 1.25) / 1.25) ** 2)) * 0.8;
      if (y < top || y > scallop) return undefined;
      return shadeOf(
        stripe % 2 ? '#f4f1ea' : RED,
        0.76 - (y - top) * 0.09 - across * 0.08 + mixing,
      );
    });
    brush.fill([1, 8.8, 15, 13.8], (x, y, mixing) =>
      shadeOf('#f4f1ea', 0.74 - (x - 8) * 0.018 - (y - 9) * 0.03 + mixing * 0.5),
    );
    brush.rect(0.6, 8.5, 14.8, 0.8, shadeOf(TEAL, 0.62));
    brush.rect(1, 12.8, 14, 1, shadeOf(PINK, 0.55));
    brush.polygon(
      [
        [6.9, 10.8],
        [9.1, 10.8],
        [8, 12.7],
      ],
      shadeOf('#e0aa5e', 0.55),
    );
    brush.ball(8, 10.4, 1.2, 0.9, PINK, { light: 0.06 });
    for (const x of [3.9, 12.1]) {
      brush.disc(x, 13.9, 1.6, 1.6, INK);
      brush.disc(x, 13.9, 1, 1, shadeOf(IRON, 0.6));
      brush.rect(x - 0.2, 13, 0.5, 1.8, INK).rect(x - 0.9, 13.7, 1.8, 0.5, INK);
    }
  }),
  suitcase: sketch(16, 16, (brush) => {
    for (const x of [5.2, 10.2]) brush.rect(x, 1.8, 0.6, 4, shadeOf(IRON, 0.6));
    brush.limb([5.5, 1.7], [10.5, 1.7], [0.7, 0.7], '#4a4658', { light: 0.06 });
    brush.fill([2.5, 5, 13.5, 14.4], (x, y, mixing) => {
      const isCorner = (x < 3.1 || x > 12.9) && (y < 5.6 || y > 13.8);
      if (isCorner) return undefined;
      const rib = Math.abs(((x - 2.5) % 2.2) - 1.1) < 0.28 ? -0.18 : 0;
      return shadeOf(TEAL, 0.66 - (x - 8) * 0.035 - (y - 9) * 0.018 + rib + mixing);
    });
    for (const [x, y] of [
      [2.5, 5],
      [12, 5],
      [2.5, 12.9],
      [12, 12.9],
    ] as const) {
      brush.rect(x, y, 1.5, 1.5, shadeOf(GOLD, x < 8 ? 0.66 : 0.45));
    }
    // Stickers from journeys.
    brush.ball(6, 8.4, 1.5, 1.5, RED, { light: 0.06 });
    brush.rect(5.2, 8.2, 1.6, 0.5, WHITE);
    brush.rect(8.6, 9.9, 3, 2, paintOf('#ffe9a0'));
    brush.polygon(
      [
        [8.8, 11.9],
        [10, 10.4],
        [11.3, 11.9],
      ],
      shadeOf('#5fa05a', 0.45),
    );
    for (const x of [4.4, 11.6]) brush.ball(x, 14.7, 0.9, 0.75, '#4a4658');
  }),
  chalk,
  poster: sketch(16, 16, (brush) => {
    brush.rect(7.3, 12, 1.4, 3.2, shadeOf(WOOD, 0.5));
    brush.ball(8, 15, 2.6, 0.6, WOOD);
    brush.fill([2.6, 0.8, 13.4, 12.6], (x, y, mixing) =>
      shadeOf(WOOD, 0.66 - (x - 8) * 0.03 - (y - 7) * 0.014 + mixing),
    );
    brush.fill([3.4, 1.6, 12.6, 11.8], (_, y) => shadeOf('#fbe7b4', 0.72 - y * 0.012));
    brush.rect(3.9, 2.2, 8.2, 1.9, shadeOf(RED, 0.55));
    for (const [x, width] of [
      [4.6, 1],
      [6.1, 1.6],
      [8.3, 0.8],
      [9.7, 1.6],
    ] as const) {
      brush.rect(x, 2.9, width, 0.5, WHITE);
    }
    // A code of little squares, as nobody can tell what is behind it.
    brush.rect(4.6, 4.6, 6.5, 6.5, WHITE);
    brush.fill([5, 5, 10.5, 10.5], (x, y) => (grain(x * 2, y * 2 + 5) > 0.52 ? INK : undefined));
    for (const [x, y] of [
      [5, 5],
      [8.5, 5],
      [5, 8.5],
    ] as const) {
      brush.rect(x - 0.5, y - 0.5, 3, 3, WHITE).rect(x, y, 2, 2, INK);
      brush.rect(x + 0.5, y + 0.5, 1, 1, WHITE);
    }
    for (const x of [3.8, 11.7]) brush.rect(x, 1.9, 0.5, 0.5, shadeOf(BLUE, 0.3));
  }),
};

/** Shown above people, so they are easy to notice between the passers-by. */
export const moodArt: Record<Mood, Sketch> = {
  calls: sketch(11, 9, (brush) => {
    brush.polygon(
      [
        [3, 6],
        [6, 6],
        [3.4, 8.5],
      ],
      shadeOf('#fffaf2', 0.5),
    );
    brush.fill([0.5, 0.5, 10.5, 7], (x, y) => {
      const [dx, dy] = [Math.abs(x - 5.5) / 5, Math.abs(y - 3.75) / 3.25];
      return dx ** 4 + dy ** 4 < 1 ? shadeOf('#fffaf2', 0.74 - y * 0.04) : undefined;
    });
    brush.rect(5, 1.5, 1, 3, shadeOf(RED, 0.5));
    brush.rect(5, 5, 1, 1, shadeOf(RED, 0.5));
  }),
  happy: sketch(11, 9, (brush) => {
    brush.polygon(
      [
        [1.1, 4.5],
        [5.5, 3],
        [9.9, 4.5],
        [5.5, 8.5],
      ],
      (x, y, mixing) => shadeOf('#e2506a', 0.56 - (x - 5) * 0.03 - (y - 4) * 0.05 + mixing),
    );
    for (const x of [3.1, 7.9]) {
      brush.ball(x, 3.1, 2.6, 2.5, '#e2506a', { light: x < 5 ? 0.06 : 0 });
    }
    brush.limb([2.6, 3], [3.4, 2], [0.5, 0.4], '#ffe0e0', { light: 0.24 });
  }),
};
