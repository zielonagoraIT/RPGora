import type { Position } from './city-map';

/** A picture standing in the city, in units of a sixteenth of a metre. */
export interface StandingThing {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** Whether the picture covers a place, counted from its own corner. */
  readonly covers: (x: number, y: number) => boolean;
}

/** How much of a thing that hides the hero can still be seen. */
export const SEE_THROUGH = 0.45;
/** In milliseconds, for the whole change. */
const FADE_TIME = 200;
/** Places on the hero, from the middle of the feet: face, chest and legs. */
const PLACES = [-24, -16, -6].flatMap((y) => [-5, 0, 5].map((x) => ({ x, y })));
/** A lamp post in front of the hero covers a third of these, which is not enough to lose sight. */
const MOST = PLACES.length / 2;

/** Whether the hero, standing behind the thing, can hardly be seen. `feet` is where they stand. */
export function hides(thing: StandingThing, feet: Position): boolean {
  const { left, top, width, height, covers } = thing;
  // Things further back are drawn before the hero.
  if (top + height <= feet.y) return false;
  const covered = PLACES.filter((place) => {
    const [x, y] = [feet.x + place.x - left, feet.y + place.y - top];
    return x >= 0 && y >= 0 && x < width && y < height && covers(x, y);
  });
  return covered.length > MOST;
}

/** One step from how much of a thing is seen now towards how much should be. */
export function fade(now: number, isHiding: boolean, delta: number): number {
  const step = ((1 - SEE_THROUGH) * delta) / FADE_TIME;
  return isHiding ? Math.max(SEE_THROUGH, now - step) : Math.min(1, now + step);
}
