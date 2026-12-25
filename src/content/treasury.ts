import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, type QuestState, type QuestStep } from '../core/quest';
import type { AskingSign, CellarPlan, Whisper } from '../core/underground';
import type { Dialogue, QuestPlace, Resident } from './clock-quest';

/**
 * The ninth quest, "Szept skarbca", with the last cellar. It puts together what the others teach
 * one by one, and ends with the difference between a legend and a fact. The treasury, Pani
 * Stefania and the chronicle are invented. The ghost of the merchant is a legend, and the facts he
 * asks about have their sources in docs/facts.md.
 */

export type TreasureStepId = 'treasure-meet' | 'treasure-found' | 'treasure-ending';
export const TREASURE = 'treasure-book';

interface TreasureStep extends QuestStep {
  readonly id: TreasureStepId;
  readonly puzzle?: { readonly id: typeof TREASURE; readonly at: string };
}

export const treasureQuest: readonly TreasureStep[] = [
  { id: 'treasure-meet', visits: ['stefania'] },
  { id: 'treasure-found', visits: [], puzzle: { id: TREASURE, at: 'treasure-hatch' } },
  { id: 'treasure-ending', visits: ['stefania'] },
];

/** The steps that give the pieces of the plan, with the place where each one begins. */
export const planPieces = {
  'levers-plan': 'pani Bogna i piwnica z dźwigniami',
  'keys-plan': 'pan Leon i piwnica z kluczami',
  'dark-plan': 'pani Róża i ciemna piwnica',
  'barrels-plan': 'pan Cezary i piwnica z beczkami',
} as const;

const missingPieces = ({ done }: QuestState): readonly string[] =>
  Object.entries(planPieces).flatMap(([step, where]) => (done.includes(step) ? [] : [where]));

/** The treasury opens for those who have the whole plan. */
export const hasWholePlan = (state: QuestState): boolean => missingPieces(state).length === 0;

export const chronicler: Resident = {
  id: 'stefania',
  name: 'Pani Stefania, kronikarka',
  shortName: 'Pani Stefania',
  action: 'Porozmawiaj z panią Stefanią',
  x: -56,
  y: 45,
  look: {
    skin: 'porcelain',
    hairStyle: 'bob',
    hairColour: 'black',
    top: 'blue',
    trousers: 'burgundy',
  },
};

/** The hatch itself is drawn by tools/city. */
export const treasureHatch: QuestPlace = {
  id: 'treasure-hatch',
  name: 'Klapa z koroną',
  shortName: 'Klapa z koroną',
  action: 'Zejdź do skarbca',
  x: -53,
  y: 45,
};

export const treasurePlaces: readonly QuestPlace[] = [chronicler, treasureHatch];

export const treasureGoals: Record<TreasureStepId, string> = {
  'treasure-meet': 'Czy skarb kupca istnieje? Porozmawiaj z panią Stefanią.',
  'treasure-found': 'Zbierz cztery kawałki planu i zejdź do skarbca. Słuchaj ścian!',
  'treasure-ending': 'Pokaż kronikę kupca pani Stefanii.',
};

/**
 * The hall is at the bottom. The lever opens the way to the red key in the east, the key opens the
 * barrels in the west, and the barrels and three lamps open the two gates in front of the vault.
 */
export const treasury: CellarPlan = {
  rows: [
    '###############################',
    '###########.........###......##',
    '###########....m....###..c...##',
    '############0##d##########S####',
    '###########.........##........#',
    '###########b.......b##......r.#',
    '###########.........##........#',
    '###############M######........#',
    '####9##########Y#########Z#####',
    '#........######.#########.#####',
    '#........###8##V##P###........#',
    '#........##.........##......2.#',
    '#.........R.........X.........#',
    '#6.......##.1.....7.##.5....b.#',
    '#........##n.......b##........#',
    '###############E###############',
  ],
  mechanism: {
    easy: {
      open: ['Z'],
      levers: { 1: ['X'] },
      lamps: ['V'],
      barrels: [
        {
          start: [
            { x: 4, y: 11 },
            { x: 6, y: 12 },
          ],
          plates: [
            { x: 2, y: 11 },
            { x: 6, y: 10 },
          ],
          gate: 'Y',
        },
      ],
    },
    // The second lever has to be pulled twice, or the hero comes back to a closed gate.
    hard: {
      open: ['Z'],
      levers: { 1: ['X', 'Z'], 2: ['X', 'Z'] },
      lamps: ['V'],
      barrels: [
        {
          start: [
            { x: 4, y: 11 },
            { x: 5, y: 11 },
            { x: 6, y: 12 },
          ],
          plates: [
            { x: 2, y: 10 },
            { x: 7, y: 10 },
            { x: 4, y: 13 },
          ],
          gate: 'Y',
        },
      ],
    },
  },
  opponents: [
    { kind: 'bat', x: 7, y: 9 },
    { kind: 'rat', x: 27, y: 12 },
    { kind: 'bat', x: 23, y: 5 },
    { kind: 'rat', x: 24, y: 10 },
  ],
  food: [
    { kind: 'apple', x: 18, y: 11 },
    { kind: 'carrot', x: 29, y: 14 },
    { kind: 'apple', x: 12, y: 6 },
  ],
};

const TREASURY_NOTE = [
  '„Tu jest wszystko naraz: dźwignia, klucz, beczki i ciemność. Po kolei! Najpierw dźwignia.”',
  '„Dwie kraty strzegą drzwi. Jedną otwierają beczki, a drugą trzy zapalone lampy.”',
  '„Nie wiesz, co dalej? Przyłóż ucho do ściany. Tutaj ściany naprawdę szepczą.”',
];
export const treasuryNote: Record<Level, readonly string[]> = {
  easy: TREASURY_NOTE,
  hard: [
    ...TREASURY_NOTE,
    '„PS Każda dźwignia rusza zieloną i żółtą kratą naraz. Czasem trzeba pociągnąć i wrócić.”',
  ],
};

export const whispers: Record<Whisper, readonly string[]> = {
  8: [
    'Szszsz… Hasło ma pięć liter. Świecą w pięciu miejscach pod miastem…',
    'Zacznij od piwnicy z dźwigniami, a skończ w starym korytarzu…',
  ],
  9: [
    'Szszsz… Prawdziwy kupiec Seydel zbudował piwnicę w 1786 roku. To zapisano…',
    'A o mnie tylko się opowiada…',
  ],
  0: [
    'Szszsz… W 1826 roku powstała w mieście wytwórnia wina z bąbelkami. To fakt…',
    'Duch, złoto i tajemne tunele? O tym mówi tylko legenda…',
  ],
};

/** The door of the vault and the ghost in front of the treasure. */
export const treasuryQuestions: Record<AskingSign, Record<Level, Puzzle>> = {
  M: {
    easy: {
      kind: 'one',
      title: 'Drzwi skarbca',
      question: 'Jakie słowo ułożysz ze świecących liter S, Z, E, P i T?',
      options: [
        { text: 'SZEPT', right: true },
        { text: 'SKARB', right: false },
        { text: 'KORONA', right: false },
      ],
      hints: [
        'Każda litera musi być użyta dokładnie raz.',
        'Tak mówi ktoś, kto nie chce, żeby słyszeli go inni.',
      ],
      explanation: ['SZEPT! Takie krótkie słowo to słabe hasło do konta, ale drzwi są już stare.'],
    },
    hard: {
      kind: 'one',
      title: 'Drzwi skarbca',
      question: 'Ułóż hasło ze świecących liter z wszystkich pięciu miejsc pod miastem.',
      options: [
        { text: 'STEPY', right: false },
        { text: 'SZEPT', right: true },
        { text: 'ZESPÓŁ', right: false },
        { text: 'SPRZĘT', right: false },
      ],
      hints: [
        'Znalezione litery są w menu, w kolekcjach. Świecą tylko w świetle latarki.',
        'Dźwignie, klucze, ciemność, beczki, korytarz: S, Z, E, P, T.',
      ],
      explanation: ['SZEPT! Prawdziwe hasło powinno być dużo dłuższe i nie być zwykłym słowem.'],
    },
  },
  d: {
    easy: {
      kind: 'one',
      title: 'Pytanie ducha kupca',
      question:
        'Duch wzdycha: „Stukam i stukam, żeby ktoś mnie wysłuchał! Podobno mam tu górę złota. Jak sprawdzić, czy to prawda?”',
      options: [
        { text: 'Jeśli wszyscy tak mówią, to musi być prawda.', right: false },
        { text: 'Porównać kilka źródeł, na przykład książkę i muzeum.', right: true },
        { text: 'Obejrzeć jeden śmieszny filmik.', right: false },
      ],
      hints: [
        'Legendę powtarza wiele osób, a i tak pozostaje legendą.',
        'Im więcej niezależnych źródeł mówi to samo, tym lepiej.',
      ],
      explanation: [
        'Duch kłania się: „Nareszcie ktoś, kto sprawdza! Złota nie ma. Jest coś lepszego. Zapraszam!”',
      ],
    },
    hard: {
      kind: 'many',
      title: 'Pytanie ducha kupca',
      question:
        'Duch wzdycha: „Stukam i stukam, a wszyscy mylą fakty z legendą!” Zaznacz same fakty.',
      options: [
        { text: 'Kupiec Seydel zbudował piwnicę w 1786 roku.', right: true },
        { text: 'Pod rynkiem błąka się duch kupca.', right: false },
        { text: 'W 1826 roku powstała tu wytwórnia wina z bąbelkami.', right: true },
        { text: 'W beczkach pod rynkiem jest ukryte złoto.', right: false },
      ],
      hints: [
        'Ściany skarbca szeptały o tym, co zapisano, a co się tylko opowiada.',
        'Fakty są dwa. Przy obu jest rok, który można sprawdzić.',
      ],
      explanation: [
        'Duch kłania się: „Jestem legendą i dobrze mi z tym! Złota nie ma. Jest coś lepszego. Zapraszam!”',
      ],
    },
  },
};

/** The door between the treasury and the corridor: what to do when a password gets out. */
export const leakedPassword: Record<Level, Puzzle> = {
  easy: {
    kind: 'one',
    title: 'Drzwi z przeciekiem',
    question: 'Drzwi szepczą: „Ktoś poznał moje hasło! Co mam zrobić?”',
    options: [
      { text: 'Od razu zmienić hasło i powiedzieć komuś dorosłemu', right: true },
      { text: 'Nic nie robić, może zapomni', right: false },
      { text: 'Napisać hasło na drzwiach, skoro i tak je zna', right: false },
    ],
    hints: [
      'Dopóki hasło jest to samo, ktoś obcy może wejść.',
      'Nowy zamek i pomoc dorosłego to dobry początek.',
    ],
    explanation: [
      'Po wycieku liczy się czas: nowe hasło od razu, a dorosły pomoże sprawdzić resztę.',
    ],
  },
  hard: {
    kind: 'many',
    title: 'Drzwi z przeciekiem',
    question: 'Drzwi szepczą: „Moje hasło wyciekło!” Zaznacz wszystko, co trzeba zrobić.',
    options: [
      { text: 'Zmienić hasło.', right: true },
      { text: 'Dodać na końcu starego hasła jedynkę.', right: false },
      { text: 'Zmienić je wszędzie, gdzie było takie samo.', right: true },
      { text: 'Powiedzieć o tym komuś dorosłemu.', right: true },
    ],
    hints: [
      'Ktoś, kto zna stare hasło, szybko zgadnie bardzo podobne.',
      'Trzy odpowiedzi są dobre. Pomyśl też o innych kontach.',
    ],
    explanation: [
      'Hasło, które wyciekło, jest próbowane na wielu stronach. Dlatego każde konto ma mieć własne.',
    ],
  },
};

export function treasureDialogueAt(
  place: QuestPlace,
  state: QuestState,
  heroName: string,
): Dialogue {
  const step = currentStep(treasureQuest, state)?.id;
  const lines =
    place.id === chronicler.id ? stefaniaSays(step, state, heroName) : hatchShows(step, state);
  return { speaker: place.name, lines };
}

type Stage = TreasureStepId | undefined;

const whatIsMissing = (state: QuestState): readonly string[] => {
  const missing = missingPieces(state);
  return missing.length === 0
    ? ['Masz wszystkie cztery kawałki planu! Pasują do siebie, a strzałka wskazuje klapę z koroną.']
    : [`Brakuje jeszcze kawałków planu. Szukaj tutaj: ${missing.join(', ')}.`];
};

function stefaniaSays(step: Stage, state: QuestState, heroName: string): readonly string[] {
  switch (step) {
    case 'treasure-meet':
      return [
        `Dzień dobry, ${heroName}! Spisuję historię miasta. Zbieram fakty, a legendy trzymam w osobnym zeszycie.`,
        'Najsłynniejsza legenda mówi o duchu kupca i skarbie w beczkach. A plan podziemi podobno podarto na cztery części.',
        ...whatIsMissing(state),
      ];
    case 'treasure-found':
      return [
        ...whatIsMissing(state),
        'W środku słuchaj ścian. W mieście jest prawdziwa Sala Szeptów, więc kto wie, co usłyszysz!',
      ];
    case 'treasure-ending':
      return [
        'Kronika! Czyli skarbem było to, co ktoś zapisał. Bez zapisków nie znalibyśmy żadnej historii.',
        'Tę piwnicę i kronikę wymyślono na potrzeby gry. Ale kupcy, winnice i stare piwnice naprawdę tu były.',
        'Duch chciał tylko, żeby ktoś go wysłuchał. Stukanie ucichło! Weź jego kapelusz, pasuje do odkrywcy.',
      ];
    default:
      return [
        'Pod brukiem cisza jak makiem zasiał. Czasem tylko ktoś cicho nuci z zadowolenia.',
        'Znasz legendę o swojej okolicy? Zapisz ją! I dopisz, skąd ją znasz.',
      ];
  }
}

const hatchShows = (step: Stage, state: QuestState): readonly string[] =>
  step === 'treasure-meet'
    ? ['Na klapie jest wykuta korona. Spod spodu dobiega szept, ale nie da się zrozumieć słów.']
    : ['Klapa ma cztery puste miejsca, każde w kształcie kawałka planu.', ...whatIsMissing(state)];
