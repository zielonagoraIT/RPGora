import type { Position } from '../core/city-map';
import { arrowTowards, distance, nearest } from '../core/places';
import { busStops } from './bus';
import { districtOf } from './districts';
import { questTexts } from './pl';

/** The way to a place in words: straight there, or by bus when it is in another district. */
export function wayTo(from: Position, to: Position): string {
  const there = districtOf(to);
  if (there !== districtOf(from)) return questTexts.byBus(there.name);
  return questTexts.way(arrowTowards(from, to), distance(from, to));
}

/** The nearest place in this district. Only when there is none here, one from another district. */
export function nearestOnFoot<P extends Position>(
  places: readonly P[],
  from: Position,
): P | undefined {
  const here = places.filter((place) => districtOf(place) === districtOf(from));
  return nearest(here.length > 0 ? here : places, from);
}

/** Where to walk now to get to the nearest of these places. It can be a bus stop on the way. */
export function nextStop<P extends Position>(
  places: readonly P[],
  from: Position,
): P | (typeof busStops)[number] | undefined {
  const place = nearestOnFoot(places, from);
  const isHere = place && districtOf(place) === districtOf(from);
  return !place || isHere ? place : nearestOnFoot(busStops, from);
}
