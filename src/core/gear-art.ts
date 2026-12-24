import type { Drawing } from './drawing';
import { fighterColours } from './fighter-art';
import type { HatId, TrinketId } from './gear';
import type { DrawnFacing } from './hero-art';

/* Hats and trinkets drawn as text, one letter per pixel, like the hero. Our own drawings. */

export const gearColours: Readonly<Record<string, string>> = {
  ...fighterColours,
  L: '#4c6a43', // vine leaves, shaded
};

/** Laid over the hair of a standing hero. Rows left out at the bottom are empty. */
export const hatArt: Record<HatId, Record<DrawnFacing, Drawing>> = {
  'postman-cap': {
    down: [
      '................',
      '.....oooooo.....',
      '...oobbbbbboo...',
      '..obbbbyybbbbo..',
      '..oBBBByyBBBBo..',
      '..oooooooooooo..',
    ],
    up: [
      '................',
      '.....oooooo.....',
      '...oobbbbbboo...',
      '..obbbbbbbbbbo..',
      '..oBBBBBBBBBBo..',
      '...oooooooooo...',
    ],
    left: [
      '................',
      '....oooooo......',
      '..oobbbbbboo....',
      '..oybbbbbbbbo...',
      '..oyBBBBBBBBo...',
      '.oooooooooooo...',
    ],
  },
  'vine-wreath': {
    down: [
      '................',
      '................',
      '.....l.ll.l.....',
      '...lLllLLllLl...',
      '..lLplLllLplLl..',
      '..Ll..l..l..lL..',
    ],
    up: [
      '................',
      '................',
      '.....l.ll.l.....',
      '...lLllLLllLl...',
      '..lLllLllLllLl..',
      '..L..........L..',
    ],
    left: [
      '................',
      '................',
      '....l.ll.l......',
      '...lLllLlLll....',
      '..lLplLllLplL...',
      '..L...l....l....',
    ],
  },
  helmet: {
    down: [
      '................',
      '.....oooooo.....',
      '...oorrwwrroo...',
      '..orRrrwwrrRro..',
      '..orRrrwwrrRro..',
      '..oooooooooooo..',
      '...o........o...',
      '...o........o...',
    ],
    up: [
      '................',
      '.....oooooo.....',
      '...oorrwwrroo...',
      '..orRrrwwrrRro..',
      '..orRrrwwrrRro..',
      '..oooooooooooo..',
    ],
    left: [
      '................',
      '....oooooo......',
      '..oorrrrrroo....',
      '.orrwwrrwwrro...',
      '.oRRwwRRwwRRo...',
      '..oooooooooo....',
      '.......o........',
      '......o.........',
    ],
  },
  'paper-crown': {
    down: [
      '................',
      '..y....yy....y..',
      '..yy..yyyy..yy..',
      '..yyyyyyyyyyyy..',
      '..yYrYYbYYrYYy..',
      '..yyyyyyyyyyyy..',
    ],
    up: [
      '................',
      '..y....yy....y..',
      '..yy..yyyy..yy..',
      '..yyyyyyyyyyyy..',
      '..yYYYYYYYYYYy..',
      '..yyyyyyyyyyyy..',
    ],
    left: [
      '................',
      '..y...y...y.....',
      '..yy.yyy.yyy....',
      '..yyyyyyyyyy....',
      '..yYrYYbYYrY....',
      '..yyyyyyyyyy....',
    ],
  },
};

const compass: Drawing = [
  '................',
  '......oooo......',
  '.....oyyyyo.....',
  '....oooooooo....',
  '...oyywwwwyyo...',
  '..oywwwwwwrwyo..',
  '..oywwwwwrrwyo..',
  '.oywwwwwrrwwwyo.',
  '.oywwwwrrwwwwyo.',
  '.oywwwbbwwwwwyo.',
  '.oywwbbwwwwwwyo.',
  '..oywbwwwwwwyo..',
  '..oYywwwwwwyYo..',
  '...oYYwwwwYYo...',
  '....ooYYYYoo....',
  '......oooo......',
];

const reflector: Drawing = [
  '................',
  '.......oo.......',
  '......oMMo......',
  '......oMMo......',
  '.......oo.......',
  '.......yy.......',
  '......yywy......',
  '.yyyyyywwyyyyyy.',
  '..yywwwwwwwwyy..',
  '...yywwwwwwyy...',
  '....yywwwwyy....',
  '....yywwwwyy....',
  '...yywwyywwyy...',
  '...ywyyYYyywy...',
  '..yyyY....Yyyy..',
  '..yY........Yy..',
];

export const trinketIcons: Record<TrinketId, Drawing> = { compass, reflector };

/** The front of a hat without the empty rows above and below, for the backpack. */
export const hatIcon = (hat: HatId): Drawing => hatArt[hat].down.filter((row) => /[^.]/.test(row));
