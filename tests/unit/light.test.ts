import { describe, expect, it } from 'vitest';
import {
  DARKEST,
  LAMP_RADIUS,
  lanternRadius,
  shadeAt,
  SHADES_PER_TILE,
  shadesOf,
} from '../../src/core/light';

const lantern = { x: 5, y: 5, radius: 4 };

describe('light in a dark cellar', () => {
  it('is full beside the lantern, fades at its edge and never leaves pure black', () => {
    expect(shadeAt({ x: 5, y: 5 }, [lantern])).toBe(0);
    const edge = shadeAt({ x: 8, y: 5 }, [lantern]);
    expect(edge).toBeGreaterThan(0);
    expect(edge).toBeLessThan(DARKEST);
    expect(shadeAt({ x: 20, y: 5 }, [lantern])).toBe(DARKEST);
    expect(shadeAt({ x: 20, y: 5 }, [])).toBe(DARKEST);
    expect(DARKEST).toBeLessThan(0.9);
  });

  it('comes from the nearest source, so a lit lamp stays bright behind the hero', () => {
    const lamp = { x: 20, y: 5, radius: LAMP_RADIUS };
    expect(shadeAt({ x: 20, y: 5 }, [lantern, lamp])).toBe(0);
  });

  it('shines further on the easy level and with a lamp on the helmet', () => {
    expect(lanternRadius('easy', false)).toBeGreaterThan(lanternRadius('hard', false));
    expect(lanternRadius('hard', true)).toBeGreaterThan(lanternRadius('hard', false));
  });

  it('gives a shade for every part of every tile', () => {
    const shades = shadesOf({ width: 11, height: 11 }, [lantern]);
    const across = 11 * SHADES_PER_TILE;
    expect(shades).toHaveLength(across * across);
    // The middle of the room is where the lantern is, and the corners are the darkest.
    expect(shades[5.5 * SHADES_PER_TILE * across + 5.5 * SHADES_PER_TILE]).toBe(0);
    expect(shades[0]).toBe(Math.round(255 * DARKEST));
    expect(shades.at(-1)).toBe(shades[0]);
  });
});
