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
  'cellar-door': [
    'Po co kopano piwnice tak głęboko? Pod ziemią temperatura prawie się nie zmienia: ani latem, ani zimą.',
  ],
  plaque: ['Dawniej całe miasto otaczał mur. Do dziś zostały z niego tylko fragmenty i ta wieża.'],
};

/** The harder board gives the year in Roman numerals, and somebody who knows history reads them. */
const ROMAN =
  'Rzymski rok czyta się po kawałku: M to 1000, CD to 400, LXXX to 80, a VII to 7. Teraz dodaj!';

export const askHistory = 'Historia: zapytaj o dawne czasy';

export function historyAt(place: string, level: Level): readonly string[] | undefined {
  const lines = answers[place];
  return place === 'plaque' && level === 'hard' ? [ROMAN, ...(lines ?? [])] : lines;
}
