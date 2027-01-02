import type Phaser from 'phaser';
import type { Room, RoomTile } from '../core/room';
import {
  floorArt,
  roomArt,
  roomColours,
  standingArt,
  wallColours,
  type Walls,
} from '../core/room-art';
import { SKETCH_SCALE } from '../core/sketch';
import { TILE_SIZE } from '../core/viewport';
import { addDrawing, addSketch } from './fight-textures';

const FLOOR_DEPTH = Number.MIN_SAFE_INTEGER;

const baseTexture = (tile: RoomTile, walls: Walls): string =>
  `room-${walls}-${roomArt[tile] ? tile : 'floor'}`;
const standingTexture = (tile: RoomTile): string => `room-standing-${tile}`;

/** Draws a room and returns everything drawn, for a room that changes. */
export function drawRoom(
  scene: Phaser.Scene,
  { tiles }: Room,
  walls: Walls = 'brick',
): Phaser.GameObjects.Image[] {
  const colours = { ...roomColours, ...wallColours[walls] };
  return tiles.flatMap((row, y) =>
    row.flatMap((tile, x) => {
      if (tile === 'nothing') return [];
      const [left, bottom] = [x * TILE_SIZE, (y + 1) * TILE_SIZE];
      addDrawing(scene, baseTexture(tile, walls), roomArt[tile] ?? floorArt, colours);
      const base = scene.add.image(left, bottom, baseTexture(tile, walls)).setDepth(FLOOR_DEPTH);
      const images = [base];
      const thing = standingArt[tile];
      if (thing) {
        const isSketch = 'draw' in thing;
        if (isSketch) addSketch(scene, standingTexture(tile), thing);
        else addDrawing(scene, standingTexture(tile), thing, roomColours);
        // The hero walks through an open gate or door, in front of its frame.
        const depth = tile.startsWith('open-') && tile !== 'open-chest' ? bottom - 1 : bottom;
        const image = scene.add.image(left, bottom, standingTexture(tile)).setDepth(depth);
        images.push(isSketch ? image.setScale(SKETCH_SCALE) : image);
      }
      return images.map((image) => image.setOrigin(0, 1));
    }),
  );
}
