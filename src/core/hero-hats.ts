import { paintOf, shadeOf, type Brush } from './brush';
import type { HatId } from './gear';
import type { DrawnFacing, HeadPlace } from './hero-figure';

/* What the hero wears on the head, in the units of the figure. Our own drawings. */

const [RED, WHITE, GOLD] = ['#d8504d', '#f4f1ea', '#ecb73f'] as const;
const [LEAF, LEAF_DARK, GRAPE] = ['#5f9a45', '#437a3f', '#8a5ab0'] as const;

type DrawHat = (brush: Brush, head: HeadPlace, facing: DrawnFacing) => void;

/** The upper half of a ball, down to `bottom`. */
function dome(brush: Brush, { x, y }: HeadPlace, hex: string, top: number, bottom: number): void {
  const height = bottom - top;
  const within = (_: number, py: number) => py < y + bottom;
  brush.ball(x + 0.1, y + bottom, 7.4, height, hex, { light: 0.06, mixing: 0.1, within });
}

/** A flat ring seen from the side. */
function brim(brush: Brush, { x, y }: HeadPlace, hex: string, half: number, at: number): void {
  brush.ball(x, y + at, half, 1.5, hex, { light: 0.04, mixing: 0 });
  brush.fill([x - half, y + at + 0.5, x + half, y + at + 1.5], (px, py) =>
    ((px - x) / half) ** 2 + ((py - y - at) / 1.5) ** 2 < 1 ? shadeOf(hex, 0.2) : undefined,
  );
}

/** A crown with a ribbon above a brim. */
function tallHat(brush: Brush, { x, y }: HeadPlace, hex: string, ribbon: string): void {
  brush.fill([x - 4.9, y - 9.9, x + 4.9, y - 3.4], (px, py, order) => {
    const across = (px - x) / 4.9;
    const isCorner = py < y - 9.3 && Math.abs(across) > 0.8;
    if (isCorner) return undefined;
    const isRibbon = py > y - 6;
    return shadeOf(isRibbon ? ribbon : hex, 0.62 - across * 0.2 + order * 0.2);
  });
  brim(brush, { x, y }, hex, 9, -3.7);
}

const hats: Record<HatId, DrawHat> = {
  'postman-cap': (brush, head, facing) => {
    const { x, y } = head;
    dome(brush, head, '#4a86c5', -8.6, -3);
    brush.rect(x - 7.1, y - 4, 14.2, 1.2, shadeOf('#33628f', 0.45));
    if (facing === 'up') return;
    const front = facing === 'left' ? x - 5.4 : x;
    const peak = facing === 'left' ? x - 6.8 : x;
    brush.ball(peak, y - 2.6, facing === 'left' ? 3 : 5.6, 1.1, '#2c4a70', { light: 0.05 });
    brush.ball(front, y - 5.2, 1.2, 1.4, GOLD, { light: 0.1 });
  },
  'winemaker-hat': (brush, head, facing) => {
    const { x, y } = head;
    tallHat(brush, head, '#e3bd62', '#5f8a4a');
    // Woven straw.
    for (let row = 0; row < 4; row += 1) {
      for (let column = row % 2; column < 9; column += 2) {
        brush.rect(x - 4.4 + column, y - 9.1 + row, 0.5, 0.5, shadeOf('#e3bd62', 0.3));
      }
    }
    if (facing === 'up') return;
    const side = facing === 'left' ? x - 2.6 : x + 2.4;
    brush.ball(side - 1.4, y - 5.4, 1.5, 1, LEAF, { light: 0.1 });
    for (const [dx, dy] of [
      [0, -5.4],
      [1.5, -5.4],
      [0.8, -4.2],
    ] as const) {
      brush.ball(side + dx, y + dy, 0.9, 0.9, GRAPE, { light: 0.08 });
    }
  },
  'vine-wreath': (brush, { x, y }, facing) => {
    for (let leaf = 0; leaf < 13; leaf += 1) {
      const across = leaf / 6 - 1;
      // Rises at the back of the head and comes down on the forehead.
      const level = y - 3.6 - (facing === 'up' ? -1 : 1) * (across * across * 1.6 - 0.6);
      const isOuter = leaf % 2 === 0;
      brush.ball(
        x + across * 7,
        level - (isOuter ? 0.7 : 0),
        1.5,
        1.2,
        isOuter ? LEAF : LEAF_DARK,
        {
          light: 0.1 - across * 0.1,
        },
      );
    }
    const bunches = facing === 'down' ? [-5.4, 5.4] : facing === 'left' ? [-3.6, 5] : [0];
    for (const at of bunches) {
      for (const [dx, dy] of [
        [-0.8, 0],
        [0.8, 0],
        [0, 1.2],
      ] as const) {
        brush.ball(x + at + dx, y - 3.4 + dy, 1, 1, GRAPE, { light: 0.08 });
      }
    }
  },
  helmet: (brush, head, facing) => {
    const { x, y } = head;
    dome(brush, head, RED, -8, -2.2);
    const stripe = facing === 'left' ? [-4.2, 1.2] : [-1.1];
    for (const at of stripe) {
      brush.fill([x + at, y - 7.6, x + at + 2.2, y - 2.6], (px, py) => {
        const isInside = ((px - x) / 7.2) ** 2 + ((py - y + 2.2) / 5.6) ** 2 < 1;
        return isInside ? shadeOf(WHITE, 0.66) : undefined;
      });
    }
    brush.rect(x - 7.2, y - 3.2, 14.6, 1.1, shadeOf('#a83c40', 0.35));
    const strap = paintOf('#4a3b4c');
    if (facing === 'left') brush.rect(x + 0.6, y - 2, 0.5, 7, strap);
    if (facing === 'down') {
      for (const at of [-6, 5.5]) brush.rect(x + at, y - 2, 0.5, 5, strap);
    }
  },
  'merchant-hat': (brush, head) => {
    tallHat(brush, head, '#9c7552', GOLD);
  },
  'lamp-helmet': (brush, head, facing) => {
    const { x, y } = head;
    dome(brush, head, GOLD, -8.4, -3);
    brush.rect(x - 0.5, y - 8.2, 1, 4.6, shadeOf(GOLD, 0.8));
    brim(brush, head, GOLD, 7.9, -3.3);
    if (facing === 'up') return;
    const lamp = facing === 'left' ? x - 6.2 : x;
    brush.ball(lamp, y - 6, 2.3, 2.2, '#8d93a6');
    brush.disc(lamp, y - 6, 1.5, 1.4, paintOf('#fffbe0'));
  },
  'paper-crown': (brush, { x, y }, facing) => {
    brush.fill([x - 7, y - 9.8, x + 7, y - 2.8], (px, py, order) => {
      // Five points, each three units wide.
      const wave = Math.abs((((px - x + 7) / 2.8) % 1) - 0.5) * 2;
      if (py < y - 6 - (1 - wave) * 3.8) return undefined;
      const isEdge = py > y - 3.6;
      return shadeOf(GOLD, (isEdge ? 0.36 : 0.66) - ((px - x) / 7) * 0.16 + order * 0.2);
    });
    if (facing === 'up') return;
    const gems = ['#d8504d', '#4a86c5', '#d8504d'] as const;
    gems.forEach((gem, index) => {
      brush.ball(x + (index - 1) * 4, y - 5, 0.9, 0.9, gem, { light: 0.12 });
    });
  },
};

export function drawHat(brush: Brush, hat: HatId, head: HeadPlace, facing: DrawnFacing): void {
  hats[hat](brush, head, facing);
}

/** The height of the skateboard under the feet. */
export const BOARD_HEIGHT = 2.5;

/** A skateboard on the ground, seen from its end or from its side. */
export function drawBoard(brush: Brush, middle: number, ground: number, facing: DrawnFacing): void {
  const isSide = facing === 'left';
  const half = isSide ? 8.5 : 4.8;
  const deck = isSide ? '#e0567a' : facing === 'up' ? '#b83f62' : '#e0567a';
  for (const at of isSide ? [-5, 5] : [-2.6, 2.6]) {
    brush.ball(middle + at, ground - 1, 1.1, 1, '#f2d15c', { light: 0.05 });
  }
  brush.fill([middle - half, ground - 3.5, middle + half, ground - 1.5], (x, y) => {
    const along = Math.abs(x - middle) / half;
    // Both ends of the deck bend up.
    const top = ground - BOARD_HEIGHT - (isSide && along > 0.8 ? 0.9 : 0);
    if (y < top || y > top + 1) return undefined;
    return shadeOf(deck, y < top + 0.5 ? 0.7 : 0.4);
  });
}
