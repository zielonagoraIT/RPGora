import type { Place } from '../core/places';

/**
 * Postcards waiting next to the landmarks. Every fact here has its source in docs/facts.md, and
 * every picture is drawn by tools/city/postcards.ts under the same id.
 */
export type PostcardId =
  | 'town-hall'
  | 'baths-tower'
  | 'timber-church'
  | 'cathedral'
  | 'theatre'
  | 'philharmonic'
  | 'palm-house';

export interface Postcard extends Place {
  readonly id: PostcardId;
  readonly name: string;
  /** What is in the picture, for players who cannot see it. */
  readonly picture: string;
  readonly fact: string;
}

export const postcards: readonly Postcard[] = [
  {
    id: 'town-hall',
    name: 'Ratusz',
    picture: 'Kremowa wieża ratusza z zegarem nad pomarańczowym dachem',
    fact: 'Wieża ratusza ma 54 metry wysokości. W tej grze jedna kratka to jeden metr, więc położona na ziemi zajęłaby 54 kratki!',
    x: 14,
    y: -5,
  },
  {
    id: 'baths-tower',
    name: 'Wieża Łazienna',
    picture: 'Ceglana wieża z ciemnym dachem i małą zieloną iglicą',
    fact: 'Nazwa wieży pochodzi od łaźni, która stała w pobliżu. Łaźnia to miejsce, do którego dawniej chodziło się kąpać.',
    x: 78,
    y: 75,
  },
  {
    id: 'timber-church',
    name: 'Kościół Matki Boskiej Częstochowskiej',
    picture: 'Biały kościół w drewnianą kratę, z wieżą i zielonym dachem',
    fact: 'Ta krata na ścianach to prawdziwy szkielet z drewna, a między belkami jest cegła. Wieżę dobudowano dopiero w XIX wieku, wiele lat po reszcie kościoła.',
    x: -38,
    y: -103,
  },
  {
    id: 'cathedral',
    name: 'Konkatedra świętej Jadwigi',
    picture: 'Jasna wieża z szarą kopułą nad ceglanym kościołem',
    fact: 'W 1776 roku wieża tego kościoła się zawaliła i uszkodziła budynek. Odbudowa trwała cztery lata.',
    x: 128,
    y: -90,
  },
  {
    id: 'theatre',
    name: 'Lubuski Teatr',
    picture: 'Wejście do teatru z wysokimi filarami pod czerwonym dachem',
    fact: 'Budynek teatru otwarto 1 kwietnia 1931 roku. To nie był żart! Tego dnia wystawiono operę „Madame Butterfly”.',
    x: 108,
    y: -208,
  },
  {
    id: 'philharmonic',
    name: 'Filharmonia Zielonogórska',
    picture: 'Trzy białe szczyty filharmonii obok siebie',
    fact: 'Tutejsza orkiestra zagrała swój pierwszy koncert w maju 1956 roku. Policz, ile lat ma dzisiaj!',
    x: -100,
    y: -154,
  },
  {
    id: 'palm-house',
    name: 'Palmiarnia',
    picture: 'Biały domek z pomarańczowym dachem, a za nim szklany budynek pełen palm',
    fact: 'Palma daktylowa urosła tu tak wysoka, że przebiła szklany dach! Dzisiejszą Palmiarnię ukończono w 2008 roku.',
    x: 546,
    y: 50,
  },
];

export const postcardTexts = {
  newCard: 'Nowa pocztówka!',
  newShortcut: 'Od teraz prowadzi tu skrót.',
  count: (found: number, all: number) => `Pocztówki: ${String(found)} z ${String(all)}`,
  allFound: 'Masz już wszystkie. Brawo!',
  albumHint:
    'Pocztówki czekają przy zabytkach, jedna w innej dzielnicy. Strzałka pokazuje, w którą stronę iść.',
  missing: 'Jeszcze nieodkryta',
  keep: 'Do albumu',
  back: 'Wróć do albumu',
  close: 'Zamknij album',
} as const;
