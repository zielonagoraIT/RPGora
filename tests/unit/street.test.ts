import { describe, expect, it } from 'vitest';
import { chessResidents } from '../../src/content/chess';
import { cityOpponents } from '../../src/content/combat';
import { oldTown } from '../../src/content/districts';
import { chests, figures } from '../../src/content/finds';
import { postcards } from '../../src/content/postcards';
import { questPlaces } from '../../src/content/story';
import { streetScenes, streetSpots } from '../../src/content/street';
import { exactDistance, type Position } from '../../src/core/city-map';
import { isRightAnswer, LEVELS } from '../../src/core/puzzle';
import { advanceRunaway, letLoose, type Runaway } from '../../src/core/runaway';
import {
  finishScene,
  openStreet,
  OUT_OF_SIGHT,
  walkStreet,
  type Street,
  type StreetWalk,
} from '../../src/core/street';
import { moodArt, runawayArt, streetColours, thingArt } from '../../src/core/street-art';
import { drawMap, openMap } from './open-map';
import { mapOf, reachableIn, tileKey } from './reachable';

const plans = [
  { id: 'a1', who: 'a' },
  { id: 'a2', who: 'a' },
  { id: 'b', who: 'b' },
  { id: 'c', who: 'c' },
];
const spots = [
  { x: 5, y: 0 },
  { x: 25, y: 0 },
  { x: -25, y: 0 },
  { x: 40, y: 0 },
  { x: 200, y: 0 },
];
const at = (x: number, towards?: Position): StreetWalk => ({
  plans,
  spots,
  hero: { x, y: 0 },
  towards,
});
const walkFor = (steps: number, street: Street, walk = at(0)): Street =>
  Array.from({ length: steps }).reduce<Street>((now) => walkStreet(now, walk), street);
const ids = ({ on }: Street): string[] => on.map(({ id }) => id);

describe('scenes on the street', () => {
  it('begin near the hero, but out of sight', () => {
    expect(walkFor(1, openStreet(plans, [])).on).toEqual([{ id: 'a1', x: 25, y: 0, over: false }]);
  });

  it('prefer the way the hero is going', () => {
    const street = walkFor(1, openStreet(plans, []), at(0, { x: -90, y: 0 }));
    expect(street.on[0]).toMatchObject({ x: -25 });
  });

  it('wait two at a time, never two with the same person', () => {
    expect(ids(walkFor(10, openStreet(plans, [])))).toEqual(['a1']);
    expect(ids(walkFor(500, openStreet(plans, [])))).toEqual(['a1', 'b']);
  });

  it('change nothing on the street while nothing happens', () => {
    const street = walkFor(500, openStreet(plans, []));
    expect(walkStreet(street, at(0)).on).toBe(street.on);
  });

  it('leave a moment of quiet after help, and thankful people stay in sight', () => {
    const street = finishScene(walkFor(1, openStreet(plans, [])), 'a1');
    expect(ids(walkFor(40, street, at(10)))).toEqual(['a1']);
    expect(ids(walkFor(41, street, at(10)))).toEqual(['a1', 'b']);
    expect(ids(walkFor(1, street, at(0)))).toEqual([]);
  });

  it('go to the end of the queue when the hero leaves them behind', () => {
    const street = walkStreet(walkFor(1, openStreet(plans, [])), at(200));
    expect(street.on).toEqual([]);
    expect(street.waiting).toEqual(['a2', 'b', 'c', 'a1']);
  });

  it('show new ones before those from the save, and repeat when nothing new is left', () => {
    expect(ids(walkFor(1, openStreet(plans, ['a1', 'a2', 'b'])))).toEqual(['c']);
    expect(ids(walkFor(1, openStreet(plans, ['a1', 'a2', 'b', 'c'])))).toEqual(['a1']);
    expect(finishScene(openStreet(plans, ['b']), 'b').finished).toEqual(['b']);
  });

  it('wait for a free spot', () => {
    expect(walkFor(5, openStreet(plans, []), at(1000)).on).toEqual([]);
  });
});

describe('a runaway', () => {
  const home = { x: 15, y: 15 };
  const run = (map: Parameters<typeof advanceRunaway>[0], from: Runaway, hero: Position) =>
    Array.from({ length: 400 }).reduce<Runaway>((now) => advanceRunaway(map, now, hero, 20), from);
  const placeOf = ({ walker: { place } }: Runaway): Position => ({ x: place.x, y: place.y });

  it('waits a few steps from its owner until somebody comes near', () => {
    const map = openMap(30, 30);
    const loose = letLoose(map, home);
    expect(exactDistance(placeOf(loose), home)).toBeGreaterThan(5);
    expect(placeOf(run(map, loose, home))).toEqual(placeOf(loose));
  });

  it('escapes three times, is caught and goes back to its owner', () => {
    const map = openMap(30, 30);
    let dog = letLoose(map, home);
    for (let escape = 1; escape <= 3; escape += 1) {
      const before = placeOf(dog);
      dog = run(map, dog, { x: before.x, y: before.y + 1 });
      expect(exactDistance(placeOf(dog), before)).toBeGreaterThan(3);
      expect(exactDistance(placeOf(dog), home)).toBeLessThanOrEqual(12);
      expect(dog.caught).toBe(false);
    }
    const { x, y } = placeOf(dog);
    expect(run(map, dog, { x: x + 3, y }).caught).toBe(false);
    dog = run(map, dog, { x: x + 1, y });
    expect(dog.caught).toBe(true);
    expect(exactDistance(placeOf(dog), home)).toBe(1);
  });

  it('is caught at once in a dead end', () => {
    const map = drawMap(['.....', '#####']);
    const dog = letLoose(map, { x: 0, y: 0 });
    expect(placeOf(dog)).toEqual({ x: 4, y: 0 });
    expect(advanceRunaway(map, dog, { x: 2, y: 0 }, 20).caught).toBe(false);
    expect(advanceRunaway(map, dog, { x: 3, y: 0 }, 20).caught).toBe(true);
  });

  it('stays where it is when there is no room at all', () => {
    const map = drawMap(['.#', '##']);
    const dog = run(map, letLoose(map, { x: 0, y: 0 }), { x: 0, y: 0 });
    expect(placeOf(dog)).toEqual({ x: 0, y: 0 });
    expect(dog.caught).toBe(true);
  });
});

describe('the spots in the city', () => {
  const city = mapOf('old-town');
  const tiles = reachableIn(city);

  it('can be reached and have room for a person and their things', () => {
    for (const { x, y } of streetSpots) {
      for (const dx of [-1, 0, 1]) expect(tiles).toContain(tileKey({ x: x + dx, y }));
    }
  });

  it('keep away from everything else the hero can use or meet', () => {
    const others = [...questPlaces, ...chessResidents, ...cityOpponents, ...postcards];
    for (const spot of streetSpots) {
      const crowded = [...others, ...chests, ...figures].filter(
        (place) => exactDistance(place, spot) < 7,
      );
      expect(crowded, tileKey(spot)).toEqual([]);
    }
  });

  it('give a new player something to do at once, and something else after it', () => {
    const near = streetSpots.filter((spot) => {
      const away = exactDistance(spot, oldTown.start);
      return away >= OUT_OF_SIGHT && away <= 45;
    });
    expect(near.length).toBeGreaterThan(3);
  });

  it('let every runaway go a few steps', () => {
    for (const spot of streetSpots) {
      const { place } = letLoose(city, spot).walker;
      expect(exactDistance(place, spot), tileKey(spot)).toBeGreaterThan(5);
    }
  });
});

describe('the texts and drawings of the scenes', () => {
  it('have ids that do not repeat, and never the same person twice in a row', () => {
    expect(new Set(streetScenes.map(({ id }) => id)).size).toBe(streetScenes.length);
    const whos = streetScenes.map(({ who }) => who);
    expect(whos.filter((who, index) => who === whos[index - 1])).toEqual([]);
  });

  it.each(
    streetScenes.flatMap(({ id, task }) =>
      'puzzles' in task ? LEVELS.map((level) => ({ id, level, puzzle: task.puzzles[level] })) : [],
    ),
  )('$id ($level) can be solved, but not by marking everything', ({ puzzle }) => {
    expect(puzzle.hints.length).toBeGreaterThan(1);
    if (puzzle.kind === 'number') {
      expect(isRightAnswer(puzzle, puzzle.answer)).toBe(true);
      return;
    }
    const right = puzzle.options.flatMap((option, index) => (option.right ? [index] : []));
    expect(right.length).toBeGreaterThan(0);
    if (puzzle.kind === 'one') expect(right).toHaveLength(1);
    expect(isRightAnswer(puzzle, [...puzzle.options.keys()])).toBe(false);
  });

  it('are drawn with known colours in even rows', () => {
    const drawings = [thingArt, moodArt].flatMap((art) => Object.entries(art));
    const running = Object.entries(runawayArt).flatMap(([id, frames]) =>
      frames.map((frame) => [id, frame] as const),
    );
    for (const [name, drawing] of [...drawings, ...running]) {
      for (const row of drawing) {
        expect(row, name).toHaveLength(drawing[0]?.length ?? 0);
        for (const sign of row) expect(sign === '.' || sign in streetColours, sign).toBe(true);
      }
    }
  });
});
