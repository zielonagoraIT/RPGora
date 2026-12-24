import Phaser from 'phaser';
import { TILE_SIZE } from '../core/viewport';
import type { Facing } from '../core/movement';

const TEXTURE = 'player';
const FRAMES_PER_SECOND = 9;

/** Column of the sheet for each facing. Rows are: standing, left foot, right foot. */
const COLUMNS: Readonly<Record<Facing, number>> = { left: 0, down: 1, up: 2, right: 3 };
const SHEET_COLUMNS = 4;

/**
 * Everything that knows how the player looks. The hero from character creation replaces the
 * placeholder by changing this file only.
 */
export function loadPlayer(scene: Phaser.Scene): void {
  scene.load.spritesheet(TEXTURE, 'city/player.png', {
    frameWidth: TILE_SIZE,
    frameHeight: TILE_SIZE,
  });
}

export function createPlayer(scene: Phaser.Scene): Phaser.GameObjects.Sprite {
  for (const [facing, column] of Object.entries(COLUMNS)) {
    const frames = [1, 0, 2, 0].map((row) => ({
      key: TEXTURE,
      frame: row * SHEET_COLUMNS + column,
    }));
    if (!scene.anims.exists(`walk-${facing}`)) {
      scene.anims.create({
        key: `walk-${facing}`,
        frames,
        frameRate: FRAMES_PER_SECOND,
        repeat: -1,
      });
    }
  }
  return scene.add.sprite(0, 0, TEXTURE, COLUMNS.down).setOrigin(0.5, 1);
}

export function showPlayer(
  sprite: Phaser.GameObjects.Sprite,
  facing: Facing,
  walking: boolean,
): void {
  if (walking) {
    sprite.play(`walk-${facing}`, true);
  } else {
    sprite.stop();
    sprite.setFrame(COLUMNS[facing]);
  }
}
