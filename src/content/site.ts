import { chessResidents } from './chess';
import { ratKingPuzzles } from './cellar';
import { impostorPuzzles } from './impostor-puzzles';
import type { Puzzle } from '../core/puzzle';
import { batExpert, coolCellarPuzzle } from './dark-cellar';
import { cooper } from './barrel-cellar';
import { winemaker } from './cellar-quest';
import { residents as clockResidents, type Resident } from './clock-quest';
import { flautist } from './fountain-quest';
import { locksmith, phonePassword } from './key-cellar';
import { guide } from './lever-cellar';
import { baker, pigeonPuzzles } from './pigeon-quest';
import type { PostcardId } from './postcards';
import type { QuestId } from './story';
import { residents } from './story';
import { chronicler } from './treasury';

/**
 * What the website says about the game. It is the only place with these texts, and whatever can be
 * counted or listed comes from the game itself. See docs/website.md before changing a promise.
 */

const [watchmaker] = clockResidents;
if (!watchmaker) throw new Error('The first quest has nobody to start it');

export interface QuestTeaser {
  readonly giver: Resident;
  readonly trouble: string;
}

/** One line about every quest. The type makes a new quest wait for its line here. */
export const questTeasers: Record<QuestId, QuestTeaser> = {
  clock: {
    giver: watchmaker,
    trouble:
      'Zegar na ratuszu stanął. Każdy świadek podaje inną godzinę, a ktoś udaje kogoś innego.',
  },
  cellar: {
    giver: winemaker,
    trouble: 'W nocy ktoś woła „Uuuu!”, a rano brakuje winogron.',
  },
  pigeons: {
    giver: baker,
    trouble: 'Trzy stadka oblegają stragan z preclami. Dowodzi nimi Gruchacz.',
  },
  fountain: {
    giver: flautist,
    trouble: 'Zaraz koncert, a z fontanny nie leci ani kropla.',
  },
  levers: {
    giver: guide,
    trouble: 'Coś stuka pod chodnikiem. Dźwignie otwierają kraty, ale nie wszystkie naraz.',
  },
  keys: { giver: locksmith, trouble: 'Trzy kolory drzwi i klucze porozrzucane po całej piwnicy.' },
  dark: {
    giver: batExpert,
    trouble: 'Masz latarnię, trzy zgaszone lampy i nietoperze, które lubią psoty.',
  },
  barrels: {
    giver: cooper,
    trouble: 'Beczki da się pchać, ale nie da się ciągnąć. Dobrze to przemyśl.',
  },
  treasure: {
    giver: chronicler,
    trouble: 'Cztery kawałki planu prowadzą do skarbca, w którym szepczą ściany.',
  },
};

export const streetQuests = ['clock', 'cellar', 'pigeons', 'fountain'] as const satisfies QuestId[];
export const undergroundQuests = [
  'levers',
  'keys',
  'dark',
  'barrels',
  'treasure',
] as const satisfies QuestId[];

/** Everybody who can stand in the picture of the market square. */
export const townspeople: readonly Resident[] = [...residents, ...chessResidents];

/** Facts shown on the home page. Each has a second source in docs/facts.md. */
export const shownFacts: readonly { readonly card: PostcardId; readonly source: Source }[] = [
  {
    card: 'town-hall',
    source: { name: 'zabytek.pl', url: 'https://zabytek.pl/en/obiekty/zielona-gora-ratusz' },
  },
  { card: 'palm-house', source: { name: 'dzieje.pl', url: 'https://dzieje.pl/node/72932' } },
  {
    card: 'cathedral',
    source: {
      name: 'zabytek.pl',
      url: 'https://zabytek.pl/en/obiekty/zielona-gora-kosciol-konkatedralny-pw-sw-jadwigi-slaskiej',
    },
  },
];

interface Source {
  readonly name: string;
  readonly url: string;
}

export interface News {
  /** Year, month and day. */
  readonly date: string;
  readonly text: string;
  /** A big step for the whole game, marked on the list. The owner decides which news is one. */
  readonly milestone?: boolean;
}

/**
 * The newest first, in one short sentence each. Only big things that change how children play:
 * a new one pushes out the oldest. Fixes and small improvements go only to CHANGELOG.md.
 */
export const news: readonly News[] = [
  {
    date: '2027-01-02',
    text: 'Nowa grafika: dokładniejsze postacie, domy i drzewa.',
    milestone: true,
  },
  { date: '2027-01-01', text: 'Zagraj w przygodę od nauczyciela albo rodzica.' },
  { date: '2026-12-25', text: 'Zwiedzaj pięć piwnic i znajdź skarbiec.' },
];

/** Promises. Only Marcin decides what is on this list. */
export const plans = [
  { when: 'Teraz', what: ['Sprawdzamy wczesną betę i poprawiamy to, co przeszkadza w grze.'] },
  {
    when: 'Później',
    what: [
      'Wielka tajemnica: jedna historia, która połączy misje i doprowadzi do finału.',
      'Misja dla dwojga: każdy widzi inną połowę zagadki, więc trzeba się dogadać.',
    ],
  },
] as const;

export const links = {
  studio: 'https://www.ruxgame.com/',
  team: 'https://www.ruxgame.com/o-nas.html',
  /** Only for browsers without scripts. Everybody else gets the address from contact.ts. */
  contact: 'https://www.ruxgame.com/#kontakt',
  otherGame: 'https://hacker.cowzg.pl',
  map: 'https://www.openstreetmap.org/copyright',
} as const;

export interface Lesson {
  readonly subject: string;
  readonly learns: string;
  readonly quest: QuestId;
  /** A real puzzle from the game, so the page never shows a task that players do not get. */
  readonly task: Puzzle;
}

const lastOf = <Item>(items: readonly Item[]): Item => {
  const item = items.at(-1);
  if (item === undefined) throw new Error('There is nothing to choose from');
  return item;
};
const [royalCloak] = ratKingPuzzles;
if (!royalCloak) throw new Error('The Rat King has no puzzles');

export const lessons: readonly Lesson[] = [
  {
    subject: 'Matematyka',
    learns: 'Czas i wielokrotności.',
    quest: 'pigeons',
    task: pigeonPuzzles.flights.hard,
  },
  {
    subject: 'Bezpieczeństwo w sieci',
    learns: 'Hasła, kody SMS i fałszywe wiadomości.',
    quest: 'keys',
    task: phonePassword.hard,
  },
  {
    subject: 'Logika',
    learns: 'Wnioskowanie i sprawdzanie źródeł.',
    quest: 'cellar',
    task: royalCloak.easy,
  },
  {
    subject: 'Historia miasta',
    learns: 'Zabytki, fakty i legendy.',
    quest: 'clock',
    task: lastOf(impostorPuzzles).hard,
  },
  {
    subject: 'Przyroda',
    learns: 'Temperatura pod ziemią i nietoperze.',
    quest: 'dark',
    task: coolCellarPuzzle.easy,
  },
];

/** The page for schools. Marcin approves every change of these texts too. */
export const schoolsPage = {
  title: 'RPGóra dla szkół i nauczycieli',
  description:
    'Zamień lekcję w przygodę w Zielonej Górze. Za darmo, bez kont i bez programowania. Zobacz też gotowe misje.',
  heading: 'Zamień lekcję w przygodę',
  intro:
    'Uczniowie chodzą po Zielonej Górze, pomagają mieszkańcom i rozwiązują zagadki z Twojej lekcji.',
  free: 'Za darmo, bez kont i bez programowania.',
  picture: 'Bohater gry stoi obok zielonogórskiego ratusza i zaraz porozmawia z Polą.',
  create: 'Stwórz przygodę',
  pair: {
    heading: 'Jedna zagadka, dwa telefony',
    text: 'W parze każde dziecko widzi inne wskazówki. Żeby znaleźć odpowiedź, muszą ze sobą porozmawiać.',
    label: 'Przykład',
    /** tools/site/pictures.ts plays this puzzle to make the two pictures. */
    title: 'Sok na piknik',
    question: 'Ile butelek soku trzeba kupić na piknik?',
    players: [
      { who: 'Pierwszy telefon', clues: ['Na 4 osoby potrzeba 2/3 litra soku.'] },
      { who: 'Drugi telefon', clues: ['Przyjdzie 12 osób.', 'Jedna butelka ma pół litra.'] },
    ],
    show: 'Pokaż odpowiedź',
    answer: '4 butelki. 12 osób to 3 razy po 4 osoby, a 3 razy 2/3 litra to 2 litry.',
  },
  steps: {
    heading: 'Ty znasz temat, AI pomoże z fabułą',
    list: [
      {
        title: 'Podaj temat',
        text: 'Skopiuj nasz prompt do swojego AI i napisz, o czym jest lekcja. Bez danych uczniów.',
      },
      { title: 'Popraw plan', text: 'Sprawdź fakty i odpowiedzi, bo AI się myli.' },
      { title: 'Zagrajcie', text: 'Wklej przygodę do gry, przejdź ją na próbę i wyślij klasie.' },
    ],
    code: {
      heading: 'Plik czy link?',
      text: 'Plik z przygodą wyślesz od razu. Do linku potrzebny jest darmowy kod nauczyciela. Poproś nas o niego: napisz, skąd jesteś i czego uczysz.',
      contact: 'Napisz do nas po kod',
    },
  },
  lessons: {
    heading: 'Nie masz czasu? Weź gotową misję',
    intro: 'Takie pytania czekają w grze.',
    quest: 'Misja:',
    play: 'Zobacz grę',
  },
  facts: {
    heading: 'Przed lekcją',
    list: [
      {
        title: 'Bez kont',
        text: 'Imię bohatera i postęp zostają w przeglądarce. Na inny komputer przeniesiesz je w pliku.',
      },
      {
        title: 'Bez instalacji',
        text: 'Wystarczy przeglądarka na komputerze, tablecie albo telefonie.',
      },
      {
        title: 'Dwa poziomy',
        text: 'W misjach uczeń wybiera zagadki dla 8–10 albo 11–14 lat. Może to zmienić w trakcie gry.',
      },
      {
        title: 'Wczesna beta',
        text: 'Nie sprawdzaliśmy gry z całą klasą naraz, więc najpierw przejdź misję samodzielnie. „Duchy w piwnicy” wymagają silnego bohatera.',
      },
    ],
  },
  invitation: {
    heading: 'Zagraj z klasą i powiedz nam, jak było',
    text: 'Szukamy nauczycieli, którzy wypróbują RPGórę na lekcji.',
    contact: 'Napisz do nas',
  },
} as const;

/** The page for parents. Marcin approves every change of these texts. */
export const parentsPage = {
  title: 'RPGóra dla rodziców',
  description:
    'Darmowa gra przygodowa dla dzieci 8–14 lat. Bez reklam, płatności, kont i czatu. Zobacz, czego uczy i co dzieje się z danymi.',
  heading: 'Przygoda bez reklam i bez haczyków',
  intro:
    'Twoje dziecko poznaje Zieloną Górę, pomaga mieszkańcom i rozwiązuje zagadki na prawdziwej mapie miasta.',
  free: 'Dla dzieci 8–14 lat. Za darmo, w przeglądarce.',
  picture: 'Bohater gry stoi na Starym Rynku wśród mieszkańców, przed ratuszem.',
  play: 'Zobacz grę',
  learning: {
    heading: 'Bawi się, a przy okazji uczy',
    intro: 'Zagadki mają dwa poziomy: 8–10 i 11–14 lat. Podpowiedzi są zawsze pod ręką.',
    list: [
      {
        quest: 'cellar',
        title: 'Logika i liczenie',
        text: 'Porównuje zeznania, liczy czas, planuje ruchy.',
      },
      {
        quest: 'keys',
        title: 'Bezpieczny internet',
        text: 'Rozpoznaje fałszywe wiadomości i poznaje mocne hasła.',
      },
      {
        quest: 'clock',
        title: 'Historia miasta',
        text: 'Poznaje zabytki i odróżnia fakty od legend.',
      },
    ] satisfies readonly { quest: QuestId; title: string; text: string }[],
  },
  toys: {
    heading: 'Bańki mydlane zamiast przemocy',
    text: 'Dziecko przegania gołębie, szczury i duchy bańkami i zabawkami. Nie ma krwi i nikt nie ginie. Po przegranej próbuje jeszcze raz.',
    picture: 'Bohater gry rzuca bańkami mydlanymi w gołębia.',
  },
  facts: {
    heading: 'Bez opłat, kont i czatu',
    list: [
      { title: 'Płatności i reklamy', text: 'Nie ma ich. Losowych nagród też nie.' },
      { title: 'Konto', text: 'Niepotrzebne. Nie pytamy o nazwisko, adres ani e-mail.' },
      {
        title: 'Obcy',
        text: 'Nikt obcy nie spotka w grze Twojego dziecka. Ktoś inny może tylko ułożyć przygodę, o czym piszemy niżej.',
      },
      {
        title: 'Dane',
        text: 'Imię bohatera i postęp zostają w przeglądarce, a kopię pobierzesz w plecaku. Nie ma ciasteczek. Serwer zapisuje adres IP i czas wejścia, żeby policzyć odwiedziny.',
      },
    ],
  },
  adventures: {
    heading: 'Ułóż przygodę na urodziny',
    text: 'Opowiedz pomysł swojemu AI i wklej gotową przygodę do gry. Dzieci zagrają solo albo w parach.',
    create: 'Stwórz przygodę',
    others: {
      heading: 'Przygoda od kogoś innego?',
      text: 'Takich przygód nie sprawdzamy, więc przeczytaj ją przed dzieckiem. Przycisk „O przygodzie” pokaże całą treść z odpowiedziami. Gra przyjmuje sam tekst: bez zdjęć, adresów stron i numerów telefonu.',
    },
  },
  studio: {
    heading: 'Robi ją rodzinne studio',
    text: 'Marcin, Mikołaj i Kuba z RUXgame wymyślają grę, sprawdzają ją i decydują, co w niej zostaje. Kod pisze Claude, czyli sztuczna inteligencja.',
    beta: 'To wczesna beta, więc trafiają się błędy. Coś nie działa albo Cię niepokoi? Napisz.',
    contact: 'Napisz do nas',
    schools: 'Uczysz? Zobacz stronę dla szkół',
  },
} as const;
