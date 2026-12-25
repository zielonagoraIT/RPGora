import { describe, expect, it } from 'vitest';
import { cellarPlan, ratKingPuzzles } from '../../src/content/cellar';
import { cellarDoor, cellarQuest, grapesPuzzle, winemaker } from '../../src/content/cellar-quest';
import { chessResidents } from '../../src/content/chess';
import { clockQuest } from '../../src/content/clock-quest';
import { cityOpponents } from '../../src/content/combat';
import {
  dialogueAt,
  goalOf,
  questPlaces,
  quests,
  story,
  targetPlaces,
} from '../../src/content/story';
import { isWalkable } from '../../src/core/city-map';
import { masksOf } from '../../src/core/combat';
import { distance } from '../../src/core/places';
import { isRightAnswer, LEVELS } from '../../src/core/puzzle';
import type { QuestState } from '../../src/core/quest';
import { mapOf, reachable, tileKey } from './reachable';

const city = mapOf('old-town');

const after = (count: number): QuestState => ({
  level: 'easy',
  done: story.slice(0, count).map(({ id }) => id),
  visited: [],
});

describe('the story', () => {
  it('leads to the winemaker from the beginning and after the first quest', () => {
    for (const state of [after(0), after(clockQuest.length)]) {
      expect(targetPlaces('cellar', state)).toEqual([winemaker]);
      expect(goalOf('cellar', state)).toContain('Wit');
    }
  });

  it('has a goal at every stage and different step ids', () => {
    const goals = quests.flatMap(({ id, steps }) =>
      [...steps.keys()].map((count) =>
        goalOf(id, { done: steps.slice(0, count).map((step) => step.id), visited: [] }),
      ),
    );
    expect(new Set(goals).size).toBe(story.length);
    for (const { id } of quests) expect(goalOf(id, after(story.length))).toBeUndefined();
    expect(new Set(story.map(({ id }) => id)).size).toBe(story.length);
  });

  it('has something to say at every place and stage', () => {
    for (const place of questPlaces) {
      for (const count of [...story.keys(), story.length]) {
        const { lines } = dialogueAt(place, after(count), 'Łucja');
        expect(lines.length, place.id).toBeGreaterThan(0);
      }
    }
  });

  it('does not open the cellar before a talk with the winemaker', () => {
    const say = (done: string[]) =>
      dialogueAt(cellarDoor, { done, visited: [] }, 'Łucja').lines.join();
    expect(say([])).toContain('zamknięta');
    expect(say(clockQuest.map(({ id }) => id))).toContain('zamknięta');
    expect(say(['cellar-meet'])).toContain('Uuuu');
  });

  it('knows a hero who has repaired the clock', () => {
    const say = (count: number) => dialogueAt(winemaker, after(count), 'Łucja').lines.join();
    expect(say(0)).toContain('Dzień dobry, Łucja');
    expect(say(clockQuest.length)).toContain('cały rynek');
  });
});

describe('the places of the cellar quest', () => {
  const tiles = reachable();

  it('are close to each other and to the market square', () => {
    expect(distance(winemaker, cellarDoor)).toBeLessThan(5);
    expect(distance(city.start, winemaker)).toBeLessThan(25);
  });

  it('have the hatch where the city shows it', () => {
    const { x, y } = cellarDoor;
    expect(city.props).toContainEqual({ kind: 'cellar-hatch', x, y });
  });

  it('can be used from a tile the hero can reach', () => {
    expect(isWalkable(city, winemaker)).toBe(true);
    for (const { x, y } of [winemaker, cellarDoor]) {
      expect(tiles).toContain(tileKey({ x, y: y + 1 }));
    }
  });

  it('are out of sight of opponents and away from the chess tables', () => {
    for (const place of [winemaker, cellarDoor]) {
      for (const opponent of cityOpponents) {
        expect(distance(place, opponent)).toBeGreaterThanOrEqual(14);
      }
      for (const player of chessResidents) expect(distance(place, player)).toBeGreaterThan(4);
    }
  });

  it('are the only ones the quest sends to', () => {
    const used = cellarQuest.flatMap(({ visits, puzzle }) => [...visits, puzzle?.at ?? 'wit']);
    expect([...new Set(used)].sort()).toEqual([cellarDoor.id, winemaker.id].sort());
  });
});

describe('the puzzles of the cellar quest', () => {
  it('have an answer that agrees with the notes', () => {
    expect(isRightAnswer(grapesPuzzle.easy, String((30 - 18) / 3))).toBe(true);
    expect(isRightAnswer(grapesPuzzle.hard, String((5 * 24 - (2 * 24 + 3) - 9) / 4))).toBe(true);
  });

  it('have exactly one barrel for which a single sign tells the truth', () => {
    const signs = [(at: number) => at === 0, (at: number) => at !== 1, (at: number) => at !== 0];
    const possible = [0, 1, 2].filter((at) => signs.filter((sign) => sign(at)).length === 1);
    const hard = ratKingPuzzles[0]?.hard;
    if (hard?.kind !== 'one') throw new Error('The first royal puzzle offers options');
    expect(possible).toEqual([hard.options.findIndex(({ right }) => right)]);
  });

  it('come one for each royal thing', () => {
    expect(ratKingPuzzles).toHaveLength(masksOf(cellarPlan.boss.kind));
  });

  it.each(LEVELS)('have hints, an explanation and right options on the %s level', (level) => {
    for (const versions of [grapesPuzzle, ...ratKingPuzzles]) {
      const puzzle = versions[level];
      expect(puzzle.hints.length, puzzle.title).toBeGreaterThanOrEqual(2);
      expect(puzzle.explanation.length, puzzle.title).toBeGreaterThan(0);
      if (puzzle.kind === 'number') continue;
      const right = puzzle.options.filter((option) => option.right).length;
      if (puzzle.kind === 'one') expect(right, puzzle.title).toBe(1);
      expect(right, puzzle.title).toBeGreaterThan(0);
      expect(right, puzzle.title).toBeLessThan(puzzle.options.length);
    }
  });
});
