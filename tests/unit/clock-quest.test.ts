import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  clockQuest,
  dialogueAt,
  PHONE,
  puzzles,
  questPlaces,
  residents,
} from '../../src/content/clock-quest';
import { cityOpponents } from '../../src/content/combat';
import { impostorPuzzles } from '../../src/content/impostor-puzzles';
import { masksOf } from '../../src/core/combat';
import { decodeCity, isWalkable, withObstacles, type CityFile } from '../../src/core/city-map';
import type { Position } from '../../src/core/city-map';
import { neighbour, type Facing } from '../../src/core/movement';
import { distance, placeInReach } from '../../src/core/places';
import { isRightAnswer, LEVELS } from '../../src/core/puzzle';
import type { QuestState } from '../../src/core/quest';

const city = decodeCity(JSON.parse(readFileSync('public/city/old-town.json', 'utf8')) as CityFile);

describe('the places of the clock quest', () => {
  it('has residents standing on free tiles', () => {
    expect(residents.filter((resident) => !isWalkable(city, resident))).toEqual([]);
  });

  it('has the board where the city shows it', () => {
    const board = city.props.find(({ kind }) => kind === 'plaque');
    expect(questPlaces.find(({ id }) => id === 'plaque')).toMatchObject({
      x: board?.x,
      y: board?.y,
    });
  });

  it('can reach every place on foot, with the residents in the way', () => {
    const map = withObstacles(city, residents);
    const used = new Set<string>();
    const seen = new Set<string>();
    const queue: Position[] = [map.start];
    for (let position = queue.pop(); position; position = queue.pop()) {
      const key = `${String(position.x)},${String(position.y)}`;
      if (seen.has(key) || !isWalkable(map, position)) continue;
      seen.add(key);
      const place = placeInReach(questPlaces, position);
      if (place) used.add(place.id);
      for (const facing of ['up', 'down', 'left', 'right'] satisfies Facing[]) {
        queue.push(neighbour(position, facing));
      }
    }
    expect([...used].sort()).toEqual(questPlaces.map(({ id }) => id).sort());
  });

  it('keeps opponents out of sight of every place', () => {
    for (const place of questPlaces) {
      const near = cityOpponents.filter((opponent) => distance(place, opponent) < 14);
      expect(near, place.id).toEqual([]);
    }
  });

  it('sends the player only to places that exist', () => {
    const known = [PHONE, ...questPlaces.map(({ id }) => id)];
    const used = clockQuest.flatMap(({ visits, puzzle }) => [
      ...visits,
      ...(puzzle ? [puzzle.at] : []),
    ]);
    expect(used.filter((id) => !known.includes(id))).toEqual([]);
  });
});

describe('the texts of the clock quest', () => {
  it('has something to say at every place and stage, on both levels', () => {
    const states = LEVELS.flatMap((level) =>
      [...clockQuest.keys(), clockQuest.length].map((count): QuestState => ({
        level,
        done: clockQuest.slice(0, count).map(({ id }) => id),
        visited: [],
      })),
    );
    for (const place of questPlaces) {
      for (const state of states) {
        const { lines } = dialogueAt(place, state, 'Łucja');
        expect(lines.length, place.id).toBeGreaterThan(0);
      }
    }
  });
});

it('tells whoever has missed the board by the tower to look around', () => {
  const door = questPlaces.find(({ id }) => id === 'tower-door');
  if (!door) throw new Error('The tower has no door');
  const steps = clockQuest.map(({ id }) => id);
  const done = steps.slice(0, steps.indexOf('lock'));
  const doorSays = (visited: string[]): string =>
    dialogueAt(door, { level: 'easy', done, visited }, 'Łucja').lines.join(' ');
  expect(doorSays([])).toContain('Rozejrzyj się wokół wieży');
  expect(doorSays(['plaque'])).not.toContain('Rozejrzyj się');
});

describe.each(LEVELS)('the %s puzzles', (level) => {
  const all = [...Object.values(puzzles), ...impostorPuzzles].map((versions) => versions[level]);

  it('have hints and an explanation', () => {
    for (const { title, hints, explanation } of all) {
      expect(hints.length, title).toBeGreaterThanOrEqual(2);
      expect(explanation.length, title).toBeGreaterThan(0);
    }
  });

  it('have one right option when one is asked for, and wrong ones to choose from', () => {
    for (const puzzle of all) {
      if (puzzle.kind === 'number') continue;
      const right = puzzle.options.filter((option) => option.right).length;
      if (puzzle.kind === 'one') expect(right, puzzle.title).toBe(1);
      expect(right, puzzle.title).toBeGreaterThan(0);
      expect(right, puzzle.title).toBeLessThan(puzzle.options.length);
    }
  });
});

it('has a puzzle for every mask of Podszywacz', () => {
  expect(impostorPuzzles).toHaveLength(masksOf('impostor'));
});

describe('the time when the clock stopped', () => {
  const minutes = (hours: number, rest: number): number => hours * 60 + rest;
  const stopped = minutes(3, 0);
  const afternoon = minutes(15, 0);

  it('is what every witness says', () => {
    // Easy: a watch 15 minutes fast, a watch 10 minutes slow.
    expect(minutes(3, 15) - 15).toBe(stopped);
    expect(minutes(2, 50) + 10).toBe(stopped);
    // Hard: a watch that showed 1:50 at 2:00, a round of 25 and 30 minutes, a clock an hour ahead.
    expect(minutes(2, 50) + (minutes(2, 0) - minutes(1, 50))).toBe(stopped);
    expect(minutes(14, 5) + 25 + 30).toBe(afternoon);
    expect(minutes(16, 0) - 60).toBe(afternoon);
  });

  it.each(LEVELS)('is what the hands show and the %s puzzle accepts', (level) => {
    const puzzle = puzzles.time[level];
    if (puzzle.kind !== 'one') throw new Error('The puzzle offers options');
    expect(puzzle.notes?.[0]).toContain('3:00');
    const right = puzzle.options.findIndex(({ text }) => text.includes('3:00'));
    expect(isRightAnswer(puzzle, [right])).toBe(true);
  });
});
