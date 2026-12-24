import { describe, expect, it } from 'vitest';
import { pushStick, STICK_REACH } from '../../src/core/joystick';

describe('pushStick', () => {
  it('ignores the small movements of a resting thumb', () => {
    expect(pushStick(6, -7).directions).toEqual([]);
  });

  it.each([
    { dx: 30, dy: 4, expected: ['right'] },
    { dx: -30, dy: 20, expected: ['left', 'down'] },
    { dx: 3, dy: -30, expected: ['up'] },
    { dx: 15, dy: 200, expected: ['down'] },
  ])('leads $expected for $dx, $dy', ({ dx, dy, expected }) => {
    expect(pushStick(dx, dy).directions).toEqual(expected);
  });

  it('keeps the knob under the thumb, but never outside the joystick', () => {
    expect(pushStick(12, -9).knob).toEqual({ x: 12, y: -9 });
    const { knob } = pushStick(300, -400);
    expect(Math.hypot(knob.x, knob.y)).toBeCloseTo(STICK_REACH);
    expect(knob.x / knob.y).toBeCloseTo(300 / -400);
  });
});
