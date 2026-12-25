import type { Position } from './city-map';

/** Something in the city the hero can use: a resident, a board, a door. */
export interface Place extends Position {
  readonly id: string;
}

/** How many tiles away the hero can use a place. Two forgives a finger stopping a step early. */
export const REACH = 2;

const ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'] as const;
export type Arrow = (typeof ARROWS)[number];

/** In whole metres, because one tile is one metre. */
export function distance(from: Position, to: Position): number {
  return Math.round(Math.hypot(to.x - from.x, to.y - from.y));
}

export function nearest<P extends Position>(places: readonly P[], from: Position): P | undefined {
  return places.reduce<P | undefined>(
    (best, place) => (!best || distance(from, place) < distance(from, best) ? place : best),
    undefined,
  );
}

export function placeInReach<P extends Place>(places: readonly P[], from: Position): P | undefined {
  return nearest(
    places.filter(({ x, y }) => Math.max(Math.abs(x - from.x), Math.abs(y - from.y)) <= REACH),
    from,
  );
}

/** The exact direction in degrees clockwise from the east, as CSS and Phaser turn things. */
export function bearing(from: Position, to: Position): number {
  return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
}

/** The nearest of eight arrows. On the map y grows to the south. */
export function arrowTowards(from: Position, to: Position): Arrow {
  const eighths = Math.round(Math.atan2(to.y - from.y, to.x - from.x) / (Math.PI / 4));
  return ARROWS[(eighths + 8) % 8] ?? '→';
}
