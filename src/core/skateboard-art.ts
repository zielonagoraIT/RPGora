import type { Drawing } from './drawing';
import type { DrawnFacing } from './hero-art';

/* A skateboard drawn as text, one letter per pixel, like the hero. Our own drawing. */

export const skateboardColours: Readonly<Record<string, string>> = {
  o: '#2e1d1d', // outline
  r: '#e0567a', // deck
  R: '#b83f62', // deck, shaded
  y: '#f2d15c', // wheels
  f: '#dc8652', // the rider's shoes
  F: '#c57652', // the rider's shoes, shaded
};

/**
 * Laid over a standing hero raised by one pixel. The frame has no room to raise the hero by the
 * whole board, because of the helmet, so the shoes are drawn again higher, as if the knees bent.
 */
export const skateboardArt: Record<DrawnFacing, Drawing> = {
  down: [
    ...Array<string>(13).fill('................'),
    '....offooffo....',
    '...orrrrrrrro...',
    '....oyooooyo....',
  ],
  up: [
    ...Array<string>(13).fill('................'),
    '....offooffo....',
    '...oRRRRRRRRo...',
    '....oyooooyo....',
  ],
  left: [
    ...Array<string>(13).fill('................'),
    'oro..oFfffo..oro',
    '.orrrrrrrrrrrro.',
    '..oyyooooooyyo..',
  ],
};

/** The board alone and larger, for the button. */
export const skateboardPicture: Drawing = [
  'oo............oo',
  'orooooooooooooro',
  '.orrrrrrrrrrrro.',
  '..oooooooooooo..',
  '..oyyo....oyyo..',
  '..oyyo....oyyo..',
  '...oo......oo...',
];
