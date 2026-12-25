import type { Level } from '../core/puzzle';
import { currentStep, type QuestState, type QuestStep } from '../core/quest';
import type { CellarPlan } from '../core/underground';
import type { Dialogue, QuestPlace, Resident } from './clock-quest';

/**
 * The fifth quest, "Stukanie pod brukiem", and the first cellar to explore. The cellar and Pani
 * Bogna are invented, and the merchant's ghost is told only as a legend, see docs/facts.md.
 */

export type LeverStepId = 'levers-meet' | 'levers-plan' | 'levers-ending';
/** Taking the piece of the plan counts as a puzzle at the hatch. */
export const LEVERS_PLAN = 'levers-map';

interface LeverStep extends QuestStep {
  readonly id: LeverStepId;
  readonly puzzle?: { readonly id: typeof LEVERS_PLAN; readonly at: string };
}

export const leverQuest: readonly LeverStep[] = [
  { id: 'levers-meet', visits: ['bogna'] },
  { id: 'levers-plan', visits: [], puzzle: { id: LEVERS_PLAN, at: 'levers-hatch' } },
  { id: 'levers-ending', visits: ['bogna'] },
];

export const guide: Resident = {
  id: 'bogna',
  name: 'Pani Bogna, przewodniczka',
  shortName: 'Pani Bogna',
  action: 'Porozmawiaj z panią Bogną',
  x: 47,
  y: -10,
  look: {
    skin: 'peach',
    hairStyle: 'fringe',
    hairColour: 'ginger',
    top: 'green',
    trousers: 'denim',
  },
};

/** The hatch itself is drawn by tools/city. */
export const leverHatch: QuestPlace = {
  id: 'levers-hatch',
  name: 'Klapa z kłódką',
  shortName: 'Klapa z kłódką',
  action: 'Zejdź do piwnicy z dźwigniami',
  x: 51,
  y: -10,
};

export const leverPlaces: readonly QuestPlace[] = [guide, leverHatch];

export const leverGoals: Record<LeverStepId, string> = {
  'levers-meet': 'Coś stuka pod brukiem! Porozmawiaj z panią Bogną.',
  'levers-plan': 'Zejdź do piwnicy z dźwigniami i znajdź kawałek starego planu.',
  'levers-ending': 'Pokaż kawałek planu pani Bognie.',
};

/**
 * The hall is in the middle at the bottom. The red gate leads to the west room, the green one to
 * the east room, and the blue and yellow ones to the plan. A lever never moves the gate of its own
 * room, so nobody can lock themselves in; a test checks it from every position of the levers.
 */
export const leverCellar: CellarPlan = {
  rows: [
    '#######################',
    '#....###.......########',
    '#.c..###.b.m.b.########',
    '#....###.......########',
    '###S#######Z###########',
    '#......###...###......#',
    '#2.....###...###.....3#',
    '#......###...###......#',
    '#...b..####Y####..b...#',
    '#......#.......#......#',
    '#......W.......X......#',
    '#.b....#..1..n.#....b.#',
    '#......#.......#......#',
    '###########E###########',
  ],
  mechanism: {
    // One after another: every lever opens the way to the next.
    easy: { open: ['Z'], levers: { 1: ['W'], 2: ['X'], 3: ['Y'] } },
    // Five pulls at least, and one lever is needed twice.
    hard: { open: ['Y'], levers: { 1: ['X'], 2: ['X', 'Z'], 3: ['W', 'Y'] } },
  },
  opponents: [
    { kind: 'rat', x: 3, y: 9 },
    { kind: 'rat', x: 4, y: 6 },
    { kind: 'rat', x: 18, y: 6 },
    { kind: 'rat', x: 20, y: 9 },
  ],
  food: [
    { kind: 'apple', x: 5, y: 12 },
    { kind: 'carrot', x: 17, y: 12 },
  ],
};

export const leverNote: Record<Level, readonly string[]> = {
  easy: [
    '„Zawsze zapominam, więc zapisuję. Dźwignia w sieni otwiera czerwoną kratę.”',
    '„Za czerwoną jest dźwignia do zielonej. Za zieloną jest dźwignia do niebieskiej.”',
    '„PS W pokoju za czerwoną kratą pękła ściana. Kiedyś to naprawię.”',
  ],
  hard: [
    '„Każda dźwignia zmienia kraty: otwarta się zamyka, a zamknięta się otwiera.”',
    '„Dźwignia w sieni: zielona. Za czerwoną kratą: zielona i żółta. Za zieloną kratą: czerwona i niebieska.”',
    '„Do planu prowadzą dwie kraty naraz: niebieska i żółta. PS Za czerwoną kratą pękła ściana.”',
  ],
};

export function leverDialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  const step = currentStep(leverQuest, state)?.id;
  const lines = place.id === guide.id ? bognaSays(step, heroName) : hatchShows(step);
  return { speaker: place.name, lines };
}

type Stage = LeverStepId | undefined;

function bognaSays(step: Stage, heroName: string): readonly string[] {
  switch (step) {
    case 'levers-meet':
      return [
        `Cześć, ${heroName}! Oprowadzam wycieczki. Ale ostatnio wycieczki uciekają, bo coś stuka pod brukiem!`,
        'Jest taka stara legenda: pod rynkiem błąka się duch kupca, który ukrył skarb w beczkach. Legenda to nie dowód. Trzeba sprawdzić!',
        'Tu obok jest klapa do piwnicy z dźwigniami. Podobno leży tam kawałek planu podziemi.',
        'Mam klucz i zgodę właściciela. Do prawdziwych starych piwnic nigdy nie wchodź na własną rękę!',
      ];
    case 'levers-plan':
      return [
        'Klapa jest już otwarta. W sieni wisi kartka od dawnego gospodarza. Przeczytaj ją, zanim ruszysz dźwignie.',
        'Utkniesz? Spokojnie. Każdą dźwignię można pociągnąć jeszcze raz, a schody zawsze są otwarte.',
      ];
    case 'levers-ending':
      return [
        'Masz go! Spójrz: narysowano tu korytarz, który biegnie dalej, pod sam rynek.',
        'A stukanie? Słyszę je nadal, tylko głębiej. Ktoś tam na dole ma dużo pracy.',
        'Będę szukać następnych wejść. A to dla Ciebie: jo-jo. Ćwiczyłam nim cierpliwość, kiedy wycieczki się spóźniały.',
      ];
    default:
      return [
        'Stuk, stuk… Słyszysz? Szukam kolejnych wejść do podziemi.',
        'W piwnicy z dźwigniami możesz jeszcze rozejrzeć się po kątach. Stare ściany lubią mieć sekrety.',
      ];
  }
}

const hatchShows = (step: Stage): readonly string[] =>
  step === 'levers-meet'
    ? ['Klapa do piwnicy zamknięta na kłódkę. Spod niej słychać: stuk, stuk, stuk…']
    : ['Kłódka zdjęta. Schody prowadzą w dół, a z ciemności dobiega ciche: stuk, stuk…'];
