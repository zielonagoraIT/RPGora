/** What a text from outside the game must not contain. */
export type TextRule = 'characters' | 'address' | 'phone';

/**
 * Line breaks, characters nobody can see and heaps of accents. The invisible ones could hide an
 * address from the rules below or turn the order of letters around.
 */
const STRANGE = /\p{C}|\p{Zl}|\p{Zp}|\p{M}{3}/u;

/**
 * Anything with "@" is an e-mail or a profile. Endings that are also words in Polish or units,
 * such as "to" and "do", are left out, because a missing space after a full stop is a common slip.
 */
const ADDRESS =
  /@|:\/\/|\bwww\.|\byoutu\.be\b|\bt\.me\b|[\p{L}\d]\.(?:pl|com|eu|org|net|info|edu|gov|biz|io|gg|tv|app|dev|xyz|online|site|link|shop|ly)(?![\p{L}\d])/iu;

/**
 * A number abroad, a mobile one, or a landline. Rounded numbers such as 150 000 000 km are not
 * phones, and lists such as 2, 4, 6 have commas.
 */
const PHONES = [
  /\+\d(?:[ -]?\d){8,}/,
  /(?<!\d)(?!\d{3} ?\d{3} ?000(?!\d))\d{3}([ .-]?)\d{3}\1\d{3}(?!\d)/,
  /(?<!\d)\(?\d{2}\)?[ -]\d{3}[ -]\d{2}[ -]\d{2}(?!\d)/,
];

/**
 * Finds the first rule broken by a text from a file. It makes sending a child elsewhere harder,
 * not impossible: a clever author can spell an address out in words.
 */
export function breaksRule(text: string): TextRule | undefined {
  if (STRANGE.test(text)) return 'characters';
  // Full-width letters and digits look like ordinary ones and mean the same.
  const plain = text.normalize('NFKC');
  if (ADDRESS.test(plain)) return 'address';
  return PHONES.some((phone) => phone.test(plain)) ? 'phone' : undefined;
}
