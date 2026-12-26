import type { Found } from '../core/finds';
import type { Level, Puzzle } from '../core/puzzle';
import type { QuestState } from '../core/quest';
import type { Walls } from '../core/room-art';
import {
  GLOW,
  type AskingSign,
  type CellarPlan,
  type FixtureSign,
  type Gate,
  type KeyDoor,
  type Passage,
} from '../core/underground';
import { barrelCellar, barrelHatch, barrelNote, BARRELS_PLAN, keptPassword } from './barrel-cellar';
import { cellarDoor } from './cellar-quest';
import type { QuestPlace } from './clock-quest';
import { DARK_PLAN, darkCellar, darkHatch, darkNote, LANTERN_STEP } from './dark-cellar';
import {
  corridor,
  corridorNote,
  keyCellar,
  keyHatch,
  keyNote,
  KEYS_PLAN,
  phonePassword,
  safePassword,
  strongPassword,
} from './key-cellar';
import {
  hasWholePlan,
  leakedPassword,
  TREASURE,
  treasureHatch,
  treasury,
  treasuryNote,
  treasuryQuestions,
} from './treasury';
import { leverCellar, leverHatch, leverNote, LEVERS_PLAN } from './lever-cellar';
import type { StepId } from './story';

/**
 * Every cellar to explore. To add one, write its plan and quest in a file of its own and list it
 * here. The ids are stored in saves, so never rename or remove one.
 */

export type CellarId = 'levers' | 'keys' | 'dark' | 'barrels' | 'treasury' | 'corridor';

export interface Cellar {
  readonly id: CellarId;
  readonly name: string;
  /** The place in the city where the hero goes down, and the step that opens it. */
  readonly hatch: QuestPlace;
  readonly opensAfter: StepId;
  readonly plan: CellarPlan;
  readonly walls: Walls;
  /** The puzzle of the quest solved by taking the piece of the plan, or the treasure itself. */
  readonly piece?: string;
  /** Only the lantern gives light there, and the lamps once they are lit. */
  readonly dark?: true;
  /** What the glowing sign says. Together they are the password to the treasury. */
  readonly letter?: string;
  readonly note: Record<Level, readonly string[]>;
  /** Opens only with every piece of the plan, and has the treasure in place of one. */
  readonly isTreasury?: true;
  /** What its door and its ghost ask. */
  readonly questions?: Record<AskingSign, Record<Level, Puzzle>>;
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
    letter: 'S',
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
    letter: 'Z',
    note: keyNote,
  },
  {
    id: 'dark',
    name: 'Ciemna piwnica',
    hatch: darkHatch,
    opensAfter: 'dark-meet',
    plan: darkCellar,
    walls: 'soot',
    piece: DARK_PLAN,
    dark: true,
    letter: 'E',
    note: darkNote,
  },
  {
    id: 'barrels',
    name: 'Piwnica z beczkami',
    hatch: barrelHatch,
    opensAfter: 'barrels-meet',
    plan: barrelCellar,
    walls: 'moss',
    piece: BARRELS_PLAN,
    letter: 'P',
    note: barrelNote,
  },
  {
    id: 'treasury',
    name: 'Skarbiec kupca',
    hatch: treasureHatch,
    opensAfter: 'treasure-meet',
    plan: treasury,
    walls: 'wine',
    piece: TREASURE,
    dark: true,
    note: treasuryNote,
    isTreasury: true,
    questions: treasuryQuestions,
  },
  {
    // Another way out for the hero, and a way in once Pan Wit has peace and quiet.
    id: 'corridor',
    name: 'Stary korytarz',
    hatch: cellarDoor,
    opensAfter: 'cellar-ending',
    plan: corridor,
    walls: 'slate',
    letter: 'T',
    note: corridorNote,
  },
];

/** The cellars with something to bring to the city and a secret. */
export const cellarsWithSecrets = cellars.filter(({ piece }) => piece);

export const cellarsWithPieces = cellarsWithSecrets.filter(({ isTreasury }) => !isTreasury);

/** The cellars with a letter of the password to the treasury. */
export const cellarsWithSigns = cellars.filter(({ letter }) => letter);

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
      { cellar: 'treasury', sign: 'P' },
      { cellar: 'corridor', sign: 'K' },
    ],
    puzzle: leakedPassword,
  },
  {
    ends: [
      { cellar: 'barrels', sign: 'P' },
      { cellar: 'corridor', sign: 'H' },
    ],
    puzzle: keptPassword,
  },
  {
    ends: [
      { cellar: 'dark', sign: 'P' },
      { cellar: 'corridor', sign: 'C' },
    ],
    puzzle: phonePassword,
  },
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

/** Whether the hero has got the lantern from Pani Róża. */
export const hasLantern = ({ done }: QuestState): boolean => done.includes(LANTERN_STEP);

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

export const isOpen = ({ opensAfter, isTreasury }: Cellar, state: QuestState): boolean =>
  state.done.includes(opensAfter) && (!isTreasury || hasWholePlan(state));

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
export const glowKey = (id: CellarId): string => keyOf(id, GLOW);
export const pieceKey = (id: CellarId): string => keyOf(id, 'm');

const PULL = 'Pociągnij dźwignię';
const LIGHT = 'Zapal lampę';
const LISTEN = 'Przyłóż ucho do ściany';
const PASSWORD = 'Podaj hasło';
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
  ...{ P: PASSWORD, A: PASSWORD, B: PASSWORD, C: PASSWORD, H: PASSWORD, K: PASSWORD, M: PASSWORD },
  d: 'Porozmawiaj z duchem kupca',
  ...{ 8: LISTEN, 9: LISTEN, 0: LISTEN },
  t: 'Odczytaj świecący znak',
  ...{ 5: LIGHT, 6: LIGHT, 7: LIGHT },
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
  glow: (letter: string) => `Świecący znak! To litera ${letter}. Ktoś ukrył w piwnicach hasło.`,
  lit: 'Lampa zapalona! Już nie zgaśnie.',
  allLit: 'Trzecia lampa świeci! Zgrzyt: krata się otwiera.',
  unknown: 'Nieodkryta piwnica',
  search: (way: string | undefined) =>
    `${way ? `Wejście: ${way}. ` : ''}Do środka zaprowadzą Cię misje z mapy.`,
  piecePlan: (found: boolean) => `Kawałek planu: ${found ? 'jest' : 'jeszcze nie'}.`,
  secret: (found: boolean) => `Sekret: ${found ? 'jest' : 'jeszcze nie'}.`,
  /** All of them together, because they make one password. */
  signs: (letters: readonly string[], all: number) =>
    `Świecące znaki: ${letters.length > 0 ? letters.join(', ') : 'jeszcze żadnego'} (${String(letters.length)} z ${String(all)}).`,
  startAgain: 'Ustaw beczki od nowa',
  again: 'Beczki wróciły na swoje dawne miejsca. Próbuj dalej!',
  treasure: 'Otwórz kronikę kupca',
  treasureTaken: 'To kronika! Prawdziwy skarb to zapisana historia. Pokaż ją pani Stefanii.',
  vaultOpen: 'SZEPT! Złote drzwi skarbca otwierają się bez jednego skrzypnięcia.',
  ghostGone: 'Duch zdejmuje kapelusz i ustępuje Ci drogi.',
  whisper: 'Szept ze ściany',
  barrelsInPlace: 'Wszystkie płyty zajęte! Zgrzyt: krata się otwiera.',
  key: 'Masz klucz! Otwiera wszystkie drzwi w swoim kolorze.',
  needsKey: (door: KeyDoor) => `Zamknięte. Potrzebny ${keyNames[door]} klucz.`,
  unlocked: 'Klik! Drzwi otwarte.',
  password: 'Drzwi odsuwają się. Za nimi jest stare przejście!',
  /** The hero may come from below before the quest of that cellar has begun. */
  barred: ({ name, hatch }: Cellar) =>
    `Za drzwiami jest „${name}”. Ktoś zaryglował je od środka. Poszukaj w mieście: ${hatch.name}.`,
  note: 'Kartka od gospodarza',
  entered: (name: string) => `${name}. Schodami zawsze wrócisz do miasta.`,
  crack: 'Cegły rozsunęły się! Za ścianą jest ukryty pokój.',
  piece: 'Masz kawałek planu podziemi! Wróć schodami do miasta.',
  chest: 'Kufer otwarty! To sekret tej piwnicy.',
} as const;
