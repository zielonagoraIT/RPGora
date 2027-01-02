import Phaser from 'phaser';
import type { HeroLook } from '../core/hero';
import {
  drawHero,
  HERO_FRAME_SIZE,
  HERO_SCALE,
  HERO_STEPS,
  type HeroExtras,
  type HeroStep,
} from '../core/hero-sprite';
import { FACINGS, type Facing } from '../core/movement';

const TEXTURE = 'player';
const FRAMES_PER_SECOND = 9;
/** The feet pass each other between two steps, which looks the same as standing. */
const WALK_CYCLE: readonly HeroStep[] = [1, 0, 2, 0];

const frameName = (facing: Facing, step: HeroStep): string => `${facing}-${String(step)}`;

/** Draws every frame of this hero once and returns the hero facing down. */
export function createPlayer(
  scene: Phaser.Scene,
  look: HeroLook,
  extras?: HeroExtras,
): Phaser.GameObjects.Sprite {
  createSheet(scene);
  dressPlayer(scene, look, extras);
  for (const facing of FACINGS) {
    const key = `walk-${facing}`;
    // Animations outlive the scene, and an old one would still show the previous hero.
    scene.anims.remove(key);
    scene.anims.create({
      key,
      frames: WALK_CYCLE.map((step) => ({ key: TEXTURE, frame: frameName(facing, step) })),
      frameRate: FRAMES_PER_SECOND,
      repeat: -1,
    });
  }
  return scene.add
    .sprite(0, 0, TEXTURE, frameName('down', 0))
    .setOrigin(0.5, 1)
    .setScale(HERO_SCALE);
}

/** Facings are the columns of the sheet and steps are its rows. The sheet outlives the scene. */
function createSheet(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEXTURE)) return;
  const size = HERO_FRAME_SIZE;
  const sheet = scene.textures.createCanvas(
    TEXTURE,
    FACINGS.length * size,
    HERO_STEPS.length * size,
  );
  if (!sheet) throw new Error('The hero could not be drawn');
  FACINGS.forEach((facing, column) => {
    for (const step of HERO_STEPS) {
      sheet.add(frameName(facing, step), 0, column * size, step * size, size, size);
    }
  });
}

/** Draws the hero again, for example with another hat. A sprite in the middle of a step goes on. */
export function dressPlayer(scene: Phaser.Scene, look: HeroLook, extras?: HeroExtras): void {
  const sheet = scene.textures.get(TEXTURE);
  if (!(sheet instanceof Phaser.Textures.CanvasTexture)) throw new Error('There is no hero yet');
  const size = HERO_FRAME_SIZE;
  const worn = { ...extras, backpack: true, shadow: true };
  FACINGS.forEach((facing, column) => {
    for (const step of HERO_STEPS) {
      const image = new ImageData(drawHero(look, facing, step, worn), size);
      sheet.context.putImageData(image, column * size, step * size);
    }
  });
  sheet.refresh();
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
    sprite.setFrame(frameName(facing, 0));
  }
}
