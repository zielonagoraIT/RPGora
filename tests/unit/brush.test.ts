import { describe, expect, it } from 'vitest';
import { Brush, DETAIL, shadeOf, type Paint } from '../../src/core/brush';

const RED: Paint = [200, 30, 30];

const alphaAt = ({ width, pixels }: Brush, x: number, y: number): number | undefined =>
  pixels[(y * width + x) * 4 + 3];

describe('the brush', () => {
  it('gives every unit a few pixels, also on a board that is not square', () => {
    const brush = new Brush(3, 2).rect(2, 1, 1, 1, RED);
    expect([brush.width, brush.height]).toEqual([3 * DETAIL, 2 * DETAIL]);
    expect(alphaAt(brush, 3 * DETAIL - 1, 2 * DETAIL - 1)).toBe(255);
    expect(alphaAt(brush, 2 * DETAIL - 1, 2 * DETAIL - 1)).toBe(0);
  });

  it('never draws a line thinner than a pixel', () => {
    const brush = new Brush(2).rect(0, 0, 0.1, 2, RED);
    expect(alphaAt(brush, 0, 0)).toBe(255);
    expect(alphaAt(brush, 1, 0)).toBe(0);
  });

  it('fills a polygon with a corner that goes in', () => {
    const arrow = new Brush(8).polygon(
      [
        [0, 0],
        [8, 0],
        [4, 4],
        [8, 8],
        [0, 8],
      ],
      RED,
    );
    expect(alphaAt(arrow, 2, 8)).toBe(255);
    expect(alphaAt(arrow, 14, 8)).toBe(0);
  });

  it('puts the outline around a shape and not on it', () => {
    const brush = new Brush(4).rect(1, 1, 2, 2, RED).outline();
    expect([
      ...brush.pixels.subarray((2 * brush.width + 2) * 4, (2 * brush.width + 3) * 4),
    ]).toEqual([...RED, 255]);
    expect(alphaAt(brush, 1, 2)).toBe(255);
    expect(alphaAt(brush, 1, 1)).toBe(0);
  });

  it('has shades from dark to light', () => {
    const sum = (level: number) => shadeOf('#4a86c5', level).reduce((a, b) => a + b, 0);
    expect(sum(-1)).toBe(sum(0));
    expect(sum(0)).toBeLessThan(sum(0.5));
    expect(sum(0.5)).toBeLessThan(sum(2));
  });
});
