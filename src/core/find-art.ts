import type { Drawing } from './drawing';
import { fighterColours } from './fighter-art';
import type { CardId, FigureId } from './finds';

/*
 * Little figures, chests and sports cards drawn as text, one letter per pixel. Our own drawings:
 * the figures standing in the real city are works of sculptors and are not copied here.
 */

export const findColours: Readonly<Record<string, string>> = {
  ...fighterColours,
  z: '#c98d4b', // bronze
  Z: '#96602f', // bronze, shaded
  x: '#e9bd7f', // bronze in the sun
  k: '#8a5a35', // wood
  K: '#663f24', // wood, shaded
  L: '#4c6a43', // vine leaves, shaded
};

/** The same small Bacchus every time. What he holds or wears is laid over him. */
const bacchus: Drawing = [
  '................',
  '................',
  '................',
  '...lLlLlL.......',
  '..olllllLo......',
  '..ozozzozo......',
  '..ozzzzzzo......',
  '..oZzoozZo......',
  '...oZZZZo.......',
  '..oxxxxxxo......',
  '.ozxxxxxxzoo....',
  '.ozxxxxxxzzzo...',
  '..oZxxxxZooo....',
  '..oxZxxZxo......',
  '..ozo..ozo......',
  '..ooo..ooo......',
];

const props: Record<FigureId, Drawing> = {
  kite: [
    '............oo..',
    '...........orro.',
    '..........orryyo',
    '..........oyyrro',
    '...........oyro.',
    '............oo..',
    '............w...',
    '...........w....',
    '...........bb...',
    '............w...',
    '............w...',
    '............w...',
  ],
  umbrella: [
    '.....oooooo.....',
    '...oorrwwrroo...',
    '..orrrwwwwrrro..',
    '.orrrrwwwwrrrro.',
    '.oooooooooooooo.',
    '...........oM...',
    '...........oM...',
    '...........oM...',
    '...........oM...',
    '...........oM...',
    '...........oM...',
    '...........oM...',
  ],
  nightcap: [
    '....ooooo.......',
    '...obbbbboo.....',
    '..obbwbbbbbo....',
    '..obbbbbwbobo...',
    '..owwwwwwwoBo...',
    '..ozzzzzzzowwo..',
    '..ozoozoozoowo..',
  ],
  'ice-cream': [
    '................',
    '................',
    '................',
    '................',
    '...........ooo..',
    '..........oCCCo.',
    '..........oCwCo.',
    '..........owwwo.',
    '..........oyYyo.',
    '...........oyo..',
    '...........oYo..',
  ],
  snail: [
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '...........ooo..',
    '..........oqqqo.',
    '.........oqQoQqo',
    '.........oqQQqoo',
    '........ossssso.',
  ],
  'balloon-seller': [
    '..........oooo..',
    '.........ouuuuo.',
    '.........ouwuuo.',
    '.........ouuuuo.',
    '..........ouuoo.',
    '..........oorrro',
    '...........orwro',
    '............orro',
    '............ooo.',
    '............w...',
    '............w...',
  ],
  cactus: [
    '................',
    '................',
    '................',
    '................',
    '............C...',
    '...........olo..',
    '.........o.olo.o',
    '........olololol',
    '.........olllllo',
    '..........oolo..',
    '..........oqqqo.',
    '..........oqQqo.',
  ],
  'paper-hat': [
    '.....oo.........',
    '....owwo........',
    '...owwWwo.......',
    '.oowwwWwwoo.....',
    '.owwwwWwwwo.....',
    '..oooooooo......',
  ],
};

const layOver = (base: Drawing, top: Drawing): Drawing =>
  base.map((row, y) =>
    Array.from(row, (sign, x) => {
      const over = top[y]?.[x] ?? '.';
      return over === '.' ? sign : over;
    }).join(''),
  );

export const figureArt = Object.fromEntries(
  Object.entries(props).map(([id, prop]) => [id, layOver(bacchus, prop)]),
) as Record<FigureId, Drawing>;

export const chestArt: Readonly<Record<'closed' | 'open', Drawing>> = {
  closed: [
    '..oooooooooooo..',
    '.okkkkkkkkkkkko.',
    'okkkkkkkkkkkkkko',
    'oyykkkkkkkkkkyyo',
    'oyykkkkookkkkyyo',
    'oooooooyyooooooo',
    'oKKKKKoyyoKKKKKo',
    'okkkkkkookkkkkko',
    'okkkkkkkkkkkkkko',
    'oyyKKKKKKKKKKyyo',
    'oyykkkkkkkkkkyyo',
    'oooooooooooooooo',
  ],
  open: [
    '.oooooooooooooo.',
    'oKKKKKKKKKKKKKKo',
    'oyyKKKKKKKKKKyyo',
    'oooooooooooooooo',
    'oVVVVVVVVVVVVVVo',
    'oooooooooooooooo',
    'oKKKKKoyyoKKKKKo',
    'okkkkkkookkkkkko',
    'okkkkkkkkkkkkkko',
    'oyyKKKKKKKKKKyyo',
    'oyykkkkkkkkkkyyo',
    'oooooooooooooooo',
  ],
};

export const cardArt: Record<CardId, Drawing> = {
  // A helmet with a visor
  speedway: [
    '................',
    '.....oooooo.....',
    '...oorrrrrroo...',
    '..orrrwwwrrrro..',
    '..orrwwwwwrrro..',
    '.orrrrrrrrrrrro.',
    '.orrroooooooooo.',
    '.orroBbbbbbbbbo.',
    '.orroBbcbbbbbbo.',
    '.orroBbbbbbbbo..',
    '.orrroooooooo...',
    '.oRrrrrrrrwwo...',
    '..oRRrrrrwwo....',
    '...oooooooo.....',
    '................',
    '................',
  ],
  basketball: [
    '................',
    '.....oooooo.....',
    '...ooqqoqqqoo...',
    '..oqoqqoqqoqqo..',
    '..oqqoqoqoqqqo..',
    '.oqqqoqoqoqqqqo.',
    '.oqqqoqoqoqqqqo.',
    '.oooooooooooooo.',
    '.oqqqoqoqoqqqqo.',
    '.oQqqoqoqoqqqQo.',
    '..oQqoqoqoqqQo..',
    '..oQoQqoqqoQQo..',
    '...ooQQoQQQoo...',
    '.....oooooo.....',
    '................',
    '................',
  ],
  // A running shoe
  marathon: [
    '................',
    '................',
    '................',
    '..ooo...oo......',
    '..obbooobbo.....',
    '..obbbbbbwbo....',
    '..obwbbbwbwbo...',
    '..obbwbbbwbbboo.',
    '..oBbbwbbbbbbbbo',
    '..oBBbbwwwwbbbbo',
    '..owwwwwwwwwwwwo',
    '..oyyyyyyyyyyyo.',
    '...ooooooooooo..',
    '................',
    '................',
    '................',
  ],
  // Goggles above the waves
  swimming: [
    '................',
    '................',
    '.oooooo..oooooo.',
    'oyyyyyyooyyyyyyo',
    'oycccbyyyycccbyo',
    'oyccbbyooyccbbyo',
    'oycbbByooycbbByo',
    '.oyyyyo..oyyyyo.',
    '..oooo....oooo..',
    '................',
    '.bb...bbb...bbb.',
    'bccb.bcccb.bcccb',
    'cccbbbcccbbbcccb',
    'bbbbbbbbbbbbbbbb',
    '.BB..BBBB..BBB..',
    '................',
  ],
  volleyball: [
    '................',
    '.....oooooo.....',
    '...oowwobbbyo...',
    '..owwwobbbyyyo..',
    '..owwobbbyyyyo..',
    '.owwwobbyyyyowo.',
    '.owwobbbyyyowwo.',
    '.owwobbyyyowwwo.',
    '.obbbobyyobwwwo.',
    '.obbbbooobbbwwo.',
    '..oyyyybobbbbo..',
    '..oyyyyyobbbbo..',
    '...oyyyyobbbo...',
    '.....oooooo.....',
    '................',
    '................',
  ],
  // A bat and a ball
  'table-tennis': [
    '................',
    '....ooooo.......',
    '..oorrrrroo.....',
    '.orrrrrrrrro....',
    '.orrwrrrrrro....',
    'orrwrrrrrrrRo...',
    'orrrrrrrrrrRo...',
    'orrrrrrrrrrRo...',
    '.orrrrrrrrRo....',
    '.oRrrrrrrRo.oo..',
    '..ooRRRRRooowwo.',
    '....oooookkowwo.',
    '........okkkooo.',
    '.........okkKo..',
    '..........oKKo..',
    '...........oo...',
  ],
};
