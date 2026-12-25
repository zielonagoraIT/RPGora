import { describe, expect, it } from 'vitest';
import {
  baker,
  flocks,
  flocksNow,
  flockTexts,
  pigeonPuzzles,
  pigeonQuest,
  restByStall,
} from '../../src/content/pigeon-quest';
import {
  goalOf,
  puzzleHere,
  questPlaces,
  solvePuzzle,
  targetPlaces,
  visitPlace,
} from '../../src/content/story';
import { exactDistance, isWalkable } from '../../src/core/city-map';
import { opponentKinds } from '../../src/core/combat';
import { isRightAnswer } from '../../src/core/puzzle';
import { newQuest } from '../../src/core/quest';
import { mapOf, reachable, tileKey } from './reachable';

const city = mapOf('old-town');
const posts = flocks.flatMap((flock) => flock.posts);

describe('the quest with pigeons', () => {
  it('leads from the baker through three flocks and their chief back to him', () => {
    let state = visitPlace(newQuest, baker.id);
    expect(puzzleHere(state, baker.id)).toBe('flights');
    expect(flocksNow(state)).toEqual([]);
    state = solvePuzzle(state, 'flights');
    expect(targetPlaces('pigeons', state)).toEqual(flocks.slice(0, 3));
    for (const flock of flocks.slice(0, 3)) {
      expect(flocksNow(state)).toContain(flock);
      state = visitPlace(state, flock.id);
      expect(flocksNow(state)).not.toContain(flock);
    }
    expect(flocksNow(state).map(({ id }) => id)).toEqual(['flock-chief']);
    state = visitPlace(state, 'flock-chief');
    expect(targetPlaces('pigeons', state)).toEqual([baker]);
    state = solvePuzzle(visitPlace(state, baker.id), 'crumbs');
    expect(goalOf('pigeons', state)).toBeUndefined();
    expect(state.done).toEqual(pigeonQuest.map(({ id }) => id));
  });

  it('never offers a talk with a flock', () => {
    const places = questPlaces.map(({ id }) => id);
    for (const { id } of flocks) expect(places).not.toContain(id);
  });

  it('tells how many flocks are left', () => {
    expect(flockTexts.gone(2)).toContain('2');
    expect(flockTexts.gone(0)).toContain('Wszystkie');
  });
});

describe('the flocks', () => {
  const tiles = reachable();

  it('sit where the hero can get, each pigeon on its own tile', () => {
    for (const post of posts) expect(tiles, tileKey(post)).toContain(tileKey(post));
    expect(new Set(posts.map(tileKey)).size).toBe(posts.length);
  });

  it('keep together, close to where the arrow leads', () => {
    for (const flock of flocks) {
      for (const post of flock.posts) expect(exactDistance(post, flock)).toBeLessThan(4);
    }
  });

  it('do not see a hero who talks to the baker or rests by his stall', () => {
    expect(isWalkable(city, baker)).toBe(true);
    expect(tiles).toContain(tileKey(restByStall));
    for (const place of [{ x: baker.x + 1, y: baker.y - 1 }, restByStall]) {
      for (const post of posts) {
        expect(exactDistance(post, place)).toBeGreaterThan(opponentKinds[post.kind].sight);
      }
    }
  });

  it('leave the way to the baker from both sides of his stall', () => {
    expect(city.props).toContainEqual({ kind: 'pretzel-stall', x: baker.x, y: baker.y + 1 });
    expect(tiles).toContain(tileKey({ x: baker.x - 2, y: baker.y + 1 }));
    expect(tiles).toContain(tileKey({ x: baker.x, y: baker.y + 2 }));
  });
});

describe('the puzzles about pigeons', () => {
  it('have an answer that agrees with the notes', () => {
    const together = (...every: number[]) => {
      let minutes = 1;
      while (every.some((pause) => minutes % pause !== 0)) minutes += 1;
      return minutes;
    };
    const { easy, hard } = pigeonPuzzles.flights;
    expect(isRightAnswer(easy, String(together(3, 4, 6)))).toBe(true);
    const time = 11 * 60 + 45 + together(4, 6, 9);
    expect(isRightAnswer(hard, `${String(Math.floor(time / 60))}:${String(time % 60)}`)).toBe(true);
  });

  it('have hints, an explanation, and both right and wrong options', () => {
    for (const puzzle of Object.values(pigeonPuzzles).flatMap((both) => Object.values(both))) {
      expect(puzzle.hints.length).toBeGreaterThanOrEqual(2);
      expect(puzzle.explanation.length).toBeGreaterThan(0);
      if (puzzle.kind === 'number') continue;
      expect(new Set(puzzle.options.map(({ right }) => right)).size).toBe(2);
    }
  });
});
