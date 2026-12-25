import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, type QuestState, type QuestStep } from '../core/quest';
import type { CellarPlan } from '../core/underground';
import type { Dialogue, QuestPlace, Resident } from './clock-quest';

/**
 * The eighth quest, "Beczki nie na miejscu", with the cellar where barrels are pushed onto stone
 * plates. The cellar and Pan Cezary are invented. What he says about real barrels has its source in
 * docs/facts.md.
 */

export type BarrelStepId = 'barrels-meet' | 'barrels-plan' | 'barrels-ending';
export const BARRELS_PLAN = 'barrels-map';

interface BarrelStep extends QuestStep {
  readonly id: BarrelStepId;
  readonly puzzle?: { readonly id: typeof BARRELS_PLAN; readonly at: string };
}

export const barrelQuest: readonly BarrelStep[] = [
  { id: 'barrels-meet', visits: ['cezary'] },
  { id: 'barrels-plan', visits: [], puzzle: { id: BARRELS_PLAN, at: 'barrels-hatch' } },
  { id: 'barrels-ending', visits: ['cezary'] },
];

export const cooper: Resident = {
  id: 'cezary',
  name: 'Pan Cezary, bednarz',
  shortName: 'Pan Cezary',
  action: 'Porozmawiaj z panem Cezarym',
  x: -8,
  y: 102,
  look: {
    skin: 'peach',
    hairStyle: 'short',
    hairColour: 'ginger',
    top: 'red',
    trousers: 'sand',
  },
};

/** The hatch itself is drawn by tools/city. */
export const barrelHatch: QuestPlace = {
  id: 'barrels-hatch',
  name: 'Klapa bednarza',
  shortName: 'Klapa bednarza',
  action: 'Zejdź do piwnicy z beczkami',
  x: -5,
  y: 102,
};

export const barrelPlaces: readonly QuestPlace[] = [cooper, barrelHatch];

export const barrelGoals: Record<BarrelStepId, string> = {
  'barrels-meet': 'Ktoś przestawia beczki. Porozmawiaj z panem Cezarym.',
  'barrels-plan': 'Ustaw beczki na kamiennych płytach i znajdź kawałek planu.',
  'barrels-ending': 'Pokaż kawałek planu panu Cezaremu.',
};

/**
 * Two rooms with barrels, one after another. A test looks for the shortest solution of each, and
 * starting again is always possible, so nobody can get stuck for good.
 */
export const barrelCellar: CellarPlan = {
  rows: [
    '###t###########P###############',
    '#.......###.........###.......#',
    '#.......###.........###.c.....#',
    '#.......###.........#####S#####',
    '#.......###..#...#..###.......#',
    '#.......W...........X.........#',
    '#.......###.........###....m..#',
    '#.......###....#....###.......#',
    '#n......###.........###.b...b.#',
    '#####E#########################',
  ],
  mechanism: {
    easy: {
      open: [],
      levers: {},
      barrels: [
        { start: [{ x: 4, y: 5 }], plates: [{ x: 2, y: 3 }], gate: 'W' },
        {
          start: [
            { x: 14, y: 3 },
            { x: 16, y: 6 },
          ],
          plates: [
            { x: 12, y: 2 },
            { x: 18, y: 7 },
          ],
          gate: 'X',
        },
      ],
    },
    hard: {
      open: [],
      levers: {},
      barrels: [
        {
          start: [
            { x: 3, y: 4 },
            { x: 4, y: 4 },
          ],
          plates: [
            { x: 2, y: 2 },
            { x: 6, y: 6 },
          ],
          gate: 'W',
        },
        {
          start: [
            { x: 14, y: 3 },
            { x: 15, y: 3 },
            { x: 16, y: 3 },
          ],
          plates: [
            { x: 15, y: 5 },
            { x: 12, y: 7 },
            { x: 18, y: 7 },
          ],
          gate: 'X',
        },
      ],
    },
  },
  opponents: [
    { kind: 'rat', x: 18, y: 2 },
    { kind: 'rat', x: 26, y: 5 },
    { kind: 'bat', x: 28, y: 7 },
  ],
  food: [
    { kind: 'apple', x: 23, y: 7 },
    { kind: 'carrot', x: 19, y: 1 },
  ],
};

const BARRELS_NOTE = [
  '„Beczkę można tylko pchać. Ciągnąć się nie da, więc nie wpychaj jej w kąt!”',
  '„Gdy wszystkie płyty w pokoju są zajęte, otwiera się krata. Zanim pchniesz, pomyśl o następnym ruchu.”',
  '„Coś nie wyszło? Beczki można ustawić od nowa. PS W pokoju z planem pękła ściana.”',
];
export const barrelNote: Record<Level, readonly string[]> = {
  easy: BARRELS_NOTE,
  hard: BARRELS_NOTE,
};

/** The door of the cellar with barrels: where to keep passwords. */
export const keptPassword: Record<Level, Puzzle> = {
  easy: {
    kind: 'one',
    title: 'Drzwi zapominalskie',
    question: 'Drzwi wzdychają: „Ciągle zapominam hasła. Gdzie mam je trzymać?”',
    options: [
      { text: 'Na kartce przyklejonej do ekranu', right: false },
      { text: 'W menedżerze haseł, w którym pomoże ktoś dorosły', right: true },
      { text: 'W opisie swojego profilu', right: false },
    ],
    hints: [
      'Kto może przeczytać kartkę na ekranie? Każdy, kto przechodzi obok.',
      'Istnieją programy, które pamiętają hasła i zamykają je na klucz.',
    ],
    explanation: [
      'Menedżer haseł działa jak sejf: pamiętasz jedno mocne hasło, a on pilnuje reszty.',
    ],
  },
  hard: {
    kind: 'many',
    title: 'Drzwi zapominalskie',
    question: 'Drzwi wzdychają: „Mam 20 kont”. Zaznacz wszystkie dobre rady.',
    options: [
      { text: 'Używaj menedżera haseł.', right: true },
      { text: 'Miej jedno hasło do wszystkiego.', right: false },
      { text: 'Włącz logowanie w dwóch krokach.', right: true },
      { text: 'Wyślij hasła sobie i kolegom, żeby nie zginęły.', right: false },
    ],
    hints: [
      'Jeden wyciek nie może otwierać wszystkich drzwi naraz.',
      'Dobre rady są dwie. Jedna z nich dodaje drugi zamek.',
    ],
    explanation: [
      'Menedżer pamięta hasła za Ciebie, a logowanie w dwóch krokach zatrzyma kogoś, kto pozna hasło.',
    ],
  },
};

export function barrelDialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  const step = currentStep(barrelQuest, state)?.id;
  const lines = place.id === cooper.id ? cezarySays(step, heroName) : hatchShows(step);
  return { speaker: place.name, lines };
}

type Stage = BarrelStepId | undefined;

function cezarySays(step: Stage, heroName: string): readonly string[] {
  switch (step) {
    case 'barrels-meet':
      return [
        `${heroName}, dobrze Cię widzieć! Robię beczki. A ktoś mi je w nocy przestawia. Turla, stuka i ucieka!`,
        'Teraz stoją byle gdzie i kraty w piwnicy się nie otwierają. Za nimi wisi kawałek starego planu.',
        'Każda beczka ma swoją kamienną płytę. Beczki są puste, więc dasz radę je pchnąć. Tylko pchnąć, nie pociągnąć!',
      ];
    case 'barrels-plan':
      return [
        'Najpierw popatrz, potem pchaj. Beczka w kącie to beczka na zawsze. No, chyba że zaczniesz od nowa.',
        'Zacząć od nowa można, ile razy się chce. Ja swoją pierwszą beczkę składałem dziewięć razy!',
      ];
    case 'barrels-ending':
      return [
        'Wszystkie na miejscu! A ten kawałek planu… Tu jest strzałka. I napis: „Skarbiec”.',
        'Tyle że kupiec z legendy podobno pilnuje go do dziś. Czy to prawda? Nikt tego nie sprawdził.',
        'Weź moją najmniejszą beczułkę. Turla się przez wszystko i wszystkich!',
      ];
    default:
      return [
        'Beczki stoją jak żołnierze. Za to stukanie słychać teraz z samego środka podziemi.',
        'Masz wszystkie kawałki planu? To szukaj skarbca przy starym korytarzu.',
      ];
  }
}

const hatchShows = (step: Stage): readonly string[] =>
  step === 'barrels-meet'
    ? ['Spod klapy dobiega turlanie: brum, brum, stuk! Klapa jest zamknięta.']
    : ['Klapa jest otwarta. Na dole pachnie dębowym drewnem.'];
