import type { OpponentKind, OpponentPost } from '../core/combat';
import type { ToyId } from '../core/toys';

/**
 * Where opponents wait in today's city. They stay clear of the start by the town hall, where the
 * hero rests after a lost fight, and of the places used by the quest.
 */
export const cityOpponents: readonly OpponentPost[] = [
  // South of the market square, on the way to the tower
  { kind: 'pigeon', x: -6, y: 45 },
  { kind: 'pigeon', x: 21, y: 43 },
  { kind: 'spam', x: 44, y: 48 },
  { kind: 'pigeon', x: 60, y: 59 },
  { kind: 'spam', x: -10, y: 71 },
  // Rats go in packs, away from the usual ways
  { kind: 'rat', x: -24, y: 38 },
  { kind: 'rat', x: -26, y: 39 },
  { kind: 'rat', x: -24, y: 41 },
  { kind: 'rat', x: 81, y: 60 },
  { kind: 'rat', x: 82, y: 62 },
  { kind: 'rat', x: 80, y: 63 },
  { kind: 'rat', x: -28, y: -30 },
  { kind: 'rat', x: -30, y: -31 },
  { kind: 'rat', x: -28, y: -33 },
  // North, along the promenade
  { kind: 'pigeon', x: -17, y: -4 },
  { kind: 'pigeon', x: 20, y: -14 },
  { kind: 'spam', x: 19, y: -45 },
  { kind: 'pigeon', x: 66, y: 3 },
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
  /** What the round button says. */
  readonly shout: string;
  readonly description: string;
}

export const toyTexts: Record<ToyId, ToyTexts> = {
  bubbles: {
    name: 'Bańki mydlane',
    shout: 'Bańka!',
    description: 'Lecą jedna za drugą.',
  },
  boomerang: {
    name: 'Bumerang',
    shout: 'Bumerang!',
    description: 'Trafia wszystkich po drodze, zawraca i kręci im w głowach.',
  },
  darts: {
    name: 'Piankowiec',
    shout: 'Pianka!',
    description: 'Strzela daleko miękkimi strzałkami. Po czterech trzeba chwilę poczekać.',
  },
  balloon: {
    name: 'Balon z wodą',
    shout: 'Chlup!',
    description: 'Pęka i ochlapuje wszystkich dookoła.',
  },
  disc: {
    name: 'Latający dysk',
    shout: 'Dysk!',
    description: 'Leci daleko i trafia każdego po drodze, i to podwójnie.',
  },
  giant: {
    name: 'Bańka olbrzymka',
    shout: 'Bańka XXL!',
    description: 'Leci powoli, ale liczy się za trzy zwykłe.',
  },
  keg: {
    name: 'Beczułka',
    shout: 'Beczułka!',
    description: 'Turla się powoli, ale przez wszystkich na drodze. Kręci im się potem w głowach.',
  },
  yoyo: {
    name: 'Jo-jo',
    shout: 'Jo-jo!',
    description: 'Ma krótki sznurek, ale wraca do ręki najszybciej ze wszystkich.',
  },
};

export const fightTexts = {
  /** Shown only on devices with a keyboard. */
  throwKey: 'spacja',
  toys: 'Czym rzucasz?',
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
