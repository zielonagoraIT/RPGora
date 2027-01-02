import { paintOf, shadeOf } from './brush';
import type { FoodKind } from './food';
import { sketch, type Sketch } from './sketch';

const LEAF = '#6fa64f';
const RED_CANDY = '#dd4a52';
const WHITE = paintOf('#fffaf2');

/** Food lying in the city. Our own drawings. */
export const foodArt: Record<FoodKind, Sketch> = {
  apple: sketch(10, 10, (brush) => {
    brush.ball(3.5, 6, 2.9, 3.4, '#d8443f', { light: 0.08 });
    brush.ball(6.3, 6, 3.1, 3.4, '#d8443f', { light: 0.02 });
    brush.ball(4.9, 3, 1.3, 0.6, '#8a2a30');
    brush.limb([4.9, 3], [5.4, 1], [0.4, 0.4], '#7a5238');
    brush.ball(7.2, 1.6, 1.7, 0.9, LEAF, { light: 0.06 });
    brush.rect(2, 4.3, 0.6, 1.4, WHITE).rect(2.6, 3.8, 0.5, 0.5, WHITE);
    for (const [x, y] of [
      [6, 7.4],
      [7.3, 5.6],
      [4.6, 8],
    ] as const) {
      brush.rect(x, y, 0.5, 0.5, shadeOf('#f0a050', 0.6));
    }
  }),
  carrot: sketch(11, 10, (brush) => {
    for (const [x, y] of [
      [6.9, 0.9],
      [8.8, 1],
      [10, 2.4],
      [10, 4.2],
    ] as const) {
      brush.limb([7.6, 3.4], [x, y], [0.5, 0.55], LEAF, { light: y > 2 ? -0.06 : 0.1 });
    }
    brush.limb([6.9, 4], [1.2, 8.9], [2.2, 0.5], '#f0893a', { light: 0.04 });
    for (const [x, y] of [
      [5.3, 3.8],
      [6.6, 5.8],
      [3.7, 5.6],
      [4.4, 7.2],
      [2.4, 7.2],
    ] as const) {
      brush.limb([x, y], [x + 0.9, y + 0.6], [0.3, 0.3], '#b85a26');
    }
  }),
  grapes: sketch(10, 10, (brush) => {
    brush.limb([5, 2.6], [5.6, 0.9], [0.4, 0.4], '#7a5238');
    brush.ball(7.5, 1.9, 1.9, 1.2, LEAF, { light: 0.06 });
    brush.ball(3.4, 1.9, 1.5, 1, '#4f8a40', { light: 0.02 });
    for (const [x, y] of [
      [1.9, 3.9],
      [4.9, 3.6],
      [7.8, 4],
      [3.3, 5.6],
      [6.3, 5.7],
      [4.8, 7.1],
      [3.6, 7.9],
      [5.3, 8.1],
    ] as const) {
      brush.ball(x, y, 1.35, 1.3, '#8a5ab0', { light: 0.05 });
      brush.rect(x - 0.7, y - 0.7, 0.5, 0.5, paintOf('#e2c8f4'));
    }
  }),
  candy: sketch(12, 8, (brush) => {
    for (const side of [-1, 1] as const) {
      brush.polygon(
        [
          [6 + side * 2.6, 4],
          [6 + side * 5.4, 0.9],
          [6 + side * 4.6, 4],
          [6 + side * 5.4, 7.1],
        ],
        (_, y, mixing) => shadeOf('#e8a6dc', 0.66 - (y - 4) * 0.06 + mixing),
      );
    }
    brush.ball(6, 4, 3.3, 3.2, RED_CANDY, { light: 0.06 });
    // Stripes turn around the middle.
    brush.fill([2.7, 0.8, 9.3, 7.2], (x, y, mixing) => {
      const [dx, dy] = [(x - 6) / 3.3, (y - 4) / 3.2];
      const away = Math.hypot(dx, dy);
      if (away >= 1) return undefined;
      const turn = Math.atan2(dy, dx) / (2 * Math.PI) + 0.5 + away * 0.16;
      return Math.floor(turn * 10) % 2
        ? undefined
        : shadeOf('#fff4ee', 0.66 - dx * 0.14 - dy * 0.18 + mixing * 0.6);
    });
    brush.rect(4.3, 2, 0.8, 0.5, WHITE);
  }),
  doughnut: sketch(11, 9, (brush) => {
    brush.ball(5.5, 4.9, 4.9, 3.6, '#d99a5e');
    brush.ball(5.5, 4, 4.7, 3.2, '#ee93cc', { light: 0.06 });
    for (const [x, y] of [
      [2, 5.8],
      [4, 6.8],
      [7.4, 6.6],
      [9, 5.4],
    ] as const) {
      brush.ball(x, y, 0.8, 0.9, '#ee93cc');
    }
    brush.disc(5.5, 4, 1.6, 1, paintOf('#9a5f3c'));
    brush.disc(5.5, 4.3, 1.2, 0.6, paintOf('#5f3a36'));
    (
      [
        [2.2, 3.4, '#ffe07a'],
        [3.6, 2, '#8fd8f2'],
        [5.8, 1.7, '#fff6dc'],
        [7.8, 2.4, '#ffe07a'],
        [8.9, 3.9, '#8fd8f2'],
        [7.4, 5, '#fff6dc'],
        [4.9, 5.7, '#ffe07a'],
        [2.9, 4.9, '#a8e0a0'],
      ] as const
    ).forEach(([x, y, hex], index) => {
      brush.rect(x, y, index % 2 ? 0.5 : 0.9, index % 2 ? 0.9 : 0.5, paintOf(hex));
    });
  }),
};
