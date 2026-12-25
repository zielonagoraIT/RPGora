import type { OpponentPost } from '../core/combat';
import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, targets, type QuestState, type QuestStep } from '../core/quest';
import type { Dialogue, Resident } from './clock-quest';

/**
 * The third quest, "Gołębie kontra precle", on the wide promenade by the Bacchus monument. Pan
 * Bruno, his stall and the flocks are invented, see docs/facts.md. Chasing real birds would be
 * wrong, so the quest ends with what really works: no crumbs, no pigeons.
 */

export type PigeonStepId = 'pigeons-meet' | 'pigeons-flocks' | 'pigeons-chief' | 'pigeons-ending';
export type PigeonPuzzleId = 'flights' | 'crumbs';

interface PigeonStep extends QuestStep {
  readonly id: PigeonStepId;
  readonly puzzle?: { readonly id: PigeonPuzzleId; readonly at: string };
}

/** A flock counts as visited once all of it has flown away. */
export const pigeonQuest: readonly PigeonStep[] = [
  { id: 'pigeons-meet', visits: ['bruno'], puzzle: { id: 'flights', at: 'bruno' } },
  { id: 'pigeons-flocks', visits: ['flock-monument', 'flock-theatre', 'flock-lane'] },
  { id: 'pigeons-chief', visits: ['flock-chief'] },
  { id: 'pigeons-ending', visits: ['bruno'], puzzle: { id: 'crumbs', at: 'bruno' } },
];

/** The stall, one tile south of him, is drawn by tools/city. */
export const baker: Resident = {
  id: 'bruno',
  name: 'Pan Bruno, precelkarz',
  shortName: 'Pan Bruno',
  action: 'Porozmawiaj z panem Brunem',
  x: 110,
  y: -173,
  look: {
    skin: 'peach',
    hairStyle: 'short',
    hairColour: 'ginger',
    top: 'white',
    trousers: 'burgundy',
  },
};

/** Where the hero gets up after a lost fight with a flock: the start of the district is far away. */
export const restByStall = { x: 113, y: -171 } as const;

export interface Flock {
  readonly id: string;
  /** For the line that shows the way. */
  readonly shortName: string;
  readonly x: number;
  readonly y: number;
  readonly posts: readonly OpponentPost[];
}

export const flocks: readonly Flock[] = [
  {
    id: 'flock-monument',
    shortName: 'Stadko przy pomniku',
    ...{ x: 97, y: -176 },
    posts: [
      { kind: 'pigeon', x: 96, y: -176 },
      { kind: 'pigeon', x: 98, y: -175 },
    ],
  },
  {
    id: 'flock-theatre',
    shortName: 'Stadko koło teatru',
    ...{ x: 99, y: -199 },
    posts: [
      { kind: 'pigeon', x: 97, y: -198 },
      { kind: 'pigeon', x: 99, y: -199 },
      { kind: 'pigeon', x: 101, y: -198 },
    ],
  },
  {
    id: 'flock-lane',
    shortName: 'Stadko przy ławce',
    ...{ x: 129, y: -162 },
    posts: [
      { kind: 'pigeon', x: 127, y: -162 },
      { kind: 'pigeon', x: 129, y: -163 },
      { kind: 'pigeon', x: 131, y: -161 },
    ],
  },
  {
    id: 'flock-chief',
    shortName: 'Gruchacz',
    ...{ x: 104, y: -183 },
    posts: [{ kind: 'pigeon-chief', x: 104, y: -183 }],
  },
];

/** The flocks still to be chased away in this step. */
export function flocksNow(state: QuestState): readonly Flock[] {
  const wanted = targets(pigeonQuest, state);
  return flocks.filter(({ id }) => wanted.includes(id));
}

export const flockTexts = {
  gone: (left: number) =>
    left > 0
      ? `Całe stadko odleciało! Zostało jeszcze: ${String(left)}.`
      : 'Wszystkie stadka odleciały! Ale kto to grucha tak głośno?',
  chiefGone: 'Zrobiło się cicho. Pan Bruno macha do Ciebie!',
} as const;

export const pigeonGoals: Record<PigeonStepId, string> = {
  'pigeons-meet': 'Gołębie kradną precle! Porozmawiaj z panem Brunem przy pomniku Bachusa.',
  'pigeons-flocks': 'Przegoń trzy stadka gołębi zabawkami.',
  'pigeons-chief': 'Przyleciał szef gołębi! Przegoń Gruchacza.',
  'pigeons-ending': 'Gołębie odleciały. Wróć do pana Bruna.',
};

const FLIGHTS_EXPLANATION =
  'Do tego czasu każde stadko siedzi osobno. Najlepiej przegonić je po kolei!';

export const pigeonPuzzles: Record<PigeonPuzzleId, Record<Level, Puzzle>> = {
  flights: {
    easy: {
      kind: 'number',
      title: 'Kiedy przylecą wszystkie?',
      question:
        'Trzy stadka właśnie odleciały razem. Po ilu minutach znowu przylecą wszystkie naraz?',
      notes: [
        'Stadko spod pomnika przylatuje co 3 minuty.',
        'Stadko spod teatru przylatuje co 4 minuty.',
        'Stadko spod ławki przylatuje co 6 minut.',
      ],
      label: 'Liczba minut',
      answer: '12',
      hints: [
        'Wypisz, kiedy przylatuje stadko spod pomnika: 3, 6, 9…',
        'Teraz stadko spod teatru: 4, 8… Szukaj liczby, która jest na każdej liście.',
        'Stadko spod ławki przylatuje po 6 i po 12 minutach. Która z tych liczb pasuje do reszty?',
      ],
      explanation: [
        'Liczba 12 dzieli się bez reszty przez 3, 4 i 6. To najmniejsza taka liczba.',
        FLIGHTS_EXPLANATION,
      ],
    },
    hard: {
      kind: 'number',
      title: 'Kiedy przylecą wszystkie?',
      question: 'O której godzinie wszystkie trzy stadka znowu przylecą naraz?',
      notes: [
        'Ostatnio przyleciały razem o 11:45.',
        'Stadko spod pomnika przylatuje co 4 minuty.',
        'Stadko spod teatru przylatuje co 6 minut.',
        'Stadko spod ławki przylatuje co 9 minut.',
      ],
      label: 'Godzina',
      answer: '12:21',
      hints: [
        'Szukaj najmniejszej liczby minut, która dzieli się bez reszty przez 4, 6 i 9.',
        'Wypisz wielokrotności dziewiątki: 9, 18, 27… Która dzieli się też przez 4 i przez 6?',
        'To 36 minut. Dodaj je do 11:45, najpierw do pełnej godziny.',
      ],
      explanation: [
        'Liczba 36 dzieli się przez 4, 6 i 9. Od 11:45 do 12:00 mija 15 minut, zostaje jeszcze 21.',
        FLIGHTS_EXPLANATION,
      ],
    },
  },
  crumbs: {
    easy: {
      kind: 'many',
      title: 'Żeby nie wróciły',
      question: 'Co naprawdę pomoże, żeby gołębie nie zlatywały się do straganu? Zaznacz wszystko.',
      options: [
        { text: 'Zamiatać okruszki', right: true },
        { text: 'Wysypać im worek starego chleba', right: false },
        { text: 'Zamykać kosz na śmieci', right: true },
        { text: 'Zostawiać resztki pod ławką', right: false },
      ],
      hints: [
        'Gołębie przylatują tam, gdzie łatwo znaleźć jedzenie.',
        'Dwie odpowiedzi zabierają jedzenie z ziemi. Dwie inne je dokładają.',
      ],
      explanation: [
        'Nie ma okruszków, nie ma tłoku. Gołębie poszukają jedzenia gdzie indziej.',
        'Stary chleb szkodzi ptakom, a do resztek na ziemi przychodzą też szczury.',
      ],
    },
    hard: {
      kind: 'many',
      title: 'Żeby nie wróciły',
      question: 'Co naprawdę pomoże, żeby gołębie nie zlatywały się do straganu? Zaznacz wszystko.',
      options: [
        { text: 'Sypać im chleb po drugiej stronie placu', right: false },
        { text: 'Zamiatać okruszki kilka razy dziennie', right: true },
        { text: 'Poprosić klientów, żeby nie dokarmiali gołębi', right: true },
        { text: 'Codziennie gonić je od rana do wieczora', right: false },
        { text: 'Zamykać kosz na śmieci', right: true },
      ],
      hints: [
        'Pomyśl, po co gołębie w ogóle tu przylatują.',
        'Przegonione wrócą, jeśli jedzenie dalej leży. A nowe jedzenie w pobliżu ściągnie ich więcej.',
        'Trzy odpowiedzi sprawiają, że jedzenia na ziemi jest mniej.',
      ],
      explanation: [
        'Gołębi jest tyle, ile jedzenia. Gdy go brakuje, szukają innego miejsca, i nikt nie musi ich gonić.',
        'Stary chleb szkodzi ptakom, a do resztek na ziemi przychodzą też szczury.',
      ],
    },
  },
};

export function pigeonDialogueAt(state: QuestState, heroName: string): Dialogue {
  return {
    speaker: baker.name,
    lines: brunoSays(currentStep(pigeonQuest, state)?.id, heroName),
  };
}

function brunoSays(step: PigeonStepId | undefined, heroName: string): readonly string[] {
  switch (step) {
    case 'pigeons-meet':
      return [
        `Ratunku, ${heroName}! Piekę precle, a zjadają je gołębie. Wczoraj porwały mi nawet czapkę!`,
        'Są trzy stadka i każde przylatuje o swojej porze. Najgorzej jest, gdy zlecą się wszystkie naraz.',
        'Muszę wiedzieć, ile mam czasu. Policzysz ze mną?',
      ];
    case 'pigeons-flocks':
      return [
        'Jedno stadko siedzi przy pomniku, drugie koło teatru, a trzecie przy ławce na wschód stąd.',
        'Celuj w nie zabawkami, aż odlecą. Gdy zrobi się gorąco, odpoczniesz przy moim straganie.',
      ];
    case 'pigeons-chief':
      return [
        'Słyszysz to gruchanie? To Gruchacz, szef wszystkich gołębi. Jest wielki jak bochenek!',
        'Uważaj: gdy zagrucha, przylatują mu na pomoc inne.',
      ];
    case 'pigeons-ending':
      return [
        'Odleciały! Nareszcie mogę piec w spokoju. Dziękuję Ci!',
        'Tylko że one zawsze wracają. W dodatku prawdziwych ptaków się nie goni ani niczym w nie nie rzuca.',
        'Musi być lepszy sposób. Pomyślmy!',
      ];
    default:
      return [
        'Zamiatam trzy razy dziennie i proszę, spokój! Gołębie siedzą na dachu i patrzą z szacunkiem.',
        'Został mi gwizdek po Gruchaczu. Mam nadzieję, że Ci się przyda!',
      ];
  }
}
