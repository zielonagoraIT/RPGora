import { shadeOf } from './brush';
import { sketch } from './sketch';

/** A skateboard for its button. Thicker than the one under the hero, which would be hard to see. */
export const skateboardPicture = sketch(16, 7, (brush) => {
  const deck = '#e0567a';
  for (const x of [4.6, 11.4]) {
    brush.rect(x - 0.8, 3.4, 1.6, 1.2, shadeOf('#8d93a6', 0.5));
    brush.ball(x, 5.1, 1.4, 1.4, '#f2d15c', { light: 0.06 });
    brush.rect(x - 0.3, 4.9, 0.6, 0.6, shadeOf('#8a6a2c', 0.3));
  }
  // Both ends of the deck bend up.
  brush.limb([1.5, 1.5], [3.4, 2.8], [0.8, 0.9], deck, { light: 0.1 });
  brush.limb([12.6, 2.8], [14.5, 1.5], [0.9, 0.8], deck);
  brush.limb([3.4, 2.8], [12.6, 2.8], [0.9, 0.9], deck, { light: 0.06 });
});
