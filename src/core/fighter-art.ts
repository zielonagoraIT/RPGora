import type { OpponentKind } from './combat';
import type { Drawing } from './drawing';
import type { ToyId } from './toys';

/*
 * Opponents drawn as text, one letter per pixel, like the hero. Our own drawings.
 * Two frames each: they alternate while the opponent moves.
 */

/** What each letter means. A dot is transparent. */
export const fighterColours: Readonly<Record<string, string>> = {
  o: '#2e2836', // outline
  w: '#f4f1ea', // white
  W: '#cfcad6', // white, shaded
  g: '#8d93a6', // feathers
  G: '#6d7288', // feathers, shaded
  h: '#a5825f', // rat fur
  H: '#836246', // rat fur, shaded
  n: '#5fa58c', // shiny neck
  r: '#d8504d', // red
  R: '#a83c40', // red, shaded
  y: '#ecb73f', // gold
  Y: '#c08a2c', // gold, shaded
  v: '#6a4d8c', // cloak
  V: '#503a6c', // cloak, shaded
  s: '#ffc999', // painted skin
  S: '#dc9a72', // painted skin, shaded
  b: '#4a86c5', // blue
  m: '#9aa3b5', // metal
  M: '#6f788c', // metal, shaded
  B: '#33628f', // blue, shaded
  l: '#6c8a5c', // vine leaves
  p: '#7b5a94', // grapes
  c: '#8fd8f2', // bubble
  C: '#e8a6dc', // rainbow on the bubble
  q: '#f28c38', // foam and toy plastic
  Q: '#c9652a', // foam, shaded
  u: '#3fb6a8', // the other plastic of the toy launcher
  U: '#2c8a80', // the same, shaded
};

export type FighterFrames = readonly [Drawing, Drawing];

const pigeon: FighterFrames = [
  [
    '................',
    '................',
    '.....oooo.......',
    '....oggggo......',
    '...oGgwogGo.....',
    '..oyygoogGo.....',
    '...oognngGo.....',
    '....onnnngo.....',
    '....onnngggoo...',
    '....oggggggggoo.',
    '....ogggGGGGgGGo',
    '....oggGGGGGGGo.',
    '.....oggGGGGoo..',
    '......ooooooo...',
    '.......r..r.....',
    '......rr.rr.....',
  ],
  [
    '................',
    '.....oooo.......',
    '....oggggo..oo..',
    '...oGgwogGooGGo.',
    '..oyygoogGGGGGo.',
    '...oognnGGGGGo..',
    '....onnGGGGGGo..',
    '....onnnGGGGgo..',
    '....oggggGGgggo.',
    '....ogggggggGGGo',
    '....oggggggGGGo.',
    '.....oggggGGoo..',
    '......ooooooo...',
    '......r....r....',
    '.....rr...rr....',
    '................',
  ],
];

/** Twice as big as the others, with the cap he has taken from the baker. */
const pigeonChief: FighterFrames = [
  [
    '........................',
    '........................',
    '......oooooo............',
    '.....owwwwwwo...........',
    '....owwWwwWwwo..........',
    '....owwWwwWwwo..........',
    '.....oWWWWWWo...........',
    '.....oggggggo...........',
    '....oggggggggo..........',
    '....oGgowwoggGo.........',
    '..ooyGgowoogggGo........',
    '.oyyyyggggggggGo........',
    '..ooYyngggggngGo........',
    '....oonnnnnnnnGo........',
    '.....onnnnnnnngo........',
    '.....ognnnnnngggooo.....',
    '....ogggnnggggggggGoo...',
    '....ogggggggGGGGGGgGGoo.',
    '....oggggggGGGGGGGGGgGGo',
    '....oggggggGGGoGGGGGGGGo',
    '....ogggggggGGGGoGGGGoo.',
    '.....oggggggggGGGGGoo...',
    '......ogggggggGGGGo.....',
    '.......oooggggggoo......',
    '..........oooooo........',
    '..........rr..rr........',
    '..........rr..rr........',
    '........rrrr.rrrr.......',
  ],
  [
    '........................',
    '......oooooo............',
    '.....owwwwwwo...........',
    '....owwWwwWwwo..........',
    '....owwWwwWwwo.....ooo..',
    '.....oWWWWWWo....ooGGGo.',
    '.....oggggggo..ooGGGGGo.',
    '....oggggggggooGGGGGGo..',
    '....oGgowwoggGGGGGGGGo..',
    '..ooyGgowoogGGGGGoGGo...',
    '.oyyyyggggggGGGGGGGGo...',
    '..ooYyngggGGGGGGoGGo....',
    '....oonnnnGGGGGGGGGo....',
    '.....onnnnnGGGGGGGo.....',
    '.....ognnnnngGGGGgooo...',
    '....ogggnnggggGGgggGGoo.',
    '....oggggggggggggggGGGGo',
    '....ogggggggggggggGGGGGo',
    '....ogggggggggggggGGGoo.',
    '....ogggggggggggggGoo...',
    '.....oggggggggGGGGo.....',
    '......ogggggggGGGo......',
    '.......oooggggooo.......',
    '..........oooo..........',
    '.........rr...rr........',
    '........rr.....rr.......',
    '.......rrrr...rrrr......',
    '........................',
  ],
];

const spam: FighterFrames = [
  [
    '................',
    '............ooo.',
    '...........orrro',
    '.oooooooooorwrro',
    '.owWwwwwwwworwro',
    '.owwWwwwwwworrro',
    '.owwwWwwwwWwooo.',
    '.owooWWWWWoowo..',
    '.owwooWWWoowwo..',
    '.owwwoowoowwwo..',
    '.owwwwwwwwwwwo..',
    '.owwworrrowwwo..',
    '.oWWWWooooWWWo..',
    '.oooooooooooo...',
    '...oo....oo.....',
    '..ooo...ooo.....',
  ],
  [
    '............ooo.',
    '...........orrro',
    '.oooooooooorwrro',
    '.owWwwwwwwworwro',
    '.owwWwwwwwworrro',
    '.owwwWwwwwWwooo.',
    '.owooWWWWWoowo..',
    '.owwooWWWoowwo..',
    '.owwwoowoowwwo..',
    '.owwwwwwwwwwwo..',
    '.owwworrrowwwo..',
    '.oWWWWooooWWWo..',
    '.oooooooooooo...',
    '....oo...oo.....',
    '...ooo..ooo.....',
    '................',
  ],
];

const bat: FighterFrames = [
  [
    '................',
    '................',
    '.oo..........oo.',
    'oVvo..o..o..ovVo',
    'oVvvooVooVoovvVo',
    'oVvvvoVVVVovvvVo',
    'oVvvvVwVVwVvvvVo',
    '.oVvvVVVVVVvvVo.',
    '.oVVvVVwwVVvVVo.',
    '..ooVoVVVVoVoo..',
    '....o.oVVo.o....',
    '.......oo.......',
    '................',
    '................',
    '................',
    '................',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '......o..o......',
    '.....oVooVo.....',
    '..oooVVVVVVooo..',
    '.oVvvVwVVwVvvVo.',
    'oVvvvVVVVVVvvvVo',
    'oVvvoVVwwVVovvVo',
    'oVvo.oVVVVo.ovVo',
    '.oo...oVVo...oo.',
    '.......oo.......',
    '................',
    '................',
    '................',
  ],
];

const rat: FighterFrames = [
  [
    '................',
    '................',
    '................',
    '................',
    '................',
    '....oo..........',
    '...osSo.ooooo...',
    '...oshoohhhhho..',
    '..ohhhhhhhhhHHo.',
    '.ohwohhhhhhhhHo.',
    'rhhhhhhhhhhhHHos',
    '.owhHhhhhHHHHoSs',
    '..ooooHHHoooooS.',
    '....osooosoooS..',
    '....os...os.SS..',
    '................',
  ],
  [
    '................',
    '................',
    '................',
    '................',
    '....oo..........',
    '...osSo..oooo...',
    '...oshooohhhHo..',
    '..ohhhhhhhhhHHo.',
    '.ohwohhhhhhhhHo.',
    'rhhhhhhhhhhhHHo.',
    '.owhHhhhhHHHHoS.',
    '..ooooHHHoooooSs',
    '...osoo..oosoo.s',
    '..os........os..',
    '................',
    '................',
  ],
];

/** Round, blushing and a little startled: nobody should have a bad dream about it. */
const ghost: FighterFrames = [
  [
    '................',
    '.....oooooo.....',
    '...oowwwwwwoo...',
    '..owwwwwwwwwwo..',
    '..owwwwwwwwwwo..',
    '.owoowwwoowwwwo.',
    '.owoowwwoowwwwo.',
    '.owwwwwwwwwwwwo.',
    '.oCwwoowwCwwwwo.',
    '.owwwoowwwwwwwoo',
    'oowwwwwwwwwwwwwo',
    'owwwwwwwwwwwwWo.',
    '.oowwwwwwwwwWWo.',
    '..owwWwwwWwwWo..',
    '...owoowwoowo...',
    '....o..oo..o....',
  ],
  [
    '................',
    '................',
    '.....oooooo.....',
    '...oowwwwwwoo...',
    '..owwwwwwwwwwo..',
    '..owwwwwwwwwwo..',
    '.owoowwwoowwwwo.',
    '.owoowwwoowwwwo.',
    'oowwwwwwwwwwwwoo',
    'owCwwoowwCwwwwwo',
    '.owwwoowwwwwwwo.',
    '.owwwwwwwwwwwWo.',
    '.owwwwwwwwwwWWo.',
    '..owWwwwWwwwWo..',
    '...oowwoowwoo...',
    '.....oo..oo.....',
  ],
];

/** Twice as big as any other rat, first in a royal robe and then only in a paper crown. */
const ratKing: readonly FighterFrames[] = [
  [
    [
      '....................',
      '....y..y..y.........',
      '....yyyyyyy.........',
      '....yYrYbYy.........',
      '...oooooooooo.......',
      '..osohhhhhhoso......',
      '..osohhhhhhoso......',
      '..oohwohhwohoo......',
      '...ohoohhoohho......',
      '..rrhhhhhhhhHo......',
      '..rrhhhhhhhHHo......',
      '...ohowwohhHo.......',
      '....ooooooooo.......',
      '...ovvwwwwvvoo......',
      '..ovvvvWWvvvvvo..oo.',
      '.ovvhhvvvvhhvvvooSSo',
      '.ovvshvvvvshvvVoSoo.',
      '.ovvvvvyyvvvvvVSo...',
      '.ovVvvvvvvvvVvVo....',
      '.owwwwwwwwwwwwwo....',
      '.oWWWWWWWWWWWWWo....',
      '..oooooooooooooo....',
    ],
    [
      '....................',
      '....................',
      '....y..y..y.........',
      '....yyyyyyy.........',
      '....yYrYbYy.........',
      '...oooooooooo.......',
      '..osohhhhhhoso......',
      '..osohhhhhhoso......',
      '..oohwohhwohoo......',
      '...ohoohhoohho......',
      '..rrhhhhhhhhHo......',
      '..rrhhhhhhhHHo......',
      '...ohowwohhHo.......',
      '....ooooooooo.......',
      '...ovvwwwwvvoo......',
      '..ovvvvWWvvvvvo..oo.',
      '.ovvhhvvvvhhvvvooSSo',
      '.ovvshvvvvshvvVoSoo.',
      '.ovVvvvvvvvvVvVo....',
      '.owwwwwwwwwwwwwo....',
      '.oWWWWWWWWWWWWWo....',
      '..oooooooooooooo....',
    ],
  ],
  [
    [
      '....................',
      '....y..y..y.........',
      '....yyyyyyy.........',
      '....yYrYbYy.........',
      '...oooooooooo.......',
      '..osohhhhhhoso......',
      '..osohhhhhhoso......',
      '..oohwohhwohoo......',
      '...ohoohhoohho......',
      '..rrhhhhhhhhHo......',
      '..rrhhhhhhhHHo......',
      '...ohowwohhHo.......',
      '....ooooooooo.......',
      '...ohhhhhhhhoo......',
      '..ohhhsssshhhHo..oo.',
      '.ohhhssssssshhHooSSo',
      '.oshhssssssshsHoSoo.',
      '.oohhsssssssshHSo...',
      '..ohhhssssshhHHo....',
      '..ohhhhhhhhhHHHo....',
      '.osssoohhhoosssso...',
      '..oooooooooooooo....',
    ],
    [
      '....................',
      '....................',
      '....y..y..y.........',
      '....yyyyyyy.........',
      '....yYrYbYy.........',
      '...oooooooooo.......',
      '..osohhhhhhoso......',
      '..osohhhhhhoso......',
      '..oohwohhwohoo......',
      '...ohoohhoohho......',
      '..rrhhhhhhhhHo......',
      '..rrhhhhhhhHHo......',
      '...ohowwohhHo.......',
      '....ooooooooo.......',
      '...ohhhhhhhhoo......',
      '..ohhhsssshhhHo..oo.',
      '.ohhhssssssshhHooSSo',
      '.oshhssssssshsHoSoo.',
      '..ohhhssssshhHHo....',
      '..ohhhhhhhhhHHHo....',
      '.osssoohhhoosssso...',
      '..oooooooooooooo....',
    ],
  ],
];

/** Below the mask Podszywacz is always the same purple cloak. */
const cloak: Drawing = [
  '....ovvVVvvo....',
  '...ovvvVVvvvo...',
  '..ovvvvVVvvvvo..',
  '..ovVvvVVvvVvo..',
  '.ovvVvvVVvvVvvo.',
  '.ovvVvvVVvvVvvo.',
  '.ovVVvvVVvvVVvo.',
  '.ovVvvvVVvvvVvo.',
  '.oVVvvvVVvvvVVo.',
  '..oooooooooooo..',
];

const LIFTED: Drawing = ['................'];

const masked = (mask: Drawing): FighterFrames => [
  [...LIFTED, ...mask, ...cloak],
  [...mask, ...cloak, ...LIFTED],
];

/** A clerk with a peaked cap and a moustache, like the message "from the town hall". */
const clerk = masked([
  '................',
  '.....oooooo.....',
  '....obbbbbbo....',
  '...obbbyybbbo...',
  '...oooooooooo...',
  '...osssssssso...',
  '...osoosoosso...',
  '...oswoswosso...',
  '...ossssSssso...',
  '...osoooooSso...',
  '....osssssso....',
  '.....oooooo.....',
]);

/** The masks in the order in which they come off. */
const masks: readonly FighterFrames[] = [
  clerk,
  // The tower guard in a helmet with a red plume.
  masked([
    '......rrr.......',
    '.....rrRRr......',
    '.....orroRr.....',
    '....ommmmoR.....',
    '...ommmmmmo.....',
    '...ommmmmmMo....',
    '...oooooooMo....',
    '...oyooyooMo....',
    '...ommmmmmMo....',
    '...omomomoMo....',
    '....ommmmMo.....',
    '.....ooooo......',
  ]),
  // A false Bacchus with vine leaves and grapes.
  masked([
    '................',
    '....olllllo.....',
    '..oplllllllpo...',
    '..oppolllollpo..',
    '..opossssssppo..',
    '...osssssssso...',
    '...osoossoosso..',
    '...osoossoosso..',
    '...orrsSSsrrso..',
    '...ossooooosso..',
    '....osswwsso....',
    '.....oooooo.....',
  ]),
];

/** Who was under the masks all along: a small shy chameleon. */
export const chameleon: Drawing = [
  '................',
  '................',
  '................',
  '......oooo......',
  '....oonnnnoo....',
  '...onnnnnnnno...',
  '..onoooonnnnno..',
  '..onowwonnnnno..',
  '..onowoonnnnnno.',
  '..onoooonnlnlno.',
  '...onnnnnnlnlnno',
  '...orrnnlnlnooln',
  '....ooonnnno.oln',
  '.....onoono..onn',
  '....onnoonno..oo',
  '....ooo..ooo....',
];

/** What spam becomes when it gives up. */
export const paperPlane: Drawing = [
  '................',
  '.ooo............',
  '.owwooo.........',
  '..owwwwooo......',
  '..owwwwwwwooo...',
  '...oWwwwwwwwwoo.',
  '...oWWWwwwwwwwo.',
  '....oWWWWwwwoo..',
  '....oWWooWWWo...',
  '.....oWWo.oWo...',
  '.....oWo...o....',
  '......oo........',
  '......o.........',
  '................',
  '................',
  '................',
];

export const bubble: Drawing = [
  '...bbbb...',
  '..bcwccb..',
  '.bcww..cb.',
  'bcww....cb',
  'bcw.....Cb',
  'bc......Cb',
  'bc.....CCb',
  '.bc...CCb.',
  '..bcCCCb..',
  '...bbbb...',
];

export const boomerang: Drawing = [
  '.oooo.....',
  'orrrroo...',
  'orwrrrro..',
  '.ooorrrro.',
  '....oyrrro',
  '.....orrro',
  '.....orrro',
  '.....owrro',
  '.....orrro',
  '......ooo.',
];

/** A dart of soft foam with a round tip, flying left. */
export const dart: Drawing = ['.ooo.....', 'ouuuoooo.', 'ouuuqqqqo', 'oUUuQQQQo', '.ooooooo.'];

/** Nearly as tall as the hero. */
export const giantBubble: Drawing = [
  '.......bbbb.......',
  '....bbbccccbbb....',
  '...bbccc..cccbb...',
  '..bbcw.......cbb..',
  '.bbcwww.......cbb.',
  '.bcwwww........Cb.',
  '.bc.ww.........Cb.',
  'bcc............CCb',
  'bc..............Cb',
  'bc..............Cb',
  'bcc............CCb',
  '.bc............Cb.',
  '.bc............Cb.',
  '.bbc..........Cbb.',
  '..bbc........Cbb..',
  '...bbCCC..CCCbb...',
  '....bbbCCCCbbb....',
  '.......bbbb.......',
];

/** Full of water, with the knot at the bottom. */
export const balloon: Drawing = [
  '....oooo....',
  '..oobbbboo..',
  '.obbwwbbbbo.',
  '.obwwbbbbbo.',
  'obbwbbbbbbbo',
  'obbbbbbbbbBo',
  'obbbbbbbbBBo',
  '.obbbbbbBBo.',
  '.oBbbbBBBBo.',
  '..ooBBBBoo..',
  '....oBBo....',
  '.....oo.....',
  '....obbo....',
  '....oooo....',
];

/** A flying disc seen a little from above. */
export const disc: Drawing = [
  '....oooooo....',
  '..ooqqqqqqoo..',
  '.oqqwwwwwqqqo.',
  'oqqwqqqqqqqqqo',
  'oQqqqqyyqqqqQo',
  '.oQQqqqqqqQQo.',
  '..ooQQQQQQoo..',
  '....oooooo....',
];

/** A yo-yo seen from the front, with a star so its turning shows. */
export const yoyo: Drawing = [
  '..ooooo..',
  '.orrrrro.',
  'orrryrrro',
  'orryyyrro',
  'oryyyyyro',
  'orryyyrRo',
  'orryryrRo',
  '.oRRRRRo.',
  '..ooooo..',
];

/** A little barrel that rolls. */
export const keg: Drawing = [
  '..ooooooo..',
  '.ohhhhhhho.',
  'oggggggggGo',
  'ohhhhhhhhHo',
  'ohhhhhhhhHo',
  'ohhhhhhhhHo',
  'oggggggggGo',
  '.oHHHHHHHo.',
  '..ooooooo..',
];

/** A big bright toy that nobody could take for anything else. */
const launcher: Drawing = [
  '................',
  '................',
  '......ooooo.....',
  '.ooo.oqqqqqo....',
  'ouuuooooooooooo.',
  'ouuuyyyyyyyyyyyo',
  'oUUuYYYYYYYYYYYo',
  '.oooqqqqqqqqqoo.',
  '...oqwwqwwqqqo..',
  '...oQQQQQQQQQo..',
  '....oooooouuuo..',
  '.........ouuUo..',
  '.........ouuUo..',
  '..........ooo...',
  '................',
  '................',
];

/** Pictures for the buttons that change the toy. */
export const toyIcons: Record<ToyId, Drawing> = {
  bubbles: bubble,
  boomerang,
  darts: launcher,
  balloon,
  disc,
  giant: giantBubble,
  yoyo,
  keg,
};

export const letter: Drawing = ['ooooooo', 'oWwwwWo', 'owWWWwo', 'owwrwwo', 'ooooooo'];

/** For each kind, how it looks with every number of masks taken off. */
export const fighterArt: Record<OpponentKind, readonly FighterFrames[]> = {
  pigeon: [pigeon],
  'pigeon-chief': [pigeonChief],
  spam: [spam],
  rat: [rat],
  bat: [bat],
  ghost: [ghost],
  'rat-king': ratKing,
  impostor: masks,
};
