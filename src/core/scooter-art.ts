import type { Drawing } from './drawing';
import type { DrawnFacing } from './hero-art';

/* A kick scooter drawn as text, one letter per pixel, like the hero. Our own drawing. */

export const scooterColours: Readonly<Record<string, string>> = {
  o: '#2e1d1d', // outline
  k: '#3a3340', // grips and tyres
  g: '#c9c8d2', // metal
  G: '#8e8c9c', // metal, shaded
  r: '#e0567a', // deck
  y: '#f2d15c', // reflector
};

/** Laid over a standing hero, so the front of the scooter hides a part of the legs. */
export const scooterArt: Record<DrawnFacing, Drawing> = {
  down: [
    ...Array<string>(10).fill('................'),
    '..kkgggggggGkk..',
    '......ogGo......',
    '......ogGo......',
    '......oyyo......',
    '......orro......',
    '......okko......',
  ],
  up: [
    ...Array<string>(10).fill('................'),
    '..kk........kk..',
    '................',
    '................',
    '......oooo......',
    '......oyyo......',
    '......okko......',
  ],
  left: [
    ...Array<string>(9).fill('................'),
    '..kkk...........',
    '...g............',
    '...g............',
    '...gG...........',
    '..ogGo..........',
    '.okkorrrrrrokko.',
    '.okko.ooooookko.',
  ],
};
