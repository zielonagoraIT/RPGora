export const FACINGS = ['down', 'up', 'left', 'right'] as const;
export type Facing = (typeof FACINGS)[number];

/** Every choice the player has. The ids are stored in saves, so never rename or remove one. */
export const lookOptions = {
  skin: ['porcelain', 'peach', 'honey', 'bronze', 'cocoa'],
  hairStyle: ['short', 'fringe', 'bob', 'long'],
  hairColour: ['blond', 'ginger', 'brown', 'black', 'blue', 'pink'],
  top: ['green', 'red', 'yellow', 'blue', 'violet', 'white'],
  trousers: ['denim', 'sand', 'black', 'olive', 'burgundy'],
} as const;

export type LookPart = keyof typeof lookOptions;
export type HeroLook = { readonly [Part in LookPart]: (typeof lookOptions)[Part][number] };
export type HairStyle = HeroLook['hairStyle'];

export interface Hero {
  readonly name: string;
  readonly look: HeroLook;
}

export const lookParts = Object.keys(lookOptions) as LookPart[];

export const defaultLook: HeroLook = {
  skin: 'peach',
  hairStyle: 'short',
  hairColour: 'brown',
  top: 'green',
  trousers: 'denim',
};

/**
 * Turns any set of values into a valid look. A part that is missing or unknown gets its default,
 * so a damaged detail never costs the player the whole save.
 */
export function toLook(values: Readonly<Record<string, unknown>>): HeroLook {
  const look: Record<string, string> = {};
  for (const part of lookParts) {
    const known = (lookOptions[part] as readonly string[]).find((id) => id === values[part]);
    look[part] = known ?? defaultLook[part];
  }
  return look as HeroLook;
}

/** `random` returns a number from 0 up to, but not including, 1, like `Math.random`. */
export function randomLook(random: () => number): HeroLook {
  return toLook(
    Object.fromEntries(
      lookParts.map((part) => {
        const options = lookOptions[part];
        return [part, options[Math.floor(random() * options.length)]];
      }),
    ),
  );
}

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 16;

export type NameProblem = 'too-short' | 'too-long' | 'wrong-characters';

/** Removes the stray spaces that a phone keyboard likes to add. */
export function tidyName(raw: string): string {
  return raw.normalize('NFC').trim().replace(/\s+/gu, ' ');
}

/** Checks a name that `tidyName` has already cleaned. */
export function findNameProblem(name: string): NameProblem | undefined {
  const length = Array.from(name).length;
  if (length < NAME_MIN_LENGTH) return 'too-short';
  if (length > NAME_MAX_LENGTH) return 'too-long';
  // Starts with a letter, so a name is never just digits or dashes.
  if (!/^\p{L}[\p{L}\p{N} '-]*$/u.test(name)) return 'wrong-characters';
  return undefined;
}
