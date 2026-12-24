import type { CardId, FigureId } from '../core/finds';
import type { AmuletId } from '../core/gear';
import type { Place } from '../core/places';
import type { Level, Puzzle } from '../core/puzzle';
import type { QuestPlace } from './clock-quest';

/**
 * Little figures hidden near the usual ways. Their looks and names are our own: the ones in the
 * real city have authors, and the game only sends players to look for them.
 */
export interface Figure extends Place {
  readonly id: FigureId;
  readonly name: string;
  readonly description: string;
}

export const figures: readonly Figure[] = [
  {
    id: 'kite',
    name: 'Bachusik z latawcem',
    description: 'Czeka na wiatr od wtorku.',
    x: 15,
    y: 25,
  },
  {
    id: 'umbrella',
    name: 'Bachusik pod parasolem',
    description: 'Mówi, że kiedyś w końcu zacznie padać.',
    x: -13,
    y: 22,
  },
  {
    id: 'nightcap',
    name: 'Bachusik śpioch',
    description: 'Ciii! Wstaje dopiero na podwieczorek.',
    x: -20,
    y: 3,
  },
  {
    id: 'ice-cream',
    name: 'Bachusik z lodem',
    description: 'Lód nigdy się nie topi. Podejrzane.',
    x: 28,
    y: 42,
  },
  {
    id: 'snail',
    name: 'Bachusik ze ślimakiem',
    description: 'Ścigają się od rana. Ślimak prowadzi.',
    x: -44,
    y: 45,
  },
  {
    id: 'balloon-seller',
    name: 'Bachusik z balonami',
    description: 'Trzeci balon odleciał na wycieczkę.',
    x: 60,
    y: 50,
  },
  {
    id: 'cactus',
    name: 'Bachusik z kaktusem',
    description: 'Kaktus ma na imię Przytulas.',
    x: 5,
    y: -34,
  },
  {
    id: 'paper-hat',
    name: 'Bachusik w papierowej czapce',
    description: 'Kapitan statku z gazety.',
    x: 38,
    y: -8,
  },
];

export interface SportsCard {
  readonly id: CardId;
  /** Invented, like the whole person. */
  readonly name: string;
  readonly sport: string;
  readonly power: string;
  /** Sources are in docs/facts.md. */
  readonly fact: string;
}

export const sportsCards: Record<CardId, SportsCard> = {
  speedway: {
    id: 'speedway',
    name: 'Tola Wiraż',
    sport: 'żużel',
    power: 'Na zakrętach macha do babci.',
    fact: 'W jednym biegu jadą zwykle cztery osoby i robią cztery okrążenia.',
  },
  basketball: {
    id: 'basketball',
    name: 'Kosma Obręcz',
    sport: 'koszykówka',
    power: 'Trafia nawet papierkiem do kosza.',
    fact: 'Obręcz kosza wisi 3 metry i 5 centymetrów nad podłogą.',
  },
  marathon: {
    id: 'marathon',
    name: 'Jagna Kilometr',
    sport: 'maraton',
    power: 'Po bułki biega dookoła miasta.',
    fact: 'Maraton ma 42 kilometry i 195 metrów. W tej grze to 42 195 kratek!',
  },
  swimming: {
    id: 'swimming',
    name: 'Kajetan Fala',
    sport: 'pływanie',
    power: 'Kałuże omija kraulem.',
    fact: 'Basen olimpijski ma 50 metrów długości. W tej grze to 50 kratek.',
  },
  volleyball: {
    id: 'volleyball',
    name: 'Bruno Zagrywka',
    sport: 'siatkówka',
    power: 'Odbija nawet krople deszczu.',
    fact: 'Na boisku stoi naraz sześć osób z drużyny. Gdy drużyna odzyska zagrywkę, wszyscy przesuwają się o jedno miejsce.',
  },
  'table-tennis': {
    id: 'table-tennis',
    name: 'Mila Rakietka',
    sport: 'tenis stołowy',
    power: 'Gra sama ze sobą i czasem przegrywa.',
    fact: 'Seta wygrywa się 11 punktami. Przy 10:10 potrzeba dwóch punktów przewagi.',
  },
};

export type ChestId = 'chest-market' | 'chest-west' | 'chest-tower' | 'chest-north' | 'chest-south';

/** Opened with a puzzle. What is inside never changes, and the chest says it before opening. */
export interface Chest extends QuestPlace {
  readonly id: ChestId;
  readonly holds: { readonly cards: readonly CardId[] } | { readonly amulet: AmuletId };
  readonly puzzles: Record<Level, Puzzle>;
}

const ACTION = 'Otwórz skrzynkę';
const SHORT_NAME = 'Skrzynka';

export const chests: readonly Chest[] = [
  {
    id: 'chest-market',
    name: 'Skrzynka przy rynku',
    shortName: SHORT_NAME,
    action: ACTION,
    x: 23,
    y: 33,
    holds: { cards: ['speedway', 'basketball'] },
    puzzles: {
      easy: {
        kind: 'number',
        title: 'Skrzynka przy rynku',
        question: 'Na wieczku ktoś wyrył liczby: 2, 4, 6, 8. Jaka jest następna?',
        label: 'Następna liczba',
        answer: '10',
        hints: ['O ile większa jest każda kolejna liczba?', 'Do 8 dodaj 2.'],
        explanation: ['Każda liczba jest większa o 2, więc po 8 stoi 10.'],
      },
      hard: {
        kind: 'number',
        title: 'Skrzynka przy rynku',
        question: 'Na wieczku ktoś wyrył liczby: 2, 6, 12, 20, 30. Jaka jest następna?',
        label: 'Następna liczba',
        answer: '42',
        hints: [
          'Policz, o ile rośnie każda kolejna liczba.',
          'Rośnie o 4, 6, 8, 10. O ile urośnie teraz?',
        ],
        explanation: [
          'Różnice to 4, 6, 8, 10, a potem 12. Dlatego 30 + 12 = 42.',
          'Można też inaczej: 1 × 2, 2 × 3, 3 × 4, 4 × 5, 5 × 6, 6 × 7.',
        ],
      },
    },
  },
  {
    id: 'chest-west',
    name: 'Skrzynka szczurów',
    shortName: SHORT_NAME,
    action: ACTION,
    x: -26,
    y: 19,
    holds: { amulet: 'cat-eye' },
    puzzles: {
      easy: {
        kind: 'one',
        title: 'Skrzynka szczurów',
        question:
          'Na kartce jest napisane: „Mik jest starszy od Fika. Fik jest starszy od Pika. Najmłodszy z nas ma klucz”. Kto ma klucz?',
        options: [
          { text: 'Mik', right: false },
          { text: 'Pik', right: true },
          { text: 'Fik', right: false },
        ],
        hints: ['Ustaw szczury w rzędzie od najstarszego.', 'Mik, potem Fik. Kto stoi na końcu?'],
        explanation: ['Od najstarszego: Mik, Fik, Pik. Klucz ma Pik.'],
      },
      hard: {
        kind: 'one',
        title: 'Skrzynka szczurów',
        question:
          'Jeden szczur schował klucz. Pik mówi: „Ma go Mik”. Mik mówi: „To nie ja”. Fik mówi: „To nie ja”. Tylko jeden z nich mówi prawdę. Kto ma klucz?',
        options: [
          { text: 'Pik', right: false },
          { text: 'Fik', right: true },
          { text: 'Mik', right: false },
        ],
        hints: [
          'Sprawdź po kolei: gdyby klucz miał Mik, ile zdań byłoby prawdziwych?',
          'Pik i Mik mówią coś przeciwnego, więc jeden z nich na pewno mówi prawdę. A Fik?',
        ],
        explanation: [
          'Prawdę mówi albo Pik, albo Mik. Prawdziwe zdanie jest tylko jedno, więc Fik kłamie i to on ma klucz.',
        ],
      },
    },
  },
  {
    id: 'chest-tower',
    name: 'Skrzynka przy drodze do wieży',
    shortName: SHORT_NAME,
    action: ACTION,
    x: 62,
    y: 67,
    holds: { cards: ['marathon', 'swimming'] },
    puzzles: {
      easy: {
        kind: 'one',
        title: 'Skrzynka przy drodze do wieży',
        question:
          'Ktoś obcy pisze do Ciebie w grze: „Dam Ci rzadką kartę, tylko podaj hasło do konta”. Co robisz?',
        options: [
          { text: 'Podaję hasło i szybko je zmieniam.', right: false },
          { text: 'Nie podaję hasła i mówię o tym dorosłemu.', right: true },
          { text: 'Proszę, żeby najpierw pokazał kartę.', right: false },
        ],
        hints: [
          'Do czego komuś Twoje hasło, jeśli chce dać prezent?',
          'Z hasłem można zabrać całe konto w kilka sekund.',
        ],
        explanation: [
          'Prawdziwy prezent nie wymaga hasła. Taką wiadomość najlepiej pokazać dorosłemu.',
        ],
      },
      hard: {
        kind: 'many',
        title: 'Skrzynka przy drodze do wieży',
        question: 'Zakładasz profil w grze. Zaznacz wszystko, czego lepiej w nim nie wpisywać.',
        options: [
          { text: 'Adres domu', right: true },
          { text: 'Ulubiony kolor', right: false },
          { text: 'Nazwa szkoły i klasa', right: true },
          { text: 'Numer telefonu', right: true },
          { text: 'Wymyślony pseudonim', right: false },
        ],
        hints: [
          'Pomyśl, co pozwoliłoby obcej osobie znaleźć Cię naprawdę.',
          'Do zaznaczenia są trzy odpowiedzi.',
        ],
        explanation: [
          'Adres, szkoła i telefon pozwalają kogoś odnaleźć. Kolor i pseudonim nic o Tobie nie zdradzają.',
        ],
      },
    },
  },
  {
    id: 'chest-north',
    name: 'Skrzynka gołębi',
    shortName: SHORT_NAME,
    action: ACTION,
    x: 14,
    y: -28,
    holds: { amulet: 'feather' },
    puzzles: {
      easy: {
        kind: 'number',
        title: 'Skrzynka gołębi',
        question:
          'Pocztówka kosztuje 3 zł, a znaczek 4 zł. Ile zapłacisz za dwie pocztówki i dwa znaczki?',
        label: 'Ile złotych',
        answer: '14',
        hints: ['Ile kosztuje jedna pocztówka razem ze znaczkiem?', 'Policz 7 zł dwa razy.'],
        explanation: ['3 + 4 = 7, a dwa razy 7 to 14 złotych.'],
      },
      hard: {
        kind: 'number',
        title: 'Skrzynka gołębi',
        question:
          'Jeden gołąb grucha co 4 minuty, a drugi co 6 minut. Przed chwilą zagruchały razem. Za ile minut znów zagruchają razem?',
        label: 'Ile minut',
        answer: '12',
        hints: [
          'Wypisz minuty pierwszego gołębia: 4, 8, 12...',
          'Która z nich jest też u drugiego: 6, 12, 18?',
        ],
        explanation: ['12 to najmniejsza liczba, która dzieli się i przez 4, i przez 6.'],
      },
    },
  },
  {
    id: 'chest-south',
    name: 'Skrzynka z kłódką',
    shortName: SHORT_NAME,
    action: ACTION,
    x: -9,
    y: 59,
    holds: { cards: ['volleyball', 'table-tennis'] },
    puzzles: {
      easy: {
        kind: 'number',
        title: 'Skrzynka z kłódką',
        question:
          'Kod ma dwie cyfry. Razem dają 10, a druga jest o 2 większa od pierwszej. Jaki to kod?',
        label: 'Kod',
        answer: '46',
        hints: [
          'Wypisz pary cyfr, które dają 10: 1 i 9, 2 i 8...',
          'W której parze druga cyfra jest większa o 2?',
        ],
        explanation: ['4 + 6 = 10, a 6 jest o 2 większe od 4. Kod to 46.'],
      },
      hard: {
        kind: 'number',
        title: 'Skrzynka z kłódką',
        question:
          'Kod ma trzy cyfry. Pierwsza jest dwa razy większa od drugiej. Trzecia to suma dwóch pierwszych. Wszystkie razem dają 12. Jaki to kod?',
        label: 'Kod',
        answer: '426',
        hints: [
          'Trzecia cyfra to tyle, co dwie pierwsze razem. Jest więc połową z 12.',
          'Dwie pierwsze dają 6, a jedna z nich jest dwa razy większa od drugiej.',
        ],
        explanation: ['Trzecia to 6, a dwie pierwsze dają 6, czyli 4 i 2. Kod to 426.'],
      },
    },
  },
];

const metres = (steps: number): string =>
  steps < 1000
    ? `${String(steps)} m`
    : `${(Math.floor(steps / 100) / 10).toLocaleString('pl-PL')} km`;

export const findTexts = {
  menu: (found: number, all: number) => `Kolekcje: ${String(found)} z ${String(all)}`,
  heading: 'Kolekcje i rekordy',
  figures: (found: number, all: number) => `Bachusiki: ${String(found)} z ${String(all)}`,
  figuresHint:
    'Te figurki są wymyślone. W prawdziwej Zielonej Górze stoją inne. Poszukaj ich na spacerze!',
  cards: (found: number, all: number) => `Karty sportowe: ${String(found)} z ${String(all)}`,
  cardsHint: 'Karty leżą w skrzynkach. Te osoby są wymyślone, ale ciekawostki są prawdziwe.',
  cardMissing: 'Jeszcze w skrzynce',
  chests: (open: number, all: number) => `Skrzynki: ${String(open)} z ${String(all)}`,
  chestsHint: 'Każdą otwiera zagadka. Zawsze wiadomo, co jest w środku.',
  chestOpen: 'Otwarta',
  inside: (names: string) => `W środku: ${names}.`,
  twoCards: 'dwie karty sportowe',
  amulet: (name: string) => `amulet „${name}”`,
  loot: 'W środku było...',
  take: 'Do plecaka',
  newFigure: ({ name, description }: Figure, found: number, all: number) =>
    `${name}! ${description} Bachusiki: ${String(found)} z ${String(all)}.`,
  records: 'Twoje rekordy',
  recordsHint: 'Rekordy zostają tylko w tym zapisie gry.',
  walked: 'Droga na własnych nogach',
  metres,
  chased: 'Przegonione zaczepki',
  bestStreak: 'Najwięcej przegonionych z rzędu, bez żadnej zaczepki',
  newStreak: (streak: number) => `Nowy rekord: ${String(streak)} z rzędu!`,
  close: 'Zamknij kolekcje',
} as const;
