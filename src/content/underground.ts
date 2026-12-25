import type { Found } from '../core/finds';
import type { Level, Puzzle } from '../core/puzzle';
import type { QuestState } from '../core/quest';
import type { Walls } from '../core/room-art';
import type { CellarPlan, FixtureSign, Gate, KeyDoor, Passage } from '../core/underground';
import { cellarDoor } from './cellar-quest';
import type { QuestPlace } from './clock-quest';
import {
  corridor,
  corridorNote,
  keyCellar,
  keyHatch,
  keyNote,
  KEYS_PLAN,
  safePassword,
  strongPassword,
} from './key-cellar';
import { leverCellar, leverHatch, leverNote, LEVERS_PLAN } from './lever-cellar';
import type { StepId } from './story';

/**
 * Every cellar to explore. To add one, write its plan and quest in a file of its own and list it
 * here. The ids are stored in saves, so never rename or remove one.
 */

export type CellarId = 'levers' | 'keys' | 'corridor';

export interface Cellar {
  readonly id: CellarId;
  readonly name: string;
  /** The place in the city where the hero goes down, and the step that opens it. */
  readonly hatch: QuestPlace;
  readonly opensAfter: StepId;
  readonly plan: CellarPlan;
  readonly walls: Walls;
  /** The puzzle of the quest that is solved by taking the piece of the plan, if there is one. */
  readonly piece?: string;
  readonly note: Record<Level, readonly string[]>;
}

export const cellars: readonly Cellar[] = [
  {
    id: 'levers',
    name: 'Piwnica z dźwigniami',
    hatch: leverHatch,
    opensAfter: 'levers-meet',
    plan: leverCellar,
    walls: 'brick',
    piece: LEVERS_PLAN,
    note: leverNote,
  },
  {
    id: 'keys',
    name: 'Piwnica z kluczami',
    hatch: keyHatch,
    opensAfter: 'keys-meet',
    plan: keyCellar,
    walls: 'clay',
    piece: KEYS_PLAN,
    note: keyNote,
  },
  {
    // Another way out for the hero, and a way in once Pan Wit has peace and quiet.
    id: 'corridor',
    name: 'Stary korytarz',
    hatch: cellarDoor,
    opensAfter: 'cellar-ending',
    plan: corridor,
    walls: 'slate',
    note: corridorNote,
  },
];

/** The cellars with a piece of the plan and a secret. */
export const cellarsWithSecrets = cellars.filter(({ piece }) => piece);

interface PassageEnd {
  readonly cellar: CellarId;
  readonly sign: Passage;
}

/** Each joins two cellars and asks for the same password on both sides. */
const passages: readonly {
  readonly ends: readonly [PassageEnd, PassageEnd];
  readonly puzzle: Record<Level, Puzzle>;
}[] = [
  {
    ends: [
      { cellar: 'levers', sign: 'P' },
      { cellar: 'corridor', sign: 'A' },
    ],
    puzzle: strongPassword,
  },
  {
    ends: [
      { cellar: 'keys', sign: 'P' },
      { cellar: 'corridor', sign: 'B' },
    ],
    puzzle: safePassword,
  },
];

export interface WayOn {
  readonly to: Cellar;
  readonly sign: Passage;
  readonly puzzle: Record<Level, Puzzle>;
}

/** Where a passage leads. */
export function wayOn(from: CellarId, sign: Passage): WayOn {
  for (const { ends, puzzle } of passages) {
    const here = ends.findIndex((end) => end.cellar === from && end.sign === sign);
    const other = here < 0 ? undefined : ends[1 - here];
    const to = cellars.find(({ id }) => id === other?.cellar);
    if (other && to) return { to, sign: other.sign, puzzle };
  }
  throw new Error(`The passage ${sign} of ${from} leads nowhere`);
}

export const isOpen = ({ opensAfter }: Cellar, { done }: QuestState): boolean =>
  done.includes(opensAfter);

export const openCellarAt = (place: string, state: QuestState): Cellar | undefined =>
  cellars.find((cellar) => cellar.hatch.id === place && isOpen(cellar, state));

/** All cellars share one list in the save, so every sign goes there with the id of its cellar. */
const keyOf = (id: CellarId, sign: string): string => `${id}:${sign}`;

/** The signs used in this cellar. */
export const usedIn = (id: CellarId, saved: Found): Found =>
  saved.flatMap((key) => (key.startsWith(keyOf(id, '')) ? [key.slice(keyOf(id, '').length)] : []));

/** The list for the save after a change in one cellar. */
export const withUsed = (id: CellarId, saved: Found, used: Found): Found => [
  ...saved.filter((key) => !key.startsWith(keyOf(id, ''))),
  ...used.map((sign) => keyOf(id, sign)),
];

/** What is in the save once the hero has opened the chest behind the cracked wall. */
export const chestKey = (id: CellarId): string => keyOf(id, 'c');
export const pieceKey = (id: CellarId): string => keyOf(id, 'm');

const PULL = 'Pociągnij dźwignię';
const PASSWORD = 'Porozmawiaj z drzwiami na hasło';
export const fixtureActions: Record<FixtureSign, string> = {
  1: PULL,
  2: PULL,
  3: PULL,
  4: PULL,
  S: 'Zbadaj pękniętą ścianę',
  m: 'Weź kawałek planu',
  c: 'Otwórz kufer',
  n: 'Przeczytaj kartkę',
  ...{ r: 'Weź czerwony klucz', g: 'Weź zielony klucz', u: 'Weź niebieski klucz' },
  ...{ R: 'Otwórz czerwone drzwi', G: 'Otwórz zielone drzwi', U: 'Otwórz niebieskie drzwi' },
  ...{ P: PASSWORD, A: PASSWORD, B: PASSWORD },
};

const gateNames: Record<Gate, string> = {
  V: 'biała',
  W: 'czerwona',
  X: 'zielona',
  Y: 'niebieska',
  Z: 'żółta',
};

/** Which gates have just moved, for example "czerwona krata się otwiera". */
export function gatesMoved(before: readonly Gate[], after: readonly Gate[]): string {
  const opened = after.filter((gate) => !before.includes(gate));
  const closed = before.filter((gate) => !after.includes(gate));
  const news = [
    ...opened.map((gate) => `${gateNames[gate]} krata się otwiera`),
    ...closed.map((gate) => `${gateNames[gate]} krata się zamyka`),
  ];
  return `Zgrzyt: ${news.join(', ')}.`;
}

const keyNames: Record<KeyDoor, string> = { R: 'czerwony', G: 'zielony', U: 'niebieski' };

export const undergroundTexts = {
  key: 'Masz klucz! Otwiera wszystkie drzwi w swoim kolorze.',
  needsKey: (door: KeyDoor) => `Zamknięte. Potrzebny ${keyNames[door]} klucz.`,
  unlocked: 'Klik! Drzwi otwarte.',
  password: 'Drzwi odsuwają się. Za nimi jest stare przejście!',
  /** The hero may come from below before the quest of that cellar has begun. */
  barred: ({ name, hatch }: Cellar) =>
    `Za drzwiami jest „${name}”. Ktoś zaryglował je od środka. Poszukaj w mieście: ${hatch.name}.`,
  note: 'Kartka od gospodarza',
  entered: (name: string) => `${name}. Schody za Tobą prowadzą z powrotem do miasta.`,
  crack: 'Cegły rozsunęły się! Za ścianą jest ukryty pokój.',
  piece: 'Masz kawałek planu podziemi! Wróć schodami do miasta.',
  chest: 'Kufer otwarty! To sekret tej piwnicy.',
  heading: 'Podziemia',
  hint: 'Te piwnice są wymyślone. Do prawdziwych nie wchodź na własną rękę.',
  pieces: (found: number, all: number) => `Kawałki planu: ${String(found)} z ${String(all)}`,
  secrets: (found: number, all: number) => `Sekrety: ${String(found)} z ${String(all)}`,
} as const;
