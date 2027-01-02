import { describe, expect, it } from 'vitest';
import { defaultLook, lookOptions, type LookPart } from '../../src/core/hero';
import {
  drawHero,
  faceView,
  HERO_FRAME_SIZE,
  HERO_HEIGHT,
  HERO_SCALE,
  HERO_STEPS,
  swatches,
} from '../../src/core/hero-sprite';
import { skateboardColours, skateboardPicture } from '../../src/core/skateboard-art';
import { HAT_IDS } from '../../src/core/gear';
import { FACINGS } from '../../src/core/movement';
import { TILE_SIZE } from '../../src/core/viewport';

/** One text row per pixel row, with '.' for transparent and '#' for painted. */
function silhouette(pixels: Uint8ClampedArray): string[] {
  return Array.from({ length: HERO_FRAME_SIZE }, (_, y) =>
    Array.from({ length: HERO_FRAME_SIZE }, (_, x) =>
      pixels[(y * HERO_FRAME_SIZE + x) * 4 + 3] === 0 ? '.' : '#',
    ).join(''),
  );
}

function reversed(row: string): string {
  return Array.from(row).reverse().join('');
}

describe('drawHero', () => {
  it('fills one frame of RGBA pixels', () => {
    expect(drawHero(defaultLook, 'down')).toHaveLength(HERO_FRAME_SIZE ** 2 * 4);
  });

  it('draws facing right as facing left in a mirror', () => {
    const left = silhouette(drawHero(defaultLook, 'left', 1));
    const right = silhouette(drawHero(defaultLook, 'right', 1));
    expect(right).toEqual(left.map(reversed));
    expect(right).not.toEqual(left);
  });

  it.each(FACINGS)('moves the legs in every step when facing %s', (facing) => {
    const frames = HERO_STEPS.map((step) => drawHero(defaultLook, facing, step).join());
    expect(new Set(frames).size).toBe(HERO_STEPS.length);
  });

  it.each(Object.keys(lookOptions) as LookPart[])(
    'shows every choice of %s differently',
    (part) => {
      const frames = lookOptions[part].map((id) =>
        drawHero({ ...defaultLook, [part]: id }, 'down').join(),
      );
      expect(new Set(frames).size).toBe(frames.length);
    },
  );
});

describe('hats', () => {
  it.each(FACINGS)('look different from each other and from none when facing %s', (facing) => {
    const frames = [undefined, ...HAT_IDS].map((hat) =>
      drawHero(defaultLook, facing, 0, { hat }).join(),
    );
    expect(new Set(frames).size).toBe(HAT_IDS.length + 1);
  });

  it('rise with the head in every step', () => {
    const top = (step: 0 | 1): number =>
      silhouette(drawHero(defaultLook, 'down', step, { hat: 'helmet' })).findIndex((row) =>
        row.includes('#'),
      );
    expect(top(1)).toBe(top(0) - 1);
  });
});

describe('the skateboard', () => {
  it.each(FACINGS)('shows, and stops the legs, when facing %s', (facing) => {
    const frames = HERO_STEPS.map((step) =>
      drawHero(defaultLook, facing, step, { skateboard: true }).join(),
    );
    expect(new Set(frames).size).toBe(1);
    expect(frames[0]).not.toBe(drawHero(defaultLook, facing, 0, { hat: 'helmet' }).join());
  });

  it('comes with a helmet, whatever hat is on', () => {
    const ride = (hat?: (typeof HAT_IDS)[number]) =>
      drawHero(defaultLook, 'down', 0, { hat, skateboard: true }).join();
    expect(ride('paper-crown')).toBe(ride());
    expect(ride('helmet')).toBe(ride());
  });

  it('is a tidy drawing on its button', () => {
    for (const row of skateboardPicture) {
      expect(row).toHaveLength(16);
      for (const sign of row) expect(sign === '.' || sign in skateboardColours, sign).toBe(true);
    }
  });
});

describe('a frame', () => {
  const everyone = lookOptions.hairStyle.flatMap((hairStyle) =>
    FACINGS.flatMap((facing) =>
      [undefined, ...HAT_IDS].flatMap((hat) =>
        HERO_STEPS.flatMap((step) =>
          [false, true].map((skateboard) =>
            silhouette(
              drawHero({ ...defaultLook, hairStyle }, facing, step, {
                hat,
                skateboard,
                backpack: true,
              }),
            ),
          ),
        ),
      ),
    ),
  );

  it('has room for every person with the outline', () => {
    for (const rows of everyone) {
      // The feet stand on the lower edge, and no head or hat is cut off above.
      expect(rows.at(-1)).toContain('#');
      expect(rows.every((row) => row.startsWith('.') && row.endsWith('.'))).toBe(true);
      expect(rows[0]).not.toContain('#');
    }
  });

  it('knows how tall a person is', () => {
    const rows = silhouette(drawHero(defaultLook, 'down'));
    const height = HERO_FRAME_SIZE - rows.findIndex((row) => row.includes('#'));
    expect((height * HERO_SCALE) / TILE_SIZE).toBeCloseTo(HERO_HEIGHT, 1);
  });

  it('marks the hero with a backpack', () => {
    for (const facing of FACINGS) {
      const plain = drawHero(defaultLook, facing);
      expect(drawHero(defaultLook, facing, 0, { backpack: true })).not.toEqual(plain);
    }
  });

  it('puts the shadow only where nothing is drawn', () => {
    const plain = drawHero(defaultLook, 'right');
    const shaded = drawHero(defaultLook, 'right', 0, { shadow: true });
    expect(shaded).not.toEqual(plain);
    const isKept = plain.every((value, at) => {
      const alpha = plain[at - (at % 4) + 3];
      return alpha === 0 || shaded[at] === value;
    });
    expect(isKept).toBe(true);
  });
});

describe('the face view', () => {
  it.each([undefined, ...HAT_IDS])('shows the whole head with the hat %s', (hat) => {
    const { left, top, size } = faceView(hat);
    const rows = silhouette(drawHero(defaultLook, 'down', 0, { hat }));
    expect(rows.slice(0, top).join('')).not.toContain('#');
    for (const row of rows.slice(0, top + size - 4)) {
      expect(row.slice(0, left) + row.slice(left + size)).not.toContain('#');
    }
  });
});

describe('swatches', () => {
  it('gives a colour for every coloured choice', () => {
    for (const [part, colours] of Object.entries(swatches)) {
      expect(Object.keys(colours)).toEqual(lookOptions[part as keyof typeof swatches]);
      for (const colour of Object.values(colours)) expect(colour).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});
