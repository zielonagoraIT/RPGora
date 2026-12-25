import { opponentKinds } from '../core/combat';
import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, type QuestState, type QuestStep } from '../core/quest';
import type { Dialogue, QuestPlace, Resident } from './clock-quest';

/**
 * The second quest, "Duchy w piwnicy". It can be played before, after or during the first one, and
 * stays within a few steps of the market square. The cellar and everyone in it are invented, see docs/facts.md.
 */

export type CellarStepId = 'cellar-meet' | 'cellar-ghosts' | 'cellar-king' | 'cellar-ending';
/** The two halves of the fight in the cellar. Each counts as a puzzle at its door. */
export const GHOSTS = 'ghosts';
export const RAT_KING = 'rat-king';

const GHOST_STRENGTH = String(opponentKinds.ghost.needsStrength);

interface CellarStep extends QuestStep {
  readonly id: CellarStepId;
  readonly puzzle?: {
    readonly id: 'grapes' | typeof GHOSTS | typeof RAT_KING;
    readonly at: string;
  };
}

export const cellarQuest: readonly CellarStep[] = [
  { id: 'cellar-meet', visits: ['wit'], puzzle: { id: 'grapes', at: 'wit' } },
  { id: 'cellar-ghosts', visits: [], puzzle: { id: GHOSTS, at: 'cellar-door' } },
  { id: 'cellar-king', visits: [], puzzle: { id: RAT_KING, at: 'cellar-door' } },
  { id: 'cellar-ending', visits: ['wit'] },
];

export const winemaker: Resident = {
  id: 'wit',
  name: 'Pan Wit, winiarz',
  shortName: 'Pan Wit',
  action: 'Porozmawiaj z panem Witem',
  x: 20,
  y: 27,
  look: {
    skin: 'honey',
    hairStyle: 'short',
    hairColour: 'brown',
    top: 'green',
    trousers: 'burgundy',
  },
};

/** The hatch itself is drawn by tools/city. */
export const cellarDoor: QuestPlace = {
  id: 'cellar-door',
  name: 'Klapa do piwnicy',
  shortName: 'Klapa do piwnicy',
  action: 'Zejdź do piwnicy',
  x: 23,
  y: 27,
};

export const cellarGoals: Record<CellarStepId, string> = {
  'cellar-meet': 'W piwnicy winiarza straszy! Porozmawiaj z panem Witem.',
  'cellar-ghosts': `Zejdź do piwnicy pana Wita i wypędź duchy. Potrzebna Siła ${GHOST_STRENGTH}.`,
  'cellar-king': 'Ktoś jeszcze chrupie w piwnicy. Sprawdź, kto to!',
  'cellar-ending': 'W piwnicy jest cicho! Powiedz o tym panu Witowi.',
};

const GRAPES_EXPLANATION =
  'Duchy nie jedzą winogron. Straszą na górze, a na dole ktoś po cichu opróżnia skrzynki!';

export const grapesPuzzle: Record<Level, Puzzle> = {
  easy: {
    kind: 'number',
    title: 'Kto zjada winogrona?',
    question: 'Ile szczurów było w nocy w piwnicy?',
    notes: [
      'Wieczorem było 30 kiści winogron.',
      'Rano zostało 18 kiści.',
      'Jeden szczur zjada w nocy 3 kiście.',
    ],
    label: 'Liczba szczurów',
    answer: '4',
    hints: [
      'Najpierw policz, ile kiści zniknęło.',
      'Od 30 odejmij 18. Potem podziel wynik na porcje po 3 kiście.',
      'Zniknęło 12 kiści. Ile razy 3 mieści się w 12?',
    ],
    explanation: ['Zniknęło 12 kiści, a 12 podzielić na 3 to 4 szczury.', GRAPES_EXPLANATION],
  },
  hard: {
    kind: 'number',
    title: 'Kto zjada winogrona?',
    question: 'Ile zwykłych szczurów było w nocy w piwnicy?',
    notes: [
      'Wieczorem stało 5 skrzynek, w każdej 24 kiście.',
      'Rano zostały 2 pełne skrzynki i 3 kiście w trzeciej.',
      'Zwykły szczur zjada w nocy 4 kiście.',
      'Są też jedne ślady wielkich łap. Ich właściciel zjadł 9 kiści.',
    ],
    label: 'Liczba zwykłych szczurów',
    answer: '15',
    hints: [
      'Policz, ile kiści było wieczorem, a ile zostało rano.',
      'Było 120, zostało 51. Od tego, co zniknęło, odejmij porcję wielkiego szczura.',
      'Zostaje 60 kiści po 4 na szczura.',
    ],
    explanation: [
      'Zniknęło 69 kiści. Bez 9 kiści wielkiego szczura zostaje 60, a 60 podzielić na 4 to 15.',
      GRAPES_EXPLANATION,
    ],
  },
};

export function cellarDialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  const step = currentStep(cellarQuest, state)?.id;
  const famous = state.done.includes('ending');
  const lines = place.id === winemaker.id ? witSays(step, heroName, famous) : doorSays(step);
  return { speaker: place.name, lines };
}

type Stage = CellarStepId | undefined;

/** `famous` is a hero who has already made the clock on the town hall run again. */
function witSays(step: Stage, heroName: string, famous: boolean): readonly string[] {
  switch (step) {
    case 'cellar-meet':
      return [
        famous
          ? `${heroName}? To o Tobie mówi cały rynek! W mojej piwnicy straszy.`
          : `Dzień dobry, ${heroName}! Hoduję winogrona, a w mojej piwnicy straszy.`,
        'Coś woła „Uuuu!” i gasi światło. A co rano brakuje winogron!',
        'Tylko że na podłodze widać ślady małych łapek. Czy duchy mają łapki? Policzmy, kto tam był.',
      ];
    case 'cellar-ghosts':
      return [
        'Klapa do piwnicy jest tuż obok. Duchy nie są złe, ale nikogo nie słuchają.',
        `Są lekkie jak mgła, więc poczują tylko mocny rzut. Potrzebna jest Siła ${GHOST_STRENGTH}. Wolne punkty rozdasz pod przyciskiem „Plecak”, a już rozdane zmieni trenerka Jagoda na Starym Rynku.`,
        'Brakuje Ci punktów? Dostaniesz je za nowy poziom. Pomogą inne misje, skrzynki i pocztówki.',
        'Celuj w nie zabawkami, aż odpłyną. Gdy zrobi się gorąco, wyjdź schodami.',
      ];
    case 'cellar-king':
      return [
        'Duchy odpłynęły? Brawo! Ale na dole ciągle ktoś chrupie. I to głośno.',
        'Zostawiam w piwnicy trochę winogron. Żaden szczur im się nie oprze!',
      ];
    case 'cellar-ending':
      return [
        'Jaka cisza! Słychać tylko, jak kapie woda. Dziękuję Ci!',
        'Umawiamy się tak: szczury dostają winogrona, które spadły na ziemię. Skrzynki zostawiają w spokoju.',
        'A duchy? Niech wracają. Będą pilnować piwnicy, tylko już bez „Uuuu!”.',
      ];
    default:
      return ['Wszystkie winogrona są na miejscu! Wczoraj duch pomógł mi nawet znaleźć klucze.'];
  }
}

function doorSays(step: Stage): readonly string[] {
  switch (step) {
    case 'cellar-ghosts':
      return ['Strome schody prowadzą w dół. Z ciemności słychać „Uuuu!” i ciche chrupanie.'];
    case 'cellar-king':
      return [
        'Duchów już nie ma. W ciemności błyszczą dwa oczka i… korona?',
        'Winogrona odwrócą uwagę tego, kto tam siedzi. Wtedy zabawki działają podwójnie!',
      ];
    case 'cellar-ending':
      return ['Z piwnicy pachnie winogronami. Na dole jest cicho.'];
    case undefined:
      return ['Na dole jest cicho. Za beczkami pana Wita zaczyna się stary korytarz.'];
    default:
      return ['Drewniana klapa do piwnicy. Jest zamknięta.'];
  }
}
