import type { QuestPlace } from './clock-quest';

export interface BusStop extends QuestPlace {
  /** Where the bus stands, on the road next to the stop. */
  readonly bus: { readonly x: number; readonly y: number };
}

/**
 * Real stops, a few metres from where they are in OpenStreetMap, so that the shelter does not
 * stand on the road. The shelters, one tile north of each place, are drawn by tools/city.
 */
export const busStops: readonly BusStop[] = [
  {
    id: 'bus-cathedral',
    name: 'Konkatedra',
    shortName: 'Przystanek',
    action: 'Poczekaj na autobus',
    ...{ x: 174, y: -56, bus: { x: 181, y: -54 } },
  },
  {
    id: 'bus-drzewna',
    name: 'Drzewna',
    shortName: 'Przystanek',
    action: 'Poczekaj na autobus',
    ...{ x: 202, y: 66, bus: { x: 194, y: 67 } },
  },
  {
    id: 'bus-palm-house',
    name: 'Palmiarnia',
    shortName: 'Przystanek',
    action: 'Poczekaj na autobus',
    ...{ x: 528, y: 168, bus: { x: 519, y: 169 } },
  },
];

export const busTexts = {
  heading: (stop: string) => `Przystanek ${stop}`,
  question: 'Dokąd jedziemy?',
  hint: 'Wsiadaj dopiero wtedy, gdy autobus stoi i otworzy drzwi.',
  stay: 'Zostaję tutaj',
  arrived: (stop: string, district: string) => `Przystanek ${stop}. Dzielnica: ${district}.`,
} as const;
