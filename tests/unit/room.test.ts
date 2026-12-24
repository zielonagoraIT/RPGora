import { describe, expect, it } from 'vitest';
import { cellarPlan } from '../../src/content/cellar';
import { towerPlan } from '../../src/content/tower';
import { exactDistance, isWalkable } from '../../src/core/city-map';
import { hasClearWay, opponentKinds } from '../../src/core/combat';
import { neighbour } from '../../src/core/movement';
import { findTile, readRoom } from '../../src/core/room';

describe('readRoom', () => {
  it('shows the side of a wall only above the floor', () => {
    const room = readRoom(['###', '#.#', '#D#']);
    expect(room.tiles[0]).toEqual(['wall-top', 'wall-face', 'wall-top']);
    expect(isWalkable(room, { x: 1, y: 1 })).toBe(true);
    expect(isWalkable(room, { x: 1, y: 2 })).toBe(false);
    expect(findTile(room, 'door')).toEqual({ x: 1, y: 2 });
  });

  it('reports mistakes in a drawing', () => {
    expect(() => readRoom(['?'])).toThrow('Unknown sign');
    expect(() => findTile(readRoom(['.']), 'door')).toThrow('no door');
  });
});

describe('the tower', () => {
  const room = readRoom(towerPlan.rows);

  it('lets the hero in and shows Podszywacz at once', () => {
    const entrance = neighbour(findTile(room, 'door'), 'up');
    expect(isWalkable(room, entrance)).toBe(true);
    expect(isWalkable(room, towerPlan.boss)).toBe(true);
    expect(hasClearWay(room, entrance, towerPlan.boss)).toBe(true);
  });

  it('has straight rows', () => {
    for (const row of towerPlan.rows) expect(row).toHaveLength(room.width);
  });
});

describe('the cellar', () => {
  const room = readRoom(cellarPlan.rows);
  const entrance = neighbour(findTile(room, 'stairs'), 'up');

  it('has stairs the hero can walk out by', () => {
    expect(isWalkable(room, findTile(room, 'stairs'))).toBe(true);
    expect(isWalkable(room, entrance)).toBe(true);
  });

  it('has everyone and everything on the floor, with room to look around first', () => {
    const { guards, boss, food } = cellarPlan;
    for (const post of [...guards, boss, ...food]) expect(isWalkable(room, post)).toBe(true);
    for (const guard of guards) {
      expect(exactDistance(guard, entrance)).toBeGreaterThan(opponentKinds[guard.kind].sight - 1);
    }
  });

  it('has straight rows', () => {
    for (const row of cellarPlan.rows) expect(row).toHaveLength(room.width);
  });
});
