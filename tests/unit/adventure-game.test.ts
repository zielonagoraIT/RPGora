import { describe, expect, it } from 'vitest';
import {
  adventureDialogue,
  adventurePlaces,
  adventureResidents,
  adventureTexts,
  puzzleOf,
} from '../../src/content/adventure';
import { districts } from '../../src/content/districts';
import { parseAdventure, serialiseAdventure, type Adventure } from '../../src/core/adventure';
import {
  finishStep,
  parseAdventureGame,
  serialiseAdventureGame,
  stepNow,
  type AdventureGame,
} from '../../src/core/adventure-game';
import { isWalkable, withObstacles } from '../../src/core/city-map';
import { isInside } from '../../src/core/districts';
import { defaultLook } from '../../src/core/hero';
import { FACINGS, neighbour, stepAround, type PlayerPlace } from '../../src/core/movement';
import { createAdventureStore } from '../../src/storage/adventure-store';
import { exampleAdventure, texts } from '../example-adventure';
import { mapOf, reachable, reachableIn, tileKey } from './reachable';

const parsed = parseAdventure(JSON.stringify(exampleAdventure()), adventurePlaces);
if (!parsed.ok) throw new Error('The example was refused');
const { adventure } = parsed;
const game: AdventureGame = {
  adventure,
  role: 'a',
  done: 0,
  player: { hero: { name: 'Łucja', look: defaultLook } },
};

/** Somebody at every landmark at once. */
const crowd: Adventure = {
  ...adventure,
  people: adventurePlaces.map((place) => ({ id: place, name: place, place })),
};

describe('playing an adventure', () => {
  it('goes through the steps in order and stops at the end', () => {
    expect(stepNow(game)?.id).toBe('worki');
    const second = finishStep(game);
    expect(stepNow(second)?.id).toBe('ciasto');
    const over = finishStep(second);
    expect(stepNow(over)).toBeUndefined();
    expect(finishStep(over).done).toBe(2);
  });

  it('shows each of two players only their own clues, and all of them to one', () => {
    const [step] = adventure.steps;
    if (!step) throw new Error('The example has no steps');
    const { compare } = adventureTexts;
    expect(puzzleOf(step, 'a').notes).toEqual([...texts.cluesA, compare]);
    expect(puzzleOf(step, 'b').notes).toEqual([...texts.cluesB, compare]);
    expect(puzzleOf(step, 'solo').notes).toEqual([...texts.cluesA, ...texts.cluesB]);
  });

  it('lets only the wanted person begin a puzzle', () => {
    const [hela, olek] = adventureResidents(adventure);
    if (!hela || !olek) throw new Error('Somebody is missing');
    expect(hela.shortName).toBe('Hela');
    expect(adventureDialogue(game, hela).lines).toEqual(['Pomożesz mi liczyć?']);
    expect(adventureDialogue(game, olek).lines.join()).toContain('Policz jabłka z Helą.');
    expect(adventureDialogue({ ...game, done: 2 }, olek).lines).toEqual([adventureTexts.thanks]);
  });
});

describe('people at the landmarks', () => {
  const people = adventureResidents(crowd);

  it('can all be reached on foot', () => {
    const tiles = reachable();
    expect(people).toHaveLength(adventurePlaces.length);
    for (const person of people) expect(tiles).toContain(tileKey(person));
  });

  it('close no way through the city', () => {
    for (const { id } of districts) {
      const map = mapOf(id);
      const free = reachableIn(map);
      const taken = people.filter((person) => free.delete(tileKey(person)));
      expect(reachableIn(withObstacles(map, taken))).toEqual(free);
    }
  });

  it.each(people.flatMap((person) => FACINGS.map((facing) => ({ person, facing, id: person.id }))))(
    '$id does not stop a hero going $facing',
    ({ person, facing }) => {
      const district = districts.find((one) => isInside(one, person));
      if (!district) throw new Error('Nobody can stand there');
      const map = withObstacles(mapOf(district.id), [person]);
      const back = { down: 'up', up: 'down', left: 'right', right: 'left' } as const;
      const [start, past] = [neighbour(person, back[facing]), neighbour(person, facing)];
      if (!isWalkable(map, start) || !isWalkable(map, past)) return;
      let place: PlayerPlace = { ...start, facing };
      for (let count = 0; count < 3; count += 1) place = stepAround(map, place, [facing]);
      const axis = facing === 'left' || facing === 'right' ? 'x' : 'y';
      expect(place[axis]).toBe(past[axis]);
    },
  );
});

describe('keeping an adventure', () => {
  const started: AdventureGame = { ...game, done: 1, place: { x: -3, y: 8 } };
  const altered = (changes: Record<string, unknown>): string =>
    JSON.stringify({
      ...(JSON.parse(serialiseAdventureGame(started)) as object),
      ...changes,
    });

  it('returns the same adventure from its text', () => {
    expect(parseAdventure(serialiseAdventure(adventure), adventurePlaces)).toEqual(parsed);
  });

  it('returns the same game', () => {
    expect(parseAdventureGame(serialiseAdventureGame(started), adventurePlaces)).toEqual(started);
  });

  it.each([
    ['broken JSON', '{'],
    ['null', 'null'],
    ['no adventure', altered({ adventure: undefined })],
    ['an adventure changed by hand', altered({ adventure: '{"format":"rpgora-adventure"}' })],
    ['a damaged hero', altered({ player: '{}' })],
    ['an unknown role', altered({ role: 'c' })],
    ['too many steps done', altered({ done: 3 })],
    ['half a step done', altered({ done: 0.5 })],
  ])('forgets a game with %s', (_, text) => {
    expect(parseAdventureGame(text, adventurePlaces)).toBeUndefined();
  });

  it('begins at the usual place when the saved one is damaged', () => {
    const { place, ...rest } = started;
    expect(place).toBeDefined();
    for (const damaged of ['here', null, { x: 1 }]) {
      expect(parseAdventureGame(altered({ place: damaged }), adventurePlaces)).toEqual(rest);
    }
  });

  it('never touches the ordinary save', () => {
    const kept = new Map([['rpgora.save', 'mine']]);
    const storage = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, text: string) => kept.set(key, text),
    } as unknown as Storage;
    const store = createAdventureStore(() => storage, adventurePlaces);
    expect(store.load()).toBeUndefined();
    expect(store.store(started)).toBe(true);
    expect(store.load()).toEqual(started);
    expect(kept.get('rpgora.save')).toBe('mine');
  });

  it('goes on without a browser that keeps anything', () => {
    const store = createAdventureStore(() => {
      throw new Error('Blocked');
    }, adventurePlaces);
    expect(store.load()).toBeUndefined();
    expect(store.store(started)).toBe(false);
  });
});
