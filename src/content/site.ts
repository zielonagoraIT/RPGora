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
}

/** The newest first. Add a line in the same pull request as anything players will notice. */
export const news: readonly News[] = [
  {
    date: '2027-01-01',
    text: 'Łatwiej znaleźć tablicę przy Wieży Łaziennej: prowadzi do niej strzałka, a drzwi i pocztówka podpowiadają.',
  },
  {
    date: '2027-01-01',
    text: 'Przygoda z zegarem opowiedziana od nowa: nowe zeznania i śledztwo, kto uciekł z ratusza.',
  },
  {
    date: '2026-12-26',
    text: 'Tablice z winogronami pokazują wejścia do piwnic. Bohater sam omija ławki i latarnie.',
  },
  {
    date: '2026-12-25',
    text: 'Pięć piwnic do zwiedzania: dźwignie, klucze, ciemność, beczki i skarbiec na koniec.',
  },
  {
    date: '2026-12-25',
    text: 'Dwie nowe misje, o gołębiach i o fontannie. Do tego mapa, na której wybierasz następną.',
  },
  {
    date: '2026-12-24',
    text: 'Wzgórze Winne, czyli druga dzielnica. Dojedziesz tam autobusem, a po mieście hulajnogą.',
  },
  {
    date: '2026-12-24',
    text: 'Szachy z mieszkańcami, kolekcje i skrzynki z zagadkami.',
  },
];

/** Promises. Only Marcin decides what is on this list. */
export const plans = [
  { when: 'Teraz', what: ['Sprawdzamy wczesną betę i poprawiamy to, co przeszkadza w grze.'] },
  {
    when: 'Następne',
    what: ['Przygody, które nauczyciel albo rodzic ułoży sam, na przykład do lekcji o ułamkach.'],
  },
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
    learns: 'Liczenie czasu, wielokrotności, dzielenie z resztą.',
    quest: 'pigeons',
    task: pigeonPuzzles.flights.hard,
  },
  {
    subject: 'Bezpieczeństwo w sieci',
    learns: 'Mocne hasła, kody SMS, fałszywe wiadomości, sprawdzanie źródeł.',
    quest: 'keys',
    task: phonePassword.hard,
  },
  {
    subject: 'Logika',
    learns: 'Porównywanie zeznań, wnioskowanie, planowanie ruchów, szachy.',
    quest: 'cellar',
    task: royalCloak.hard,
  },
  {
    subject: 'Historia miasta',
    learns: 'Zabytki, dawne winiarstwo, różnica między faktem a legendą.',
    quest: 'clock',
    task: lastOf(impostorPuzzles).hard,
  },
  {
    subject: 'Przyroda',
    learns: 'Temperatura pod ziemią, nietoperze, gołębie w mieście.',
    quest: 'dark',
    task: coolCellarPuzzle.hard,
  },
];

/** The page for schools. Marcin approves every change of these texts too. */
export const schoolsPage = {
  title: 'RPGóra dla szkół',
  description:
    'Czego uczą misje w RPGórze, jak zagrać na lekcji i jak powstają własne scenariusze dla klasy.',
  heading: 'Lekcja, która dzieje się w Zielonej Górze',
  intro:
    'W RPGórze zagadka jest częścią przygody. Dzieci liczą, wnioskują i sprawdzają źródła, bo inaczej nie dowiedzą się, co było dalej.',
  lessons: {
    heading: 'Czego uczą misje',
    intro:
      'To prawdziwe zadania z gry w wersji dla 11–14 lat. Każde ma też łatwiejszą wersję dla 8–10 lat, podpowiedzi i wyjaśnienie, dlaczego odpowiedź jest dobra.',
    quest: 'Misja:',
  },
  adventures: {
    heading: 'Nudna lekcja może zmienić się we wspólną grę',
    stage: 'W przygotowaniu',
    intro:
      'Pracujemy nad scenariuszami, które ułoży nauczyciel albo rodzic. Nie trzeba umieć programować. Tak to ma działać:',
    steps: [
      'Kopiujesz nasz prompt do swojego AI i piszesz, czego ma być lekcja.',
      'Dostajesz plan przygody: miejsca, postacie i zagadki. Poprawiasz go, aż Ci pasuje, i sprawdzasz odpowiedzi.',
      'AI zamienia plan w plik, a Ty wczytujesz go do gry.',
      'Dzieci grają w parach. Każde widzi inne wskazówki, więc muszą ze sobą rozmawiać.',
    ],
    example: {
      heading: 'Przykład: ułamki, klasa 5',
      question: 'Ile butelek soku trzeba kupić na piknik?',
      players: [
        { who: 'Widzi pierwsza osoba', clues: ['Na 4 osoby potrzeba 2/3 litra soku.'] },
        { who: 'Widzi druga osoba', clues: ['Przyjdzie 12 osób.', 'Jedna butelka ma pół litra.'] },
      ],
      show: 'Pokaż odpowiedź',
      answer: '4 butelki. 12 osób to 3 razy po 4 osoby, a 3 razy 2/3 litra to 2 litry.',
    },
  },
  today: {
    heading: 'Zagraj na lekcji już dziś',
    points: [
      'Wystarczy przeglądarka. Niczego nie instalujesz, a uczniowie nie zakładają kont.',
      'Większość misji można zacząć od razu, więc wybierzesz jedną do tematu lekcji. Skarbiec otwiera się po czterech innych, a duchy wymagają silnego bohatera.',
      'Każdy uczeń wybiera poziom zagadek i może go zmienić w trakcie gry.',
      'Gra zapisuje się na tym komputerze. Żeby grać dalej na innym, uczeń pobiera kopię do pliku.',
      'Gra jest wczesną betą i nie sprawdzaliśmy jej jeszcze z całą klasą naraz. Przejdź wybraną misję przed lekcją.',
    ],
  },
  invitation: {
    heading: 'Uczysz? Pomóż nam to sprawdzić',
    text: 'Szukamy nauczycieli, którzy wypróbują RPGórę na lekcji i powiedzą, co działa, a co nie.',
  },
  play: 'Zobacz grę',
  contact: 'Napisz do nas',
} as const;

/** The page for parents. Marcin approves every change of these texts. */
export const parentsPage = {
  title: 'RPGóra dla rodziców',
  description:
    'Co to za gra, czego uczy, co dzieje się z danymi i kto ją robi. Krótko i rzeczowo dla rodziców.',
  heading: 'Co warto wiedzieć, zanim Twoje dziecko zagra',
  intro:
    'RPGóra to darmowa gra przygodowa dla dzieci w wieku 8–14 lat. Dzieje się w Zielonej Górze, na mapie z prawdziwymi ulicami i zabytkami.',
  facts: [
    {
      title: 'Cena',
      text: 'Gra jest za darmo. Nie ma w niej reklam, płatności ani losowych nagród.',
    },
    { title: 'Konto', text: 'Niepotrzebne. Nie pytamy o nazwisko, adres ani e-mail.' },
    { title: 'Inni gracze', text: 'Twoje dziecko gra samo. W grze nie ma czatu ani obcych osób.' },
    { title: 'Sprzęt', text: 'Komputer, tablet albo telefon z przeglądarką. Nic nie instalujesz.' },
  ],
  sections: [
    {
      heading: 'Czego uczy',
      paragraphs: [
        'Historii miasta: zabytki mają prawdziwe nazwy, a fakty o nich sprawdzamy w źródłach. Gra pokazuje też, czym fakt różni się od legendy.',
        'Logiki i liczenia: w misjach czekają zagadki, w których trzeba porównać zeznania, policzyć czas albo zaplanować ruchy. Zła odpowiedź nic nie kosztuje, a podpowiedzi są bez ograniczeń.',
        'Bezpieczeństwa w sieci: dziecko rozpoznaje fałszywe wiadomości, uczy się o mocnych hasłach i dowiaduje się, że podejrzany SMS można przesłać na numer 8080.',
        'Zagadki mają dwa poziomy: łatwiejszy dla 8–10 lat i trudniejszy dla 11–14 lat. Można je zmienić w trakcie gry.',
      ],
    },
    {
      heading: 'Własne scenariusze',
      paragraphs: [
        'Pracujemy nad tym, żeby przygodę mógł ułożyć także rodzic, na przykład na urodziny albo do powtórki przed klasówką. Opowiesz pomysł swojemu AI, a ono przygotuje plik do gry.',
        'Dzieci zagrają w parach i będą musiały się dogadać, bo każde zobaczy inne wskazówki. Tego jeszcze nie ma w grze.',
      ],
    },
    {
      heading: 'Czy jest w niej przemoc',
      paragraphs: [
        'Są starcia, ale na niby. Dziecko rzuca bańkami mydlanymi, bumerangiem i piankowymi strzałkami w gołębie, szczury, duchy i natrętne wiadomości.',
        'Przeciwnicy się poddają i odchodzą. Nikt nie ginie i nie ma krwi. Po przegranej bohater odpoczywa i próbuje jeszcze raz, bez żadnej straty.',
      ],
    },
    {
      heading: 'Co dzieje się z danymi',
      paragraphs: [
        'Postęp gry zapisuje się tylko w przeglądarce, w której gra dziecko. Imię bohatera też tam zostaje. Gdy wyczyścisz dane przeglądarki, zapis zniknie, dlatego w plecaku, na zakładce „Gra”, można pobrać kopię do pliku.',
        'Strona nie używa ciasteczek ani narzędzi śledzących. Jak każdy serwer, nasz zapisuje w dzienniku adres IP i czas wejścia. Na tej podstawie liczymy tylko, ile razy otwarto stronę i grę.',
      ],
    },
    {
      heading: 'Kto to robi',
      paragraphs: [
        'RPGórę tworzy RUXgame, rodzinne studio gier: Marcin, Mikołaj i Kuba. Chłopcy wymyślają pomysły i sprawdzają je w grze.',
        'Kod, testy i dokumentację pisze Claude, czyli sztuczna inteligencja. O tym, co trafia do gry, decydują ludzie.',
      ],
    },
    {
      heading: 'Na jakim etapie jest gra',
      paragraphs: [
        'To wczesna beta. Można ją przejść, ale trafiają się błędy i często coś zmieniamy. Jeśli coś nie działa albo Cię niepokoi, napisz do nas.',
      ],
    },
  ],
  play: 'Zobacz grę',
  schools: 'Zobacz zadania z gry i przykład scenariusza',
  contact: 'Napisz do nas',
} as const;
