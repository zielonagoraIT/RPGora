import { mix, paintOf, shadeOf, type Brush } from './brush';
import type { CardId, FigureId } from './finds';
import { sketch, type Sketch } from './sketch';

/*
 * Little figures, chests and sports cards drawn from shapes. Our own drawings: the figures
 * standing in the real city are works of sculptors and are not copied here.
 */

const INK = paintOf('#35243a');
const WHITE = paintOf('#fffaf2');
const BRONZE = '#c48a4c';
const RED = '#d8504d';
const BLUE = '#4a86c5';
const GOLD = '#ecb73f';
const TEAL = '#3fb6a8';
const LEAF = '#6fa64f';
const LEAF_DARK = '#437a3f';
const IRON = '#8d93a6';

/** The same small Bacchus every time. What he holds or wears comes after him. */
function drawBacchus(brush: Brush, wreath: boolean): void {
  for (const x of [4.2, 8]) {
    brush.limb([x, 12], [x, 14.2], [1.2, 1], BRONZE, { light: x < 6 ? 0 : -0.12 });
    brush.ball(x - 0.3, 14.7, 1.4, 0.75, BRONZE, { light: x < 6 ? 0.06 : -0.06 });
  }
  brush.ball(6.1, 11, 3.6, 2.9, BRONZE, { light: 0.06 });
  // A toga over one shoulder.
  brush.fill([2.4, 8, 9.8, 14], (x, y, mixing) => {
    const inBelly = ((x - 6.1) / 3.7) ** 2 + ((y - 11) / 3) ** 2 < 1;
    if (!inBelly || y < 15.6 - x * 0.72) return undefined;
    return shadeOf('#e7cc9a', 0.6 - (x - 7) * 0.07 + Math.sin(x * 2 + y) * 0.1 + mixing);
  });
  brush.limb([2.9, 9.7], [1.5, 12], [1, 0.8], BRONZE, { light: 0.06 });
  brush.limb([9, 9.8], [11.3, 11], [1, 0.8], BRONZE, { light: -0.04 });
  brush.ball(11.7, 11, 0.9, 0.85, BRONZE, { light: 0.06 });
  brush.ball(6, 6.1, 3.3, 3, BRONZE, { light: 0.1 });
  for (const x of [4.7, 7.3]) brush.rect(x - 0.2, 5.6, 0.6, 0.9, INK);
  brush.ball(6, 7, 0.6, 0.5, BRONZE, { light: 0.22 });
  brush.rect(5, 7.8, 2, 0.5, shadeOf(BRONZE, 0));
  brush.rect(4.6, 7.4, 0.5, 0.5, shadeOf(BRONZE, 0.1)).rect(7, 7.4, 0.5, 0.5, shadeOf(BRONZE, 0.1));
  if (!wreath) return;
  for (let leaf = 0; leaf < 7; leaf += 1) {
    const across = leaf / 3 - 1;
    brush.ball(
      6 + across * 3.3,
      3.5 + across * across * 1.5 - (leaf % 2) * 0.5,
      1.1,
      0.9,
      leaf % 2 ? LEAF_DARK : LEAF,
      { light: 0.06 },
    );
  }
}

const line = (
  brush: Brush,
  corners: readonly (readonly [number, number])[],
  hex: string,
  width = 0.35,
  light = 0,
): void => {
  corners.slice(1).forEach((end, index) => {
    brush.limb(corners[index] ?? end, end, [width, width], hex, { light });
  });
};

const props: Record<FigureId, (brush: Brush) => void> = {
  kite: (brush) => {
    line(
      brush,
      [
        [11.8, 10.6],
        [12.4, 8.6],
        [11.2, 7],
        [12.2, 5],
      ],
      '#f4f1ea',
    );
    for (const [x, y] of [
      [12.2, 8.6],
      [11.3, 6.9],
    ] as const) {
      brush.ball(x - 0.6, y, 0.7, 0.5, BLUE, { light: 0.1 });
      brush.ball(x + 0.6, y, 0.7, 0.5, BLUE);
    }
    brush.polygon(
      [
        [13.4, 0.5],
        [15.4, 2.6],
        [12.2, 5.4],
        [10.4, 2.4],
      ],
      (x, y, mixing) => shadeOf(x - 13 > 0 === y > 2.5 ? GOLD : RED, 0.6 + mixing),
    );
  },
  umbrella: (brush) => {
    line(
      brush,
      [
        [11.9, 2],
        [11.9, 12.6],
        [12.8, 13.2],
        [13.5, 12.4],
      ],
      IRON,
      0.45,
      0.06,
    );
    brush.fill([2.2, 0.5, 15.5, 4.6], (x, y, mixing) => {
      const across = (x - 8.8) / 6.6;
      const edge = 4.2 - Math.abs(Math.sin(across * Math.PI * 2)) * 0.6;
      if (across ** 2 + ((y - 4.4) / 4) ** 2 > 1 || y > edge + 0.4) return undefined;
      const isRed = Math.floor((Math.asin(across) / Math.PI + 0.5) * 6) % 2 === 0;
      return shadeOf(isRed ? RED : '#f4f1ea', 0.66 - across * 0.18 - y * 0.03 + mixing);
    });
  },
  nightcap: (brush) => {
    brush.limb([5.6, 2.9], [9.6, 2.4], [2.3, 1.5], BLUE, { light: 0.06 });
    brush.limb([9.6, 2.4], [11.5, 5.4], [1.4, 0.7], BLUE, { light: -0.04 });
    for (const [x, y] of [
      [5, 1.8],
      [7.4, 2.4],
      [9.6, 1.9],
      [10.6, 3.9],
    ] as const) {
      brush.rect(x, y, 0.6, 0.6, paintOf('#ffe9a0'));
    }
    brush.limb([3, 4.2], [9, 4.2], [0.9, 0.9], '#f4f1ea', { light: 0.1 });
    brush.ball(11.7, 6.4, 1.2, 1.2, '#f4f1ea', { light: 0.1 });
  },
  'ice-cream': (brush) => {
    brush.polygon(
      [
        [10.1, 7.6],
        [13.9, 7.6],
        [12, 12.2],
      ],
      (x, y, mixing) => {
        const isWaffle = (Math.floor((x + y) * 1.1) + Math.floor((x - y + 20) * 1.1)) % 2 === 0;
        return shadeOf('#e0aa5e', (isWaffle ? 0.66 : 0.42) + mixing * 0.5);
      },
    );
    brush.ball(10.9, 6.6, 1.6, 1.5, '#8a5a44', { light: 0.08 });
    brush.ball(13.1, 6.6, 1.6, 1.5, '#fff0cc', { light: 0.04 });
    brush.ball(12, 4.9, 1.7, 1.6, '#f0a0c8', { light: 0.06 });
    brush.ball(12.2, 3.2, 0.7, 0.7, RED, { light: 0.08 });
  },
  snail: (brush) => {
    brush.limb([8.8, 14.4], [14.6, 14.8], [0.9, 0.6], '#f0c08e', { light: 0.06 });
    brush.limb([9.2, 14], [8.9, 12.6], [0.8, 0.7], '#f0c08e', { light: 0.1 });
    line(
      brush,
      [
        [8.7, 12.4],
        [8.2, 11],
      ],
      '#d89a6a',
      0.3,
    );
    line(
      brush,
      [
        [9.2, 12.3],
        [9.5, 10.9],
      ],
      '#d89a6a',
      0.3,
    );
    brush.rect(8.5, 12.4, 0.5, 0.6, INK);
    brush.ball(12.3, 12.3, 2.7, 2.5, '#f08a3c', { light: 0.06 });
    brush.fill([9.6, 9.8, 15, 14.8], (x, y) => {
      const [dx, dy] = [(x - 12.4) / 2.7, (y - 12.4) / 2.5];
      const away = Math.hypot(dx, dy);
      const turn = Math.atan2(dy, dx) / (2 * Math.PI);
      const isLine = Math.abs(((away * 2.3 - turn + 5) % 1) - 0.5) < 0.17;
      return away < 0.86 && isLine ? shadeOf('#a8502a', 0.4) : undefined;
    });
  },
  'balloon-seller': (brush) => {
    for (const [x, y] of [
      [10.6, 3.4],
      [13.9, 5.2],
      [12.6, 8.2],
    ] as const) {
      line(
        brush,
        [
          [11.8, 11],
          [x, y],
        ],
        '#f4f1ea',
        0.3,
      );
    }
    for (const [x, y, hex] of [
      [13.9, 4.6, RED],
      [10.7, 2.5, TEAL],
      [12.5, 7.2, GOLD],
    ] as const) {
      brush.ball(x, y, 1.6, 1.9, hex, { light: 0.08 });
      brush.rect(x - 0.8, y - 1, 0.5, 0.6, WHITE);
    }
  },
  cactus: (brush) => {
    brush.polygon(
      [
        [9.9, 11.2],
        [14.3, 11.2],
        [13.6, 14.4],
        [10.6, 14.4],
      ],
      (x) => shadeOf('#d0764a', 0.72 - (x - 10) * 0.11),
    );
    brush.rect(9.7, 10.8, 4.8, 0.9, shadeOf('#d0764a', 0.72));
    const green = '#5fa05a';
    brush.limb([12.1, 10.4], [12.1, 6.2], [1.5, 1.4], green, { light: 0.06 });
    line(
      brush,
      [
        [11.4, 9.6],
        [9.6, 9.2],
        [9.5, 7.8],
      ],
      green,
      0.75,
      0.1,
    );
    line(
      brush,
      [
        [13, 8.8],
        [14.7, 8.4],
        [14.8, 7],
      ],
      green,
      0.7,
      -0.08,
    );
    for (const [x, y] of [
      [11.4, 6.4],
      [12.5, 7.4],
      [11.5, 8.6],
      [12.7, 9.5],
    ] as const) {
      brush.rect(x, y, 0.5, 0.5, paintOf('#e4f0c0'));
    }
    for (const [dx, dy] of [
      [-0.9, 0],
      [0.9, 0],
      [0, -0.8],
      [0, 0.6],
    ] as const) {
      brush.ball(12.1 + dx, 4.5 + dy, 0.75, 0.7, '#f090c0', { light: 0.1 });
    }
    brush.rect(11.8, 4.2, 0.6, 0.6, paintOf('#ffe07a'));
  },
  'paper-hat': (brush) => {
    brush.polygon(
      [
        [6, 0.5],
        [10, 4.6],
        [2, 4.6],
      ],
      (x) => shadeOf('#f4efe2', x < 6.2 ? 0.72 : 0.5),
    );
    brush.polygon(
      [
        [1, 4.8],
        [2.4, 3],
        [9.6, 3],
        [11, 4.8],
      ],
      (x) => shadeOf('#f4efe2', 0.74 - (x - 2) * 0.03),
    );
    // It is made of a newspaper.
    for (const [x, y, width] of [
      [3.2, 3.6, 2.2],
      [6.2, 3.6, 2.6],
      [5, 2.3, 1],
      [6.6, 2.3, 1],
    ] as const) {
      brush.rect(x, y, width, 0.5, shadeOf('#8f8a9c', 0.5));
    }
  },
};

/** What he has on the head takes the place of the wreath. */
const HEADWEAR: readonly FigureId[] = ['nightcap', 'paper-hat'];

export const figureArt = Object.fromEntries(
  Object.entries(props).map(([id, drawProp]) => [
    id,
    sketch(16, 16, (brush) => {
      drawBacchus(brush, !HEADWEAR.includes(id as FigureId));
      drawProp(brush);
    }),
  ]),
) as Record<FigureId, Sketch>;

const WOOD = '#a8693c';

function drawPlanks(brush: Brush, top: number, bottom: number, gaps: readonly number[]): void {
  brush.fill([0.5, top, 15.5, bottom], (x, y, mixing) => {
    const isGap = gaps.some((gap) => y > gap && y < gap + 0.5);
    const grainLine = Math.sin(x * 0.9 + Math.floor(y / 1.7) * 2.2) * 0.07;
    return shadeOf(WOOD, 0.56 - (x - 8) * 0.016 + grainLine - (isGap ? 0.3 : 0) + mixing);
  });
}

function drawBands(brush: Brush, top: number, bottom: number): void {
  for (const x of [1.6, 12.4]) {
    brush.fill([x, top, x + 2, bottom], (px, _, mixing) =>
      shadeOf(GOLD, 0.68 - (px - x) * 0.17 + mixing * 0.6),
    );
    for (const y of [top + 0.5, bottom - 1]) brush.rect(x + 0.7, y, 0.5, 0.5, shadeOf(GOLD, 0.05));
  }
}

function drawLock(brush: Brush, y: number): void {
  brush.ball(8, y, 1.7, 1.8, GOLD, { light: 0.1 });
  brush.rect(7.7, y - 0.6, 0.7, 1.4, INK);
}

export const chestArt: Readonly<Record<'closed' | 'open', Sketch>> = {
  closed: sketch(16, 12, (brush) => {
    brush.fill([0.5, 0.5, 15.5, 5.4], (x, y, mixing) => {
      const corner = ((x - 8) / 7.5) ** 8 + ((y - 5.4) / 4.9) ** 2;
      if (corner > 1) return undefined;
      const isGap = Math.abs(y - 2.4) < 0.25;
      return shadeOf(WOOD, 0.84 - y * 0.06 - (x - 8) * 0.012 - (isGap ? 0.25 : 0) + mixing);
    });
    drawPlanks(brush, 5.4, 11.5, [8.4]);
    drawBands(brush, 1.4, 11.5);
    brush.rect(0.5, 5.2, 15, 0.6, shadeOf(WOOD, 0));
    drawLock(brush, 6.2);
  }),
  open: sketch(16, 12, (brush) => {
    brush.fill([0.5, 0.5, 15.5, 4], (x, y, mixing) =>
      shadeOf(WOOD, 0.34 - (x - 8) * 0.01 + y * 0.03 + mixing),
    );
    drawBands(brush, 0.5, 3);
    brush.fill([0.9, 3, 15.1, 6], (x, y, mixing) =>
      shadeOf('#5a3f80', 0.02 + (y - 3) * 0.1 + Math.sin(x * 1.7) * 0.05 + mixing * 0.5),
    );
    drawPlanks(brush, 5.8, 11.5, [8.4]);
    drawBands(brush, 5.8, 11.5);
    brush.rect(0.5, 5.5, 15, 0.6, shadeOf(WOOD, 0.85));
    drawLock(brush, 7.4);
  }),
};

/** A seam or a line on a ball: only the pixels near the given curve. */
const seam = (
  brush: Brush,
  radius: number,
  away: (x: number, y: number) => number,
  hex: string,
): void => {
  brush.fill([8 - radius, 7 - radius, 8 + radius, 7 + radius], (x, y) =>
    Math.hypot(x - 8, y - 7) < radius && Math.abs(away(x - 8, y - 7)) < 0.32
      ? shadeOf(hex, 0.45)
      : undefined,
  );
};

export const cardArt: Record<CardId, Sketch> = {
  // A helmet with a visor
  speedway: sketch(16, 16, (brush) => {
    brush.ball(7.6, 7.4, 6.6, 6, RED, { light: 0.06 });
    brush.fill([1, 1, 14.5, 13.5], (x, y, mixing) => {
      const inHelmet = ((x - 7.6) / 6.6) ** 2 + ((y - 7.4) / 6) ** 2 < 1;
      const isStripe = Math.abs(y - 1.4 - (x - 7.6) ** 2 * 0.06 - 2) < 0.7;
      return inHelmet && isStripe ? shadeOf('#f4f1ea', 0.74 - x * 0.02 + mixing) : undefined;
    });
    brush.limb([8, 11.8], [13, 11.6], [1.7, 1.3], RED, { light: -0.04 });
    for (const x of [9.6, 10.8, 12]) brush.rect(x, 11.2, 0.5, 1.3, INK);
    const inVisor = (x: number, y: number, rim: number): boolean => {
      const edge = 15 - Math.abs(y - 7.6) * 0.5;
      return x > 6.2 - rim && x < edge + rim && y > 5.4 - rim && y < 9.6 + rim;
    };
    brush.fill([5, 4.5, 15.5, 10.5], (x, y, mixing) => {
      if (!inVisor(x, y, 0.5)) return undefined;
      if (!inVisor(x, y, 0)) return INK;
      const shine = Math.abs(x + y * 0.7 - 13.6) < 0.8 ? 0.4 : 0;
      return shadeOf('#4a8ac4', 0.56 - (y - 7.4) * 0.09 + shine + mixing);
    });
    brush.ball(5, 7.5, 1, 1, '#cfd4e2', { light: 0.06 });
  }),
  basketball: sketch(16, 16, (brush) => {
    brush.ball(8, 7, 6.4, 6.4, '#ee8a3c', { light: 0.05 });
    seam(brush, 6.4, (x, y) => y - x * 0.16, '#6b3322');
    seam(brush, 6.4, (x, y) => x + y * 0.16, '#6b3322');
    for (const side of [-1, 1]) {
      seam(brush, 6.4, (x, y) => Math.hypot(x - side * 7.4, y) - 4.6, '#6b3322');
    }
  }),
  // A running shoe
  marathon: sketch(16, 16, (brush) => {
    brush.polygon(
      [
        [1.4, 4.2],
        [3.2, 3.2],
        [4.6, 5],
        [6.8, 3.6],
        [8.4, 4.6],
        [11, 7.6],
        [14.4, 8.8],
        [15.2, 10.6],
        [1.4, 10.6],
      ],
      (x, y, mixing) => shadeOf(BLUE, 0.74 - (y - 4) * 0.05 - (x - 7) * 0.012 + mixing),
    );
    brush.ball(13.2, 10, 2, 1.6, '#f4f1ea', { light: 0.04, within: (_, y) => y < 10.6 });
    brush.limb([2.6, 8.6], [6.6, 8.9], [0.6, 0.55], '#f4f1ea', { light: 0.1 });
    brush.limb([6.6, 8.9], [8.6, 6.4], [0.55, 0.4], '#f4f1ea', { light: 0.1 });
    for (const [x, y] of [
      [7.6, 4.8],
      [8.8, 5.9],
      [9.8, 7],
    ] as const) {
      brush.limb([x - 0.9, y + 0.7], [x + 0.7, y - 0.4], [0.4, 0.4], '#ffe07a', { light: 0.12 });
    }
    brush.fill([1.2, 10.4, 15.4, 12.8], (x, y) => {
      if (x > 14.8 && y > 12) return undefined;
      return y < 11.7 ? shadeOf('#f4f1ea', 0.7) : shadeOf(RED, Math.floor(x * 1.4) % 2 ? 0.5 : 0.2);
    });
  }),
  // Goggles above the waves
  swimming: sketch(16, 16, (brush) => {
    line(
      brush,
      [
        [1.2, 4.3],
        [2, 4.8],
      ],
      '#5b4a68',
      0.5,
    );
    line(
      brush,
      [
        [14.8, 4.3],
        [14, 4.8],
      ],
      '#5b4a68',
      0.5,
    );
    line(
      brush,
      [
        [6.8, 5],
        [8, 4.6],
        [9.2, 5],
      ],
      GOLD,
      0.55,
    );
    for (const x of [4.3, 11.7]) {
      brush.ball(x, 5.2, 3.2, 2.5, GOLD, { light: 0.06 });
      brush.ball(x, 5.2, 2.3, 1.7, '#5fb4dc', { light: 0.06 });
      brush.limb([x - 1.2, 5.3], [x - 0.3, 4.2], [0.35, 0.35], '#f2fbff', { light: 0.3 });
    }
    brush.fill([0.5, 8.5, 15.5, 15], (x, y, mixing) => {
      const crest = 10.4 + Math.sin(x * 1.25) * 0.9;
      if (y < crest) return undefined;
      if (y < crest + 0.6) return WHITE;
      const isSecond = Math.abs(y - crest - 2.3) < 0.3 && Math.sin(x * 2.1) > -0.3;
      return isSecond ? paintOf('#bfe8f6') : shadeOf('#3f8fc8', 0.78 - (y - 10) * 0.09 + mixing);
    });
  }),
  volleyball: sketch(16, 16, (brush) => {
    brush.fill([1.6, 0.6, 14.4, 13.4], (x, y, mixing) => {
      const [dx, dy] = [(x - 8) / 6.4, (y - 7) / 6.4];
      const away = Math.hypot(dx, dy);
      if (away >= 1) return undefined;
      // Three groups of bands turn around the middle.
      const turn = Math.atan2(dy, dx) / (2 * Math.PI) + 0.5 + away * 0.2;
      const group = Math.floor(turn * 3) % 3;
      const inGroup = (turn * 3) % 1;
      const hex = ['#f4f1ea', BLUE, GOLD][group] ?? GOLD;
      const isSeam = inGroup < 0.05 / away || Math.abs(inGroup - 0.5) < 0.03 / away;
      const level = 0.6 - dx * 0.2 - dy * 0.24 + mixing;
      return isSeam ? mix(shadeOf(hex, level), INK, 0.45) : shadeOf(hex, level);
    });
  }),
  // A bat and a ball
  'table-tennis': sketch(16, 16, (brush) => {
    brush.limb([9.2, 9.8], [12.2, 13.8], [1.2, 1.3], '#c48a4c', { light: 0.04 });
    brush.ball(6.3, 6.3, 5.7, 5.7, '#c48a4c', { light: -0.1 });
    brush.ball(6.1, 6, 5.4, 5.4, RED, { light: 0.05, within: (x, y) => x + y < 17 });
    brush.limb([7, 10.9], [10.9, 7], [0.5, 0.5], '#e2b47c', { light: 0.06 });
    brush.limb([2.8, 5.4], [4.6, 2.9], [0.5, 0.35], '#f6b0a0', { light: 0.16 });
    brush.ball(13.4, 9.4, 1.8, 1.8, '#f8f2e4', { light: 0.1 });
  }),
};

/** A little landscape in a white frame with a stamp. */
export const postcardArt = sketch(18, 14, (brush) => {
  brush.rect(0.5, 0.5, 17, 13, paintOf('#fff8e6'));
  brush.fill([1.5, 1.5, 16.5, 12.5], (_, y, mixing) => shadeOf('#8fcdea', 0.4 + y * 0.04 + mixing));
  brush.disc(11.4, 4, 1.2, 1.2, paintOf('#fff0b0'));
  brush.fill([1.5, 7, 16.5, 12.5], (x, y, mixing) =>
    y > 9 + Math.sin(x * 0.55) * 0.9
      ? shadeOf('#6fae56', 0.72 - (y - 9) * 0.09 + mixing)
      : undefined,
  );
  brush.fill([4.5, 5, 9, 11], (x) => shadeOf('#ead9b0', 0.7 - (x - 4.5) * 0.06));
  brush.polygon(
    [
      [3.8, 5.4],
      [6.75, 2.4],
      [9.7, 5.4],
    ],
    (x) => shadeOf('#c2504d', 0.72 - (x - 4) * 0.06),
  );
  for (const x of [5.2, 7.4]) brush.rect(x, 6.2, 0.9, 1.2, shadeOf('#4a6a90', 0.4));
  brush.rect(6.2, 8.8, 1.1, 2.2, shadeOf('#7a5238', 0.4));
  brush.rect(13, 1, 3.5, 3.5, WHITE).rect(13.5, 1.5, 2.5, 2.5, shadeOf(RED, 0.55));
  brush.rect(14.2, 2.2, 1, 1, paintOf('#ffe9a0'));
});
