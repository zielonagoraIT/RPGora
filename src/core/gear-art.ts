import { paintOf, shadeOf, type Brush } from './brush';
import { HAT_IDS, type AmuletId, type HatId, type TrinketId } from './gear';
import { drawHat } from './hero-hats';
import { sketch, type Sketch } from './sketch';

/* Hats, trinkets and amulets for the backpack. Our own drawings. */

const INK = paintOf('#35243a');
const WHITE = paintOf('#fffaf2');
const RED = '#d8504d';
const BLUE = '#4a86c5';
const GOLD = '#ecb73f';
const IRON = '#9aa3b8';
const CORK = '#d8a070';

/** The same hats that the hero wears, seen from the front. */
export const hatIcons = Object.fromEntries(
  HAT_IDS.map((id) => [
    id,
    // Only the helmet has straps below.
    sketch(19, id === 'helmet' ? 14 : 11, (brush) => {
      drawHat(brush, id, { x: 9.5, y: 10.6 }, 'down');
    }),
  ]),
) as Record<HatId, Sketch>;

export const trinketIcons: Record<TrinketId, Sketch> = {
  compass: sketch(16, 16, (brush) => {
    brush.ball(8, 1.7, 1.2, 1.2, GOLD);
    brush.ball(8, 9, 6.4, 6.4, GOLD, { light: 0.04 });
    brush.disc(8, 9, 5.1, 5.1, shadeOf(GOLD, 0.1));
    brush.ball(8, 9, 4.8, 4.8, '#f8f2e2', { light: 0.14, mixing: 0.06 });
    for (const [x, y] of [
      [7.7, 4.8],
      [7.7, 12.6],
      [3.9, 8.7],
      [11.6, 8.7],
    ] as const) {
      brush.rect(x, y, 0.6, 0.6, INK);
    }
    brush.polygon(
      [
        [11, 6],
        [8.9, 9.8],
        [7.1, 8.2],
      ],
      shadeOf(RED, 0.55),
    );
    brush.polygon(
      [
        [5, 12],
        [8.9, 9.8],
        [7.1, 8.2],
      ],
      shadeOf(BLUE, 0.5),
    );
    brush.disc(8, 9, 0.7, 0.7, INK);
  }),
  reflector: sketch(16, 16, (brush) => {
    brush.limb([8, 4.4], [8, 2.2], [0.5, 0.5], IRON);
    brush.ball(8, 1.7, 1.2, 1.2, IRON, { light: 0.06 });
    const corners = Array.from({ length: 10 }, (_, index) => {
      const reach = index % 2 ? 2.9 : 6.2;
      const turn = (index / 10) * 2 * Math.PI - Math.PI / 2;
      return [8 + Math.cos(turn) * reach, 9.8 + Math.sin(turn) * reach] as const;
    });
    // Little mirrors under the plastic throw the light back.
    brush.polygon(corners, (x, y, mixing) => {
      const isEdge = (Math.floor(x + y * 0.58) + Math.floor(x - y * 0.58 + 20)) % 2 === 0;
      return shadeOf('#f4e04a', (isEdge ? 0.8 : 0.52) - (x - 8) * 0.03 + mixing * 0.5);
    });
    brush.limb([6.2, 9], [8, 6.2], [0.5, 0.4], '#fffbe0', { light: 0.3 });
  }),
  whistle: sketch(16, 16, (brush) => {
    const cord = [
      [10.6, 6.6],
      [9, 4.2],
      [5.6, 4],
      [3, 3],
      [3.2, 1.2],
      [5.4, 1.2],
      [6.4, 3.4],
      [10.8, 5.6],
    ] as const;
    cord.slice(1).forEach((end, index) => {
      brush.limb(cord[index] ?? end, end, [0.5, 0.5], RED);
    });
    brush.fill([1, 7.4, 9.6, 11], (_, y, mixing) =>
      shadeOf(GOLD, 0.76 - (y - 7.4) * 0.12 + mixing),
    );
    brush.ball(10.4, 10.8, 4.4, 4.3, GOLD, { light: 0.05 });
    brush.rect(4.4, 7.4, 2.2, 1.6, INK);
    brush.rect(1, 9.4, 1.2, 0.6, INK);
    brush.disc(10.4, 10.9, 2, 2, shadeOf(GOLD, 0.05));
    brush.ball(10.1, 11.6, 1.1, 1.1, '#c98d5b', { light: 0.08 });
  }),
  thermos: sketch(16, 16, (brush) => {
    brush.limb([10.6, 7.2], [14, 7.6], [0.6, 0.6], '#33476b');
    brush.limb([14, 7.6], [14, 11.2], [0.6, 0.6], '#33476b');
    brush.limb([14, 11.2], [10.6, 11.6], [0.6, 0.6], '#33476b');
    const tube = (top: number, bottom: number, half: number, hex: string): void => {
      brush.fill([7.6 - half, top, 7.6 + half, bottom], (x, _, mixing) =>
        shadeOf(hex, 0.62 - ((x - 7.6) / half) * 0.3 + mixing),
      );
    };
    tube(1, 4, 2.6, RED);
    tube(4, 5.4, 2.8, IRON);
    tube(5.4, 15, 3.5, BLUE);
    tube(11.6, 12.8, 3.5, RED);
    tube(14.4, 15.2, 3.2, IRON);
    brush.rect(5, 6.4, 0.6, 4, WHITE);
    brush.ball(7.9, 8.6, 1.4, 1.4, '#f4f1ea', { light: 0.1 });
    brush.rect(7.7, 7.6, 0.5, 1.2, INK);
  }),
};

/** Each hangs on the same string. */
const onString = (drawCharm: (brush: Brush) => void): Sketch =>
  sketch(16, 16, (brush) => {
    for (const side of [-1, 1] as const) {
      const light = side < 0 ? 0.06 : -0.1;
      brush.limb([8 + side * 5.6, 0.7], [8 + side * 3.6, 3.2], [0.45, 0.45], '#7a6a86', { light });
      brush.limb([8 + side * 3.6, 3.2], [8, 5.2], [0.45, 0.45], '#7a6a86', { light });
    }
    drawCharm(brush);
    brush.ball(8, 5.4, 0.9, 0.9, GOLD, { light: 0.1 });
  });

export const amuletIcons: Record<AmuletId, Sketch> = {
  'cat-eye': onString((brush) => {
    brush.ball(8, 10.4, 5.6, 4.5, GOLD, { light: -0.04 });
    brush.ball(8, 10.4, 4.9, 3.8, '#8fc45a', { light: 0.1 });
    brush.disc(8, 10.4, 1, 3.3, INK);
    brush.rect(5.4, 8.2, 1.1, 1.1, WHITE).rect(9.8, 11.8, 0.5, 0.5, WHITE);
  }),
  feather: onString((brush) => {
    brush.fill([4, 6, 12, 15], (x, y, mixing) => {
      const along = (y - 6) / 8.6;
      const half = 2.9 * Math.sin(Math.min(1, along) ** 0.7 * Math.PI) ** 0.7;
      const bend = 8 + Math.sin(along * 2.4) * 0.5;
      const isCut = Math.abs(y - 11 - (x - bend) * 0.5) < 0.3 && x > bend + 0.9;
      if (!(Math.abs(x - bend) < half) || isCut) return undefined;
      const barb = Math.sin((y + Math.abs(x - bend) * 0.9) * 3.4) * 0.07;
      const hex = along > 0.66 ? '#7f87a4' : '#dfe3ee';
      return shadeOf(hex, 0.62 - (x - bend) * 0.07 + barb + mixing);
    });
    brush.limb([8, 6], [8.5, 11], [0.35, 0.35], '#8a7f96');
    brush.limb([8.5, 11], [8.3, 15], [0.35, 0.35], '#8a7f96');
  }),
  amber: onString((brush) => {
    brush.ball(8, 10.6, 4.9, 4.5, '#f0a030', { light: 0.08 });
    brush.ball(9, 11.8, 3, 2.4, '#ffc860', { light: 0.1 });
    // A small insect from long ago.
    brush.disc(8.4, 10.8, 0.7, 1, INK);
    for (const side of [-1, 1]) {
      for (const dy of [-0.8, 0.1, 1]) {
        brush.limb(
          [8.4, 10.8 + dy * 0.6],
          [8.4 + side * 1.6, 10.8 + dy * 1.4],
          [0.3, 0.3],
          '#4a2c20',
        );
      }
    }
    brush.limb([4.9, 9.8], [6.4, 7.7], [0.5, 0.4], '#fff6d0', { light: 0.3 });
  }),
  cork: onString((brush) => {
    brush.fill([4.4, 6.4, 11.6, 15], (x, y, mixing) => {
      const half = 3.5 - (y - 6.4) * 0.1;
      const across = (x - 8) / half;
      const edge = Math.sqrt(Math.max(0, 1 - across ** 2));
      if (Math.abs(across) > 1 || y < 7.2 - edge * 0.7 || y > 14 + edge * 0.9) return undefined;
      return shadeOf(CORK, 0.56 - across * 0.26 + mixing);
    });
    brush.disc(8, 7.3, 3.1, 0.7, shadeOf(CORK, 0.85));
    for (const [x, y] of [
      [6, 9],
      [9.4, 8.9],
      [7.6, 10.6],
      [10, 11.6],
      [5.9, 12.1],
      [8.4, 13.2],
    ] as const) {
      brush.rect(x, y, x > 8 ? 0.5 : 0.9, 0.5, shadeOf(CORK, 0.04));
    }
  }),
  'golden-seed': onString((brush) => {
    brush.fill([4, 5.6, 12, 15.2], (x, y, mixing) => {
      const along = (y - 5.6) / 9.4;
      const half = 3.5 * Math.sin(along * Math.PI) ** 0.75 * (1.12 - along * 0.34);
      const across = (x - 8) / half;
      if (!(Math.abs(across) < 1)) return undefined;
      const isGroove = Math.abs(across - 0.14) < 0.1 && along > 0.2 && along < 0.86;
      return shadeOf(GOLD, 0.66 - across * 0.26 - (isGroove ? 0.36 : 0) + mixing);
    });
    brush.limb([6, 9.6], [6.8, 7.7], [0.5, 0.4], '#fff6d0', { light: 0.3 });
  }),
  hoop: onString((brush) => {
    brush.fill([2, 5, 14, 15.4], (x, y, mixing) => {
      const away = Math.hypot((x - 8) / 5.6, (y - 10.2) / 4.9);
      if (away >= 1 || away < 0.66) return undefined;
      return shadeOf(
        IRON,
        0.6 - (x - 8) * 0.03 - (y - 10) * 0.05 + (away < 0.74 ? -0.3 : 0) + mixing,
      );
    });
    for (const [x, y] of [
      [3.1, 10],
      [12.3, 10],
      [7.7, 14.1],
    ] as const) {
      brush.rect(x, y, 0.6, 0.6, shadeOf(IRON, 0));
    }
  }),
  'wooden-bat': onString((brush) => {
    const wood = '#b98250';
    for (const side of [-1, 1] as const) {
      brush.polygon(
        (
          [
            [1, 8.4],
            [4, 7],
            [6.9, 7.4],
            [6.6, 10.4],
            [5.2, 12],
            [4.4, 10.8],
            [2.8, 12.2],
            [2, 10.8],
          ] as const
        ).map(([x, y]) => [8 + side * x, y] as const),
        (x, y, mixing) => shadeOf(wood, 0.52 - side * 0.08 + Math.sin(y * 3 + x) * 0.06 + mixing),
      );
      brush.polygon(
        [
          [8 + side * 0.4, 8],
          [8 + side * 1.9, 5.6],
          [8 + side * 2.1, 8.4],
        ],
        shadeOf(wood, 0.5),
      );
    }
    brush.ball(8, 11.2, 1.9, 2.8, wood, { light: 0.02 });
    brush.ball(8, 8.8, 2.2, 1.9, wood, { light: 0.1 });
    for (const x of [6.9, 8.6]) brush.rect(x, 8.5, 0.6, 0.7, INK);
  }),
  padlock: onString((brush) => {
    brush.fill([4.4, 4.8, 11.6, 9.4], (x, y, mixing) => {
      const away = Math.hypot((x - 8) / 3.2, Math.min(0, y - 8.4) / 3);
      return away < 1 && away > 0.58 ? shadeOf(IRON, 0.62 - (x - 8) * 0.06 + mixing) : undefined;
    });
    brush.fill([3.2, 8.4, 12.8, 15.2], (x, y, mixing) => {
      const corner = (Math.abs(x - 8) / 4.8) ** 6 + (Math.abs(y - 11.8) / 3.4) ** 6;
      if (corner > 1) return undefined;
      const isGroove = Math.abs(y - 13.8) < 0.25;
      return shadeOf(
        GOLD,
        0.68 - (x - 8) * 0.045 - (y - 12) * 0.05 - (isGroove ? 0.25 : 0) + mixing,
      );
    });
    brush.disc(8, 11, 0.9, 0.9, INK);
    brush.rect(7.7, 11, 0.7, 1.9, INK);
  }),
  horseshoe: onString((brush) => {
    brush.fill([2.4, 5.6, 13.6, 15.4], (x, y, mixing) => {
      const [dx, dy] = [(x - 8) / 5.2, (y - 10.2) / 5];
      const away = Math.hypot(dx, Math.max(-0.1, dy));
      const isOpen = y < 10 && Math.abs(dx) < 0.55;
      if (away >= 1 || away < 0.52 || isOpen || y < 6.4) return undefined;
      return shadeOf(IRON, 0.6 - dx * 0.16 - dy * 0.14 + mixing);
    });
    for (const [x, y] of [
      [3.8, 8],
      [3.9, 10.4],
      [5.3, 12.6],
      [10.1, 12.6],
      [11.5, 10.4],
      [11.6, 8],
    ] as const) {
      brush.rect(x, y, 0.6, 0.8, INK);
    }
    brush.limb([3.9, 6.4], [8, 5.2], [0.4, 0.4], '#7a6a86');
    brush.limb([8, 5.2], [12.1, 6.4], [0.4, 0.4], '#7a6a86', { light: -0.1 });
  }),
};
