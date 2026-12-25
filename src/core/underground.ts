import type { Position } from './city-map';
import type { OpponentPost } from './combat';
import { addFound, type Found } from './finds';
import type { FoodPost } from './food';
import { FACINGS, neighbour, type PlayerPlace } from './movement';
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
export const PASSAGES = ['P', 'A', 'B', 'C'] as const;
export type Passage = (typeof PASSAGES)[number];

/** Lamps in the dark. Once lit they never go out. */
export const LAMPS = ['5', '6', '7'] as const;
/** A sign in glowing paint on a wall, seen only by the light of the lantern. */
export const GLOW = 't';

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
] as const;
export type FixtureSign = Lever | (typeof ONCE)[number] | typeof NOTE;

const PULLED = 'L';
const NOT_PULLED = 'l';
const NOT_LIT = 'f';
const WALL = '#';
const FLOOR = '.';
/** How a thing used once looks afterwards. The others are gone. */
const AFTER_USE: Readonly<Record<string, string>> = {
  [CHEST]: 'o',
  ...{ R: '/', G: '/', U: '/' },
  ...{ P: '>', A: '>', B: '>', C: '>' },
  ...{ [GLOW]: 'T', 5: 'F', 6: 'F', 7: 'F' },
};

export interface Mechanism {
  /** Gates open when nobody has touched a lever yet. */
  readonly open: readonly Gate[];
  /** The gates each lever moves: an open one closes, and a closed one opens. */
  readonly levers: Readonly<Partial<Record<Lever, readonly Gate[]>>>;
  /** Gates that move when all three lamps are lit. */
  readonly lamps?: readonly Gate[];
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
export const isLamp = (sign: string): boolean => LAMPS.some((lamp) => lamp === sign);
const tileKey = (x: number, y: number): string => `${String(x)},${String(y)}`;
const isGate = (sign: string): sign is Gate => GATES.some((gate) => gate === sign);
const isOnce = (sign: string): sign is (typeof ONCE)[number] => ONCE.some((one) => one === sign);

/** Pulls a lever, up or down, or remembers what was opened or taken. A door needs its key. */
export function useFixture(used: Found, id: FixtureSign): Found {
  if (id === NOTE || (isKeyDoor(id) && !used.includes(KEYS[id]))) return used;
  return isLever(id) && used.includes(id) ? used.filter((one) => one !== id) : addFound(used, id);
}

export function openGates({ open, levers, lamps }: Mechanism, used: Found): readonly Gate[] {
  const lit = LAMPS.every((id) => used.includes(id));
  return GATES.filter((gate) => {
    const moves = LEVERS.filter((id) => used.includes(id) && levers[id]?.includes(gate)).length;
    const moved = (moves % 2 === 1) !== (lit && lamps?.includes(gate) === true);
    return open.includes(gate) !== moved;
  });
}

/** What the hero can use now, wherever it is. Nothing behind a wall that still stands. */
export function fixturesOf({ rows }: CellarPlan, used: Found, lantern = false): readonly Fixture[] {
  const known = knownTiles(rows, used);
  return rows.flatMap((row, y) =>
    Array.from(row).flatMap((sign, x): Fixture[] => {
      const there = isLever(sign) || sign === NOTE || (isOnce(sign) && !used.includes(sign));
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
  return plan.rows.map((row, y) =>
    Array.from(row, (sign, x) => {
      if (!known.has(tileKey(x, y)) || (sign === GLOW && !lantern)) return WALL;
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
