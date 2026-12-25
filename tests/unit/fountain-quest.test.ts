import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cork,
  flautist,
  fountainPlaces,
  fountainPuzzles,
  fountainQuest,
  fountainScenery,
  valves,
} from '../../src/content/fountain-quest';
import {
  dialogueAt,
  goalOf,
  puzzleHere,
  solvePuzzle,
  targetIds,
  usablePlaces,
  visitPlace,
} from '../../src/content/story';
import { isRightAnswer, LEVELS } from '../../src/core/puzzle';
import { newQuest, type QuestState } from '../../src/core/quest';
import { FACINGS, neighbour } from '../../src/core/movement';
import { mapOf, reachable, tileKey } from './reachable';

const city = mapOf('old-town');
const after = (steps: number): QuestState => ({
  ...newQuest,
  done: fountainQuest.slice(0, steps).map(({ id }) => id),
});
const kinds = (state: QuestState) => fountainScenery(state).map(({ kind }) => kind);

describe('the quest with the fountain', () => {
  it('leads through the valves and the cork back to the flautist', () => {
    let state = visitPlace(newQuest, 'nina');
    for (const { id } of valves) {
      expect(targetIds('fountain', state)).toContain(id);
      state = visitPlace(state, id);
    }
    expect(puzzleHere(state, 'nina')).toBe('pipes');
    state = solvePuzzle(state, 'pipes');
    expect(puzzleHere(state, 'fountain')).toBe('pressure');
    state = visitPlace(solvePuzzle(state, 'pressure'), 'cork');
    expect(targetIds('fountain', state)).toEqual(['nina']);
    state = visitPlace(state, 'nina');
    expect(goalOf('fountain', state)).toBeUndefined();
  });

  it('starts the water when the cork is out, and leaves it running', () => {
    expect([0, 1, 2].map((steps) => kinds(after(steps)))).toEqual(
      new Array(3).fill(['fountain-dry']),
    );
    expect(kinds(after(3))).toEqual(['fountain-running', 'cork']);
    expect(kinds(after(4))).toEqual(['fountain-running']);
    expect(kinds(after(5))).toEqual(['fountain-running']);
  });

  it('lets the hero pick the cork up once', () => {
    const offered = [0, 2, 3, 4, 5].map((steps) => usablePlaces(after(steps)).includes(cork));
    expect(offered).toEqual([false, false, true, false, false]);
  });

  it('has another text at the valves on each level', () => {
    for (const valve of valves) {
      const [easy, hard] = LEVELS.map((level) =>
        dialogueAt(valve, { ...after(1), level }, 'Łucja').lines.join(),
      );
      expect(easy).toBeTruthy();
      expect(easy).not.toBe(hard);
    }
  });
});

describe('the places by the fountain', () => {
  const tiles = reachable();

  it('can be used from a tile the hero can reach', () => {
    for (const place of fountainPlaces) {
      const beside = FACINGS.map((facing) => tileKey(neighbour(place, facing)));
      expect(
        beside.some((tile) => tiles.has(tile)),
        place.id,
      ).toBe(true);
    }
    expect(tiles).toContain(tileKey(flautist));
    expect(tiles).toContain(tileKey(cork));
  });

  it('have the valves and the wheel where the city shows them', () => {
    for (const { id: kind, x, y } of valves) expect(city.props).toContainEqual({ kind, x, y });
    const wheel = fountainPlaces.find(({ id }) => id === 'fountain');
    expect(city.props).toContainEqual({ kind: 'fountain-wheel', x: wheel?.x, y: wheel?.y });
  });

  it('have a picture for everything that changes', () => {
    const frames = JSON.parse(readFileSync('public/city/sprites.json', 'utf8')) as object;
    for (const steps of fountainQuest.keys()) {
      for (const kind of kinds(after(steps))) expect(frames).toHaveProperty(kind);
    }
  });
});

describe('the puzzles about the fountain', () => {
  it('have an answer that agrees with the notes', () => {
    const { easy, hard } = fountainPuzzles.pressure;
    expect(isRightAnswer(easy, String((30 - 6) / 2))).toBe(true);
    let [gauge, turns] = [10, 0];
    for (;;) {
      gauge += 7;
      turns += 1;
      if (gauge >= 57) break;
      gauge -= 3;
    }
    expect(isRightAnswer(hard, String(turns))).toBe(true);
  });

  it('have hints, an explanation and one right place of the cork', () => {
    for (const puzzle of Object.values(fountainPuzzles).flatMap((both) => Object.values(both))) {
      expect(puzzle.hints.length).toBeGreaterThanOrEqual(2);
      expect(puzzle.explanation.length).toBeGreaterThan(0);
      if (puzzle.kind === 'number') continue;
      expect(puzzle.options.filter(({ right }) => right)).toHaveLength(1);
    }
  });
});
