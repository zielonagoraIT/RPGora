import type Phaser from 'phaser';
import type { Room, RoomTile } from '../core/room';
import { floorArt, roomArt, roomColours, standingArt } from '../core/room-art';
import { TILE_SIZE } from '../core/viewport';
import { addDrawing } from './fight-textures';

const FLOOR_DEPTH = Number.MIN_SAFE_INTEGER;

const baseTexture = (tile: RoomTile): string => `room-${roomArt[tile] ? tile : 'floor'}`;
const standingTexture = (tile: RoomTile): string => `room-standing-${tile}`;

/** Draws a room and returns everything drawn, for a room that changes. */
export function drawRoom(scene: Phaser.Scene, { tiles }: Room): Phaser.GameObjects.Image[] {
  return tiles.flatMap((row, y) =>
    row.flatMap((tile, x) => {
      if (tile === 'nothing') return [];
      const [left, bottom] = [x * TILE_SIZE, (y + 1) * TILE_SIZE];
      addDrawing(scene, baseTexture(tile), roomArt[tile] ?? floorArt, roomColours);
      const base = scene.add.image(left, bottom, baseTexture(tile)).setDepth(FLOOR_DEPTH);
      const images = [base];
      const thing = standingArt[tile];
      if (thing) {
        addDrawing(scene, standingTexture(tile), thing.drawing, thing.colours);
        // The hero walks through an open gate, in front of its frame.
        const depth = tile.startsWith('open-') && tile.endsWith('-gate') ? bottom - 1 : bottom;
        images.push(scene.add.image(left, bottom, standingTexture(tile)).setDepth(depth));
      }
      return images.map((image) => image.setOrigin(0, 1));
    }),
  );
}
