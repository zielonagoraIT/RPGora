import type { Position } from './city-map';

/**
 * The little game on the home page: pigeons walk around the market square, and soap bubbles make
 * them fly away. Everything is counted in tiles of the picture drawn by tools/city/market.ts.
 */

/** The part of the city in the picture. */
export const marketView = { left: -45, top: 15, width: 90, height: 34 } as const;

/** Where pigeons walk, in tiles of the picture. */
export interface Yard {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface MarketPigeon extends Position {
  readonly id: number;
  /** Where it is going. */
  readonly goal: Position;
  /** Time left to peck before it goes on. */
  readonly rest: number;
  readonly leaving: boolean;
}

export interface MarketBubble extends Position {
  /** The way it flies, one tile long. */
  readonly way: Position;
  readonly flown: number;
}

export interface Market {
  readonly hero: Position;
  readonly yard: Yard;
  readonly pigeons: readonly MarketPigeon[];
  readonly bubbles: readonly MarketBubble[];
  readonly chased: number;
  /** Time until a new pigeon comes in place of one that left. */
  readonly nextPigeon: number;
}

export const FLOCK = 5;
const WALK = 1.1 / 1000;
const FLIGHT = 9 / 1000;
const BUBBLE = 11 / 1000;
const RANGE = 24;
const HIT = 0.9;
const RETURN_TIME = 6000;

/** A number from 0 up to, but not including, 1, like `Math.random`. */
type Chance = () => number;

const between = (from: number, to: number, chance: Chance): number => from + (to - from) * chance();
const somewhere = ({ left, right, top, bottom }: Yard, chance: Chance): Position => ({
  x: between(left, right, chance),
  y: between(top, bottom, chance),
});

const newPigeon = (id: number, at: Position, yard: Yard, chance: Chance): MarketPigeon => ({
  ...at,
  id,
  goal: somewhere(yard, chance),
  rest: between(0, 1500, chance),
  leaving: false,
});

export function openMarket(hero: Position, yard: Yard, chance: Chance): Market {
  const width = (yard.right - yard.left) / FLOCK;
  // One in every part of the yard, so they never all stand in one place.
  const pigeons = Array.from({ length: FLOCK }, (_, id) => {
    const left = yard.left + id * width;
    return newPigeon(id, somewhere({ ...yard, left, right: left + width }, chance), yard, chance);
  });
  return { hero, yard, pigeons, bubbles: [], chased: 0, nextPigeon: RETURN_TIME };
}

export function throwAt(market: Market, { x, y }: Position): Market {
  const { hero } = market;
  const length = Math.hypot(x - hero.x, y - hero.y);
  if (length === 0) return market;
  const way = { x: (x - hero.x) / length, y: (y - hero.y) / length };
  return { ...market, bubbles: [...market.bubbles, { ...hero, way, flown: 0 }] };
}

const distance = (a: Position, b: Position): number => Math.hypot(a.x - b.x, a.y - b.y);

/** For players without a mouse: the pigeon a button throws at. */
export function nearestPigeon({ hero, pigeons }: Market): MarketPigeon | undefined {
  return pigeons
    .filter(({ leaving }) => !leaving)
    .sort((a, b) => distance(a, hero) - distance(b, hero))[0];
}

/** The pigeon a finger pointed at, or the place itself when there is none near it. */
export function aim({ pigeons }: Market, at: Position): Position {
  return pigeons.find((pigeon) => !pigeon.leaving && distance(pigeon, at) < 1.5) ?? at;
}

export function advanceMarket(market: Market, time: number, chance: Chance): Market {
  const { yard } = market;
  const flying = market.bubbles.map(({ x, y, way, flown }) => ({
    ...{ x: x + way.x * BUBBLE * time, y: y + way.y * BUBBLE * time },
    ...{ way, flown: flown + BUBBLE * time },
  }));
  const popped = new Set<MarketBubble>();
  let { chased } = market;

  const pigeons = market.pigeons
    .map((pigeon) => {
      if (pigeon.leaving) return flyAway(pigeon, time);
      const hit = flying.find((bubble) => !popped.has(bubble) && distance(bubble, pigeon) < HIT);
      if (!hit) return walk(pigeon, yard, time, chance);
      popped.add(hit);
      chased += 1;
      return { ...pigeon, leaving: true };
    })
    .filter(({ y }) => y > yard.top - 30);

  const bubbles = flying.filter((bubble) => !popped.has(bubble) && bubble.flown < RANGE);
  const nextPigeon = pigeons.length < FLOCK ? market.nextPigeon - time : RETURN_TIME;
  if (nextPigeon > 0) return { ...market, pigeons, bubbles, chased, nextPigeon };

  const id = Math.max(-1, ...market.pigeons.map((pigeon) => pigeon.id)) + 1;
  const arriving = newPigeon(id, { ...somewhere(yard, chance), x: yard.right }, yard, chance);
  return {
    ...market,
    pigeons: [...pigeons, arriving],
    ...{ bubbles, chased, nextPigeon: RETURN_TIME },
  };
}

function flyAway(pigeon: MarketPigeon, time: number): MarketPigeon {
  return { ...pigeon, x: pigeon.x + FLIGHT * 0.6 * time, y: pigeon.y - FLIGHT * time };
}

function walk(pigeon: MarketPigeon, yard: Yard, time: number, chance: Chance): MarketPigeon {
  if (pigeon.rest > 0) return { ...pigeon, rest: pigeon.rest - time };
  const { goal } = pigeon;
  const left = distance(pigeon, goal);
  const step = WALK * time;
  if (left <= step) {
    return { ...pigeon, ...goal, goal: somewhere(yard, chance), rest: between(600, 2600, chance) };
  }
  const share = step / left;
  return {
    ...pigeon,
    x: pigeon.x + (goal.x - pigeon.x) * share,
    y: pigeon.y + (goal.y - pigeon.y) * share,
  };
}
