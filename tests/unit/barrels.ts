import { FACINGS, neighbour, type Facing } from '../../src/core/movement';
import type { Position } from '../../src/core/city-map';
import { tileKey } from './reachable';

const opposite = { up: 'down', down: 'up', left: 'right', right: 'left' } as const;

export interface Push {
  readonly barrel: Position;
  readonly facing: Facing;
}

interface State {
  readonly hero: Position;
  readonly barrels: readonly Position[];
  readonly pushes: readonly Push[];
}

/**
 * The shortest list of pushes that puts a barrel on every plate, or nothing when there is none.
 * It knows only which tiles are free, so a test can replay its answer with the rules of the game.
 */
export function solveBarrels(
  free: ReadonlySet<string>,
  hero: Position,
  start: readonly Position[],
  plates: readonly Position[],
): readonly Push[] | undefined {
  const targets = plates.map(tileKey);
  const isWall = (at: Position, facing: Facing) => !free.has(tileKey(neighbour(at, facing)));
  // A barrel never leaves a corner, so the search does not go on from there.
  const isLost = (at: Position) =>
    !targets.includes(tileKey(at)) &&
    (isWall(at, 'up') || isWall(at, 'down')) &&
    (isWall(at, 'left') || isWall(at, 'right'));
  // Every barrel needs at least this many pushes, so states that promise less work go first.
  const atLeast = (barrels: readonly Position[]) =>
    barrels.reduce(
      (sum, one) =>
        sum + Math.min(...plates.map(({ x, y }) => Math.abs(one.x - x) + Math.abs(one.y - y))),
      0,
    );
  const seen = new Set<string>();
  const byLength: (State[] | undefined)[] = [];
  const add = (state: State): void => {
    (byLength[state.pushes.length + atLeast(state.barrels)] ??= []).push(state);
  };
  add({ hero, barrels: start, pushes: [] });
  for (const states of byLength) {
    for (const { hero: from, barrels, pushes } of states ?? []) {
      const taken = new Set(barrels.map(tileKey));
      if (targets.every((plate) => taken.has(plate))) return pushes;
      const isFree = (at: Position) => free.has(tileKey(at)) && !taken.has(tileKey(at));
      const area = new Map([[tileKey(from), from]]);
      for (const at of area.values()) {
        for (const facing of FACINGS) {
          const next = neighbour(at, facing);
          if (isFree(next)) area.set(tileKey(next), next);
        }
      }
      const state = `${[...taken].sort().join(' ')}|${[...area.keys()].sort()[0] ?? ''}`;
      if (seen.has(state)) continue;
      seen.add(state);
      for (const barrel of barrels) {
        for (const facing of FACINGS) {
          const to = neighbour(barrel, facing);
          if (!isFree(to) || isLost(to)) continue;
          if (!area.has(tileKey(neighbour(barrel, opposite[facing])))) continue;
          add({
            hero: barrel,
            barrels: barrels.map((one) => (one === barrel ? to : one)),
            pushes: [...pushes, { barrel, facing }],
          });
        }
      }
    }
  }
  return undefined;
}
