import type { QuestPlace } from './clock-quest';

export interface BusStop extends QuestPlace {
  /** Where the bus stands, on the road next to the stop. */
  readonly bus: { readonly x: number; readonly y: number };
}

/**
 * Every bus stop that OpenStreetMap has where the hero can walk, a few metres from its real place, so that
 * the shelter does not stand on the road. Where a street has a stop on each side, the game has one. The shelters, one tile north of each place, are drawn by tools/city.
 */
export const busStops: readonly BusStop[] = [
  {
    id: 'bus-cathedral',
    name: 'Konkatedra',
    shortName: 'Przystanek',
    action: 'Poczekaj na autobus',
    ...{ x: 174, y: -56, bus: { x: 179, y: -49 } },
  },
  {
    id: 'bus-old-town',
    name: 'Stare Miasto',
    shortName: 'Przystanek',
    action: 'Poczekaj na autobus',
    ...{ x: 29, y: 111, bus: { x: 28, y: 117 } },
  },
  {
    id: 'bus-palm-house',
    name: 'Palmiarnia',
    shortName: 'Przystanek',
    action: 'Poczekaj na autobus',
    ...{ x: 528, y: 168, bus: { x: 523, y: 173 } },
  },
];

export const busTexts = {
  heading: (stop: string) => `Przystanek ${stop}`,
  question: 'Dokąd jedziemy?',
  hint: 'Wsiadaj dopiero wtedy, gdy autobus stoi i otworzy drzwi.',
  stay: 'Zostaję tutaj',
  arrived: (stop: string, district: string) => `Przystanek ${stop}. Dzielnica: ${district}.`,
} as const;
