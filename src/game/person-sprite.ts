import type Phaser from 'phaser';
import type { Position } from '../core/city-map';
import type { HeroLook } from '../core/hero';
import { drawHero, HERO_FRAME_SIZE, HERO_SCALE } from '../core/hero-sprite';
import { TILE_SIZE } from '../core/viewport';

export interface Person extends Position {
  readonly id: string;
  readonly look: HeroLook;
}

/** Draws a resident facing the viewer. */
export function drawPerson(
  scene: Phaser.Scene,
  { id, look, x, y }: Person,
): Phaser.GameObjects.Image {
  const key = `person-${id}`;
  if (!scene.textures.exists(key)) {
    const size = HERO_FRAME_SIZE;
    const texture = scene.textures.createCanvas(key, size, size);
    if (!texture) throw new Error(`Resident ${id} could not be drawn`);
    texture.context.putImageData(
      new ImageData(drawHero(look, 'down', 0, { shadow: true }), size),
      0,
      0,
    );
    texture.refresh();
  }
  const bottom = (y + 1) * TILE_SIZE;
  return scene.add
    .image((x + 0.5) * TILE_SIZE, bottom, key)
    .setOrigin(0.5, 1)
    .setScale(HERO_SCALE)
    .setDepth(bottom);
}
