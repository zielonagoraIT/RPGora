/**
 * Where to write to us. The address is masked, because programs that collect addresses for spam read
 * the website and this public repository. Never write it out in code, tests, documents or commits.
 * It is not a secret: a person who touches a link sees it. See docs/website.md.
 */
const MASK = 23;
const masked = [
  122, 118, 101, 116, 126, 121, 87, 101, 98, 111, 112, 118, 122, 114, 57, 116, 120, 122,
];

export const contactAddress = (): string =>
  String.fromCharCode(...masked.map((code) => code ^ MASK));

export const contactTexts = {
  copy: 'Kopiuj adres',
  hint: 'Poczta się nie otworzyła? Skopiuj adres.',
  copied: 'Skopiowane.',
  notCopied: 'Nie udało się skopiować. Zaznacz adres ręcznie.',
} as const;
