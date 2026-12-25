import type { Drawing } from './drawing';
import { chestArt, findColours } from './find-art';
import { GATE_COLOURS, type RoomTile } from './room';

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
};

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

/** The whole tile, or the floor under a thing that stands on it. */
export const roomArt: Partial<Record<RoomTile, Drawing>> = {
  floor,
  'wall-top': wallTop,
  'wall-face': brick,
  'cracked-wall': crackedBrick,
  door,
  stairs,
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
  ...Object.fromEntries(
    GATE_COLOURS.flatMap((colour) => [
      [`${colour}-gate`, standing(withBadge(bars, badges[colour], 3))],
      [`open-${colour}-gate`, standing(withBadge(raisedBars, badges[colour].slice(1, 7), 0))],
    ]),
  ),
};
