import { describe, expect, it } from 'vitest';
import { impostorPost, towerRoom } from '../../src/content/tower';
import { isWalkable } from '../../src/core/city-map';
import { hasClearWay } from '../../src/core/combat';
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
  const room = readRoom(towerRoom);

  it('lets the hero in and shows Podszywacz at once', () => {
    const entrance = neighbour(findTile(room, 'door'), 'up');
    expect(isWalkable(room, entrance)).toBe(true);
    expect(isWalkable(room, impostorPost)).toBe(true);
    expect(hasClearWay(room, entrance, impostorPost)).toBe(true);
  });

  it('has straight rows', () => {
    for (const row of towerRoom) expect(row).toHaveLength(room.width);
  });
});
