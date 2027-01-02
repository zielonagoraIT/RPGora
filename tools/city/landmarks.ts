import { busStops } from '../../src/content/bus.ts';
import type { Position, Prop } from '../../src/core/city-map.ts';
import type { Roof, Wall } from './house-textures.ts';
import { TOWN_HALL, TOWN_HALL_OUTLINE } from './town-hall.ts';

export interface Look {
  readonly wall: Wall;
  readonly roof: Roof;
  /** Set for public buildings: no shops on the ground floor. */
  readonly windows?: 'plain' | 'tall';
  /** Visible floors, when OpenStreetMap does not know them or they are unusually high. */
  readonly levels?: number;
}

/**
 * Buildings people know by sight, by their OpenStreetMap id. Colours follow photographs listed
 * in docs/city-map.md. The town hall is painted in town-hall.ts. Everything else gets an ordinary look in dress.ts.
 */
export const LANDMARK_LOOKS: Readonly<Record<number, Look>> = {
  // Palm house. Glass above low plastered walls
  252049873: { wall: 'cream', roof: 'glass', windows: 'tall', levels: 2 },
  // Baths Tower, popularly the Hunger Tower. The sprite covers it.
  541760702: { wall: 'brick', roof: 'brown', windows: 'plain' },
  // Church of Our Lady of Częstochowa: white walls with dark timber framing
  251224505: { wall: 'timber', roof: 'orange', windows: 'tall', levels: 4 },
  // Cathedral of St Hedwig
  251224502: { wall: 'brick', roof: 'orange', windows: 'tall', levels: 4 },
  // Lubuski Theatre
  383304563: { wall: 'white', roof: 'red', windows: 'tall', levels: 5 },
  // Philharmonic
  223672157: { wall: 'white', roof: 'orange', windows: 'tall', levels: 4 },
};

/** Outlines that replace those from OpenStreetMap, in metres from the anchor. */
export const LANDMARK_OUTLINES: Readonly<Record<number, readonly Position[]>> = {
  [TOWN_HALL]: TOWN_HALL_OUTLINE,
};

/** Parts that rise above the roofs, in metres from the anchor. `y` is where the part stands. */
export const LANDMARK_PROPS: readonly Prop[] = [
  { kind: 'town-hall-tower', x: 7, y: -2 },
  { kind: 'baths-tower', x: 72, y: 73 },
  // The quest reads it; `plaque` in src/content/clock-quest.ts has the same position.
  { kind: 'plaque', x: 66, y: 72 },
  // The way to the ghosts; `cellarDoor` in src/content/cellar-quest.ts has the same position.
  { kind: 'cellar-hatch', x: 23, y: 27 },
  // The way to the levers; `leverHatch` in src/content/lever-cellar.ts has the same position.
  { kind: 'cellar-hatch', x: 51, y: -10 },
  // The way to the keys; `keyHatch` in src/content/key-cellar.ts has the same position.
  { kind: 'cellar-hatch', x: -29, y: 50 },
  // The way to the dark cellar; `darkHatch` in src/content/dark-cellar.ts has the same position.
  { kind: 'cellar-hatch', x: 20, y: 43 },
  // The way to the barrels; `barrelHatch` in src/content/barrel-cellar.ts has the same position.
  { kind: 'cellar-hatch', x: -5, y: 102 },
  // The way to the treasury; `treasureHatch` in src/content/treasury.ts has the same position.
  { kind: 'cellar-hatch', x: -53, y: 45 },
  // One tile south of each chess player in src/content/chess.ts.
  { kind: 'chess-table', x: -4, y: 32 },
  { kind: 'chess-table', x: -12, y: 31 },
  { kind: 'church-tower', x: -39, y: -106 },
  { kind: 'cathedral-tower', x: 135, y: -81 },
  { kind: 'theatre-front', x: 116, y: -209 },
  { kind: 'gable', x: -104, y: -157 },
  { kind: 'gable', x: -98, y: -157 },
  { kind: 'gable', x: -92, y: -160 },
  // One tile south of Pan Bruno in src/content/pigeon-quest.ts.
  { kind: 'pretzel-stall', x: 11, y: -94 },
  // The valves and the wheel of the fountain; `fountainPlaces` in src/content/fountain-quest.ts has the same positions.
  { kind: 'valve-red', x: -101, y: -148 },
  { kind: 'valve-blue', x: -70, y: -161 },
  { kind: 'valve-yellow', x: -84, y: -136 },
  { kind: 'fountain-wheel', x: -82, y: -148 },
  { kind: 'bacchus', x: 90, y: -176 },
  // The old cottage in front of the glass. It faces south-west; here it faces the viewer.
  { kind: 'palm-house-glass', x: 564, y: 43 },
  { kind: 'palm-house-cottage', x: 553, y: 48 },
  ...busStops.map(({ x, y }) => ({ kind: 'bus-stop', x, y: y - 1 })),
];

/**
 * Tenements around the market square have three storeys, as checked by the project's owner.
 * OpenStreetMap gives four for many of them. Metres from the anchor.
 */
export const THREE_STOREY_CENTRE = { left: -75, top: -85, right: 75, bottom: 85 };
