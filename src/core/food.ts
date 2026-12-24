import { exactDistance, type Position } from './city-map';

/*
 * Food lying in the city. Fruit and vegetables give life points back. Sweets give energy for a
 * moment and take life away. Grapes are kept for later, because rats cannot resist them.
 */

interface FoodRules {
  /** Life points given back, or taken when below zero. */
  readonly life?: number;
  /** How long the hero is quicker after eating it, in milliseconds. */
  readonly energy?: number;
  /** Goes to the bag instead of being eaten at once. */
  readonly forLater?: true;
}

const foods = {
  apple: { life: 40 },
  carrot: { life: 40 },
  grapes: { forLater: true },
  candy: { life: -20, energy: 10_000 },
  doughnut: { life: -20, energy: 10_000 },
} as const satisfies Record<string, FoodRules>;

export type FoodKind = keyof typeof foods;
export const FOOD_KINDS = Object.keys(foods) as FoodKind[];

const rulesOf = (kind: FoodKind): FoodRules => foods[kind];
export const isSweet = (kind: FoodKind): boolean => (rulesOf(kind).life ?? 0) < 0;

export const FULL_ENERGY = 10_000;
/** With more, the hero would never have to fight rats. */
export const GRAPES_LIMIT = 3;
export const LURE_TIME = 5000;
const TOUCH = 0.5;
const TIME_TO_RETURN = 45_000;
/** Food comes back only when the hero has gone, so standing still never feeds anyone. */
const RETURN_DISTANCE = 12;

export interface FoodPost extends Position {
  readonly kind: FoodKind;
}

export interface Food extends FoodPost {
  /** Time left before it lies here again. Zero when it does. */
  readonly backIn: number;
  /** The hero stands on it, but could not take it. Keeps the reason from being told again. */
  readonly refused: boolean;
}

export interface Lure extends Position {
  /** Time left before the grapes are eaten up. */
  readonly left: number;
}

/** Everything there is to eat: on the ground, in the bag and in the hero's legs. */
export interface Pantry {
  readonly foods: readonly Food[];
  readonly grapes: number;
  readonly lure?: Lure | undefined;
  /** Time left during which the hero is quicker. */
  readonly energy: number;
}

export type FoodResult = 'taken' | 'not-needed' | 'too-tired' | 'bag-full';

export interface FoodEvent {
  readonly type: 'food';
  readonly kind: FoodKind;
  readonly result: FoodResult;
}

export function createPantry(posts: readonly FoodPost[] = []): Pantry {
  return {
    foods: posts.map((post) => ({ ...post, backIn: 0, refused: false })),
    grapes: 0,
    energy: 0,
  };
}

/** After a lost fight the bag is still full, but the energy is gone. */
export function restPantry(pantry: Pantry): Pantry {
  return { ...pantry, lure: undefined, energy: 0 };
}

export const canLure = ({ grapes, lure }: Pantry): boolean => grapes > 0 && !lure;

/** Puts a bunch of grapes on the ground. */
export function dropGrapes(pantry: Pantry, { x, y }: Position, time = LURE_TIME): Pantry {
  if (!canLure(pantry)) return pantry;
  const lure = { x: Math.round(x), y: Math.round(y), left: time };
  return { ...pantry, grapes: pantry.grapes - 1, lure };
}

interface Eater {
  readonly life: number;
  readonly fullLife: number;
  /** How many times more life fruit and vegetables give back. */
  readonly healing: number;
}

export interface Meal {
  readonly pantry: Pantry;
  readonly life: number;
  readonly events: readonly FoodEvent[];
}

/** Lets time pass, and gives the hero what lies on this very spot. */
export function eat(pantry: Pantry, hero: Position, eater: Eater, delta: number): Meal {
  const { lure } = pantry;
  const events: FoodEvent[] = [];
  let { life } = eater;
  let { grapes } = pantry;
  let energy = Math.max(0, pantry.energy - delta);

  const foodsLeft = pantry.foods.map((food): Food => {
    const away = exactDistance(food, hero);
    if (food.backIn > 0) {
      const backIn = Math.max(0, food.backIn - delta);
      return { ...food, backIn: backIn === 0 && away < RETURN_DISTANCE ? 1 : backIn };
    }
    if (away > TOUCH) return food.refused ? { ...food, refused: false } : food;

    const result = tryFood(food.kind, { ...eater, life }, grapes);
    if (result !== 'taken') {
      if (!food.refused) events.push({ type: 'food', kind: food.kind, result });
      return { ...food, refused: true };
    }
    const rules = rulesOf(food.kind);
    if (rules.forLater) grapes += 1;
    const gives = rules.life ?? 0;
    // First aid makes good food better, but sweets take as much as from anyone.
    life = Math.min(eater.fullLife, life + (gives > 0 ? gives * eater.healing : gives));
    energy = Math.max(energy, rules.energy ?? 0);
    events.push({ type: 'food', kind: food.kind, result });
    return { ...food, backIn: TIME_TO_RETURN };
  });

  return {
    pantry: {
      foods: foodsLeft,
      grapes,
      energy,
      lure: lure && lure.left > delta ? { ...lure, left: lure.left - delta } : undefined,
    },
    life,
    events,
  };
}

function tryFood(kind: FoodKind, { life, fullLife }: Eater, grapes: number): FoodResult {
  if (rulesOf(kind).forLater) return grapes < GRAPES_LIMIT ? 'taken' : 'bag-full';
  // Sweets never end a fight: the last life points are safe.
  if (isSweet(kind)) return life + (rulesOf(kind).life ?? 0) > 0 ? 'taken' : 'too-tired';
  return life < fullLife ? 'taken' : 'not-needed';
}
