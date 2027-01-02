import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, type QuestState, type QuestStep } from '../core/quest';
import type { CellarPlan } from '../core/underground';
import type { Dialogue, QuestPlace, Resident } from './clock-quest';

/**
 * The seventh quest, "Kto zgasił światło?", with the dark cellar. The hero gets a lantern that also
 * uncovers signs in the other cellars. The cellar and Pani Róża are invented. What she says about
 * real bats and real cellars has its sources in docs/facts.md.
 */

export type DarkStepId = 'dark-meet' | 'dark-plan' | 'dark-ending';
export type DarkPuzzleId = 'cool-cellar';
export const DARK_PLAN = 'dark-map';
/** From this step on the hero carries the lantern. */
export const LANTERN_STEP: DarkStepId = 'dark-meet';

interface DarkStep extends QuestStep {
  readonly id: DarkStepId;
  readonly puzzle?: { readonly id: DarkPuzzleId | typeof DARK_PLAN; readonly at: string };
}

export const darkQuest: readonly DarkStep[] = [
  { id: 'dark-meet', visits: ['roza'] },
  { id: 'dark-plan', visits: [], puzzle: { id: DARK_PLAN, at: 'dark-hatch' } },
  { id: 'dark-ending', visits: ['roza'], puzzle: { id: 'cool-cellar', at: 'roza' } },
];

export const batExpert: Resident = {
  id: 'roza',
  name: 'Pani Róża, badaczka nietoperzy',
  shortName: 'Pani Róża',
  action: 'Porozmawiaj z panią Różą',
  x: 17,
  y: 43,
  look: {
    skin: 'honey',
    hairStyle: 'bob',
    hairColour: 'black',
    top: 'yellow',
    trousers: 'black',
  },
};

/** The hatch itself is drawn by tools/city. */
export const darkHatch: QuestPlace = {
  id: 'dark-hatch',
  name: 'Klapa bez światła',
  shortName: 'Klapa bez światła',
  action: 'Zejdź do ciemnej piwnicy',
  x: 20,
  y: 43,
};

export const darkPlaces: readonly QuestPlace[] = [batExpert, darkHatch];

export const darkGoals: Record<DarkStepId, string> = {
  'dark-meet': 'W pewnej piwnicy zgasły lampy. Porozmawiaj z panią Różą.',
  'dark-plan': 'Zapal trzy lampy w ciemnej piwnicy i znajdź kawałek planu.',
  'dark-ending': 'Pokaż kawałek planu pani Róży.',
};

/** Three lamps open the gate to the plan. They stay lit, so the way back is always brighter. */
export const darkCellar: CellarPlan = {
  rows: [
    '###P################t####',
    '#......####...####......#',
    '#..5...####.m.####...6..#',
    '#......####...####......#',
    '#......#####Y#####......#',
    '####.####.......####.####',
    '#...........b...........#',
    '#..####...........####..#',
    '#..#..#..##...##..#..#..#',
    '#..#.c#..#.....#..#n.#..#',
    '#..#..#..#..7..#..#..#..#',
    '#..##S#..#.....#..#.##..#',
    '#........##...##........#',
    '#.......................#',
    '############E############',
  ],
  mechanism: {
    easy: { open: [], levers: {}, lamps: ['Y'] },
    hard: { open: [], levers: {}, lamps: ['Y'] },
  },
  opponents: [
    { kind: 'bat', x: 5, y: 6 },
    { kind: 'bat', x: 19, y: 6 },
    { kind: 'bat', x: 2, y: 9 },
    { kind: 'bat', x: 22, y: 10 },
  ],
  food: [
    { kind: 'apple', x: 22, y: 13 },
    { kind: 'carrot', x: 7, y: 9 },
  ],
};

const DARK_NOTE = [
  '„Trzy lampy otwierają kratę: dwie w rogach na górze, jedna pośrodku. PS Komuś pękła ściana? Mnie też!”',
  '„Ściany i sklepienie są z cegły, a nad nimi leży gruba warstwa ziemi. Ziemia nagrzewa się bardzo powoli.”',
  '„Dlatego latem jest tu chłodno, a zimą nic nie zamarza. Beczki to lubią. Nietoperze też.”',
];
export const darkNote: Record<Level, readonly string[]> = { easy: DARK_NOTE, hard: DARK_NOTE };

export const coolCellarPuzzle: Record<Level, Puzzle> = {
  easy: {
    kind: 'one',
    title: 'Chłodna sprawa',
    question: 'Na dworze jest upał, a w głębokiej piwnicy chłodno. Dlaczego?',
    options: [
      { text: 'Bo jest tam ciemno.', right: false },
      { text: 'Bo ziemia wokół nagrzewa się bardzo powoli.', right: true },
      { text: 'Bo nietoperze machają skrzydłami.', right: false },
    ],
    hints: [
      'W ciemnym pokoju na poddaszu latem też jest gorąco.',
      'Pomyśl, co otacza piwnicę ze wszystkich stron. Pisze o tym kartka w piwnicy.',
    ],
    explanation: [
      'Gruba warstwa ziemi działa jak kołdra: upał i mróz docierają do piwnicy bardzo powoli.',
      'Dlatego przez cały rok jest tam prawie tak samo.',
    ],
  },
  hard: {
    kind: 'many',
    title: 'Chłodna sprawa',
    question: 'Zaznacz wszystko, co pomaga utrzymać w piwnicy tę samą temperaturę przez cały rok.',
    options: [
      { text: 'Gruba warstwa ziemi nad sklepieniem', right: true },
      { text: 'Duże okna od południa', right: false },
      { text: 'Grube ceglane mury', right: true },
      { text: 'Drzwi otwarte na oścież w upał', right: false },
      { text: 'Duża głębokość', right: true },
    ],
    hints: [
      'Szukaj tego, co oddziela piwnicę od upału i mrozu.',
      'Okna i otwarte drzwi wpuszczają ciepłe powietrze.',
      'Dobre odpowiedzi są trzy.',
    ],
    explanation: [
      'Ziemia i grube mury nagrzewają się i stygną bardzo powoli. Im głębiej, tym mniej czuć upał i mróz.',
      'Słońce i ciepłe powietrze szybko zepsułyby ten spokój.',
    ],
  },
};

export function darkDialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  const step = currentStep(darkQuest, state)?.id;
  const lines = place.id === batExpert.id ? rozaSays(step, heroName) : hatchShows(step);
  return { speaker: place.name, lines };
}

type Stage = DarkStepId | undefined;

function rozaSays(step: Stage, heroName: string): readonly string[] {
  switch (step) {
    case 'dark-meet':
      return [
        `Ciii, ${heroName}… Badam nietoperze. W tej piwnicy mieszka banda wyjątkowych łobuzów: ukradły mi czapkę i pogasiły lampy!`,
        'Coś tam jeszcze stuka. A na ścianie wisi podobno kawałek starego planu.',
        'Proszę, to moja latarka na korbkę. Nigdy nie gaśnie! Odsłania też znaki namalowane świecącą farbą.',
        'Takie znaki widziano też w innych piwnicach. Zajrzyj tam z latarką!',
      ];
    case 'dark-plan':
      return [
        'Zapal trzy lampy. Wtedy otworzy się krata. Zapalona lampa już nie zgaśnie.',
        'Moje łobuzy lubią zaczepiać. Bańka wystarczy, żeby odleciały spać. Prawdziwych nietoperzy nigdy nie wolno zaczepiać!',
      ];
    case 'dark-ending':
      return [
        'Światło i kawałek planu! A czapka? Wisi do góry nogami, jak nietoperz. Niech im zostanie.',
        'Pamiętaj: prawdziwe nietoperze są pod ochroną. Zimą śpią w piwnicach i nie wolno ich budzić, bo tracą siły potrzebne do wiosny.',
        'Mam jeszcze jedno pytanie. Odpowiesz i dostaniesz kask z lampką!',
      ];
    default:
      return [
        'Moje łobuzy śpią już głowami w dół. Dobranoc!',
        'Świecące znaki to litery. Ktoś ułożył z nich hasło. Tylko do czego?',
      ];
  }
}

const hatchShows = (step: Stage): readonly string[] =>
  step === 'dark-meet'
    ? [
        'Klapa jest uchylona, ale w środku nic nie widać. Bez światła lepiej tam nie schodzić. Może pani Róża obok pożyczy latarkę?',
      ]
    : ['Latarka świeci jasno. W dole coś szeleści i stuka.'];
