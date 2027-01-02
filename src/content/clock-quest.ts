import type { HeroLook } from '../core/hero';
import type { Place } from '../core/places';
import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, unseenClues, type QuestStep, type QuestState } from '../core/quest';

/**
 * The first quest, "Zegar, który zgubił godzinę". Every historical claim here has its source in
 * docs/facts.md. The hero's gender is unknown, so no text may assume one.
 */

export type StepId = 'meet' | 'witnesses' | 'suspect' | 'message' | 'lock' | 'impostor' | 'ending';
export type PuzzleId = 'time' | 'suspect' | 'message' | 'year';
/** The fight in the tower counts as a puzzle of three parts, one for each mask. */
export const IMPOSTOR = 'impostor';

/** The message is on the hero's phone, so this place has no position on the map. */
export const PHONE = 'phone';

interface ClockStep extends QuestStep {
  readonly id: StepId;
  readonly puzzle?: { readonly id: PuzzleId | typeof IMPOSTOR; readonly at: string };
}

export const clockQuest: readonly ClockStep[] = [
  { id: 'meet', visits: ['halina'] },
  {
    id: 'witnesses',
    visits: ['zofia', 'marek', 'olek'],
    puzzle: { id: 'time', at: 'halina' },
  },
  { id: 'suspect', visits: [], puzzle: { id: 'suspect', at: 'halina' } },
  { id: 'message', visits: [], puzzle: { id: 'message', at: PHONE } },
  { id: 'lock', visits: [], clues: ['plaque'], puzzle: { id: 'year', at: 'tower-door' } },
  { id: 'impostor', visits: [], puzzle: { id: IMPOSTOR, at: 'tower-door' } },
  { id: 'ending', visits: ['halina'] },
];

/** Somewhere an arrow can lead. */
export interface Destination extends Place {
  /** For the line that shows the way, which has little room on a phone. */
  readonly shortName: string;
}

export interface QuestPlace extends Destination {
  readonly name: string;
  /** What the button says when the hero is close enough. */
  readonly action: string;
}

export interface Resident extends QuestPlace {
  readonly look: HeroLook;
}

export const residents: readonly Resident[] = [
  {
    id: 'halina',
    name: 'Pani Halina, zegarmistrzyni',
    shortName: 'Pani Halina',
    action: 'Porozmawiaj z panią Haliną',
    x: 3,
    y: 29,
    look: {
      skin: 'porcelain',
      hairStyle: 'bob',
      hairColour: 'blue',
      top: 'violet',
      trousers: 'black',
    },
  },
  {
    id: 'zofia',
    name: 'Pani Zofia, kwiaciarka',
    shortName: 'Pani Zofia',
    action: 'Porozmawiaj z panią Zofią',
    x: -18,
    y: 12,
    look: {
      skin: 'peach',
      hairStyle: 'long',
      hairColour: 'ginger',
      top: 'yellow',
      trousers: 'olive',
    },
  },
  {
    id: 'marek',
    name: 'Pan Marek, listonosz',
    shortName: 'Pan Marek',
    action: 'Porozmawiaj z panem Markiem',
    x: -6,
    y: -42,
    look: {
      skin: 'honey',
      hairStyle: 'short',
      hairColour: 'black',
      top: 'blue',
      trousers: 'denim',
    },
  },
  {
    id: 'olek',
    name: 'Olek z deskorolką',
    shortName: 'Olek',
    action: 'Porozmawiaj z Olkiem',
    x: 17,
    y: 4,
    look: {
      skin: 'peach',
      hairStyle: 'fringe',
      hairColour: 'blond',
      top: 'red',
      trousers: 'sand',
    },
  },
];

const things: readonly QuestPlace[] = [
  // The board and the door themselves are drawn by tools/city.
  {
    id: 'plaque',
    name: 'Tablica przy wieży',
    shortName: 'Tablica',
    action: 'Przeczytaj tablicę',
    x: 66,
    y: 72,
  },
  {
    id: 'tower-door',
    name: 'Drzwi wieży',
    shortName: 'Drzwi wieży',
    action: 'Podejdź do drzwi',
    x: 69,
    y: 73,
  },
];

export const questPlaces: readonly QuestPlace[] = [...residents, ...things];

export const goals: Record<StepId, string> = {
  meet: 'Zegar na ratuszu stanął! Porozmawiaj z zegarmistrzynią.',
  witnesses: 'Ustal, o której stanął zegar.',
  suspect: 'Ustal, kto wybiegł z ratusza, gdy stanął zegar.',
  message: 'Sprawdź nową wiadomość w telefonie.',
  lock: 'Otwórz drzwi ceglanej wieży. Najpierw przeczytaj tablicę.',
  impostor: 'Wejdź do wieży i zdejmij maski Podszywaczowi.',
  ending: 'Zegar ruszył! Wróć do pani Haliny.',
};

export interface Dialogue {
  readonly speaker: string;
  readonly lines: readonly string[];
}

interface Testimony {
  readonly said: readonly string[];
  /** Notes for the two puzzles: when the clock stopped, and who ran away at that moment. */
  readonly time: string;
  readonly seen: string;
}

/**
 * The clock stopped at 3:00 and its hands say so. The witnesses confirm that nobody has moved them,
 * and two of them were with the real postman when a false one left the town hall.
 */
const testimonies: Record<string, Record<Level, Testimony>> = {
  zofia: {
    easy: {
      said: [
        'Zegar ucichł, gdy układałam tulipany. Mój zegarek pokazywał 3:15, ale on śpieszy się o 15 minut!',
        'W tej samej chwili pan Marek wybiegł z ratusza. Z torby wystawał mu listek winogron.',
      ],
      time: 'Pani Zofia: zegarek pokazywał 3:15, ale śpieszy się o 15 minut.',
      seen: 'Pani Zofia: pan Marek wybiegł z ratusza. Z torby wystawał mu listek winogron.',
    },
    hard: {
      said: [
        'Zegar ucichł, gdy układałam tulipany. Mój zegarek pokazywał wtedy 2:50.',
        'Czy chodzi dobrze? Hm, gdy radio podało godzinę 2:00, on pokazywał 1:50.',
        'W tej samej chwili pan Marek wybiegł z ratusza. Zawołał: „Dzień dobry, pani Krysiu!” Dziwne, przecież zna mnie od lat.',
      ],
      time: 'Pani Zofia: zegarek pokazywał 2:50. O 2:00 według radia pokazywał 1:50.',
      seen: 'Pani Zofia: pan Marek wybiegł z ratusza i zawołał do niej „pani Krysiu”.',
    },
  },
  marek: {
    easy: {
      said: [
        'Niosłem list, a tu nagle cisza! Spojrzałem na zegarek: 2:50. Ale on spóźnia się o 10 minut.',
        'Stałem wtedy z Olkiem, daleko od ratusza. Pokazywał mi swoją deskorolkę.',
      ],
      time: 'Pan Marek: zegarek pokazywał 2:50, ale spóźnia się o 10 minut.',
      seen: 'Pan Marek: stał wtedy z Olkiem, daleko od ratusza.',
    },
    hard: {
      said: [
        'Wyszedłem z listami punktualnie o 14:05.',
        'Pierwsza ulica zajęła mi 25 minut, a druga pół godziny. Oddałem ostatni list i wtedy zegar ucichł.',
        'Ten list był dla Olka. Staliśmy razem, daleko od ratusza.',
      ],
      time: 'Pan Marek: wyszedł o 14:05, potem 25 minut i jeszcze pół godziny.',
      seen: 'Pan Marek: oddawał wtedy list Olkowi, daleko od ratusza.',
    },
  },
  olek: {
    easy: {
      said: [
        'Ja wiem! Zegar stanął o trzeciej! Wskazówki się zatrzymały, więc wciąż pokazują tamtą chwilę.',
        'Gdzie byłem? Z panem Markiem, daleko od ratusza. Spodobała mu się moja deskorolka!',
      ],
      time: 'Olek: o 3:00, bo zatrzymane wskazówki wciąż pokazują tamtą chwilę.',
      seen: 'Olek: pokazywał wtedy panu Markowi deskorolkę, daleko od ratusza.',
    },
    hard: {
      said: [
        'Mój telefon pokazywał wtedy 16:00.',
        'Aha, mam w nim czas z Wilna, bo gram z kuzynką, która tam mieszka. U niej jest zawsze o godzinę później niż u nas.',
        'Pan Marek właśnie dawał mi list. Sprawdź, mam go jeszcze w kieszeni!',
      ],
      time: 'Olek: telefon pokazywał 16:00, ale to czas z Wilna, o godzinę późniejszy.',
      seen: 'Olek: dostał wtedy list od pana Marka, daleko od ratusza.',
    },
  },
};

const notesFor = (level: Level, about: 'time' | 'seen'): string[] =>
  Object.values(testimonies).map((versions) => versions[level][about]);

const TOWER_NOTE = 'Zegar na ratuszu: wskazówki stoją na 3:00.';

const TIME_EXPLANATION = [
  'Zegar stanął o 3:00, dokładnie tak, jak pokazują wskazówki. Zatrzymany zegar zostaje na chwili, w której stanął.',
];

const SUSPECT_EXPLANATION = [
  'Nikt nie może być w dwóch miejscach naraz. Pan Marek był z Olkiem, więc z ratusza wybiegł ktoś przebrany za niego. Podszywacz!',
  'W internecie bywa tak samo. Znajome imię i zdjęcie nie dowodzą, kto naprawdę pisze.',
];

const MESSAGE_EXPLANATION = [
  'To oszustwo! Znowu ktoś udaje kogoś innego. Taka próba wyłudzenia nazywa się phishing. Prawdziwy urząd nie prosi o hasło w wiadomości.',
  'Gdy dostaniesz coś takiego, nie klikaj i pokaż to dorosłemu. Podejrzany SMS można też przesłać za darmo na numer 8080, do zespołu CERT Polska.',
  'Nadawca niechcący dołączył zdjęcie: wysoka wieża z cegły. Tam trzeba go szukać!',
];

const YEAR_EXPLANATION = [
  'Zamek klika. Rok 1487 się zgadza: wtedy wieża wzmocniła Nową Bramę w murach miasta.',
  'Historycy wciąż się o to spierają. Niektórzy podają lata 1479–1480. Tak bywa, gdy zdarzenie jest bardzo dawne.',
];

export const puzzles: Record<PuzzleId, Record<Level, Puzzle>> = {
  time: {
    easy: {
      kind: 'one',
      title: 'Kiedy stanął zegar?',
      question: 'O której naprawdę stanął zegar na ratuszu?',
      notes: [TOWER_NOTE, ...notesFor('easy', 'time')],
      options: [
        { text: '2:50', right: false },
        { text: '3:00', right: true },
        { text: '3:15', right: false },
        { text: '3:30', right: false },
      ],
      hints: [
        'Zatrzymany zegar pokazuje chwilę, w której stanął. Sprawdź, czy świadkowie to potwierdzają.',
        'Zegarek, który się śpieszy, pokazuje za dużo. Odejmij minuty. Gdy się spóźnia, dodaj.',
        'Od 3:15 odejmij 15 minut. Do 2:50 dodaj 10 minut. Co wychodzi?',
      ],
      explanation: [
        ...TIME_EXPLANATION,
        'Dwa zegarki mówiły co innego, ale po poprawieniu oba wskazują 3:00. Nikt więc nie przestawił wskazówek.',
      ],
    },
    hard: {
      kind: 'one',
      title: 'Kiedy stanął zegar?',
      question:
        'Policz godzinę według każdego świadka. Czyje zeznanie nie zgadza się z zegarem na wieży?',
      notes: [TOWER_NOTE, ...notesFor('hard', 'time')],
      options: [
        { text: 'Pani Zofii', right: false },
        { text: 'Pana Marka', right: false },
        { text: 'Olka', right: false },
        { text: 'Niczyje, zegar stanął o 3:00', right: true },
      ],
      hints: [
        'Policz osobno dla każdego świadka. Pamiętaj, że 15:00 to trzecia po południu.',
        'Zegarek pani Zofii o 2:00 pokazywał 1:50. O ile minut się spóźnia?',
        'Pan Marek: 14:05 i 25 minut to 14:30. Dodaj jeszcze pół godziny.',
      ],
      explanation: [
        ...TIME_EXPLANATION,
        'Troje świadków potwierdza to niezależnie od siebie, więc nikt nie przestawił wskazówek. Tak pracują też historycy.',
      ],
    },
  },
  suspect: {
    easy: {
      kind: 'one',
      title: 'Kto wybiegł z ratusza?',
      question: 'Kto wybiegł z ratusza o 3:00, gdy stanął zegar?',
      notes: notesFor('easy', 'seen'),
      options: [
        { text: 'Pan Marek', right: false },
        { text: 'Olek', right: false },
        { text: 'Ktoś przebrany za pana Marka', right: true },
        { text: 'Pani Zofia', right: false },
      ],
      hints: [
        'Gdzie był wtedy pan Marek? Kto jeszcze to potwierdza?',
        'Czy można być w dwóch miejscach naraz?',
      ],
      explanation: SUSPECT_EXPLANATION,
    },
    hard: {
      kind: 'many',
      title: 'Kto wybiegł z ratusza?',
      question: 'Zaznacz 2 dowody, że listonosz przy ratuszu nie był panem Markiem.',
      notes: notesFor('hard', 'seen'),
      options: [
        { text: 'Miał taką samą bluzę jak pan Marek.', right: false },
        { text: 'Olek był w tej samej chwili z panem Markiem.', right: true },
        { text: 'Niósł torbę na listy.', right: false },
        { text: 'Pomylił imię pani Zofii.', right: true },
        { text: 'Bardzo się śpieszył.', right: false },
      ],
      hints: [
        'Dowód to coś, czego nie da się pogodzić z prawdziwym panem Markiem.',
        'Bluzę i torbę łatwo podrobić, a śpieszyć się może każdy. Takie ślady niczego nie rozstrzygają.',
        'Kto widział pana Marka gdzie indziej? I czego prawdziwy pan Marek by nie pomylił?',
      ],
      explanation: SUSPECT_EXPLANATION,
    },
  },
  message: {
    easy: {
      kind: 'many',
      title: 'Wiadomość „od ratusza”',
      question: 'Coś tu nie pasuje. Zaznacz 3 zdania, które zdradzają oszusta.',
      options: [
        { text: 'Dzień dobry!', right: false },
        { text: 'Zegar na wieży nie działa.', right: false },
        { text: 'Masz tylko 5 minut na odpowiedź!', right: true },
        { text: 'Podaj hasło do swojego telefonu.', right: true },
        { text: 'Kliknij tutaj: ratvsz-nagroda.example', right: true },
      ],
      hints: [
        'Oszust chce, żeby ktoś działał szybko i bez zastanowienia.',
        'Hasło jest jak klucz do domu. Kto o nie prosi, ten nie ma dobrych zamiarów.',
        'Przeczytaj adres litera po literze. Czy tak się pisze „ratusz”?',
      ],
      explanation: MESSAGE_EXPLANATION,
    },
    hard: {
      kind: 'many',
      title: 'Wiadomość „od ratusza”',
      question: 'Zaznacz wszystkie fragmenty, które zdradzają oszusta. Uważaj, nie każdy jest zły.',
      options: [
        { text: 'Dzień dobry! Zegar na wieży nie działa.', right: false },
        { text: 'Ratusz mieści się na Starym Rynku.', right: false },
        { text: 'Odpowiedz w ciągu 5 minut, inaczej zablokujemy Ci telefon.', right: true },
        { text: 'Potwierdź swoje hasło, a naprawimy zegar.', right: true },
        { text: 'Za pomoc czeka nagroda: 1000 zł.', right: true },
        { text: 'Zaloguj się: ratusz.kontopomoc.example', right: true },
        { text: 'Nie mów o tym nikomu dorosłemu.', right: true },
      ],
      hints: [
        'Oszust straszy, kusi, pogania i każe trzymać rzecz w tajemnicy.',
        'Prawdziwe zdania służą oszustowi do zdobycia zaufania. Same w sobie nic nie zdradzają.',
        'W adresie najważniejszy jest wyraz tuż przed końcówką. Tu jest to „kontopomoc”, a nie „ratusz”. Razem jest 5 śladów.',
      ],
      explanation: MESSAGE_EXPLANATION,
    },
  },
  year: {
    easy: {
      kind: 'number',
      title: 'Zamek w drzwiach wieży',
      question: 'Zamek ma cztery kółka z cyframi. Nad nimi napis: „W którym roku powstałam?”',
      label: 'Rok',
      answer: '1487',
      hints: [
        'Odpowiedź jest na tablicy, kilka kroków na lewo od drzwi.',
        'Na tablicy są dwie liczby. Jedna to wysokość w metrach, a druga to rok.',
        'Szukany rok zaczyna się od 14.',
      ],
      explanation: YEAR_EXPLANATION,
    },
    hard: {
      kind: 'number',
      title: 'Zamek w drzwiach wieży',
      question: 'Zamek ma cztery kółka z cyframi. Nad nimi napis: „W którym roku powstałam?”',
      label: 'Rok, cyframi arabskimi',
      answer: '1487',
      hints: [
        'Rok jest na tablicy, kilka kroków na lewo od drzwi. Zapisano go po rzymsku.',
        'M to 1000, D to 500, C to 100, L to 50, X to 10, V to 5, a I to 1.',
        'Mniejsza liczba przed większą oznacza odejmowanie, więc CD to 400. Dalej: LXXX to 80.',
      ],
      explanation: YEAR_EXPLANATION,
    },
  },
};

const PLAQUE: Record<Level, readonly string[]> = {
  easy: [
    'Wieża Łazienna. Zbudowana w 1487 roku. Wysokość: 35 metrów.',
    'Broniła Nowej Bramy. Nazwę dała jej łaźnia, która stała w pobliżu.',
    'Wiele osób mówi na nią „Wieża Głodowa”.',
  ],
  hard: [
    'Wieża Łazienna. Zbudowana w roku MCDLXXXVII. Wysokość: 35 metrów.',
    'Broniła Nowej Bramy. Nazwę dała jej łaźnia, która stała w pobliżu.',
    'Często nazywa się ją „Wieżą Głodową”. Część historyków uważa to za pomyłkę: ich zdaniem Wieża Głodowa stała obok i rozebrano ją w XVIII wieku.',
  ],
};

export const levelTexts = {
  question: 'Jakie zagadki wybierasz?',
  easy: 'Łatwiejsze (8–10 lat)',
  hard: 'Trudniejsze (11–14 lat)',
} as const;

/** What the hero reads or hears at a place, given how far the quest has gone. */
export function dialogueAt(place: QuestPlace, state: QuestState, heroName: string): Dialogue {
  const level = state.level ?? 'easy';
  const step = currentStep(clockQuest, state)?.id;
  const lines = linesAt(place.id, step, state, level, heroName);
  return { speaker: place.name, lines };
}

function linesAt(
  place: string,
  step: StepId | undefined,
  state: QuestState,
  level: Level,
  heroName: string,
): readonly string[] {
  switch (place) {
    case 'halina':
      return halinaSays(step, state, heroName);
    case 'plaque':
      return PLAQUE[level];
    case 'tower-door':
      return doorSays(step, unseenClues(clockQuest, state).length === 0);
    default:
      return witnessSays(place, step, level);
  }
}

function halinaSays(
  step: StepId | undefined,
  state: QuestState,
  heroName: string,
): readonly string[] {
  switch (step) {
    case 'meet':
      return [
        `Cześć, ${heroName}! Dobrze, że jesteś. Zegar na ratuszu stanął wczoraj po południu!`,
        'W dodatku zniknął mały bachusik, który pilnował w mieście czasu.',
        'Wskazówki stoją na trzeciej. Tylko czy nikt ich potem nie przestawił?',
        'Troje świadków słyszało, jak zegar ucichł, ale każdy podaje inną godzinę. Sprawdzisz to?',
      ];
    case 'witnesses':
      return state.visited.length < 3
        ? ['Porozmawiaj z panią Zofią, panem Markiem i Olkiem. Żółte strzałki pokażą Ci drogę.']
        : ['Masz już wszystkie zeznania? Świetnie. Policzmy to razem.'];
    case 'suspect':
      return [
        'A więc trzecia, wskazówki mówią prawdę! W tej samej chwili ktoś wybiegł z ratusza.',
        'Pewnie zabrał bachusika. Kto to był? Zajrzyjmy jeszcze raz do zeznań.',
      ];
    case 'message':
      return ['Telefon Ci zadzwonił. Zajrzyj do niego, ale ostrożnie.'];
    case 'lock':
      return [
        'Wysoka wieża z cegły? To Wieża Łazienna przy placu Pocztowym, na południowy wschód stąd.',
        'Obok drzwi stoi tablica. Przeczytaj ją uważnie.',
      ];
    case 'impostor':
      return [
        'Drzwi wieży otwarte? Brawo! Uważaj na tego, kto siedzi w środku. Podobno umie udawać każdego.',
      ];
    case 'ending':
      return [
        'Tik-tak! Słyszysz? Zegar znowu chodzi, a bachusik wrócił na miejsce. Dziękuję Ci!',
        'Pan Marek śmieje się, że jego sobowtór mógł chociaż roznieść listy.',
        'Tylko… spójrz na wieżę. Zamiast godziny widać na niej liczbę: 1852.',
        'To nie godzina, to rok! Zegar chce nam coś pokazać. Muszę to zbadać.',
        'Odpocznij i pozwiedzaj miasto. Gdy rozgryzę tę zagadkę, znowu będę potrzebować Twojej pomocy.',
      ];
    default:
      return ['Wciąż badam rok 1852 na zegarze. Mam już pewien pomysł…'];
  }
}

function doorSays(step: StepId | undefined, hasReadBoard: boolean): readonly string[] {
  if (step === 'lock') {
    return hasReadBoard
      ? ['Ciężkie drzwi. Trzyma je zamek z cyframi.']
      : [
          'Ciężkie drzwi. Trzyma je zamek z cyframi, a nad nim napis: „W którym roku powstałam?”',
          'Skąd to wiedzieć? Rozejrzyj się wokół wieży. Gdzieś blisko musi być o niej informacja.',
        ];
  }
  if (step === 'impostor') {
    return [
      'Drzwi są otwarte. W środku ktoś chichocze, raz głosem pana Marka, a raz Twoim własnym…',
      'To Podszywacz! Bańki go męczą, a dobre odpowiedzi zdejmują mu maski. Ma ich trzy.',
    ];
  }
  if (step === 'ending' || !step)
    return ['W wieży jest cicho i pusto. Na podłodze leżą trzy maski.'];
  return ['Drzwi są zamknięte. Ze środka słychać ciche tykanie.'];
}

function witnessSays(place: string, step: StepId | undefined, level: Level): readonly string[] {
  if (step === 'witnesses') return testimonies[place]?.[level].said ?? [];
  if (step === 'meet')
    return ['Coś dziwnego dzieje się z zegarem. Zapytaj panią Halinę przy ratuszu.'];
  if (step && step !== 'ending') return ['Powodzenia! Całe miasto czeka, aż zegar znowu ruszy.'];
  return ['Zegar znowu chodzi! Całe miasto mówi o Twojej przygodzie w wieży.'];
}
