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
  about: 'O grze',
  saveUnreadable:
    'Nie udało się odczytać zapisanej gry. Jeśli masz kopię w pliku, możesz ją wczytać.',
  status:
    'Zegar na ratuszu stanął. Sprawdź dlaczego! Uwaga na gołębie, szczury i natrętne wiadomości.',
  controls:
    'Klawiatura: strzałki lub WASD. Telefon: joystick w rogu albo tam, gdzie położysz palec. Hulajnoga: przycisk z obrazkiem albo klawisz H. Do innej dzielnicy jeździ autobus.',
  fighting:
    'Zaczepia Cię gołąb albo wiadomość? Rzucaj zabawkami: spacja albo okrągły przycisk. Zabawkę zmienisz klawiszami z cyframi albo małymi przyciskami.',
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

export const menuTexts = {
  open: 'Menu',
  autosave: 'Gra zapisuje się sama w tej przeglądarce.',
  notSaved:
    'Ta przeglądarka nie pozwala zapisać gry. Pobierz kopię do pliku, zanim zamkniesz stronę.',
  backup: 'Pobierz kopię do pliku',
  backupHint: 'Plik z kopią wczytasz na ekranie tytułowym, także na innym urządzeniu.',
  close: 'Wróć do gry',
} as const;

export const fileProblems: Record<SaveProblem, string> = {
  'not-a-save': 'To nie jest zapis RPGóry albo plik jest uszkodzony.',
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
} as const;

export const puzzleTexts = {
  notes: 'Notatki',
  check: 'Sprawdź',
  hint: 'Podpowiedź',
  logic: 'Logika',
  logicOption: 'Logika: jedna z odpowiedzi na pewno odpada.',
  logicDigits: (digits: string) =>
    digits.length > 1
      ? `Logika: sprawdź wynik. Ostatnie dwie cyfry to ${digits}.`
      : `Logika: sprawdź wynik. Ostatnia cyfra to ${digits}.`,
  logicLimit: (limit: number) => `Logika: wynik jest mniejszy niż ${String(limit)}.`,
  clever: 'Inteligencja',
  cleverOption: 'Inteligencja: tę odpowiedź też można odrzucić.',
  cleverDigits: (digits: string) => `Inteligencja: wynik zaczyna się od ${digits}.`,
  leave: 'Wrócę później',
  solved: 'Dobrze!',
  wrong: 'Jeszcze nie. Spróbuj inaczej albo weź podpowiedź.',
  empty: 'Najpierw podaj odpowiedź.',
  switchTo: {
    easy: 'Zmień zagadki na łatwiejsze',
    hard: 'Zmień zagadki na trudniejsze',
  },
} as const;
