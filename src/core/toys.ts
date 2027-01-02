/**
 * What the hero can throw. The numbers are tiles and milliseconds. Each toy suits another way of
 * playing, and none is simply the best.
 */
interface ToyRules {
  readonly range: number;
  /** Tiles in a millisecond. */
  readonly speed: number;
  /** Pause between two throws. */
  readonly pause: number;
  /** Throws before a longer pause for loading. */
  readonly load?: { readonly size: number; readonly time: number };
  /** Flies through everyone and comes back, and only then can be thrown again. */
  readonly returns?: true;
  /** How long an opponent stands dizzy after a hit. */
  readonly dizzy?: number;
  /** Life points taken by one hit. */
  readonly power: number;
  /** Bursts and also hits everyone this close. */
  readonly splash?: number;
  /** Flies on through everyone it hits. */
  readonly pierces?: true;
}

export const toys = {
  /** Steady, for those who like to keep pressing. */
  bubbles: { range: 6, speed: 11 / 1000, pause: 320, power: 20 },
  /** For a crowd up close: one throw can hit everyone twice and makes them stop. */
  boomerang: { range: 5, speed: 10 / 1000, pause: 250, power: 20, returns: true, dizzy: 700 },
  /** From afar: reaches opponents before they notice, but then needs loading. */
  darts: { range: 9, speed: 16 / 1000, pause: 170, power: 20, load: { size: 4, time: 1300 } },
  /** For a crowd, thrown from a safe place: one burst reaches everyone nearby. */
  balloon: { range: 6, speed: 9 / 1000, pause: 700, power: 20, splash: 2.5 },
  /** For opponents standing in a line. */
  disc: { range: 9, speed: 13 / 1000, pause: 800, power: 40, pierces: true },
  /** Slow and easy to miss with, but one hit is worth three. */
  giant: { range: 6, speed: 6 / 1000, pause: 1000, power: 60 },
  /** For brave ones: the shortest string of all, but it is back in the hand in no time. */
  yoyo: { range: 3.5, speed: 16 / 1000, pause: 100, power: 20, returns: true },
  /** Slow, but nobody in its way can stop it. */
  keg: { range: 7, speed: 7 / 1000, pause: 900, power: 40, pierces: true, dizzy: 900 },
} as const satisfies Record<string, ToyRules>;

/** Stored in saves, so never rename or remove one. */
export type ToyId = keyof typeof toys;

/** A new hero has no toy before the first conversation. */
export type InHand = ToyId | 'nothing';

export const TOY_IDS = Object.keys(toys) as ToyId[];
export const FIRST_TOY: ToyId = 'bubbles';

export const toyRules = (toy: ToyId): ToyRules => toys[toy];

export function parseToy(value: unknown): ToyId | undefined {
  return TOY_IDS.find((toy) => toy === value);
}
