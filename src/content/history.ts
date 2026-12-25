import type { Level } from '../core/puzzle';

/** What the History skill adds to conversations. Every claim has its source in docs/facts.md. */
const answers: Readonly<Record<string, readonly string[]>> = {
  halina: [
    'O dawny ratusz pytasz? W XVI i XVII wieku niszczyły go pożary, i to wiele razy!',
    'Po pożarze w 1651 roku ściany pokryto tynkiem. Dlatego nie widać na nich starych cegieł.',
  ],
  zofia: [
    'Kochasz rośliny jak ja? Zajrzyj kiedyś do Palmiarni na Winnym Wzgórzu.',
    'W 1961 roku zbudowano tam szklarnię dla palm, a zaraz obok stoi domek winiarza z 1818 roku.',
  ],
  marek: [
    'Zegar na ratuszu to stara sprawa. W wieży był już w latach 1613–1615!',
    'Obok niego wisiał mały dzwon. Kto nie widział wskazówek, ten słuchał.',
  ],
  olek: [
    'Zgadnij, ile bachusików stoi w mieście. Dziesięć? Dwadzieścia?',
    'Jest ich ponad sześćdziesiąt! Pierwsze pojawiły się w 2010 roku.',
  ],
  wit: [
    'Stare piwnice są pod wieloma domami w mieście. Pod ratuszem też! W XVII wieku działała tam winiarnia.',
    'Kilkanaście zabytkowych piwnic otwiera się wiosną dla zwiedzających. Na co dzień większość jest zamknięta.',
  ],
  klara: [
    'Ten stary domek stoi tu od 1818 roku. Zbudował go winiarz August Grempler.',
    'Palmy wprowadziły się dużo później. Pierwszą szklarnię postawiono za domkiem w 1961 roku.',
  ],
  bruno: [
    'Wiesz, skąd wzięły się gołębie w miastach? Ich przodkowie to gołębie skalne z wysokich klifów.',
    'Dlatego parapety i gzymsy tak im się podobają. To dla nich takie małe skały!',
  ],
  nina: [
    'Ten plac wygląda tak od 2018 roku. Wtedy go przebudowano i powstały dwie fontanny.',
    'Jest tu nawet amfiteatr na około 300 osób. W sam raz na koncerty!',
  ],
  stefania: [
    'Legenda to opowieść, którą się powtarza. Fakt można sprawdzić w dokumentach, książkach albo w muzeum.',
  ],
  'treasure-hatch': ['Jedna z prawdziwych starych piwnic w mieście ma nazwę Sala Szeptów.'],
  cezary: [
    'Beczka to układanka z desek! Nazywają się klepki, a trzymają je razem obręcze.',
    'W pewnym muzeum jest beczka z XV wieku. Ma osiem klepek i sześć obręczy z leszczyny.',
  ],
  'barrels-hatch': [
    'Małą beczkę można przesunąć, ale pełna jest bardzo ciężka. Sto litrów wody waży sto kilogramów!',
  ],
  roza: [
    'Wszystkie gatunki nietoperzy w Polsce są pod ochroną. Wiele z nich zimuje w piwnicach!',
    'Zimą nie wolno ich budzić. Każda pobudka zużywa zapasy, które mają starczyć do wiosny.',
  ],
  'dark-hatch': [
    'Dawne piwnice winiarskie w Zielonej Górze są z cegły i mają łukowe sklepienie. Taki łuk utrzyma ciężar ziemi.',
  ],
  leon: [
    'Specjaliści od bezpieczeństwa z CERT Polska radzą: hasło ma być przede wszystkim długie. Na przykład z kilku słów.',
    'Nie trzeba go zmieniać co miesiąc. Zmień je wtedy, gdy mogło wyciec!',
  ],
  'keys-hatch': [
    'Zamiast klucza hasło? Do każdego ważnego konta miej inne, tak jak do każdych drzwi masz inny klucz.',
  ],
  bogna: [
    'Największe piwnice budowali kupcy. Jan Jeremiasz Seydel handlował winem i w 1786 roku zbudował piwnicę przy dzisiejszej ulicy Wodnej.',
    'Wchodzi w zbocze na ponad 60 metrów! Tyle, co kilka autobusów ustawionych w rzędzie.',
  ],
  'levers-hatch': [
    'Pod ziemią latem jest chłodno, a zimą nie ma mrozu. Dlatego beczki trzymano właśnie tam.',
  ],
  'cellar-door': [
    'Po co kopano piwnice tak głęboko? Pod ziemią temperatura prawie się nie zmienia: ani latem, ani zimą.',
  ],
  plaque: ['Dawniej całe miasto otaczał mur. Do dziś zostały z niego tylko fragmenty i ta wieża.'],
};

/** What people add when a hero with the upgraded skill asks for more. */
const moreAnswers: Readonly<Record<string, readonly string[]>> = {
  halina: [
    'Chcesz wiedzieć, jak stare jest nasze miasto? Prawa miejskie dostało prawdopodobnie w 1323 roku.',
    'Policz, ile to już lat! Ja za każdym razem muszę wziąć kartkę.',
  ],
  zofia: [
    'Winorośl uprawiano tu już w średniowieczu.',
    'Podobno po wielkim mrozie w 1466 roku książę sprowadził nowe krzewy aż z Austrii, Francji i Węgier.',
  ],
  marek: [
    'Kiedyś do miasta jechało się tylko wozem albo szło pieszo.',
    'Pierwsze pociągi ruszyły stąd w październiku 1871 roku. Na pociąg dobrze jest mieć sprawny zegar!',
  ],
  olek: [
    'Miasto słynęło kiedyś nie tylko z winogron, ale i z sukna. To gruby, wełniany materiał na płaszcze.',
    'W 1505 roku król Zygmunt pozwolił sprzedawać je w całej Polsce!',
  ],
  wit: [
    'W 1826 roku trzech wspólników założyło w mieście wytwórnię wina z bąbelkami.',
    'Ja tam wolę zwykłe winogrona, prosto z krzaka.',
  ],
  klara: [
    'Palma daktylowa rosła tu kiedyś i rosła, aż przebiła szklany dach. Roślinie nikt nie powie: dość!',
    'Dzisiejszą Palmiarnię ukończono w 2008 roku. Policz, ile ma już lat.',
  ],
  bruno: [
    'Zanim pojawiły się telefony, gołębie nosiły listy. Taki gołąb umie wrócić do domu z bardzo daleka.',
    'Moje umieją tylko wrócić do precli.',
  ],
  nina: [
    'Nasza filharmonia ma patrona. To Tadeusz Baird, polski kompozytor.',
    'Jego imię nosi od 1982 roku. Policz, ile to już lat!',
  ],
  'treasure-hatch': ['Kiedy słyszysz o skarbie, zapytaj: kto go widział, kiedy i skąd to wiadomo?'],
  stefania: [
    'Kto pisze historię, zawsze podaje źródła. Dzięki temu każdy może sprawdzić, czy się nie pomylił.',
  ],
  cezary: [
    'Klepki do dawnych beczek często łupano siekierą, a nie cięto piłą. Potem bednarz je wygładzał.',
  ],
  'barrels-hatch': [
    'W muzeum w Gdańsku jest też dębowa beczka złożona od nowa: ma dwanaście klepek i dziesięć obręczy.',
  ],
  roza: ['Nietoperze lubią zimą to samo co beczki: chłód bez mrozu i wilgotne powietrze.'],
  'dark-hatch': [
    'Jedna z zielonogórskich piwnic ma nawet kilkadziesiąt metrów długości. Bez światła łatwo się tam zgubić!',
  ],
  leon: [
    'Zabytkowe piwnice w mieście są na co dzień zamknięte. Otwierają je na festiwalu, wtedy klucze idą w ruch!',
  ],
  'keys-hatch': [
    'Hasła łatwiej pilnować z menedżerem haseł. To program, który pamięta je za Ciebie. Zapytaj o niego dorosłych.',
  ],
  bogna: [
    'Na placu Słowiańskim bracia Mannigel robili wino. Ich piwnica ma około 50 metrów długości.',
    'Zabytkowe piwnice otwiera się dla gości raz w roku, wiosną. Zapytaj dorosłych, czy pójdziecie razem!',
  ],
  'levers-hatch': ['Jedną z piwnic nazywają Salą Szeptów. Ciekawe, co tam słychać!'],
  'cellar-door': [
    'To mała piwnica. Pewna spółka winiarzy wybudowała w 1829 roku piwnice na trzy tysiące beczek!',
  ],
  plaque: [
    'Mur miał pięć albo sześć metrów wysokości. Do miasta wchodziło się przez Bramę Górną i Bramę Dolną.',
    'Nowa Brama doszła jako trzecia, razem z tą wieżą.',
  ],
};

/** The harder board gives the year in Roman numerals, and somebody who knows history reads them. */
const ROMAN =
  'Rzymski rok czyta się po kawałku: M to 1000, CD to 400, LXXX to 80, a VII to 7. Teraz dodaj!';

export const askHistory = 'Historia: zapytaj o dawne czasy';
export const askMoreHistory = 'Historia: zapytaj o coś jeszcze';

export interface HistoryQuestion {
  readonly question: string;
  readonly lines: readonly string[];
}

/** What a hero who knows history may ask here, one question after another. */
export function historyAt(
  place: string,
  level: Level,
  upgraded = false,
): readonly HistoryQuestion[] {
  const lines = answers[place];
  const more = upgraded ? moreAnswers[place] : undefined;
  const first = place === 'plaque' && level === 'hard' ? [ROMAN, ...(lines ?? [])] : lines;
  return [
    ...(first ? [{ question: askHistory, lines: first }] : []),
    ...(more ? [{ question: askMoreHistory, lines: more }] : []),
  ];
}
