/**
 * The ground floor of the tower. The inside is imagined; only the round plan suits an old tower.
 * `#` wall, `.` floor, `b` barrel to hide behind, `D` door.
 */
export const towerRoom = [
  '     #######     ',
  '   ###########   ',
  '  ####.....####  ',
  ' ###.........### ',
  ' ##...........## ',
  '##....b...b....##',
  '##.............##',
  '##.............##',
  '##....b...b....##',
  ' ##...........## ',
  ' ###.........### ',
  '  ####.....####  ',
  '   #####D#####   ',
];

/** Where Podszywacz waits. */
export const impostorPost = { x: 8, y: 4 };

export const towerTexts = {
  puzzle: 'Podszywacz łapie oddech i rzuca zagadkę!',
  right: 'Dobrze! Maska spadła.',
  wrong: 'To nie to. Podszywacz poprawia maskę i walczy dalej.',
  won: 'Pod ostatnią maską był mały, nieśmiały kameleon!',
  lost: 'Pora na odpoczynek! Chwila przed wieżą i można próbować dalej. Zdjęte maski już nie wrócą.',
} as const;
