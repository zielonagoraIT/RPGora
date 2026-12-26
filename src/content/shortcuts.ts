import type { Position } from '../core/city-map';

/** Where the hero starts and rests. The map takes the hero here from the beginning. */
export const marketSquare: Position & { readonly name: string } = {
  name: 'Stary Rynek',
  x: 2,
  y: 33,
};
