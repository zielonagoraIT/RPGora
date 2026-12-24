import type { Drawing } from './drawing';
import type { RoomTile } from './room';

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
  w: '#d9d2b4', // daylight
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

export const barrel: Drawing = [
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

/** A barrel stands on the floor and is drawn separately, so the hero can pass behind it. */
export const roomArt: Record<Exclude<RoomTile, 'nothing'>, Drawing> = {
  floor,
  'wall-top': wallTop,
  'wall-face': brick,
  door,
  stairs,
  barrel: floor,
};
