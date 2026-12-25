import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, type QuestState, type QuestStep } from '../core/quest';
import type { CellarPlan } from '../core/underground';
import type { Dialogue, QuestPlace, Resident } from './clock-quest';

/**
 * The sixth quest, "Klucze pana Leona", with the second cellar and the old corridor that joins the
 * cellars. All of them are invented. The advice about passwords has its sources in docs/facts.md.
 */

export type KeyStepId = 'keys-meet' | 'keys-plan' | 'keys-ending';
export const KEYS_PLAN = 'keys-map';

interface KeyStep extends QuestStep {
  readonly id: KeyStepId;
  readonly puzzle?: { readonly id: typeof KEYS_PLAN; readonly at: string };
}

export const keyQuest: readonly KeyStep[] = [
  { id: 'keys-meet', visits: ['leon'] },
  { id: 'keys-plan', visits: [], puzzle: { id: KEYS_PLAN, at: 'keys-hatch' } },
  { id: 'keys-ending', visits: ['leon'] },
];

export const locksmith: Resident = {
  id: 'leon',
  name: 'Pan Leon, ślusarz',
  shortName: 'Pan Leon',
  action: 'Porozmawiaj z panem Leonem',
  x: -48,
  y: 70,
  look: {
    skin: 'cocoa',
    hairStyle: 'short',
    hairColour: 'black',
    top: 'blue',
    trousers: 'olive',
  },
};

/** The hatch itself is drawn by tools/city. */
export const keyHatch: QuestPlace = {
  id: 'keys-hatch',
  name: 'Klapa z trzema zamkami',
  shortName: 'Klapa z trzema zamkami',
  action: 'Zejdź do piwnicy z kluczami',
  x: -44,
  y: 70,
};

export const keyPlaces: readonly QuestPlace[] = [locksmith, keyHatch];

export const keyGoals: Record<KeyStepId, string> = {
  'keys-meet': 'Panu Leonowi ktoś pomieszał klucze. Porozmawiaj z nim.',
  'keys-plan': 'Zejdź do piwnicy z kluczami i znajdź kawałek starego planu.',
  'keys-ending': 'Pokaż kawałek planu panu Leonowi.',
};

/**
 * Keys open doors of their colour and are never used up. The gates have other colours than the keys. The way goes round the hall: west, east,
 * back west and up to the plan.
 */
export const keyCellar: CellarPlan = {
  rows: [
    '####t##################',
    '#.....###......########',
    '#..u..###..m...###..c.#',
    '#.....###......###....#',
    '#.....###......###....#',
    '###G#######U#######S###',
    '#......###...###......#',
    '#......###...###..b...#',
    '#...b..####V#P##......#',
    '#......#.......#......#',
    '#2.....R.......Z......#',
    '#......#...r.n.#....g.#',
    '#.b....#.......#1.....#',
    '###########E###########',
  ],
  mechanism: {
    easy: { open: ['Z'], levers: { 1: ['V'], 2: ['V'] } },
    hard: { open: [], levers: { 1: ['V'], 2: ['V', 'Z'] } },
  },
  opponents: [
    { kind: 'spam', x: 4, y: 7 },
    { kind: 'rat', x: 5, y: 11 },
    { kind: 'spam', x: 18, y: 9 },
    { kind: 'rat', x: 20, y: 7 },
  ],
  food: [
    { kind: 'carrot', x: 2, y: 9 },
    { kind: 'apple', x: 21, y: 6 },
  ],
};

export const keyNote: Record<Level, readonly string[]> = {
  easy: [
    '„Klucz pasuje tylko do drzwi w swoim kolorze. Klucze się nie zużywają.”',
    '„Czerwony leży w sieni. Zielony jest za żółtą kratą. Niebieski schowałem za zielonymi drzwiami.”',
    '„Obie dźwignie ruszają białą kratę. PS Na wschodzie pękła ściana. Znowu.”',
  ],
  hard: [
    '„Klucz pasuje tylko do drzwi w swoim kolorze. Klucze się nie zużywają.”',
    '„Dźwignia na zachodzie rusza dwie kraty: żółtą i białą. Dźwignia na wschodzie rusza tylko białą.”',
    '„Do planu prowadzi biała krata, a za nią niebieskie drzwi. PS Na wschodzie pękła ściana. Znowu.”',
  ],
};

/** Below the market square, from the hatch of Pan Leon to the one of Pani Bogna. */
export const corridor: CellarPlan = {
  rows: [
    '##############################A###',
    '#####################...........##',
    '###############t###K#..b........C#',
    '#############...........##########',
    '#############..n....b...##########',
    '#############...........##########',
    '####H................#############',
    '##.......b...........#############',
    '##..........######E###############',
    '###B##############################',
  ],
  mechanism: { easy: { open: [], levers: {} }, hard: { open: [], levers: {} } },
  opponents: [
    { kind: 'rat', x: 14, y: 3 },
    { kind: 'rat', x: 8, y: 6 },
    { kind: 'rat', x: 26, y: 2 },
  ],
  food: [
    { kind: 'apple', x: 22, y: 5 },
    { kind: 'carrot', x: 11, y: 8 },
  ],
};

const CORRIDOR_NOTE = [
  '„Korytarz kupców. W górę: piwnica z dźwigniami. W prawo: ciemna piwnica. W lewo: piwnica z beczkami. Na samym dole: piwnica z kluczami. Schody: do pana Wita.”',
  'Ktoś dopisał kredą: „Podobno pod całym miastem są takie korytarze. Podobno!”',
];
export const corridorNote: Record<Level, readonly string[]> = {
  easy: CORRIDOR_NOTE,
  hard: CORRIDOR_NOTE,
};

/** The door of the cellar with levers: what makes a password strong. */
export const strongPassword: Record<Level, Puzzle> = {
  easy: {
    kind: 'one',
    title: 'Drzwi na hasło',
    question: 'Drzwi mówią: „Wpuszczę tego, kto wybierze najmocniejsze hasło!” Które to?',
    options: [
      { text: '12345678', right: false },
      { text: 'Azor2015', right: false },
      { text: 'zielony kaloryfer tańczy z żyrafą', right: true },
      { text: 'qwerty', right: false },
    ],
    hints: [
      'Złodziej haseł zaczyna od tych, których używa najwięcej osób.',
      'Imię psa i rok to też łatwy cel. Dużo osób je zna.',
      'Najdłuższe hasło jest najtrudniejsze do zgadnięcia.',
    ],
    explanation: [
      'Długie hasło z kilku słów, które do siebie nie pasują, trudno zgadnąć, a łatwo zapamiętać.',
      'Tego z drzwi nie używaj, bo zna je już każdy gracz. Wymyśl własne!',
    ],
  },
  hard: {
    kind: 'many',
    title: 'Drzwi na hasło',
    question: 'Drzwi mówią: „Zaznacz wszystkie hasła, które łatwo zgadnąć!”',
    options: [
      { text: 'H@slo123', right: true },
      { text: 'siedem mokrych parasoli gra w szachy', right: false },
      { text: 'imię psa i rok urodzenia', right: true },
      { text: 'qwertyuiop', right: true },
      { text: 'borsuk pożycza rower od księżyca', right: false },
    ],
    hints: [
      'Programy do łamania haseł znają popularne słowa. Zamianę „a” na „@” też znają.',
      'Kolejne litery z klawiatury to jedno z najczęstszych haseł.',
      'Łatwe do zgadnięcia są trzy. Oba długie zdania są mocne.',
    ],
    explanation: [
      'Znaki takie jak „@” niewiele pomogą, gdy w środku jest popularne słowo. Liczy się długość.',
      'Zdanie z kilku słów, które do siebie nie pasują, jest mocne i łatwo je zapamiętać. Wymyśl własne!',
    ],
  },
};

/** The door of the cellar with keys: what to do with a password. */
export const safePassword: Record<Level, Puzzle> = {
  easy: {
    kind: 'one',
    title: 'Drzwi, które pytają',
    question: 'Drzwi mówią: „Najlepszy kolega z klasy prosi o Twoje hasło do gry. Co robisz?”',
    options: [
      { text: 'Podaję, przecież to kolega.', right: false },
      { text: 'Nie podaję. Hasło jest tylko dla mnie.', right: true },
      { text: 'Podaję, ale proszę, żeby nikomu nie mówił.', right: false },
    ],
    hints: [
      'Czy klucz do domu też dostałby każdy kolega?',
      'Kolega może kiedyś niechcący zdradzić hasło komuś jeszcze.',
    ],
    explanation: [
      'Hasło jest jak klucz do domu. Dobry kolega zrozumie, że go nie pożyczasz.',
      'Masz kłopot z hasłem albo ktoś na Ciebie naciska? Powiedz o tym rodzicom.',
    ],
  },
  hard: {
    kind: 'one',
    title: 'Drzwi, które pytają',
    question:
      'Drzwi mówią: „Z pewnej gry wyciekły hasła. Tego samego hasła używasz też do poczty. Co robisz?”',
    options: [
      { text: 'Nic. Wyciekło z gry, a nie z poczty.', right: false },
      { text: 'Zmieniam hasło tylko w grze.', right: false },
      { text: 'Zmieniam oba, każde na inne.', right: true },
      { text: 'Do obu dopisuję na końcu 1.', right: false },
    ],
    hints: [
      'Złodziej sprawdzi, czy to samo hasło nie pasuje gdzieś jeszcze.',
      'Zagrożone są oba miejsca. Mała zmiana na końcu to za mało.',
    ],
    explanation: [
      'Jedno hasło w wielu miejscach działa jak jeden klucz do wszystkich drzwi w mieście.',
      'Do każdego ważnego konta miej osobne hasło. Zmień je od razu, gdy mogło wyciec.',
    ],
  },
};

/** The door of the dark cellar: who may ask for a password. */
export const phonePassword: Record<Level, Puzzle> = {
  easy: {
    kind: 'one',
    title: 'Drzwi, które udają',
    question:
      'Drzwi piszczą: „Tu administrator gry! Podaj swoje hasło, bo stracisz konto!” Co robisz?',
    options: [
      { text: 'Szybko podaję hasło.', right: false },
      { text: 'Nie podaję. Prawdziwy administrator nigdy o nie nie pyta.', right: true },
      { text: 'Podaję tylko połowę hasła.', right: false },
    ],
    hints: [
      'Ktoś bardzo Cię pogania. Po co?',
      'Administrator może naprawić konto bez Twojego hasła.',
    ],
    explanation: [
      'Straszenie i pośpiech to sztuczka oszustów. Nikt uczciwy nie prosi o hasło w wiadomości.',
      'Brawo! Drzwi tylko sprawdzały, czy dasz się nabrać.',
    ],
  },
  hard: {
    kind: 'one',
    title: 'Drzwi, które udają',
    question:
      'Drzwi piszczą: „Tu administrator! Wysłałem Ci kod SMS. Odczytaj mi go, a odblokuję konto”. Co robisz?',
    options: [
      { text: 'Odczytuję. Kod to przecież nie hasło.', right: false },
      {
        text: 'Nie podaję kodu i sprawdzam konto, wpisując adres strony samodzielnie.',
        right: true,
      },
      { text: 'Proszę o drugi kod, żeby się upewnić.', right: false },
      { text: 'Podaję kod, ale zmieniam jedną cyfrę.', right: false },
    ],
    hints: [
      'Kod z SMS-a to drugi klucz do konta.',
      'Kto ma hasło i kod, ten wejdzie na konto zamiast Ciebie.',
    ],
    explanation: [
      'Kod jest tylko dla Ciebie, tak samo jak hasło. Kto o niego prosi, próbuje się włamać.',
      'Brawo! Drzwi tylko sprawdzały, czy dasz się nabrać.',
    ],
  },
};

export function keyDialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  const step = currentStep(keyQuest, state)?.id;
  const lines = place.id === locksmith.id ? leonSays(step, heroName) : hatchShows(step);
  return { speaker: place.name, lines };
}

type Stage = KeyStepId | undefined;

function leonSays(step: Stage, heroName: string): readonly string[] {
  switch (step) {
    case 'keys-meet':
      return [
        `Dzień dobry, ${heroName}! Dorabiam klucze od trzydziestu lat. I pierwszy raz ktoś mi je pomieszał!`,
        'Trzymałem je w piwnicy, tu obok. Nocą coś tam stukało, a rano każdy klucz leżał gdzie indziej.',
        'Został tam też kawałek starego planu podziemi. Znajdziesz go? Klucze można brać do woli.',
        'Uwaga: do piwnicy wleciały natrętne wiadomości. Pytają o hasła. Żadnej nie odpowiadaj!',
      ];
    case 'keys-plan':
      return [
        'Zapamiętaj: klucz pasuje do drzwi w swoim kolorze. Na kartce w sieni jest cała reszta.',
        'Są tam też drzwi na hasło. Prowadzą do starego korytarza. Skrócisz sobie nim drogę po mieście!',
      ];
    case 'keys-ending':
      return [
        'To ten kawałek! Patrz, korytarz biegnie pod rynkiem i łączy kilka piwnic.',
        'A tu ktoś narysował beczkę z koroną. Czyżby skarb kupca? Tak mówi legenda, a ja wierzę w klucze.',
        'Weź mój termos. W piwnicach jest chłodno, a po ciepłej herbacie szybciej wracają siły.',
      ];
    default:
      return [
        'Klucze wiszą już na swoich haczykach. A stukanie? Przeniosło się głębiej.',
        'Korzystasz ze starego korytarza? Pod ziemią nie ma świateł ani przejść dla pieszych!',
      ];
  }
}

const hatchShows = (step: Stage): readonly string[] =>
  step === 'keys-meet'
    ? ['Klapa ma trzy zamki: czerwony, zielony i niebieski. Wszystkie są zamknięte.']
    : ['Wszystkie trzy zamki są otwarte. Na dole coś brzęczy i ktoś szepcze: „Podaj hasło…”.'];
