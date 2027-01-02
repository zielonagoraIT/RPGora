import type Phaser from 'phaser';
import type { Room, RoomTile } from '../core/room';
import { baseArt, baseTiles, versionAt, type Walls } from '../core/room-art';
import { standingArt } from '../core/room-things-art';
import { SKETCH_SCALE } from '../core/sketch';
import { TILE_SIZE } from '../core/viewport';
import { addSketch } from './fight-textures';

const FLOOR_DEPTH = Number.MIN_SAFE_INTEGER;

const standingTexture = (tile: RoomTile): string => `room-standing-${tile}`;

/** Draws a room and returns everything drawn, for a room that changes. */
export function drawRoom(
  scene: Phaser.Scene,
  { tiles }: Room,
  walls: Walls = 'brick',
): Phaser.GameObjects.Image[] {
  return tiles.flatMap((row, y) =>
    row.flatMap((tile, x) => {
      if (tile === 'nothing') return [];
      const [left, bottom] = [x * TILE_SIZE, (y + 1) * TILE_SIZE];
      const base = baseTiles.includes(tile) ? tile : 'floor';
      const version = versionAt(x, y);
      const baseTexture = `room-${walls}-${base}-${String(version)}`;
      addSketch(scene, baseTexture, baseArt(base, walls, version));
      const images = [scene.add.image(left, bottom, baseTexture).setDepth(FLOOR_DEPTH)];
      const thing = standingArt[tile];
      if (thing) {
        addSketch(scene, standingTexture(tile), thing);
        // The hero walks through an open gate or door, in front of its frame.
        const depth = tile.startsWith('open-') && tile !== 'open-chest' ? bottom - 1 : bottom;
        images.push(scene.add.image(left, bottom, standingTexture(tile)).setDepth(depth));
      }
      return images.map((image) => image.setOrigin(0, 1).setScale(SKETCH_SCALE));
    }),
  );
}
