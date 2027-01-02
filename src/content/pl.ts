import type { HeroLook, LookPart, NameProblem } from '../core/hero';
import type { SaveProblem } from '../core/save';

/**
 * Every text the player reads lives here, so wording can change without touching game code.
 * The hero's look says nothing about gender, so no text may assume one.
 */
export const texts = {
  title: 'RPGóra',
  tagline: 'Zielona Góra kryje tajemnicę.',
  continueGame: 'Graj dalej',
  newGame: 'Nowa gra',
  openFile: 'Wczytaj z pliku',
  openFileHint: 'Plik to zapis gry albo przygoda od nauczyciela.',
  adventure: 'Wróć do przygody',
  about: 'O grze',
  saveUnreadable:
    'Nie udało się odczytać zapisanej gry. Jeśli masz kopię w pliku, możesz ją wczytać.',
  status:
    'Zegar na ratuszu stanął. Sprawdź dlaczego! Uwaga na gołębie, szczury i natrętne wiadomości.',
  controls: {
    touch:
      'Chodzenie: joystick w rogu albo tam, gdzie położysz palec. Deskorolka: przycisk z obrazkiem. Do innej dzielnicy jeździ autobus.',
    keys: 'Chodzenie: strzałki lub WASD. Deskorolka: przycisk z obrazkiem albo klawisz H. Do innej dzielnicy jeździ autobus.',
  },
  mapSource: 'Mapa: © autorzy OpenStreetMap',
} as const;

export const creatorTexts = {
  headings: ['Jak wygląda Twój bohater?', 'Jak ma na imię?', 'Co umie najlepiej?'],
  step: (step: number, all: number) => `${String(step)} z ${String(all)}`,
  name: 'Imię bohatera',
  nameHint: 'Wymyśl je. Nie wpisuj swojego nazwiska.',
  turn: 'Obróć',
  surprise: 'Losuj wygląd',
  next: 'Dalej',
  done: 'Gotowe',
  back: 'Wróć',
} as const;

export const nameProblems: Record<NameProblem, string> = {
  'too-short': 'Imię musi mieć co najmniej 2 znaki.',
  'too-long': 'Imię może mieć najwyżej 16 znaków.',
  'wrong-characters': 'Zacznij od litery. Potem możesz użyć liter, cyfr, spacji i kreski.',
};

export const lookPartNames: Record<LookPart, string> = {
  skin: 'Skóra',
  hairStyle: 'Fryzura',
  hairColour: 'Kolor włosów',
  top: 'Koszulka',
  trousers: 'Spodnie',
};

export const lookOptionNames: { readonly [Part in LookPart]: Record<HeroLook[Part], string> } = {
  skin: {
    porcelain: 'Bardzo jasna',
    peach: 'Jasna',
    honey: 'Śniada',
    bronze: 'Brązowa',
    cocoa: 'Ciemnobrązowa',
  },
  hairStyle: { short: 'Krótka', fringe: 'Z grzywką', bob: 'Do ramion', long: 'Długa' },
  hairColour: {
    blond: 'Blond',
    ginger: 'Rudy',
    brown: 'Brązowy',
    black: 'Czarny',
    blue: 'Niebieski',
    pink: 'Różowy',
  },
  top: {
    green: 'Zielona',
    red: 'Czerwona',
    yellow: 'Żółta',
    blue: 'Niebieska',
    violet: 'Fioletowa',
    white: 'Biała',
  },
  trousers: {
    denim: 'Dżinsowe',
    sand: 'Piaskowe',
    black: 'Czarne',
    olive: 'Oliwkowe',
    burgundy: 'Bordowe',
  },
};

export const replaceTexts = {
  heading: 'Masz już zapisaną grę',
  warning: (name: string) => `Nowy zapis zastąpi grę, w której bohater ma na imię ${name}.`,
  backup: 'Pobierz kopię',
  confirm: 'Zastąp zapis',
  cancel: 'Wróć',
} as const;

/** The tab with what is about the game itself rather than the hero. */
export const gameTexts = {
  rows: {
    walking: 'Jak chodzić?',
    fighting: 'Jak walczyć?',
    level: { easy: 'Zagadki: łatwiejsze', hard: 'Zagadki: trudniejsze' },
    records: 'Moje rekordy',
    save: 'Zapis gry',
    truth: 'Co tu jest prawdziwe?',
    about: texts.about,
  },
  walking: {
    touch: 'Przesuwaj złote kółko albo połóż palec na mapie. Do innej dzielnicy jeździ autobus.',
    keys: 'Strzałki lub WASD, a deskorolka to klawisz H. Do innej dzielnicy jeździ autobus.',
  },
  fighting: {
    touch:
      'Rzucaj zabawkami: okrągły przycisk po prawej. Zabawkę zmienisz w plecaku. Winogrona odciągną szczury.',
    keys: 'Rzucaj zabawkami: spacja. Zabawkę zmienisz w plecaku. Winogrona (klawisz G) odciągną szczury.',
  },
  level: {
    easy: 'Dla 8–10 lat. Możesz to zmienić w każdej chwili.',
    hard: 'Dla 11–14 lat. Możesz to zmienić w każdej chwili.',
  },
  switchTo: { easy: 'Zmień na łatwiejsze', hard: 'Zmień na trudniejsze' },
  truth:
    'Zabytki i ciekawostki. Bachusiki, sportowcy i piwnice są wymyślone. Do prawdziwych piwnic nie wchodź na własną rękę.',
  autosave: 'Gra zapisuje się sama. Kopię z pliku wczytasz też na innym urządzeniu.',
  notSaved:
    'Ta przeglądarka nie pozwala zapisać gry. Pobierz kopię do pliku, zanim zamkniesz stronę.',
  backup: 'Pobierz kopię do pliku',
  about: 'Strona główna RPGóry. Gra jest zapisana, a wrócisz do niej przyciskiem „Graj dalej”.',
  aboutNotSaved:
    'Strona główna RPGóry. Otworzy się w nowej karcie, bo ta przeglądarka nie pozwala zapisać gry.',
  openAbout: 'Otwórz stronę',
} as const;

/** A file can hold a saved game or an adventure. */
export type FileProblem = SaveProblem;

export const fileProblems: Record<FileProblem, string> = {
  'not-a-save': 'To nie jest zapis gry ani przygoda albo plik jest uszkodzony.',
  'newer-version': 'Ten zapis pochodzi z nowszej wersji gry. Odśwież stronę i spróbuj jeszcze raz.',
};

export const questTexts = {
  weakConnection: 'Słaby internet. Miasto jeszcze się wczytuje, poczekaj chwilę.',
  tracker: 'Zadanie',
  direction: (arrow: string, name: string, metres: number) =>
    // The unit never goes to a line of its own.
    `${arrow} ${name}, ${String(metres)}\u00a0m`,
  way: (arrow: string, metres: number) => `${arrow} ${String(metres)} m`,
  byBus: (district: string) => `autobusem na ${district}`,
  phone: 'Otwórz telefon',
  next: 'Dalej',
  finish: 'Zamknij',
  /** Instead of `finish`, when something more than the city is behind the last line. */
  toPuzzle: 'Rozwiąż zagadkę',
  enter: 'Wejdź do środka',
} as const;

export const puzzleTexts = {
  notes: 'Notatki',
  check: 'Sprawdź',
  hint: 'Podpowiedź',
  logicOption: 'Logika: jedna z odpowiedzi na pewno odpada.',
  logicDigits: (digits: string) =>
    digits.length > 1
      ? `Logika: sprawdź wynik. Ostatnie dwie cyfry to ${digits}.`
      : `Logika: sprawdź wynik. Ostatnia cyfra to ${digits}.`,
  logicLimit: (limit: number) => `Logika: wynik jest mniejszy niż ${String(limit)}.`,
  cleverOption: 'Inteligencja: tę odpowiedź też można odrzucić.',
  cleverDigits: (digits: string) => `Inteligencja: wynik zaczyna się od ${digits}.`,
  leave: 'Wrócę później',
  solved: 'Dobrze!',
  wrong: 'Jeszcze nie. Spróbuj inaczej albo weź podpowiedź.',
  empty: 'Najpierw podaj odpowiedź.',
  easier: 'Za trudne? Łatwiejsze zagadki włączysz w plecaku, na zakładce „Gra”.',
} as const;
