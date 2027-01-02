import { describe, expect, it } from 'vitest';
import { PIECE, pieceAt, pieceName, piecesNear } from '../../src/core/house-pieces';

describe('pieces of houses', () => {
  it('cover the district without gaps', () => {
    expect(pieceAt({ x: 0, y: PIECE - 1 })).toEqual({ x: 0, y: 0 });
    expect(pieceAt({ x: PIECE, y: 2.5 * PIECE })).toEqual({ x: 1, y: 2 });
    expect(pieceName({ x: 3, y: 5 })).toBe('3-5');
  });

  it('are near when a tile of theirs is within the margin', () => {
    const area = { left: PIECE + 4, top: 4, width: 8, height: 8 };
    const names = (margin: number) => piecesNear(area, margin).map(pieceName);
    expect(names(0)).toEqual(['1-0']);
    expect(names(4)).toEqual(['1-0']);
    // Also outside the district, where there are no houses.
    expect(names(5)).toEqual(['0--1', '1--1', '0-0', '1-0']);
  });
});
