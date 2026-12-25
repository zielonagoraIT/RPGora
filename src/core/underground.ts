import type { Position } from './city-map';
import type { OpponentPost } from './combat';
import { addFound, type Found } from './finds';
import type { FoodPost } from './food';
import { FACINGS, neighbour, type Facing, type PlayerPlace } from './movement';
import type { Level } from './puzzle';

/*
 * Cellars to explore: levers that move gates, cracked walls and things to take. A cellar is drawn
 * as text like any other room, see `src/core/room.ts`. What the hero has moved, opened or taken is
 * kept as a list of signs from that drawing, and the room as it is now follows from the list.
 */

/** Signs of gates. A small letter in a finished drawing means that the gate is open. */
export const GATES = ['V', 'W', 'X', 'Y', 'Z'] as const;
export type Gate = (typeof GATES)[number];
export const LEVERS = ['1', '2', '3', '4'] as const;
export type Lever = (typeof LEVERS)[number];

/** Each key opens the doors of its colour and is never used up. */
export const KEYS = { R: 'r', G: 'g', U: 'u' } as const;
export type KeyDoor = keyof typeof KEYS;
/** Doors with a password, each to another cellar. */
export const PASSAGES = ['P', 'A', 'B', 'C', 'H', 'K'] as const;
export type Passage = (typeof PASSAGES)[number];

/** Lamps in the dark. Once lit they never go out. */
export const LAMPS = ['5', '6', '7'] as const;
/** A sign in glowing paint on a wall, seen only by the light of the lantern. */
export const GLOW = 't';

/** They ask a question, and let the hero pass after the right answer: a door and a ghost. */
export const ASKING = ['M', 'd'] as const;
export type AskingSign = (typeof ASKING)[number];
/** Walls that whisper something, as often as the hero likes. */
export const WHISPERS = ['8', '9', '0'] as const;
export type Whisper = (typeof WHISPERS)[number];

export const STAIRS = 'E';
const CRACK = 'S';
const PLAN = 'm';
const CHEST = 'c';
const NOTE = 'n';
/** Used once. A lever can be pulled again, and a note read again. */
const ONCE = [
  CRACK,
  PLAN,
  CHEST,
  'r',
  'g',
  'u',
  'R',
  'G',
  'U',
  ...PASSAGES,
  GLOW,
  ...LAMPS,
  ...ASKING,
] as const;
export type FixtureSign = Lever | (typeof ONCE)[number] | typeof NOTE | Whisper;

const PULLED = 'L';
const NOT_PULLED = 'l';
const NOT_LIT = 'f';
const LOOSE = 'O';
const PLACED = 'Q';
const PLATE = '_';
const WALL = '#';
const FLOOR = '.';
/** How a thing used once looks afterwards. The others are gone. */
const AFTER_USE: Readonly<Record<string, string>> = {
  [CHEST]: 'o',
  ...{ R: '/', G: '/', U: '/' },
  ...{ P: '>', A: '>', B: '>', C: '>', H: '>', K: '>', M: '/' },
  ...{ [GLOW]: 'T', 5: 'F', 6: 'F', 7: 'F' },
};

/** One room with barrels. When every plate has a barrel, the gate opens for good. */
export interface BarrelRoom {
  readonly start: readonly Position[];
  readonly plates: readonly Position[];
  readonly gate: Gate;
}

export interface Mechanism {
  /** Gates open when nobody has touched a lever yet. */
  readonly open: readonly Gate[];
  /** The gates each lever moves: an open one closes, and a closed one opens. */
  readonly levers: Readonly<Partial<Record<Lever, readonly Gate[]>>>;
  /** Gates that move when all three lamps are lit. */
  readonly lamps?: readonly Gate[];
  readonly barrels?: readonly BarrelRoom[];
}

export interface CellarPlan {
  readonly rows: readonly string[];
  readonly mechanism: Readonly<Record<Level, Mechanism>>;
  readonly opponents: readonly OpponentPost[];
  readonly food: readonly FoodPost[];
}

export interface Fixture extends Position {
  readonly id: FixtureSign;
}

const isLever = (sign: string): sign is Lever => LEVERS.some((lever) => lever === sign);
export const isKeyDoor = (sign: string): sign is KeyDoor => Object.hasOwn(KEYS, sign);
export const isPassage = (sign: string): sign is Passage =>
  PASSAGES.some((passage) => passage === sign);
export const isAsking = (sign: string): sign is AskingSign => ASKING.some((one) => one === sign);
export const isWhisper = (sign: string): sign is Whisper => WHISPERS.some((one) => one === sign);
export const isLamp = (sign: string): boolean => LAMPS.some((lamp) => lamp === sign);
const tileKey = (x: number, y: number): string => `${String(x)},${String(y)}`;
const isGate = (sign: string): sign is Gate => GATES.some((gate) => gate === sign);
const isOnce = (sign: string): sign is (typeof ONCE)[number] => ONCE.some((one) => one === sign);

/** Pulls a lever, up or down, or remembers what was opened or taken. A door needs its key. */
export function useFixture(used: Found, id: FixtureSign): Found {
  if (id === NOTE || isWhisper(id) || (isKeyDoor(id) && !used.includes(KEYS[id]))) return used;
  return isLever(id) && used.includes(id) ? used.filter((one) => one !== id) : addFound(used, id);
}

export function openGates(
  { open, levers, lamps, barrels }: Mechanism,
  used: Found,
): readonly Gate[] {
  const lit = LAMPS.every((id) => used.includes(id));
  return GATES.filter((gate) => {
    const moves = LEVERS.filter((id) => used.includes(id) && levers[id]?.includes(gate)).length;
    if (barrels?.some((room) => room.gate === gate && used.includes(solvedMark(gate)))) return true;
    const moved = (moves % 2 === 1) !== (lit && lamps?.includes(gate) === true);
    return open.includes(gate) !== moved;
  });
}

/** What the hero can use now, wherever it is. Nothing behind a wall that still stands. */
export function fixturesOf({ rows }: CellarPlan, used: Found, lantern = false): readonly Fixture[] {
  const known = knownTiles(rows, used);
  return rows.flatMap((row, y) =>
    Array.from(row).flatMap((sign, x): Fixture[] => {
      const there =
        isLever(sign) || sign === NOTE || isWhisper(sign) || (isOnce(sign) && !used.includes(sign));
      const seen = known.has(tileKey(x, y)) && (sign !== GLOW || lantern);
      return there && seen ? [{ id: sign, x, y }] : [];
    }),
  );
}

/** Where the hero stands after coming in by the stairs or a passage, looking into the cellar. */
export function arrivalAt({ rows }: CellarPlan, by: typeof STAIRS | Passage): PlayerPlace {
  const y = rows.findIndex((row) => row.includes(by));
  const door = { x: rows[y]?.indexOf(by) ?? -1, y };
  const facing = FACINGS.find((side) => {
    const next = neighbour(door, side);
    return rows[next.y]?.[next.x] === FLOOR;
  });
  if (!facing) throw new Error(`Nobody can come in by ${by}`);
  return { ...neighbour(door, facing), facing };
}

/** The drawing of the cellar as it is now, for `readRoom`. */
export function drawCellar(
  plan: CellarPlan,
  level: Level,
  used: Found,
  lantern = false,
): readonly string[] {
  const open = openGates(plan.mechanism[level], used);
  const known = knownTiles(plan.rows, used);
  const barrels = new Set(barrelsNow(plan, level, used).map(({ x, y }) => tileKey(x, y)));
  const plates = new Set(
    (plan.mechanism[level].barrels ?? []).flatMap((room) =>
      room.plates.map(({ x, y }) => tileKey(x, y)),
    ),
  );
  return plan.rows.map((row, y) =>
    Array.from(row, (sign, x) => {
      const key = tileKey(x, y);
      if (barrels.has(key)) return plates.has(key) ? PLACED : LOOSE;
      if (plates.has(key)) return PLATE;
      if (!known.has(key) || (sign === GLOW && !lantern)) return WALL;
      if (isGate(sign)) return open.includes(sign) ? sign.toLowerCase() : sign;
      if (isLever(sign)) return used.includes(sign) ? PULLED : NOT_PULLED;
      if (isLamp(sign) && !used.includes(sign)) return NOT_LIT;
      return isOnce(sign) && used.includes(sign) ? (AFTER_USE[sign] ?? FLOOR) : sign;
    }).join(''),
  );
}

/** Everything but rooms behind walls that still stand, so a large screen gives no secret away. */
function knownTiles(rows: readonly string[], used: Found): ReadonlySet<string> {
  const known = new Set<string>();
  const queue: Position[] = rows.flatMap((row, y) =>
    row.includes(STAIRS) ? [{ x: row.indexOf(STAIRS), y }] : [],
  );
  for (const at of queue) {
    const sign = rows[at.y]?.[at.x];
    const id = tileKey(at.x, at.y);
    if (sign === undefined || sign === WALL || known.has(id)) continue;
    known.add(id);
    if (sign === CRACK && !used.includes(CRACK)) continue;
    queue.push(...FACINGS.map((facing) => neighbour(at, facing)));
  }
  return known;
}

/*
 * Barrels. The list of used signs keeps where the barrels of a room stand once one of them has been
 * pushed, separately for each level, and a mark when the room is solved.
 */

export const solvedMark = (gate: Gate): string => `=${gate}`;
const barrelMark = (level: Level, gate: Gate): string => `@${level}${gate}:`;

function barrelsOf({ start, gate }: BarrelRoom, level: Level, used: Found): readonly Position[] {
  const mark = barrelMark(level, gate);
  const moved = used.flatMap((id) => {
    if (!id.startsWith(mark)) return [];
    const [x = NaN, y = NaN] = id.slice(mark.length).split(',').map(Number);
    return Number.isInteger(x) && Number.isInteger(y) ? [{ x, y }] : [];
  });
  // Anything else is a save from a cellar that has changed since.
  return moved.length === start.length ? moved : start;
}

export function barrelsNow(plan: CellarPlan, level: Level, used: Found): readonly Position[] {
  return (plan.mechanism[level].barrels ?? []).flatMap((room) => {
    // A room solved on the other level stays solved, with its barrels out of the way.
    const solved = used.includes(solvedMark(room.gate));
    return solved ? room.plates : barrelsOf(room, level, used);
  });
}

/** What is used after a push, or nothing when the barrel does not move. */
export function pushBarrel(
  plan: CellarPlan,
  level: Level,
  used: Found,
  barrel: Position,
  facing: Facing,
): Found | undefined {
  const isAt = (one: Position) => (other: Position) => one.x === other.x && one.y === other.y;
  const room = plan.mechanism[level].barrels?.find((one) =>
    barrelsOf(one, level, used).some(isAt(barrel)),
  );
  if (!room || used.includes(solvedMark(room.gate))) return undefined;
  const to = neighbour(barrel, facing);
  const sign = drawCellar(plan, level, used)[to.y]?.[to.x];
  if (sign !== FLOOR && sign !== PLATE) return undefined;
  const barrels = barrelsOf(room, level, used).map((one) => (isAt(barrel)(one) ? to : one));
  const mark = barrelMark(level, room.gate);
  const others = used.filter((id) => !id.startsWith(mark));
  return room.plates.every((plate) => barrels.some(isAt(plate)))
    ? [...others, solvedMark(room.gate)]
    : [...others, ...barrels.map(({ x, y }) => `${mark}${String(x)},${String(y)}`)];
}

/** Puts the barrels of unsolved rooms back where they stood at first. */
export const resetBarrels = (used: Found): Found => used.filter((id) => !id.startsWith('@'));
export const haveBarrelsMoved = (used: Found): boolean => used.some((id) => id.startsWith('@'));
