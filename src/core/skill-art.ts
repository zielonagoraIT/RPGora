import { paintOf, shadeOf } from './brush';
import { sketch, type Sketch } from './sketch';
import type { SkillId } from './skills';

/* Little signs of the skills. Our own drawings. */

const WHITE = paintOf('#fffaf2');
const WOOD = '#c98a54';

export const skillIcons: Record<SkillId, Sketch> = {
  // Two cogs that turn each other
  logic: sketch(16, 16, (brush) => {
    for (const [x, y, size, hex] of [
      [6, 9.6, 5, '#ffd24a'],
      [12, 4.3, 3.4, '#7fb6f0'],
    ] as const) {
      brush.fill([x - size, y - size, x + size, y + size], (px, py, mixing) => {
        const [dx, dy] = [(px - x) / size, (py - y) / size];
        const away = Math.hypot(dx, dy);
        const tooth = Math.cos(Math.atan2(dy, dx) * 8) > 0 ? 1 : 0.78;
        if (away > tooth || away < 0.3) return undefined;
        return shadeOf(hex, 0.64 - dx * 0.2 - dy * 0.24 - (away < 0.5 ? 0.2 : 0) + mixing);
      });
    }
  }),
  // An hourglass
  history: sketch(16, 16, (brush) => {
    brush.fill([3.4, 2.4, 12.6, 13.6], (x, y, mixing) => {
      const half = 0.7 + Math.abs(y - 8) ** 1.25 * 0.42;
      const across = (x - 8) / half;
      if (Math.abs(across) > 1) return undefined;
      const isSand =
        y < 8 ? y > 5 : y > 13.4 - (1 - Math.abs(x - 8) / 4) * 3.2 || Math.abs(x - 8) < 0.4;
      return isSand
        ? shadeOf('#f0c060', 0.62 - across * 0.16 + mixing)
        : shadeOf('#cfeaf4', 0.68 - across * 0.14);
    });
    brush.rect(5.4, 3.4, 0.5, 1.4, WHITE);
    for (const y of [1, 13.2]) {
      brush.fill([2.6, y, 13.4, y + 1.8], (x, py) =>
        shadeOf(WOOD, 0.78 - (x - 8) * 0.03 - (py - y) * 0.16),
      );
    }
  }),
  // A shield with a tick
  'net-safety': sketch(16, 16, (brush) => {
    const inShield = (x: number, y: number, rim: number): boolean => {
      const half = y < 7 ? 6.4 : 6.4 * Math.sqrt(Math.max(0, 1 - ((y - 7) / 8) ** 2));
      return Math.abs(x - 8) < half - rim && y > 1.2 + rim - Math.abs(x - 8) * 0.06;
    };
    brush.fill([1, 0.6, 15, 15.2], (x, y, mixing) => {
      if (!inShield(x, y, 0)) return undefined;
      const isRim = !inShield(x, y, 1.2);
      const level = 0.66 - (x - 8) * 0.03 - (y - 8) * 0.02 + mixing;
      return isRim ? shadeOf('#e4ecf8', level) : shadeOf('#5f9fe0', level - (x > 8 ? 0.12 : 0));
    });
    brush.limb([5, 7.8], [7.2, 10], [0.9, 0.9], '#f4f1ea', { light: 0.1 });
    brush.limb([7.2, 10], [11, 5.4], [0.9, 0.9], '#f4f1ea', { light: 0.1 });
  }),
  // A bag with the white cross on green that marks first aid. A red cross is protected by law.
  'first-aid': sketch(16, 16, (brush) => {
    brush.limb([6, 3.4], [6, 1.6], [0.6, 0.6], '#2c6b52');
    brush.limb([6, 1.6], [10, 1.6], [0.6, 0.6], '#2c6b52');
    brush.limb([10, 1.6], [10, 3.4], [0.6, 0.6], '#2c6b52');
    brush.fill([1, 3.2, 15, 14.8], (x, y, mixing) => {
      const corner = (Math.abs(x - 8) / 7) ** 8 + (Math.abs(y - 9) / 5.8) ** 8;
      return corner > 1
        ? undefined
        : shadeOf('#43a877', 0.68 - (x - 8) * 0.026 - (y - 9) * 0.03 + mixing);
    });
    brush.rect(6.8, 5.4, 2.4, 7.2, WHITE).rect(4.4, 7.8, 7.2, 2.4, WHITE);
  }),
};
