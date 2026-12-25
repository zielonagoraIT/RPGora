import type { Found } from '../core/finds';
import type { Level } from '../core/puzzle';
import type { QuestState } from '../core/quest';
import type { CellarPlan, FixtureSign, Gate } from '../core/underground';
import { leverCellar, leverHatch, leverNote, LEVERS_PLAN } from './lever-cellar';
import type { StepId } from './story';

/**
 * Every cellar to explore. To add one, write its plan and quest in a file of its own and list it
 * here. The ids are stored in saves, so never rename or remove one.
 */

export type CellarId = 'levers';

export interface Cellar {
  readonly id: CellarId;
  readonly name: string;
  /** The place in the city where the hero goes down, and the step that opens it. */
  readonly hatch: string;
  readonly opensAfter: StepId;
  readonly plan: CellarPlan;
  /** The puzzle of the quest that is solved by taking the piece of the plan. */
  readonly piece: string;
  readonly note: Record<Level, readonly string[]>;
}

export const cellars: readonly Cellar[] = [
  {
    id: 'levers',
    name: 'Piwnica z dźwigniami',
    hatch: leverHatch.id,
    opensAfter: 'levers-meet',
    plan: leverCellar,
    piece: LEVERS_PLAN,
    note: leverNote,
  },
];

export const openCellarAt = (place: string, { done }: QuestState): Cellar | undefined =>
  cellars.find(({ hatch, opensAfter }) => hatch === place && done.includes(opensAfter));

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
export const fixtureActions: Record<FixtureSign, string> = {
  1: PULL,
  2: PULL,
  3: PULL,
  4: PULL,
  S: 'Zbadaj pękniętą ścianę',
  m: 'Weź kawałek planu',
  c: 'Otwórz kufer',
  n: 'Przeczytaj kartkę',
};

const gateNames: Record<Gate, string> = {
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

export const undergroundTexts = {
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
