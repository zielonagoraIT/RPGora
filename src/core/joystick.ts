import type { Position } from './city-map';
import { directionsTowards, type Facing } from './movement';

/** How far the knob travels from the middle, in screen pixels. */
export const STICK_REACH = 40;
/** A thumb never rests perfectly still, so a push shorter than this does not count. */
const DEAD_ZONE = 10;

export interface StickPush {
  /** Where to draw the knob, measured from the middle of the joystick. */
  readonly knob: Position;
  /** Directions to walk in, best first. */
  readonly directions: readonly Facing[];
}

/** Reads a thumb this many screen pixels away from the middle of the joystick. */
export function pushStick(dx: number, dy: number): StickPush {
  const length = Math.hypot(dx, dy);
  const scale = length > STICK_REACH ? STICK_REACH / length : 1;
  const knob = { x: dx * scale, y: dy * scale };
  // `directionsTowards` counts in tiles and ignores anything below half a tile.
  const tile = DEAD_ZONE * 2;
  return { knob, directions: directionsTowards(knob.x / tile, knob.y / tile) };
}
