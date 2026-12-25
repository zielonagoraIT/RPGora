import type { Drawing } from './drawing';
import { chestArt, findColours } from './find-art';
import { GATE_COLOURS, KEY_COLOURS, type RoomTile } from './room';

/** The inside of the tower, drawn for this project like the opponents. */
export const roomColours: Readonly<Record<string, string>> = {
  o: '#2e2836',
  a: '#8d8794', // floor stone
  A: '#7d7785',
  d: '#6a6472', // gaps between stones
  k: '#3c3442', // top of a wall
  K: '#463d4d',
  r: '#9c5540', // brick
  R: '#83452f',
  h: '#b56a50',
  t: '#a8743f', // wood
  T: '#7f5430',
  m: '#9aa3b5', // iron
  w: '#d9d2b4', // daylight and paper
  M: '#6f788c', // iron, shaded
  1: '#d8504d', // gates: red
  2: '#5faf5a', // green
  3: '#4a86c5', // blue
  4: '#ecb73f', // yellow
  5: '#ece7da', // white
  6: '#7fe8d2', // glowing paint
  7: '#ffd96b', // flame
};

/** Every cellar has walls of its own colour. Only the bricks differ. */
export const wallColours = {
  brick: {},
  clay: { r: '#a8823f', R: '#8a6830', h: '#c29a55' },
  soot: { r: '#6d5a72', R: '#59495f', h: '#83708a' },
  wine: { r: '#7a4a63', R: '#633a50', h: '#935f7b' },
  moss: { r: '#5f8060', R: '#4d6a4f', h: '#76987a' },
  slate: { r: '#5f7480', R: '#4c5f6b', h: '#74909c' },
} as const satisfies Record<string, Readonly<Record<string, string>>>;
export type Walls = keyof typeof wallColours;

const brick: Drawing = [
  'oooooooooooooooo',
  'rrrrrrrRhhhrrrrR',
  'rrrrrrrRrrrrrrrR',
  'RRRRRRRRRRRRRRRR',
  'rrrRrrrrrrrRhhrr',
  'rrrRrrrrrrrRrrrr',
  'RRRRRRRRRRRRRRRR',
  'hhrrrrrRrrrrrrrR',
  'rrrrrrrRrrrrrrrR',
  'RRRRRRRRRRRRRRRR',
  'rrrRrhhrrrrRrrrr',
  'rrrRrrrrrrrRrrrr',
  'RRRRRRRRRRRRRRRR',
  'rrrrrrrRrrrrrhhR',
  'rrrrrrrRrrrrrrrR',
  'oooooooooooooooo',
];

const floor: Drawing = [
  'aaaaaaadaaaaaaaa',
  'aaaaaaadaaaaaaaa',
  'aaaaaaadaaaaaAaa',
  'aaAaaaadaaaaaaaa',
  'aaaaaaadaaaaaaaa',
  'aaaaaaadaaaaaaaa',
  'aaaaaaadaaaaaaaa',
  'dddddddddddddddd',
  'aaadaaaaaaaadaaa',
  'aaadaaaaaaaadaaa',
  'aaadaaaaaaaadaaa',
  'aaadaaaaaaaadaaa',
  'aaadaaaAaaaadaaa',
  'aaadaaaaaaaadaAa',
  'aaadaaaaaaaadaaa',
  'dddddddddddddddd',
];

const wallTop: Drawing = [
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkKKkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkKKkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkKKkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkKkk',
  'kkkkkkkkkkkkkkkk',
  'kKkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
  'kkkkkkkkkkkkkkkk',
];

const door: Drawing = [
  'kkooooooooooookk',
  'koTttttTtttttTok',
  'koTttttTtttttTok',
  'koTttttTtttttTok',
  'kommmmmmmmmmmmok',
  'koTttttTtttttTok',
  'koTttttTtttttTok',
  'koTttttTttmmtTok',
  'koTttttTttmmtTok',
  'koTttttTtttttTok',
  'kommmmmmmmmmmmok',
  'koTttttTtttttTok',
  'koTttttTtttttTok',
  'koTttttTtttttTok',
  'koooooooooooooKk',
  'kkkkkkkkkkkkkkkk',
];

/** Steps up to the street, lighter towards the open hatch. */
const stairs: Drawing = [
  'KKooooooooooooKK',
  'KoaaaaaaaaaaaaoK',
  'KoAAAAAAAAAAAAoK',
  'KoddddddddddddoK',
  'KoaaaaaaaaaaaaoK',
  'KoAAAAAAAAAAAAoK',
  'KoddddddddddddoK',
  'KowaaaaaaaaaawoK',
  'KowAAAAAAAAAAwoK',
  'KoddddddddddddoK',
  'KowwaaaaaaaawwoK',
  'KowwwAAAAAAwwwoK',
  'KoddddddddddddoK',
  'KowwwwwwwwwwwwoK',
  'KowwwwwwwwwwwwoK',
  'KKooooooooooooKK',
];

const barrel: Drawing = [
  '................',
  '....oooooooo....',
  '...ottttttttTo..',
  '..otTTTTTTTTtTo.',
  '..ottttttttttTo.',
  '..oommmmmmmmmoo.',
  '.ottTttTttTttTTo',
  '.ottTttTttTttTTo',
  '.ottTttTttTttTTo',
  '.ottTttTttTttTTo',
  '..oommmmmmmmmoo.',
  '..otTttTttTtTTo.',
  '..otTttTttTtTTo.',
  '...otttttttTTo..',
  '....oooooooo....',
  '................',
];

/** The same bricks with a crack from top to bottom. */
const crackedBrick: Drawing = brick.map((row, y) => {
  const at = [8, 8, 7, 7, 8, 9, 9, 8, 7, 6, 7, 8, 8, 9, 8, 8][y] ?? 8;
  const wide = y > 4 && y < 11 ? 2 : 1;
  return row.slice(0, at) + 'o'.repeat(wide) + row.slice(at + wide);
});

/** A round stone set in the floor, where a barrel belongs. */
const plate: Drawing = floor.map((row, y) => {
  const inset = [8, 4, 3, 2, 2, 1, 1, 1, 1, 1, 1, 2, 2, 3, 4, 8][y] ?? 8;
  const inside = 16 - 2 * inset - 2;
  if (inside < 0) return row;
  const middle = y === 1 || y === 14 ? 'o'.repeat(inside) : '5'.repeat(inside).replace(/5/g, 'w');
  return `${row.slice(0, inset)}o${middle}o${row.slice(16 - inset)}`;
});

/** The hoops of a barrel that can be pushed are painted, and change colour when it is in place. */
const hooped = (paint: string): Drawing => barrel.map((row) => row.replaceAll('m', paint));

/** A little hole in the bricks, with sound waves around it. */
const whisperingBrick: Drawing = brick.map((row, y) => {
  const part = ['.x...x.', 'x.ooo.x', 'x.ooo.x', 'x.ooo.x', '.x...x.'][y - 5];
  if (part === undefined) return row;
  return Array.from(row, (sign, x) => {
    const over = part[x - 4] ?? '.';
    return over === '.' ? sign : over.replace('x', 'w');
  }).join('');
});

/** The ghost of the legend: round, polite and in a very good hat. */
const merchant: Drawing = [
  '.....oooooo.....',
  '....otttttto....',
  '....otttttto....',
  '....o444444o....',
  '..oooooooooooo..',
  '..owwwwwwwwwwo..',
  '.owwoowwwoowwwo.',
  '.owwoowwwoowwwo.',
  '.owwwwwwwwwwwwo.',
  '.owwwoowoowwwwo.',
  '.owwwwoowwwwwwo.',
  'owwwwwwwwwwwwwwo',
  'owowwwwwwwwwwowo',
  '.o.owwwwwwwwo.o.',
  '...owowwowwo....',
  '....o.oo.oo.....',
];

/** A mark on the bricks, seven pixels wide. It is brighter until somebody reads it. */
const mark = ['...x...', '.x.x.x.', '..xxx..', 'xxxxxxx', '..xxx..', '.x.x.x.', '...x...'];
const signWith = (paint: string): Drawing =>
  brick.map((row, y) => {
    const part = mark[y - 5];
    if (part === undefined) return row;
    const painted = Array.from(part, (sign, x) => (sign === 'x' ? paint : (row[x + 4] ?? 'r')));
    return row.slice(0, 4) + painted.join('') + row.slice(11);
  });

const lampStand: Drawing = [
  ...Array<string>(6).fill('................'),
  '...oooooooooo...',
  '...oMmmmmmmMo...',
  '....oMMMMMMo....',
  '.....oooooo.....',
  '......oMMo......',
  '......oMMo......',
  '......oMMo......',
  '.....oMMMMo.....',
  '....oooooooo....',
  '................',
];

const flame: Drawing = [
  '.......7........',
  '......777.......',
  '......7747......',
  '.....774477.....',
  '.....744447.....',
  '.....744447.....',
  ...lampStand.slice(6),
];

const lever: Drawing = [
  '................',
  '..oo............',
  '.o11o...........',
  '.o11o...........',
  '..ooMo..........',
  '....omo.........',
  '.....omo........',
  '......omo.......',
  '...oooommoooo...',
  '..ommmmoommmmo..',
  '..oMMMMMMMMMMo..',
  '..otttttttttto..',
  '..otTTTTTTTTto..',
  '..otttttttttto..',
  '..oooooooooooo..',
  '................',
];

const mirrored = (drawing: Drawing): Drawing =>
  drawing.map((row) => Array.from(row).reverse().join(''));

const note: Drawing = [
  '................',
  '..oooooooooooo..',
  '.otttttttttttto.',
  '.otwwwwwwwwwwto.',
  '.otwAAAAAAAwwto.',
  '.otwwwwwwwwwwto.',
  '.otwAAAAAAAAwto.',
  '.otwwwwwwwwwwto.',
  '.otwAAAAAwwwwto.',
  '.otttttttttttto.',
  '..oooooooooooo..',
  '......oTTo......',
  '......oTTo......',
  '......oTTo......',
  '......oooo......',
  '................',
];

/** A torn piece of an old plan on a stone. */
const plan: Drawing = [
  '................',
  '................',
  '...ooooooooo....',
  '..owwwwwwwwwoo..',
  '..ow11wwwwwwwo..',
  '..owwwrwwrrwwo..',
  '..owwwrwwrwwo...',
  '..owwwrrrrwwo...',
  '..owwwwwwwwwwo..',
  '..oowoowwoowoo..',
  '.oaaoaaooaaoaao.',
  '.oaaaaaaaaaaaao.',
  '.oAAAAAAAAAAAAo.',
  '.oAAAAAAAAAAAAo.',
  '..oooooooooooo..',
  '................',
];

const bars: Drawing = [
  'oooooooooooooooo',
  'ommmmmmmmmmmmmmo',
  'oooooooooooooooo',
  ...Array<string>(9).fill('.omo.omoomo.omo.'),
  'oooooooooooooooo',
  'oMMMMMMMMMMMMMMo',
  'oooooooooooooooo',
  '.oMo.oMooMo.oMo.',
];

/** Only the frame is left, so the hero is seen in it. */
const raisedBars: Drawing = [
  'oooooooooooooooo',
  'ommmmmmmmmmmmmmo',
  'oooooooooooooooo',
  ...Array<string>(13).fill('oMo..........oMo'),
];

/** Every colour has its own shape too, for players who do not tell the colours apart. */
const badges: Record<(typeof GATE_COLOURS)[number], Drawing> = {
  red: [
    '..oooo..',
    '.o1111o.',
    'o111111o',
    'o111111o',
    'o111111o',
    'o111111o',
    '.o1111o.',
    '..oooo..',
  ],
  green: [
    'oooooooo',
    'o222222o',
    'o222222o',
    'o222222o',
    'o222222o',
    'o222222o',
    'o222222o',
    'oooooooo',
  ],
  blue: [
    '...oo...',
    '..o33o..',
    '..o33o..',
    '.o3333o.',
    '.o3333o.',
    'o333333o',
    'o333333o',
    'oooooooo',
  ],
  yellow: [
    '...oo...',
    '..o44o..',
    '.o4444o.',
    'o444444o',
    'o444444o',
    '.o4444o.',
    '..o44o..',
    '...oo...',
  ],
  white: [
    '.oo..oo.',
    'o55oo55o',
    'o555555o',
    '.o5555o.',
    '.o5555o.',
    'o555555o',
    'o55oo55o',
    '.oo..oo.',
  ],
};

/** Hangs a badge in the middle of a gate, from this row down. */
const withBadge = (gate: Drawing, badge: Drawing, top: number): Drawing =>
  gate.map((row, y) => {
    const part = badge[y - top];
    return part === undefined
      ? row
      : Array.from(row, (sign, x) => {
          const over = part[x - 4] ?? '.';
          return over === '.' ? sign : over;
        }).join('');
  });

/** The colour is on the badge, in the shape that the same colour has on a gate. */
const lockedDoor: Drawing = [
  'oooooooooooooooo',
  'oMMMMMMMMMMMMMMo',
  'oMooooooooooooMo',
  ...Array<string>(12).fill('oMotttTttTttToMo'),
  'oooooooooooooooo',
];

const doorFrame: Drawing = [
  'oooooooooooooooo',
  'oMMMMMMMMMMMMMMo',
  ...Array<string>(14).fill('oMo..........oMo'),
];

/** An iron door with a screen that waits for a password. */
const passwordDoor: Drawing = [
  'oooooooooooooooo',
  'ommmmmmmmmmmmmmo',
  'omMMMMMMMMMMMMmo',
  'omMooooooooooMmo',
  'omMo33333333oMmo',
  'omMo3w3w3w33oMmo',
  'omMo33333333oMmo',
  'omMooooooooooMmo',
  'omMMMMMMMMMMMMmo',
  'omMMwMMwMMwMMMmo',
  'omMMMMMMMMMMMMmo',
  'omMMwMMwMMwMMMmo',
  'omMMMMMMMMMMMMmo',
  'omMMwMMwMMwMMMmo',
  'ommmmmmmmmmmmmmo',
  'oooooooooooooooo',
];

/** Into the dark. */
const passage: Drawing = [
  'oooooooooooooooo',
  'ommmmmmmmmmmmmmo',
  'omoooooooooooomo',
  ...Array<string>(6).fill('omoooooooooooomo'),
  'omokkkkkkkkkkomo',
  'omokkkkkkkkkkomo',
  'omoKKKKKKKKKKomo',
  'omoKKKKKKKKKKomo',
  'omoddddddddddomo',
  'omoddddddddddomo',
  'omoaaaaaaaaaaomo',
];

/** `x` stands for the colour of the key. */
const key: Drawing = [
  '................',
  '................',
  '................',
  '...oooo.........',
  '..oxxxxo........',
  '.oxxooxxo.......',
  '.oxo..oxoooooo..',
  '.oxo..oxxxxxxxo.',
  '.oxo..oxoooxoxo.',
  '.oxxooxxo.oxoxo.',
  '..oxxxxo...o.o..',
  '...oooo.........',
  '................',
  '................',
  '................',
  '................',
];

/** The whole tile, or the floor under a thing that stands on it. */
export const roomArt: Partial<Record<RoomTile, Drawing>> = {
  floor,
  'wall-top': wallTop,
  'wall-face': brick,
  'cracked-wall': crackedBrick,
  door,
  stairs,
  plate,
  'glowing-sign': signWith('6'),
  'read-sign': signWith('2'),
  'password-door': passwordDoor,
  'whispering-wall': whisperingBrick,
  // Golden, so that it looks like something worth opening.
  'vault-door': passwordDoor.map((row) => row.replaceAll('m', '4')),
  passage,
};
export const floorArt = floor;

interface Standing {
  readonly drawing: Drawing;
  readonly colours: Readonly<Record<string, string>>;
}

const standing = (drawing: Drawing, colours = roomColours): Standing => ({ drawing, colours });

/** Drawn separately from the floor, so the hero can pass behind them. */
export const standingArt: Partial<Record<RoomTile, Standing>> = {
  barrel: standing(barrel),
  lever: standing(lever),
  'pulled-lever': standing(mirrored(lever)),
  note: standing(note),
  plan: standing(plan),
  chest: standing(chestArt.closed, findColours),
  'open-chest': standing(chestArt.open, findColours),
  'loose-barrel': standing(hooped('4')),
  'placed-barrel': standing(hooped('2')),
  merchant: standing(merchant),
  lamp: standing(lampStand),
  'lit-lamp': standing(flame),
  'open-door': standing(doorFrame),
  ...Object.fromEntries(
    KEY_COLOURS.flatMap((colour, index) => [
      [`${colour}-door`, standing(withBadge(lockedDoor, badges[colour], 5))],
      [`${colour}-key`, standing(key.map((row) => row.replaceAll('x', String(index + 1))))],
    ]),
  ),
  ...Object.fromEntries(
    GATE_COLOURS.flatMap((colour) => [
      [`${colour}-gate`, standing(withBadge(bars, badges[colour], 3))],
      [`open-${colour}-gate`, standing(withBadge(raisedBars, badges[colour].slice(1, 7), 0))],
    ]),
  ),
};
