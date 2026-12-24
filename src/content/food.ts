import type { FoodEvent, FoodKind, FoodPost } from '../core/food';

/**
 * Where food lies in today's city. Sweets lie beside the usual ways, never on them, so eating one
 * is always a choice. Grapes wait near the rats.
 */
export const cityFood: readonly FoodPost[] = [
  // The market square and the way to the tower
  { kind: 'apple', x: 5, y: 39 },
  { kind: 'candy', x: 14, y: 40 },
  { kind: 'grapes', x: -12, y: 33 },
  { kind: 'grapes', x: -15, y: 38 },
  { kind: 'apple', x: 32, y: 45 },
  { kind: 'carrot', x: 55, y: 48 },
  { kind: 'grapes', x: 73, y: 57 },
  { kind: 'apple', x: 65, y: 64 },
  { kind: 'doughnut', x: 77, y: 54 },
  // West and north of the town hall
  { kind: 'carrot', x: -16, y: 20 },
  { kind: 'doughnut', x: -24, y: 26 },
  { kind: 'apple', x: -12, y: -8 },
  { kind: 'carrot', x: 18, y: -20 },
  { kind: 'candy', x: 24, y: -10 },
  { kind: 'grapes', x: -20, y: -36 },
  { kind: 'apple', x: -10, y: -34 },
  // Wine Hill
  { kind: 'grapes', x: 503, y: 124 },
  { kind: 'grapes', x: 478, y: 85 },
  { kind: 'apple', x: 541, y: 66 },
  { kind: 'carrot', x: 459, y: 48 },
  { kind: 'candy', x: 530, y: 5 },
];

const eaten: Record<FoodKind, string> = {
  apple: 'Chrup! Jabłko dodaje życia.',
  carrot: 'Chrup! Marchewka dodaje życia.',
  grapes: 'Winogrona schowane. Szczury je uwielbiają! Połóż je, gdy podejdą.',
  candy: 'Cukierek daje przypływ energii na 10 sekund, ale zabiera trochę życia.',
  doughnut: 'Pączek daje przypływ energii na 10 sekund, ale zabiera trochę życia.',
};

const refused: Record<Exclude<FoodEvent['result'], 'taken'>, string> = {
  'not-needed': 'Pasek życia jest pełny. To jedzenie poczeka.',
  'too-tired': 'Masz za mało życia na słodycze. Poszukaj owoców albo warzyw.',
  'bag-full': 'Więcej winogron się nie zmieści.',
};

export const foodMessage = ({ kind, result }: FoodEvent): string =>
  result === 'taken' ? eaten[kind] : refused[result];

export const foodTexts = {
  grapes: (count: number) => `Połóż winogrona dla szczurów, masz: ${String(count)}`,
  grapesKey: 'G',
  lured: 'Winogrona leżą. Szczury mają teraz co innego na głowie!',
  energy: 'Przypływ energii',
} as const;
