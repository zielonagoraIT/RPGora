import type { Level, Puzzle } from '../core/puzzle';
import type { RoomPlan } from '../core/room';
import type { Dialogue } from './clock-quest';

/**
 * The winemaker's cellar, an invented one. `#` wall, `.` floor, `b` barrel to hide behind,
 * `E` stairs out.
 */
export const cellarPlan: RoomPlan = {
  rows: [
    '###############',
    '#.............#',
    '#.b.b.....b.b.#',
    '#.............#',
    '#.............#',
    '#....b...b....#',
    '#.............#',
    '#.............#',
    '#.b.........b.#',
    '#.............#',
    '#.............#',
    '#######E#######',
  ],
  guards: [
    { kind: 'ghost', x: 3, y: 4 },
    { kind: 'ghost', x: 11, y: 4 },
    { kind: 'ghost', x: 7, y: 2 },
  ],
  boss: { kind: 'rat-king', x: 7, y: 2 },
  unmasked: 'rat',
  food: [
    { kind: 'grapes', x: 1, y: 7 },
    { kind: 'grapes', x: 13, y: 7 },
    { kind: 'grapes', x: 3, y: 2 },
    { kind: 'apple', x: 13, y: 10 },
    { kind: 'carrot', x: 1, y: 10 },
  ],
};

export const cellarTexts = {
  guardsGone: 'Duchy odpłynęły! Ale ktoś jeszcze tu chrupie…',
  tooWeak: (strength: number) =>
    `Zabawka przeleciała przez ducha! Duchy czują dopiero Siłę ${String(strength)}. Wyjdź schodami. Wolne punkty rozdasz pod przyciskiem „Plecak”, a już rozdane zmieni trenerka Jagoda na Starym Rynku.`,
  helpers: 'Król Szczurów gwiżdże po pomoc!',
  right: 'Dobrze! Królewski płaszcz spadł.',
  wrong: 'To nie to. Król Szczurów poprawia koronę i walczy dalej.',
  won: 'Korona spadła! Pod nią był zwykły, mały szczur.',
  lost: 'Brak sił! Krótki odpoczynek przed piwnicą i można próbować dalej.',
} as const;

/** One puzzle for each royal thing, in the order in which they come off. */
export const ratKingPuzzles: readonly Record<Level, Puzzle>[] = [
  {
    easy: {
      kind: 'one',
      title: 'Królewski płaszcz',
      question:
        '„W rzędzie stoją beczki: czerwona, zielona i niebieska. Winogron nie ma w czerwonej ani w tej tuż obok niej. Gdzie są?”',
      options: [
        { text: 'W czerwonej', right: false },
        { text: 'W zielonej', right: false },
        { text: 'W niebieskiej', right: true },
      ],
      hints: ['Która beczka stoi tuż obok czerwonej?', 'Skreśl dwie beczki. Zostaje jedna.'],
      explanation: ['Czerwona i zielona odpadają, więc zostaje niebieska. Płaszcz spada!'],
    },
    hard: {
      kind: 'one',
      title: 'Królewski płaszcz',
      question:
        '„Winogrona są w jednej z trzech beczek. Napis na pierwszej: »Są tutaj«. Na drugiej: »Tu ich nie ma«. Na trzeciej: »Nie ma ich w pierwszej«. Tylko jeden napis mówi prawdę!”',
      options: [
        { text: 'W pierwszej', right: false },
        { text: 'W drugiej', right: true },
        { text: 'W trzeciej', right: false },
      ],
      hints: [
        'Sprawdź każdą beczkę po kolei: gdyby winogrona były w niej, ile napisów mówiłoby prawdę?',
        'Gdyby były w pierwszej, prawdę mówiłyby dwa napisy: pierwszy i drugi. To za dużo.',
      ],
      explanation: [
        'Gdy winogrona są w drugiej beczce, prawdę mówi tylko trzeci napis. Płaszcz spada!',
      ],
    },
  },
  {
    easy: {
      kind: 'one',
      title: 'Królewska korona',
      question: '„Jestem prawdziwym królem! Tak napisał ktoś w internecie”. Co robisz?',
      options: [
        { text: 'Wierzę, bo to jest napisane.', right: false },
        { text: 'Sprawdzam w kilku miejscach, którym można ufać.', right: true },
        { text: 'Szybko wysyłam to wszystkim znajomym.', right: false },
      ],
      hints: [
        'Czy w internecie każdy może napisać, co chce?',
        'Im więcej osób dostanie plotkę, tym trudniej ją zatrzymać.',
      ],
      explanation: [
        'W internecie każdy może napisać cokolwiek. Dlatego warto sprawdzać. Korona spada!',
      ],
    },
    hard: {
      kind: 'many',
      title: 'Królewska korona',
      question:
        '„Cały internet pisze, że jestem królem!” Zaznacz 2 rzeczy, które naprawdę pomagają to sprawdzić.',
      options: [
        { text: 'Wpis ma dużo polubień.', right: false },
        { text: 'Pytam, kto to napisał i skąd to wie.', right: true },
        { text: 'Zdjęcie króla wygląda poważnie.', right: false },
        { text: 'Szukam tego samego w innym, niezależnym źródle.', right: true },
        { text: 'Dziesięć kont skopiowało ten sam tekst.', right: false },
      ],
      hints: [
        'Polubienia mówią, że coś się podoba, a nie że jest prawdą.',
        'Dziesięć kopii jednego tekstu to nadal jedno źródło.',
      ],
      explanation: [
        'Liczą się autor i drugie, niezależne źródło. Tak samo sprawdzamy historię miasta w tej grze. Korona spada!',
      ],
    },
  },
];

/** Told by the rat after the crown has come off. */
export const ratKingTale: Dialogue = {
  speaker: 'Szczur bez korony',
  lines: [
    'No dobrze… Nie jestem żadnym królem. Koronę mam z papieru.',
    'Duchy mieszkały tu spokojnie od lat. To ja im nagadałem, że ludzie chcą zabrać im piwnicę.',
    'One straszyły, a my jedliśmy winogrona. Przepraszam! Powiem im prawdę.',
    'Następnym razem po prostu poproszę. A korona jest Twoja, uczciwie wygrana!',
  ],
};
