import { mix, paintOf, shadeOf, type Brush } from './brush';
import type { Shot } from './combat';
import { sketch, type Sketch } from './sketch';
import type { ToyId } from './toys';

/* Toys and what flies out of them, drawn from shapes. Our own drawings. */

const INK = paintOf('#35243a');
const WHITE = paintOf('#fffaf2');
const RED = '#d8504d';
const BLUE = '#4a86c5';
const GOLD = '#ecb73f';
const FOAM = '#f28c38';
const TEAL = '#3fb6a8';
const WOOD = '#a8764c';

type Spot = readonly [number, number];

/** A thin ring in the colours of a rainbow, with two lights on it. The city shows through. */
function drawBubble(brush: Brush, size: number): void {
  const [middle, radius] = [size / 2, size / 2 - 0.2];
  const ring = Math.min(1.9, radius * 0.3);
  const rainbow = ['#8fd8f2', '#a8ecd0', '#f4e6a0', '#f0a8d4', '#b9a4ee', '#8fd8f2'] as const;
  brush.fill([0, 0, size, size], (x, y, mixing) => {
    const [dx, dy] = [x - middle, y - middle];
    const away = Math.hypot(dx, dy);
    if (away > radius || away < radius - ring) return undefined;
    if (away > radius - 0.55) return paintOf('#3f74ac');
    const turn = (Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * 5;
    const hex = rainbow[Math.floor(turn + mixing * 4 + 0.3) % rainbow.length] ?? rainbow[0];
    return shadeOf(hex, 0.62 + mixing);
  });
  const shine = radius * 0.52;
  brush.fill([0, 0, size, size], (x, y) => {
    const [dx, dy] = [x - middle, y - middle];
    const away = Math.hypot(dx, dy);
    const turn = Math.atan2(dy, dx);
    const isShine = Math.abs(away - shine) < radius * 0.11 && turn < -1.75 && turn > -2.95;
    const isSpark = Math.hypot(dx - radius * 0.42, dy - radius * 0.42) < radius * 0.11;
    return isShine || isSpark ? WHITE : undefined;
  });
}

const bubble = sketch(
  10,
  10,
  (brush) => {
    drawBubble(brush, 10);
  },
  { outlined: false },
);

/** Nearly as tall as the hero. */
const giantBubble = sketch(
  18,
  18,
  (brush) => {
    drawBubble(brush, 18);
  },
  { outlined: false },
);

const boomerang = sketch(10, 10, (brush) => {
  brush.limb([1.9, 2.1], [6.4, 3.2], [1.3, 1.5], RED, { light: 0.06 });
  brush.limb([6.5, 3.4], [7.7, 8.2], [1.6, 1.3], RED);
  for (const [from, to] of [
    [
      [3.2, 1.2],
      [2.8, 3.5],
    ],
    [
      [6.2, 7],
      [8.7, 6.4],
    ],
  ] as const) {
    brush.limb(from, to, [0.45, 0.45], GOLD, { light: 0.12 });
  }
  brush.ball(6.7, 3.4, 0.8, 0.8, '#f4f1ea', { light: 0.1 });
});

/** A dart of soft foam with a round tip, flying left. */
const dart = sketch(9, 5, (brush) => {
  brush.limb([3.2, 2.5], [7.3, 2.5], [1.1, 1.1], FOAM, { light: 0.06 });
  brush.ball(2, 2.5, 1.5, 1.6, TEAL, { light: 0.06 });
  brush.rect(3.3, 1.5, 0.5, 2, shadeOf('#2c8a80', 0.4));
  brush.rect(7.7, 2, 0.6, 1, shadeOf(FOAM, 0.05));
});

/** Full of water, with the knot at the bottom. */
const balloon = sketch(12, 14, (brush) => {
  brush.ball(6, 5.7, 5.3, 5.2, BLUE, { light: 0.05 });
  // Water stands at the same level all the time, whatever the balloon does.
  brush.fill([1, 5.6, 11, 11], (x, y, mixing) => {
    const reach = ((x - 6) / 4.6) ** 2 + ((y - 5.7) / 4.5) ** 2;
    return reach < 1 && y > 6.6 + Math.sin(x * 1.4) * 0.35
      ? shadeOf('#3a70b4', 0.5 - (x - 6) * 0.05 + mixing)
      : undefined;
  });
  brush.limb([3, 4.6], [4.6, 2.6], [0.7, 0.5], '#d6ecff', { light: 0.25 });
  brush.rect(2.6, 6, 0.5, 0.5, WHITE);
  brush.polygon(
    [
      [6, 10.4],
      [7.9, 13.3],
      [4.1, 13.3],
    ],
    (x) => shadeOf(BLUE, 0.6 - (x - 5) * 0.14),
  );
  brush.rect(4.9, 11, 2.2, 0.6, shadeOf(BLUE, 0.1));
});

/** A flying disc seen a little from above. */
const disc = sketch(14, 8, (brush) => {
  brush.ball(7, 4.5, 6.4, 3, '#c9652a', { light: -0.05 });
  brush.ball(7, 3.7, 6.4, 3, FOAM, { light: 0.06 });
  brush.disc(7, 3.6, 4.4, 1.9, shadeOf(FOAM, 0.3));
  brush.disc(7, 3.7, 3.9, 1.6, WHITE);
  brush.ball(7, 3.8, 3.1, 1.2, TEAL, { light: 0.04 });
  brush.limb([2, 2.5], [4.2, 1.5], [0.35, 0.35], '#ffe6c4', { light: 0.3 });
});

const starAround = (x: number, y: number, size: number): Spot[] =>
  Array.from({ length: 10 }, (_, index) => {
    const reach = index % 2 ? size * 0.45 : size;
    const turn = (index / 10) * 2 * Math.PI - Math.PI / 2;
    return [x + Math.cos(turn) * reach, y + Math.sin(turn) * reach] as const;
  });

/** A yo-yo seen from the front, with a star so its turning shows. */
const yoyo = sketch(9, 9, (brush) => {
  brush.ball(4.5, 4.5, 4, 4, RED, { light: 0.04 });
  brush.disc(4.5, 4.5, 2.9, 2.9, shadeOf(RED, 0.25));
  brush.polygon(starAround(4.5, 4.6, 2.9), shadeOf(GOLD, 0.66));
  brush.rect(4.2, 4.2, 0.6, 0.6, WHITE);
});

/** A little barrel that rolls. */
const keg = sketch(11, 9, (brush) => {
  brush.fill([0.5, 0.5, 10.5, 8.5], (x, y, mixing) => {
    const half = 4 - ((x - 5.5) / 5) ** 2 * 1.1;
    const across = (y - 4.5) / half;
    if (Math.abs(across) >= 1) return undefined;
    const isHoop = (x > 1.9 && x < 3) || (x > 8 && x < 9.1);
    const level = 0.62 - across * 0.3 + mixing;
    if (isHoop) return shadeOf('#8d93a6', level + 0.06);
    const isGap = Math.abs(across * 2.5 - Math.round(across * 2.5)) < 0.13;
    return shadeOf(WOOD, level - (isGap ? 0.24 : 0));
  });
  brush.disc(5.5, 4.4, 0.8, 0.8, INK);
  brush.disc(5.5, 4.3, 0.5, 0.5, paintOf('#e6c69a'));
});

/** A big bright toy that nobody could take for anything else. */
const launcher = sketch(16, 16, (brush) => {
  brush.limb([11.3, 8.6], [12.3, 12.9], [1.7, 1.5], TEAL, { light: 0.02 });
  brush.limb([9.2, 9.6], [9.4, 11], [0.45, 0.45], '#8d93a6');
  brush.limb([9.4, 11], [11, 11.2], [0.45, 0.45], '#8d93a6');
  brush.limb([6.6, 4.1], [9.8, 4.1], [1.6, 1.6], FOAM, { light: 0.08 });
  brush.limb([5, 8.8], [12.4, 8.8], [1.7, 1.7], FOAM);
  brush.fill([3.4, 5.4, 15, 8.1], (_, y, mixing) =>
    shadeOf(GOLD, 0.78 - (y - 5.4) * 0.13 + mixing),
  );
  brush.fill([0.8, 4.5, 4, 8.7], (_, y, mixing) => shadeOf(TEAL, 0.74 - (y - 4.5) * 0.09 + mixing));
  brush.rect(0.8, 5.6, 0.7, 2, INK);
  brush.rect(4, 5.4, 0.5, 2.7, shadeOf(GOLD, 0.2));
  for (const x of [6.4, 8.4, 10.4]) brush.disc(x, 9.2, 0.65, 0.65, WHITE);
  brush.polygon(starAround(12.8, 6.8, 1.3), WHITE);
  for (const y of [10.6, 11.6, 12.6]) brush.rect(11.4, y, 1.7, 0.5, shadeOf(TEAL, 0.15));
});

/** What spam throws. */
const letter = sketch(7, 5, (brush) => {
  brush.fill([0.5, 0.5, 6.5, 4.5], (_, y) => shadeOf('#f1ece2', 0.72 - y * 0.05));
  for (const x of [0.9, 6.1]) brush.limb([x, 0.9], [3.5, 3], [0.35, 0.35], '#a89db0');
  brush.ball(3.5, 2.8, 0.9, 0.9, RED, { light: 0.1 });
});

/** Everything that flies. */
export const shotArt: Record<Shot['kind'], Sketch> = {
  bubbles: bubble,
  boomerang,
  darts: dart,
  balloon,
  disc,
  giant: giantBubble,
  yoyo,
  keg,
  letter,
};

/** A bottle of soap with its little hoop says more on a button than an empty ring. */
const soapBubbles = sketch(16, 16, (brush) => {
  brush.fill([2, 8, 8.4, 15.4], (x, y, mixing) => {
    const isCorner = (x < 2.6 || x > 7.8) && (y < 8.6 || y > 14.8);
    return isCorner ? undefined : shadeOf(TEAL, 0.64 - (x - 5) * 0.08 + mixing);
  });
  brush.rect(2, 10, 6.4, 3, shadeOf('#f4f1ea', 0.66));
  brush.ball(5.2, 11.5, 1.1, 1.1, '#8fd8f2', { light: 0.1 });
  brush.fill([3, 6.4, 7.4, 8], (x) => shadeOf(RED, 0.66 - (x - 5) * 0.1));
  for (const [x, y, size] of [
    [11, 4.6, 4],
    [12.8, 11, 2.4],
    [4.6, 3.1, 1.9],
  ] as const) {
    brush.fill([x - size, y - size, x + size, y + size], (px, py) => {
      const away = Math.hypot(px - x, py - y) / size;
      if (away >= 1) return undefined;
      if (Math.hypot(px - x + size * 0.38, py - y + size * 0.38) < size * 0.24) return WHITE;
      const tint = px - x > py - y ? paintOf('#e9c4ee') : paintOf('#a6e4ee');
      return mix(paintOf('#d8f4fc'), tint, away ** 3);
    });
  }
});

const giantHoop = sketch(16, 16, (brush) => {
  for (const [x, hex] of [
    [1.8, '#b9824f'],
    [14.2, '#b9824f'],
  ] as const) {
    brush.limb([x, 15], [x + (x < 8 ? 0.6 : -0.6), 2.4], [0.6, 0.5], hex);
  }
  brush.ball(8, 7.8, 5.2, 5.2, '#a6e4ee', { light: 0.16, mixing: 0.16 });
  brush.fill([3, 3, 13, 13], (x, y) => {
    const away = Math.hypot(x - 8, y - 7.8);
    if (away > 3.5 && away < 4.3 && x - 8 > 7.8 - y) return paintOf('#eebbe2');
    return Math.hypot(x - 6, y - 5.6) < 1 || Math.hypot(x - 10.2, y - 10.2) < 0.5
      ? WHITE
      : undefined;
  });
  brush.limb([2.4, 2.4], [8, 3.4], [0.35, 0.35], '#f4f1ea');
  brush.limb([8, 3.4], [13.6, 2.4], [0.35, 0.35], '#f4f1ea');
});

/** Pictures for the buttons that change the toy. */
export const toyIcons: Record<ToyId, Sketch> = {
  bubbles: soapBubbles,
  boomerang,
  darts: launcher,
  balloon,
  disc,
  giant: giantHoop,
  yoyo,
  keg,
};
