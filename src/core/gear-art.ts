import type { Drawing } from './drawing';
import { fighterColours } from './fighter-art';
import type { AmuletId, HatId, TrinketId } from './gear';
import type { DrawnFacing } from './hero-art';

/* Hats and trinkets drawn as text, one letter per pixel, like the hero. Our own drawings. */

export const gearColours: Readonly<Record<string, string>> = {
  ...fighterColours,
  L: '#4c6a43', // vine leaves, shaded
  a: '#f0a030', // amber
  A: '#c06a1c', // amber, shaded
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
  'lamp-helmet': {
    down: [
      '......oyyo......',
      '.....oywwyo.....',
      '...ooyywwyyoo...',
      '..oyyyyyyyyyyo..',
      '..oYYYYYYYYYYo..',
      '..oooooooooooo..',
    ],
    up: [
      '................',
      '.....oooooo.....',
      '...ooyyyyyyoo...',
      '..oyyyyyyyyyyo..',
      '..oYYYYYYYYYYo..',
      '..oooooooooooo..',
    ],
    left: [
      '................',
      '....oooooo......',
      '.ooyyyyyyyoo....',
      'owwoyyyyyyyyo...',
      'owwoYYYYYYYYo...',
      '.oooooooooooo...',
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

const whistle: Drawing = [
  '................',
  '..rr............',
  '.r..r...........',
  '.r...r..........',
  '..r...rr........',
  '...rr...r.......',
  '.....rr.oo......',
  '.......oyyo.....',
  '.ooooooyyyyoo...',
  '.oywwyyyyyyyyo..',
  '.oyyyyyyoooyyYo.',
  '.oYYYoyyoqoyyYo.',
  '..oooooyoooyyYo.',
  '......oYyyyyYo..',
  '.......oYYYYo...',
  '........oooo....',
];

const thermos: Drawing = [
  '................',
  '.....oooooo.....',
  '.....orrrro.....',
  '.....oRRRRo.....',
  '....oooooooo....',
  '....obbbbbBo....',
  '....obwbbbBooo..',
  '....obwbbbBo.o..',
  '....obwbbbBo.o..',
  '....obwbbbBo.o..',
  '....obbbbbBooo..',
  '....orrrrrRo....',
  '....obbbbbBo....',
  '....oBBBBBBo....',
  '.....oooooo.....',
  '................',
];

export const trinketIcons: Record<TrinketId, Drawing> = { compass, reflector, whistle, thermos };

/** Each hangs on the same string. */
const onString = (...charm: string[]): Drawing => [
  '..M..........M..',
  '..M..........M..',
  '...M........M...',
  '....M......M....',
  '.....MM..MM.....',
  '.......MM.......',
  ...charm,
];

export const amuletIcons: Record<AmuletId, Drawing> = {
  'cat-eye': onString(
    '......oooo......',
    '....oolllloo....',
    '...ollloollloo..',
    '..olllloolllllo.',
    '..olwllooolllLo.',
    '..oollloollllLo.',
    '...ooLLooLLLoo..',
    '.....oLLLLoo....',
    '......oooo......',
    '................',
  ),
  feather: onString(
    '......oooo......',
    '.....oWwwwo.....',
    '.....oWwwgo.....',
    '....oWwowwgo....',
    '....oWwowggo....',
    '....oWwowggo....',
    '....oWwowgGo....',
    '.....oWoggo.....',
    '......oooo......',
    '.......o........',
  ),
  amber: onString(
    '.....oooooo.....',
    '....oaaaaaao....',
    '...oawwaaaaao...',
    '...oawaaaaaaAo..',
    '...oaaaaoaaaAo..',
    '...oaaaoooaaAo..',
    '...oaaaaoaaAAo..',
    '....oaaaaAAAo...',
    '.....ooooooo....',
    '................',
  ),
  cork: onString(
    '....oooooooo....',
    '...osSsssSsSo...',
    '...oSSSSSSSSo...',
    '....osssSsso....',
    '....osSsssho....',
    '....osssshso....',
    '....oshsssSo....',
    '....osssSsso....',
    '....oSSSSSSo....',
    '.....oooooo.....',
  ),
  hoop: onString(
    '.....oooooo.....',
    '...oommmmmmoo...',
    '..ommoooooommo..',
    '..omo......omo..',
    '..omo......omo..',
    '..omo......oMo..',
    '..omo......oMo..',
    '..oMMooooooMMo..',
    '...ooMMMMMMoo...',
    '.....oooooo.....',
  ),
  'wooden-bat': onString(
    '................',
    '.oo..o..o..oo...',
    'ohhoohoohoohho..',
    'ohhhohhhhohhho..',
    'oHhhhwhhwhhhHo..',
    '.oHhhhhhhhhHo...',
    '..ooHohhoHoo....',
    '....o.oo.o......',
    '................',
    '................',
  ),
  padlock: onString(
    '.....oooooo.....',
    '....ommmmmmo....',
    '....omoooomo....',
    '...oooooooooo...',
    '...oyyyyyyyyo...',
    '...oyyyooyyyo...',
    '...oyyyooyyyo...',
    '...oyyyyyyyyo...',
    '...oaaaaaaaao...',
    '....oooooooo....',
  ),
  horseshoe: onString(
    '....ooo..ooo....',
    '...ommo..ommo...',
    '..omwo....ommo..',
    '..ommo....omMo..',
    '..omoo....oomo..',
    '..ommo....omMo..',
    '..ommmoooommMo..',
    '...ommommomMo...',
    '....oMMMMMMo....',
    '.....oooooo.....',
  ),
};

/** The front of a hat without the empty rows above and below, for the backpack. */
export const hatIcon = (hat: HatId): Drawing => hatArt[hat].down.filter((row) => /[^.]/.test(row));
