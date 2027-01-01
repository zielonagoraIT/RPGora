import type { Level, Puzzle } from '../core/puzzle';
import type { Dialogue } from './clock-quest';

/** One puzzle for each mask, in the order in which the masks come off. */
export const impostorPuzzles: readonly Record<Level, Puzzle>[] = [
  // A clerk "from the town hall"
  {
    easy: {
      kind: 'one',
      title: 'Maska urzędnika',
      question: '„Jestem z ratusza! Podaj mi hasło, a sprawdzę, czy jest bezpieczne”. Co robisz?',
      options: [
        { text: 'Podaję hasło, bo to urzędnik.', right: false },
        { text: 'Nie podaję hasła i mówię o tym dorosłemu.', right: true },
        { text: 'Podaję tylko połowę hasła.', right: false },
      ],
      hints: [
        'Czy ktoś uczciwy potrzebuje cudzego hasła?',
        'Połowa klucza też pomaga złodziejowi.',
      ],
      explanation: ['Hasła nie podaje się nikomu, nawet w połowie. Maska urzędnika spada!'],
    },
    hard: {
      kind: 'one',
      title: 'Maska urzędnika',
      question: '„Zgadnę każde hasło!” Którego Podszywacz NIE zgadnie łatwo?',
      options: [
        { text: 'haslo123', right: false },
        { text: 'imię psa i rok urodzenia', right: false },
        { text: 'cztery losowe słowa, znane tylko Tobie', right: true },
        { text: 'qwerty', right: false },
      ],
      hints: [
        'Odrzuć to, czego używa mnóstwo ludzi.',
        'Imię psa i rok urodzenia można znaleźć w internecie.',
      ],
      explanation: [
        'Długie hasło z losowych słów trudno zgadnąć, a łatwo zapamiętać. Do każdego konta warto mieć inne. Maska urzędnika spada!',
      ],
    },
  },
  // The tower guard
  {
    easy: {
      kind: 'one',
      title: 'Maska strażnika',
      question: '„Jest 15:30. Zamykam wieżę za 45 minut!” O której to będzie?',
      options: [
        { text: '15:75', right: false },
        { text: '16:00', right: false },
        { text: '16:15', right: true },
        { text: '16:45', right: false },
      ],
      hints: [
        'Od 15:30 do pełnej godziny brakuje 30 minut.',
        'Zostaje jeszcze 15 minut po godzinie 16:00.',
      ],
      explanation: ['30 minut do 16:00 i jeszcze 15, razem 16:15. Maska strażnika spada!'],
    },
    hard: {
      kind: 'number',
      title: 'Maska strażnika',
      question:
        '„Mój zegar gubi 5 minut w każdej godzinie. W południe pokazywał dobrze”. Co pokaże, gdy naprawdę będzie 18:00?',
      label: 'Godzina i minuty, na przykład 12:00',
      answer: '17:30',
      hints: ['Ile godzin mija od południa do 18:00?', 'Zegar zgubi 6 razy po 5 minut.'],
      explanation: [
        '6 godzin po 5 minut to 30 zgubionych minut, więc 17:30. Maska strażnika spada!',
      ],
    },
  },
  // A false Bacchus
  {
    easy: {
      kind: 'one',
      title: 'Maska bachusika',
      question: '„Nie wiesz, skąd wzięła się nazwa Wieży Łaziennej!”',
      options: [
        { text: 'Od łaźni, która stała w pobliżu.', right: true },
        { text: 'Od łazików, które tu parkowały.', right: false },
        { text: 'Od łażenia po murach.', right: false },
      ],
      hints: ['Pisało o tym na tablicy przed wieżą.', 'W tym miejscu ludzie się myli.'],
      explanation: ['Łaźnia to dawna publiczna łazienka. Ostatnia maska spada!'],
    },
    hard: {
      kind: 'one',
      title: 'Maska bachusika',
      question: '„Jedno z tych zdań o wieży zmyśliłem!” Które?',
      options: [
        { text: 'Broniła Nowej Bramy.', right: false },
        { text: 'Zbudowano ją w XIV wieku.', right: true },
        { text: 'Ma 35 metrów wysokości.', right: false },
        { text: 'Nazwę dała jej łaźnia.', right: false },
      ],
      hints: [
        'Przypomnij sobie rok, który otworzył zamek.',
        'Lata od 1401 do 1500 to jeden wiek. Który?',
      ],
      explanation: ['Rok 1487 to XV wiek, a nie XIV. Ostatnia maska spada!'],
    },
  },
];

/** Told by the chameleon who was hiding under the masks. */
export const impostorTale: Dialogue = {
  speaker: 'Podszywacz bez masek',
  lines: [
    'Nie krzycz, proszę… Tak naprawdę jestem tylko kameleonem. Udaję innych, bo wstydzę się siebie.',
    'Bachusik umie nakręcać miejski zegar, a ja chciałem cofnąć czas i zacząć od nowa.',
    'Coś jednak przekręciłem i o trzeciej zegar stanął. Uciekłem w przebraniu listonosza, z bachusikiem w torbie.',
    'Przepraszam! Bachusik już biegnie na rynek.',
    'Nikogo więcej nie będę udawać. No… może czasem liść.',
  ],
};
