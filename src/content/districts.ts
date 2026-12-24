import type { Position } from '../core/city-map';
// With the extension, because tools/city runs this file in Node without a bundler.
import { districtAt, type Region } from '../core/districts.ts';

export type DistrictId = 'old-town' | 'wine-hill';

export interface District extends Region {
  /** Also the name of the map in public/city and of the data in data/osm. */
  readonly id: DistrictId;
  readonly name: string;
  /** Where the hero begins and rests after a lost fight. */
  readonly start: Position;
}

/** In metres from the fixed point at the town hall. See docs/adr/0007-districts.md. */
export const oldTown: District = {
  id: 'old-town',
  name: 'Stare Miasto',
  ...{ left: -130, top: -410, width: 400, height: 540 },
  // In front of the southern wall of the town hall.
  start: { x: 2, y: 33 },
};

export const wineHill: District = {
  id: 'wine-hill',
  name: 'Wzgórze Winne',
  ...{ left: 400, top: -70, width: 270, height: 270 },
  // By the bus stop.
  start: { x: 528, y: 170 },
};

export const districts: readonly District[] = [oldTown, wineHill];

/** The district of a saved position. One from outside every map belongs to the first district. */
export const districtOf = (position: Position): District =>
  districtAt(districts, position) ?? oldTown;
