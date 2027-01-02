import { describe, expect, it } from 'vitest';
import { defaultLook, lookOptions, type LookPart } from '../../src/core/hero';
import { bodyArt, hairArt } from '../../src/core/hero-art';
import { drawHero, HERO_FRAME_SIZE, HERO_STEPS, swatches } from '../../src/core/hero-sprite';
import { skateboardArt, skateboardColours, skateboardPicture } from '../../src/core/skateboard-art';
import { HAT_IDS } from '../../src/core/gear';
import { FACINGS } from '../../src/core/movement';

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

describe('hero art', () => {
  it('uses only known letters and rows of the right length', () => {
    const drawings = [
      ...Object.values(bodyArt).flat(),
      ...Object.values(hairArt).flatMap((style) => Object.values(style)),
    ];
    for (const drawing of drawings) {
      expect(drawing.length).toBeLessThanOrEqual(HERO_FRAME_SIZE);
      for (const row of drawing) expect(row).toMatch(/^[.osSmehHtTpPfF]{16}$/);
    }
  });
});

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

  it('is a tidy drawing', () => {
    for (const drawing of Object.values(skateboardArt)) {
      expect(drawing).toHaveLength(HERO_FRAME_SIZE);
    }
    for (const drawing of [...Object.values(skateboardArt), skateboardPicture]) {
      for (const row of drawing) {
        expect(row).toHaveLength(HERO_FRAME_SIZE);
        for (const sign of row) expect(sign === '.' || sign in skateboardColours, sign).toBe(true);
      }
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
