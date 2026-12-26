import { chessResidents } from './chess';
import { batExpert } from './dark-cellar';
import { cooper } from './barrel-cellar';
import { winemaker } from './cellar-quest';
import { residents as clockResidents, type Resident } from './clock-quest';
import { flautist } from './fountain-quest';
import { locksmith } from './key-cellar';
import { guide } from './lever-cellar';
import { baker } from './pigeon-quest';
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
      heading: 'Czy jest w niej przemoc',
      paragraphs: [
        'Są starcia, ale na niby. Dziecko rzuca bańkami mydlanymi, bumerangiem i piankowymi strzałkami w gołębie, szczury, duchy i natrętne wiadomości.',
        'Przeciwnicy się poddają i odchodzą. Nikt nie ginie i nie ma krwi. Po przegranej bohater odpoczywa i próbuje jeszcze raz, bez żadnej straty.',
      ],
    },
    {
      heading: 'Co dzieje się z danymi',
      paragraphs: [
        'Postęp gry zapisuje się tylko w przeglądarce, w której gra dziecko. Imię bohatera też tam zostaje. Gdy wyczyścisz dane przeglądarki, zapis zniknie, dlatego w menu gry można pobrać kopię do pliku.',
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
  back: 'Strona główna',
  contact: 'Napisz do nas',
} as const;
