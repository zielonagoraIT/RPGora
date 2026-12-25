import { describe, expect, it } from 'vitest';
import { leverQuest } from '../../src/content/lever-cellar';
import { heroLevel } from '../../src/content/progress';
import { story } from '../../src/content/story';
import {
  cellars,
  chestKey,
  gatesMoved,
  openCellarAt,
  pieceKey,
  usedIn,
  withUsed,
} from '../../src/content/underground';
import { isWalkable, type Position } from '../../src/core/city-map';
import type { Found } from '../../src/core/finds';
import { defaultLook } from '../../src/core/hero';
import { FACINGS, neighbour } from '../../src/core/movement';
import { REACH } from '../../src/core/places';
import { findTile, readRoom, type Room } from '../../src/core/room';
import {
  drawCellar,
  fixturesOf,
  LEVERS,
  openGates,
  useFixture,
  type CellarPlan,
} from '../../src/core/underground';
import { tileKey } from './reachable';

const levels = ['easy', 'hard'] as const;
type Level = (typeof levels)[number];

function areaAround(room: Room, from: Position): readonly Position[] {
  const seen = new Set([tileKey(from)]);
  const queue = [from];
  for (const at of queue) {
    for (const facing of FACINGS) {
      const next = neighbour(at, facing);
      if (seen.has(tileKey(next)) || !isWalkable(room, next)) continue;
      seen.add(tileKey(next));
      queue.push(next);
    }
  }
  return queue;
}

/** With the secret room in it. */
const wholeRoom = (plan: CellarPlan): Room => readRoom(drawCellar(plan, 'easy', ['S']));

interface Stage {
  readonly area: readonly Position[];
  readonly used: Found;
  readonly pulls: number;
  readonly next: Set<string>;
}

/** Everything a player can bring about: what is used, and the area the hero can walk in then. */
function explore(
  plan: CellarPlan,
  level: Level,
  starts: readonly Found[],
): ReadonlyMap<string, Stage> {
  const stages = new Map<string, Stage>();
  // The stage of every tile, for each list of used signs met so far.
  const known = new Map<string, Map<string, string>>();
  const add = (from: Position, used: Found, pulls: number): string => {
    const key = [...used].sort().join('');
    const ids = known.get(key) ?? new Map<string, string>();
    known.set(key, ids);
    const seen = ids.get(tileKey(from));
    if (seen) return seen;
    const room = readRoom(drawCellar(plan, level, used));
    if (!isWalkable(room, from)) throw new Error(`A gate closes on the hero after ${key}`);
    const area = areaAround(room, from);
    const id = `${key} ${tileKey(from)}`;
    for (const at of area) ids.set(tileKey(at), id);
    stages.set(id, { area, used, pulls, next: new Set() });
    return id;
  };
  const entrance = neighbour(findTile(wholeRoom(plan), 'stairs'), 'up');
  for (const used of starts) add(entrance, used, 0);
  for (const { area, used, pulls, next } of stages.values()) {
    for (const { id, x, y } of fixturesOf(plan, used)) {
      const after = useFixture(used, id);
      for (const at of area) {
        if (Math.max(Math.abs(at.x - x), Math.abs(at.y - y)) > REACH) continue;
        next.add(add(at, after, pulls + 1));
      }
    }
  }
  return stages;
}

/** The stages from which the player can still get everything and walk out. */
function hopeful(plan: CellarPlan, stages: ReadonlyMap<string, Stage>): ReadonlySet<string> {
  const stairs = tileKey(findTile(wholeRoom(plan), 'stairs'));
  const good = new Set<string>();
  for (let before = -1; before < good.size;) {
    before = good.size;
    for (const [id, { area, used, next }] of stages) {
      const isEnd = ['m', 'c'].every((sign) => used.includes(sign));
      const isOut = isEnd && area.some((at) => tileKey(at) === stairs);
      if (isOut || [...next].some((one) => good.has(one))) good.add(id);
    }
  }
  return good;
}

const subsets = (ids: Found): Found[] =>
  ids.reduce<Found[]>((all, id) => all.flatMap((some) => [some, [...some, id]]), [[]]);

describe.each(cellars)('the cellar $id', ({ plan, piece, note, opensAfter }) => {
  // The level can change between visits, so every position of the levers can be the first one.
  it.each(levels)('gives up everything and lets the hero out on the %s level', (level) => {
    const levers = LEVERS.filter((id) => plan.rows.some((row) => row.includes(id)));
    const stages = explore(plan, level, subsets(levers));
    expect([...hopeful(plan, stages)].sort()).toEqual([...stages.keys()].sort());
  });

  it('has opponents and food on free tiles, and no opponents by the stairs', () => {
    const room = wholeRoom(plan);
    const stairs = findTile(room, 'stairs');
    for (const post of [...plan.opponents, ...plan.food]) {
      expect(isWalkable(room, post), tileKey(post)).toBe(true);
    }
    for (const { x, y } of plan.opponents) {
      expect(Math.hypot(x - stairs.x, y - stairs.y)).toBeGreaterThan(5);
    }
  });

  it('belongs to a quest and has a note for both levels', () => {
    const ids = story.flatMap(({ puzzle }) => (puzzle ? [puzzle.id] : []));
    expect(ids).toContain(piece);
    expect(story.map(({ id }) => id)).toContain(opensAfter);
    for (const level of levels) expect(note[level].length).toBeGreaterThan(0);
  });
});

describe('the cellar with levers', () => {
  const [cellar] = cellars;
  if (!cellar) throw new Error('There is no cellar');
  const { plan } = cellar;
  const pullsToPlan = (level: Level): number =>
    Math.min(
      ...[...explore(plan, level, [[]]).values()]
        .filter(({ used }) => used.includes('m') && !used.includes('S'))
        .map(({ pulls }) => pulls),
    );

  it('needs more thinking on the hard level', () => {
    // Taking the piece counts as one more use.
    expect([pullsToPlan('easy'), pullsToPlan('hard')]).toEqual([4, 6]);
  });

  it('moves a gate back when its lever is pulled again', () => {
    const { easy } = plan.mechanism;
    const once = useFixture([], '1');
    expect(openGates(easy, [])).toEqual(['Z']);
    expect(openGates(easy, once)).toEqual(['W', 'Z']);
    expect(openGates(easy, useFixture(once, '1'))).toEqual(['Z']);
  });

  it('shows no room behind a wall that still stands', () => {
    const before = drawCellar(plan, 'easy', []);
    expect(before[2]?.slice(0, 6)).toBe('######');
    expect(before[4]?.[3]).toBe('S');
    expect(readRoom(before).tiles[4]?.[3]).toBe('cracked-wall');
    expect(readRoom(before).tiles[3]?.[3]).toBe('wall-top');
    const after = drawCellar(plan, 'easy', ['S', 'c']);
    expect(after[2]?.slice(0, 6)).toBe('#.o..#');
    expect(after[4]?.[3]).toBe('.');
  });

  it('shows levers and gates as they are', () => {
    const rows = drawCellar(plan, 'easy', ['1']);
    expect(rows[10]).toBe('#......w.......X......#');
    expect(rows[11]).toBe('#.b....#..L..n.#....b.#');
  });

  it('keeps the note, and what has been taken stays taken', () => {
    expect(useFixture(['1'], 'n')).toEqual(['1']);
    expect(useFixture(['m'], 'm')).toEqual(['m']);
    expect(fixturesOf(plan, ['m', 'S', 'c']).map(({ id }) => id)).toEqual(['2', '3', '1', 'n']);
  });

  it('opens after the talk with Pani Bogna and stays open after the quest', () => {
    const all = leverQuest.map(({ id }) => id);
    expect(openCellarAt(cellar.hatch, { done: [], visited: [] })).toBeUndefined();
    expect(openCellarAt(cellar.hatch, { done: all.slice(0, 1), visited: [] })).toBe(cellar);
    expect(openCellarAt(cellar.hatch, { done: all, visited: [] })).toBe(cellar);
    expect(openCellarAt('bogna', { done: all, visited: [] })).toBeUndefined();
  });
});

describe('what the save keeps about cellars', () => {
  it('is a list in which every cellar has its own part', () => {
    const saved = withUsed('levers', ['other:1', 'levers:2'], ['1', 'S']);
    expect(saved).toEqual(['other:1', 'levers:1', 'levers:S']);
    expect(usedIn('levers', saved)).toEqual(['1', 'S']);
  });

  it('gives points for a chest behind a cracked wall once', () => {
    const save = { hero: { name: 'Łucja', look: defaultLook } };
    const underground = [chestKey('levers'), pieceKey('levers'), 'levers:1'];
    expect(heroLevel({ ...save, underground }).points).toBe(15);
  });
});

it('tells which gates have moved', () => {
  expect(gatesMoved(['X'], ['W', 'Y'])).toBe(
    'Zgrzyt: czerwona krata się otwiera, niebieska krata się otwiera, zielona krata się zamyka.',
  );
});
