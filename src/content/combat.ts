import type { OpponentKind, OpponentPost } from '../core/combat';
import type { ToyId } from '../core/toys';

/**
 * Where opponents wait in today's city. They stay clear of the start by the town hall, where the
 * hero rests after a lost fight, and of the places used by the quest.
 */
export const cityOpponents: readonly OpponentPost[] = [
  // South of the market square, on the way to the tower
  { kind: 'pigeon', x: -6, y: 45 },
  { kind: 'spam', x: 44, y: 48 },
  { kind: 'pigeon', x: 60, y: 59 },
  { kind: 'spam', x: -10, y: 71 },
  { kind: 'pigeon', x: -75, y: 47 },
  // Rats go in packs, away from the usual ways
  { kind: 'rat', x: -45, y: 78 },
  { kind: 'rat', x: -47, y: 80 },
  { kind: 'rat', x: -44, y: 81 },
  { kind: 'rat', x: -20, y: -78 },
  { kind: 'rat', x: -18, y: -79 },
  { kind: 'rat', x: -19, y: -81 },
  { kind: 'rat', x: -28, y: -30 },
  { kind: 'rat', x: -30, y: -31 },
  { kind: 'rat', x: -28, y: -33 },
  // North, along the promenade
  { kind: 'pigeon', x: -17, y: -4 },
  { kind: 'pigeon', x: 20, y: -14 },
  { kind: 'spam', x: 19, y: -45 },
  { kind: 'pigeon', x: 92, y: -185 },
  // Wine Hill
  { kind: 'rat', x: 515, y: 128 },
  { kind: 'rat', x: 513, y: 130 },
  { kind: 'rat', x: 516, y: 131 },
  { kind: 'pigeon', x: 489, y: 98 },
  { kind: 'pigeon', x: 590, y: 60 },
  { kind: 'spam', x: 470, y: -10 },
];

export interface ToyTexts {
  readonly name: string;
  readonly description: string;
}

export const toyTexts: Record<ToyId, ToyTexts> = {
  bubbles: {
    name: 'Bańki mydlane',
    description: 'Lecą jedna za drugą.',
  },
  boomerang: {
    name: 'Bumerang',
    description: 'Trafia wszystkich po drodze, zawraca i kręci im w głowach.',
  },
  darts: {
    name: 'Piankowiec',
    description: 'Strzela daleko miękkimi strzałkami. Po czterech trzeba chwilę poczekać.',
  },
  balloon: {
    name: 'Balon z wodą',
    description: 'Pęka i ochlapuje wszystkich dookoła.',
  },
  disc: {
    name: 'Latający dysk',
    description: 'Leci daleko i trafia każdego po drodze, i to podwójnie.',
  },
  giant: {
    name: 'Bańka olbrzymka',
    description: 'Leci powoli, ale liczy się za trzy zwykłe.',
  },
  keg: {
    name: 'Beczułka',
    description: 'Turla się powoli, ale przez wszystkich na drodze. Kręci im się potem w głowach.',
  },
  yoyo: {
    name: 'Jo-jo',
    description: 'Ma krótki sznurek, ale wraca do ręki najszybciej ze wszystkich.',
  },
};

export const fightTexts = {
  /** Shown only on devices with a keyboard. */
  throwKey: 'spacja',
  /** The round button shows only a picture of the toy. */
  throwToy: (name: string) => `Rzuć: ${name}`,
  life: 'Życie',
  /** Shown only on the harder level. Younger players read the bar alone. */
  lifePoints: (left: number, all: number) => `${String(left)}/${String(all)}`,
  tired: 'Pora na odpoczynek! Chwila przerwy i można próbować dalej.',
  firstWin: (points: number) => `Pierwsza taka wygrana: ${String(points)} punktów!`,
  gaveUp: {
    pigeon: 'Gołąb obraził się i odleciał.',
    'pigeon-chief': 'Gruchacz obraził się najbardziej ze wszystkich i odleciał.',
    rat: 'Pisk! Szczur uciekł w stronę piwnic.',
    bat: 'Nietoperz ziewnął i odleciał spać.',
    spam: 'Natrętna wiadomość zmieniła się w papierowy samolocik.',
    impostor: 'Maska spadła!',
    ghost: 'Duch zachichotał i odpłynął jak mgła.',
    'rat-king': 'Król Szczurów łapie oddech!',
  } satisfies Record<OpponentKind, string>,
} as const;
