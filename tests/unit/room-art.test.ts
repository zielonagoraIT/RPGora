import { expect, it } from 'vitest';
import { roomArt, roomColours, standingArt, wallColours } from '../../src/core/room-art';
import { GATE_COLOURS, readRoom } from '../../src/core/room';

const whole = Object.entries(roomArt).map(
  ([name, drawing]) => [name, { drawing, colours: roomColours }] as const,
);

it.each(whole)('%s fills a tile', (_, { drawing }) => {
  expect([drawing.length, ...drawing.map((row) => row.length)]).toEqual(Array(17).fill(16));
});

it.each([...whole, ...Object.entries(standingArt)])('%s is as wide as a tile', (_, art) => {
  expect(art.drawing.length).toBeLessThanOrEqual(16);
  for (const row of art.drawing) {
    expect(row).toHaveLength(16);
    for (const sign of row) expect(sign === '.' || Object.hasOwn(art.colours, sign)).toBe(true);
  }
});

it('has a drawing for everything that can be in a room', () => {
  const [tiles = []] = readRoom(['.#DEblLSnmcoVWXYZvwxyzrguRGU/PABC>tTfF']).tiles;
  const drawn = new Set([...Object.keys(roomArt), ...Object.keys(standingArt)]);
  expect(tiles.filter((tile) => !drawn.has(tile))).toEqual([]);
});

it('changes only colours that walls have', () => {
  for (const colours of Object.values(wallColours)) {
    for (const sign of Object.keys(colours)) expect(roomColours).toHaveProperty(sign);
  }
});

it('gives every gate a badge of another shape, not only of another colour', () => {
  const shapes = GATE_COLOURS.map((colour) =>
    standingArt[`${colour}-gate`]?.drawing.join('\n').replace(/[12345]/g, '*'),
  );
  expect(new Set(shapes).size).toBe(GATE_COLOURS.length);
});
