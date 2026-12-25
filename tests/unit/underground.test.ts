import { describe, expect, it } from 'vitest';
import { cooper, keptPassword } from '../../src/content/barrel-cellar';
import {
  corridor,
  keyHatch,
  keyQuest,
  locksmith,
  phonePassword,
  safePassword,
  strongPassword,
} from '../../src/content/key-cellar';
import { chronicler, leakedPassword } from '../../src/content/treasury';
import { guide, leverHatch, leverQuest } from '../../src/content/lever-cellar';
import { heroLevel } from '../../src/content/progress';
import { story } from '../../src/content/story';
import {
  cellars,
  cellarsWithSigns,
  chestKey,
  gatesMoved,
  hasLantern,
  openCellarAt,
  pieceKey,
  usedIn,
  wayOn,
  withUsed,
} from '../../src/content/underground';
import { isWalkable, type Position } from '../../src/core/city-map';
import type { Found } from '../../src/core/finds';
import { defaultLook } from '../../src/core/hero';
import { FACINGS, neighbour } from '../../src/core/movement';
import { distance, REACH } from '../../src/core/places';
import { findTile, readRoom, type Room } from '../../src/core/room';
import {
  arrivalAt,
  barrelsNow,
  drawCellar,
  fixturesOf,
  haveBarrelsMoved,
  LEVERS,
  openGates,
  PASSAGES,
  pushBarrel,
  resetBarrels,
  solvedMark,
  STAIRS,
  useFixture,
  type CellarPlan,
} from '../../src/core/underground';
import { solveBarrels } from './barrels';
import { mapOf, reachable, tileKey } from './reachable';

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
  const entrance = arrivalAt(plan, STAIRS);
  for (const used of starts) add(entrance, used, 0);
  for (const { area, used, pulls, next } of stages.values()) {
    // Any solved room is one step here. Below, a test shows that every room can be solved.
    for (const { start, gate } of plan.mechanism[level].barrels ?? []) {
      if (used.includes(solvedMark(gate))) continue;
      const beside = area.find((at) => start.some((barrel) => distance(at, barrel) === 1));
      if (beside) next.add(add(beside, [...used, solvedMark(gate)], pulls + 1));
    }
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
  const wanted = ['m', 'c'].filter((sign) => plan.rows.some((row) => row.includes(sign)));
  const good = new Set<string>();
  for (let before = -1; before < good.size;) {
    before = good.size;
    for (const [id, { area, used, next }] of stages) {
      const isEnd = wanted.every((sign) => used.includes(sign));
      const isOut = isEnd && area.some((at) => tileKey(at) === stairs);
      if (isOut || [...next].some((one) => good.has(one))) good.add(id);
    }
  }
  return good;
}

const subsets = (ids: Found): Found[] =>
  ids.reduce<Found[]>((all, id) => all.flatMap((some) => [some, [...some, id]]), [[]]);

describe.each(cellars)('the cellar $id', ({ plan, piece, note, opensAfter }) => {
  it('lets the hero in by every door', () => {
    for (const sign of [STAIRS, ...PASSAGES] as const) {
      if (!plan.rows.some((row) => row.includes(sign))) continue;
      expect(isWalkable(wholeRoom(plan), arrivalAt(plan, sign)), sign).toBe(true);
    }
  });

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

  it('opens with a quest step and has a note for both levels', () => {
    const ids = story.flatMap(({ puzzle }) => (puzzle ? [puzzle.id] : []));
    if (piece) expect(ids).toContain(piece);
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
    expect(fixturesOf(plan, ['m', 'S', 'c']).map(({ id }) => id)).toEqual([
      '2',
      '3',
      'P',
      '1',
      'n',
    ]);
  });

  it('opens after the talk with Pani Bogna and stays open after the quest', () => {
    const all = leverQuest.map(({ id }) => id);
    expect(openCellarAt(cellar.hatch.id, { done: [], visited: [] })).toBeUndefined();
    expect(openCellarAt(cellar.hatch.id, { done: all.slice(0, 1), visited: [] })).toBe(cellar);
    expect(openCellarAt(cellar.hatch.id, { done: all, visited: [] })).toBe(cellar);
    expect(openCellarAt('bogna', { done: all, visited: [] })).toBeUndefined();
  });
});

describe('the cellar with keys', () => {
  const cellar = cellars.find(({ id }) => id === 'keys');
  if (!cellar) throw new Error('There is no cellar with keys');
  const { plan } = cellar;

  it('opens a door only with the key of its colour, and never uses the key up', () => {
    expect(useFixture([], 'R')).toEqual([]);
    expect(useFixture(['g'], 'R')).toEqual(['g']);
    const open = useFixture(['r'], 'R');
    expect(open).toEqual(['r', 'R']);
    expect(drawCellar(plan, 'easy', open)[10]?.[7]).toBe('/');
    expect(drawCellar(plan, 'easy', open)[11]?.[11]).toBe('.');
  });

  it('opens its hatch after the talk with Pan Leon', () => {
    const [first] = keyQuest;
    expect(openCellarAt(cellar.hatch.id, { done: [], visited: [] })).toBeUndefined();
    expect(openCellarAt(cellar.hatch.id, { done: [first?.id ?? ''], visited: [] })).toBe(cellar);
  });
});

describe('the dark cellar', () => {
  const cellar = cellars.find(({ dark }) => dark);
  if (!cellar) throw new Error('There is no dark cellar');
  const { plan } = cellar;

  it('opens the gate to the plan when the third lamp is lit, in any order', () => {
    for (const level of levels) {
      const mechanism = plan.mechanism[level];
      expect(openGates(mechanism, ['7', '5'])).toEqual([]);
      expect(openGates(mechanism, ['7', '5', '6'])).toEqual(['Y']);
    }
    const lit = useFixture(useFixture([], '5'), '5');
    expect(lit).toEqual(['5']);
    expect(readRoom(drawCellar(plan, 'easy', lit)).tiles[2]?.[3]).toBe('lit-lamp');
    expect(readRoom(drawCellar(plan, 'easy', lit)).tiles[2]?.[21]).toBe('lamp');
  });

  it('offers nothing from behind a wall that still stands', () => {
    const ids = (used: string[]) => fixturesOf(plan, used).map(({ id }) => id);
    expect(ids([])).not.toContain('c');
    expect(ids(['S'])).toContain('c');
  });

  it('begins with the lantern in hand', () => {
    expect(hasLantern({ done: [], visited: [] })).toBe(false);
    expect(hasLantern({ done: [cellar.opensAfter], visited: [] })).toBe(true);
  });
});

describe.each([
  { id: 'barrels', easy: [4, 6], hard: [7, 14] },
  { id: 'treasury', easy: [4], hard: [9] },
] as const)('the rooms with barrels in the cellar $id', ({ id, easy, hard }) => {
  const plan = cellars.find((cellar) => cellar.id === id)?.plan;
  if (!plan) throw new Error('There is no such cellar');

  /** Each room as a puzzle of its own, with every gate closed. */
  const puzzlesOn = (level: Level) =>
    (plan.mechanism[level].barrels ?? []).map((room) => {
      const [beside] = room.start.map((barrel) => neighbour(barrel, 'left'));
      if (!beside) throw new Error('A room has no barrels');
      const area = areaAround(readRoom(drawCellar(plan, level, [])), beside);
      return { ...room, beside, tiles: [...area, ...room.start] };
    });

  it.each([
    ['easy', easy],
    ['hard', hard],
  ] as const)('can be solved on the %s level, in this many pushes', (level, expected) => {
    let used: Found = [];
    const lengths = puzzlesOn(level).map(({ start, plates, gate, beside, tiles }) => {
      const pushes = solveBarrels(new Set(tiles.map(tileKey)), beside, start, plates);
      if (!pushes) throw new Error(`Nobody can open gate ${gate}`);
      for (const { barrel, facing } of pushes) {
        const after = pushBarrel(plan, level, used, barrel, facing);
        if (!after) throw new Error(`The barrel at ${tileKey(barrel)} does not move`);
        used = after;
      }
      expect(used).toContain(solvedMark(gate));
      return pushes.length;
    });
    expect(lengths).toEqual(expected);
  });

  it('have no corner cut off when the barrels are in place', () => {
    for (const level of levels) {
      for (const { gate, plates, tiles } of puzzlesOn(level)) {
        const taken = plates.map(tileKey);
        const free = tiles.map(tileKey).filter((tile) => !taken.includes(tile));
        const [from] = tiles.filter((tile) => !taken.includes(tileKey(tile)));
        if (!from) throw new Error('The room is full');
        const room = readRoom(drawCellar(plan, level, [solvedMark(gate)]));
        expect(areaAround(room, from).map(tileKey)).toEqual(expect.arrayContaining(free));
      }
    }
  });
});

describe('the cellar with barrels', () => {
  const cellar = cellars.find(({ id }) => id === 'barrels');
  if (!cellar) throw new Error('There is no cellar with barrels');
  const { plan } = cellar;
  const roomsOn = (level: Level) => plan.mechanism[level].barrels ?? [];

  it('keeps the barrels where they were pushed until the player starts again', () => {
    const [start] = barrelsNow(plan, 'easy', []);
    if (!start) throw new Error('There are no barrels');
    const pushed = pushBarrel(plan, 'easy', ['m'], start, 'right') ?? [];
    expect(barrelsNow(plan, 'easy', pushed)).toContainEqual(neighbour(start, 'right'));
    expect(barrelsNow(plan, 'hard', pushed)).toEqual(barrelsNow(plan, 'hard', []));
    expect([haveBarrelsMoved(pushed), haveBarrelsMoved(['m'])]).toEqual([true, false]);
    expect(resetBarrels(pushed)).toEqual(['m']);
  });

  it('moves no barrel into a wall, and none that is in its place for good', () => {
    const [room] = roomsOn('easy');
    const [start, plate] = [room?.start[0], room?.plates[0]];
    if (!room || !start || !plate) throw new Error('There are no barrels');
    let used: Found | undefined = [];
    let at = start;
    for (let pushes = 0; used && pushes < 20; pushes += 1) {
      used = pushBarrel(plan, 'easy', used, at, 'down');
      if (used) at = neighbour(at, 'down');
    }
    expect(at.y).toBe(8);
    expect(pushBarrel(plan, 'easy', [solvedMark(room.gate)], plate, 'right')).toBeUndefined();
    expect(pushBarrel(plan, 'easy', [], { x: 1, y: 1 }, 'right')).toBeUndefined();
  });

  it('puts the barrels back when the save does not fit them', () => {
    expect(barrelsNow(plan, 'easy', ['@easyW:1,2', '@easyW:3,4', '@easyX:a,b'])).toEqual(
      barrelsNow(plan, 'easy', []),
    );
  });
});

describe('glowing signs', () => {
  it('are in every cellar, each with a letter of its own, seen only with the lantern', () => {
    for (const { plan } of cellarsWithSigns) {
      const glows = (lantern: boolean) =>
        fixturesOf(plan, ['S'], lantern).filter(({ id }) => id === 't').length;
      expect([glows(false), glows(true)]).toEqual([0, 1]);
      const shown = (lantern: boolean, used: string[] = []) =>
        readRoom(drawCellar(plan, 'easy', used, lantern)).tiles.flat();
      expect(shown(false)).not.toContain('glowing-sign');
      expect(shown(true)).toContain('glowing-sign');
      expect(shown(true, ['t'])).toContain('read-sign');
    }
    const letters = cellarsWithSigns.map(({ letter }) => letter);
    expect(new Set(letters).size).toBe(letters.length);
  });

  it('can be read from where the hero can stand', () => {
    for (const { plan } of cellarsWithSigns) {
      const sign = fixturesOf(plan, [], true).find(({ id }) => id === 't');
      const below = sign && neighbour(sign, 'down');
      expect(below && isWalkable(wholeRoom(plan), below)).toBe(true);
    }
  });
});

describe('the passages', () => {
  it('lead back to where they came from, and ask for the same password there', () => {
    for (const { id, plan } of cellars) {
      for (const sign of PASSAGES) {
        if (!plan.rows.some((row) => row.includes(sign))) continue;
        const way = wayOn(id, sign);
        const back = wayOn(way.to.id, way.sign);
        expect([back.to.id, back.sign, back.puzzle]).toEqual([id, sign, way.puzzle]);
        expect(way.to.plan.rows.some((row) => row.includes(way.sign))).toBe(true);
      }
    }
    expect(() => wayOn('levers', 'A')).toThrow('nowhere');
  });

  it('are shorter than the streets', () => {
    const [levers, keys] = [leverHatch, keyHatch];
    const steps = corridor.rows[0]?.length ?? 0;
    expect(2 * steps).toBeLessThan(distance(levers, keys));
  });

  it('have passwords with a reason for every answer', () => {
    for (const { easy, hard } of [
      strongPassword,
      safePassword,
      phonePassword,
      keptPassword,
      leakedPassword,
    ]) {
      expect(easy.question).not.toBe(hard.question);
      for (const puzzle of [easy, hard]) {
        if (puzzle.kind === 'number') throw new Error('A password is chosen');
        const right = puzzle.options.filter((option) => option.right).length;
        expect(right).toBeGreaterThan(0);
        expect(puzzle.kind === 'many' || right === 1).toBe(true);
        expect(puzzle.hints.length).toBeGreaterThan(1);
        expect(puzzle.explanation.length).toBeGreaterThan(0);
      }
    }
  });
});

it('puts every hatch on the map, with a free tile below it for coming out', () => {
  const tiles = reachable();
  const { props } = mapOf('old-town');
  for (const { hatch } of cellars) {
    expect(props).toContainEqual({ kind: 'cellar-hatch', x: hatch.x, y: hatch.y });
    expect(tiles).toContain(tileKey({ x: hatch.x, y: hatch.y + 1 }));
  }
  expect(tiles).toContain(tileKey(guide));
  expect(tiles).toContain(tileKey(locksmith));
  expect(tiles).toContain(tileKey(cooper));
  expect(tiles).toContain(tileKey(chronicler));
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
    expect(heroLevel({ ...save, underground: ['levers:t', 'levers:t'] }).points).toBe(5);
  });
});

it('tells which gates have moved', () => {
  expect(gatesMoved(['X'], ['W', 'Y'])).toBe(
    'Zgrzyt: czerwona krata się otwiera, niebieska krata się otwiera, zielona krata się zamyka.',
  );
});
