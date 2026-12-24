import type { Position } from '../core/city-map';

/** Where the hero starts and rests. This shortcut is open from the beginning. */
export const marketSquare: Position & { readonly name: string } = {
  name: 'Stary Rynek',
  x: 2,
  y: 33,
};

export const shortcutTexts = {
  open: 'Skróty',
  heading: 'Dokąd teraz?',
  hint: 'Każda znaleziona pocztówka otwiera skrót do swojego zabytku.',
  close: 'Zostaję tutaj',
} as const;
