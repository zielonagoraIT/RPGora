import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { busStops } from '../../src/content/bus';
import { cityOpponents } from '../../src/content/combat';
import { districtOf, districts, oldTown, wineHill } from '../../src/content/districts';
import { chessResidents } from '../../src/content/chess';
import { chests, figures } from '../../src/content/finds';
import { marketSquare } from '../../src/content/shortcuts';
import { trainer } from '../../src/content/trainer';
import { questPlaces, residents } from '../../src/content/story';
import { nearestOnFoot, nextStop, wayTo } from '../../src/content/ways';
import { isWalkable, withObstacles, type Position } from '../../src/core/city-map';
import { districtAt, isInside } from '../../src/core/districts';
import { distance } from '../../src/core/places';
import { project, type OsmElement } from '../../tools/city/osm';
import { mapOf, reachable, reachableIn, tileKey } from './reachable';

describe('districts', () => {
  it('never share a tile', () => {
    for (const a of districts) {
      for (const b of districts.filter((other) => other !== a)) {
        const apart =
          a.left + a.width <= b.left ||
          b.left + b.width <= a.left ||
          a.top + a.height <= b.top ||
          b.top + b.height <= a.top;
        expect(apart, `${a.id} and ${b.id}`).toBe(true);
      }
    }
  });

  it('contain their first tile, but not the one after the last', () => {
    const { left, top, width, height } = wineHill;
    expect(isInside(wineHill, { x: left, y: top })).toBe(true);
    expect(isInside(wineHill, { x: left + width, y: top })).toBe(false);
    expect(isInside(wineHill, { x: left, y: top + height })).toBe(false);
  });

  it('are found by a position, and one from nowhere belongs to the old town', () => {
    expect(districtOf(wineHill.start)).toBe(wineHill);
    expect(districtAt(districts, { x: 330, y: 0 })).toBeUndefined();
    expect(districtOf({ x: 330, y: 0 })).toBe(oldTown);
  });

  it.each(districts)('$id begins on a free tile, as its map says', ({ id, start }) => {
    const map = mapOf(id);
    expect(map.start).toEqual(start);
    expect(isWalkable(map, start)).toBe(true);
  });
});

describe('residents and bus stops', () => {
  it('can be reached on foot, also with residents in the way', () => {
    const tiles = reachable();
    for (const place of [...residents, ...busStops]) {
      expect(tiles, place.id).toContain(tileKey(place));
      const map = withObstacles(mapOf(districtOf(place).id), residents);
      const next = [-1, 1].some((step) => isWalkable(map, { x: place.x + step, y: place.y }));
      expect(next, place.id).toBe(true);
    }
  });

  it('leave room around the trainer, who is easy to miss in a crowd', () => {
    const others = [...questPlaces, ...chessResidents, ...figures, ...chests];
    expect(others.filter((other) => distance(trainer, other) < 6)).toEqual([]);
    expect(distance(trainer, marketSquare)).toBeLessThan(6);
  });

  it('have no opponents in sight', () => {
    for (const place of [...questPlaces, ...busStops, trainer]) {
      expect(
        cityOpponents.filter((opponent) => distance(place, opponent) < 14),
        place.id,
      ).toEqual([]);
    }
  });

  it('put a stop in every district, under the shelter drawn there', () => {
    for (const { id } of districts) {
      const stops = busStops.filter((stop) => districtOf(stop).id === id);
      const shelters = mapOf(id).props.filter(({ kind }) => kind === 'bus-stop');
      expect(stops.length).toBeGreaterThan(0);
      expect(shelters.map(({ x, y }) => tileKey({ x, y: y + 1 })).sort()).toEqual(
        stops.map(tileKey).sort(),
      );
    }
  });

  it.each(districts)('have every real stop within reach in $id near its real place', (district) => {
    const { elements } = JSON.parse(readFileSync(`data/osm/${district.id}.json`, 'utf8')) as {
      elements: OsmElement[];
    };
    const city = mapOf(district.id);
    const tiles = [...reachableIn(city)].map((key) => {
      const [x = 0, y = 0] = key.split(',').map(Number);
      return { x, y };
    });
    const real = elements.flatMap(({ tags, lines }) => {
      const point = lines[0]?.[0];
      if (tags.highway !== 'bus_stop' || !tags.name || !point) return [];
      const at = project(point);
      // OpenStreetMap adds remarks, as in "Drzewna (NŻ)".
      const isNear = tiles.some((tile) => distance(tile, at) <= 6);
      return isInside(district, at) && isNear ? [{ name: tags.name.replace(/ \(.*/, ''), at }] : [];
    });
    const ours = busStops.filter((stop) => districtOf(stop) === district);
    expect(ours.map(({ name }) => name).sort()).toEqual(
      [...new Set(real.map(({ name }) => name))].sort(),
    );
    for (const stop of ours) {
      const metres = real
        .filter(({ name }) => name === stop.name)
        .map(({ at }) => distance(stop, at));
      expect(Math.min(...metres), stop.name).toBeLessThanOrEqual(6);
    }
  });
});

describe('the way to a place', () => {
  const here = oldTown.start;
  const near = { id: 'near', x: 2, y: 43 };
  const away = { id: 'away', x: 530, y: 160 };

  it('is an arrow in the same district and the bus to another one', () => {
    expect(wayTo(here, near)).toBe('↓ 10 m');
    expect(wayTo(here, away)).toBe('autobusem na Wzgórze Winne');
  });

  it('prefers what can be reached on foot', () => {
    // Close in a straight line, but behind the edge of the map.
    const edge = { x: 249, y: 0 };
    const far = { id: 'far', x: -100, y: 0 };
    const behind = { id: 'behind', x: 400, y: 0 };
    expect(nearestOnFoot([behind, far], edge)).toBe(far);
    expect(nearestOnFoot([behind], edge)).toBe(behind);
    expect(nearestOnFoot<Position>([], edge)).toBeUndefined();
  });

  it('leads to a bus stop when everything is in another district', () => {
    expect(nextStop([away, near], here)).toBe(near);
    expect(nextStop([away], here)).toMatchObject({ id: 'bus-old-town' });
    expect(nextStop([near], wineHill.start)).toMatchObject({ id: 'bus-palm-house' });
    expect(nextStop([], here)).toBeUndefined();
  });
});
