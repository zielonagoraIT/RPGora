import type { Drawing } from './drawing';

/* A skateboard for its button, drawn as text, one letter per pixel. Our own drawing. */

export const skateboardColours: Readonly<Record<string, string>> = {
  o: '#2e1d1d', // outline
  r: '#e0567a', // deck
  y: '#f2d15c', // wheels
};

export const skateboardPicture: Drawing = [
  'oo............oo',
  'orooooooooooooro',
  '.orrrrrrrrrrrro.',
  '..oooooooooooo..',
  '..oyyo....oyyo..',
  '..oyyo....oyyo..',
  '...oo......oo...',
];
