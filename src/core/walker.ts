import type { Position } from './city-map';
import type { PlayerPlace } from './movement';

/** Someone who moves from tile to tile, drawn gliding between the two. */
export interface Walker {
  readonly place: PlayerPlace;
  readonly previous: PlayerPlace;
  /** Milliseconds since the current step began, or nothing when standing. */
  readonly stepTime?: number;
}

export function standAt(place: PlayerPlace): Walker {
  return { place, previous: place };
}

/**
 * Moves time forward. `choose` is asked for the next place only between two steps, so nobody
 * turns back halfway between tiles.
 */
export function walk(
  walker: Walker,
  delta: number,
  stepDuration: number,
  choose: (from: PlayerPlace) => PlayerPlace,
): Walker {
  const elapsed = (walker.stepTime ?? 0) + delta;
  if (walker.stepTime !== undefined && elapsed < stepDuration) {
    return { ...walker, stepTime: elapsed };
  }
  const next = choose(walker.place);
  if (next.x === walker.place.x && next.y === walker.place.y) return standAt(next);
  // Time left over from the finished step goes to the next one, so walking keeps an even pace.
  const leftover = walker.stepTime === undefined ? 0 : (elapsed - stepDuration) % stepDuration;
  return { place: next, previous: walker.place, stepTime: leftover };
}

/** Where the walker is seen right now, usually between two tiles. */
export function seenAt({ place, previous, stepTime }: Walker, stepDuration: number): Position {
  const progress = stepTime === undefined ? 1 : Math.min(1, stepTime / stepDuration);
  return {
    x: previous.x + (place.x - previous.x) * progress,
    y: previous.y + (place.y - previous.y) * progress,
  };
}
