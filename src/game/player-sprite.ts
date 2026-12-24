import Phaser from 'phaser';
import type { HeroLook } from '../core/hero';
import { drawHero, HERO_FRAME_SIZE, HERO_STEPS, type HeroStep } from '../core/hero-sprite';
import { FACINGS, type Facing } from '../core/movement';

const TEXTURE = 'player';
const FRAMES_PER_SECOND = 9;
/** The feet pass each other between two steps, which looks the same as standing. */
const WALK_CYCLE: readonly HeroStep[] = [1, 0, 2, 0];

const frameName = (facing: Facing, step: HeroStep): string => `${facing}-${String(step)}`;

/** Draws every frame of this hero once and returns the hero facing down. */
export function createPlayer(scene: Phaser.Scene, look: HeroLook): Phaser.GameObjects.Sprite {
  drawSheet(scene, look);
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
  return scene.add.sprite(0, 0, TEXTURE, frameName('down', 0)).setOrigin(0.5, 1);
}

/** Facings are the columns of the sheet and steps are its rows. */
function drawSheet(scene: Phaser.Scene, look: HeroLook): void {
  if (scene.textures.exists(TEXTURE)) scene.textures.remove(TEXTURE);
  const size = HERO_FRAME_SIZE;
  const sheet = scene.textures.createCanvas(
    TEXTURE,
    FACINGS.length * size,
    HERO_STEPS.length * size,
  );
  if (!sheet) throw new Error('The hero could not be drawn');
  FACINGS.forEach((facing, column) => {
    for (const step of HERO_STEPS) {
      const [x, y] = [column * size, step * size];
      sheet.context.putImageData(new ImageData(drawHero(look, facing, step), size), x, y);
      sheet.add(frameName(facing, step), 0, x, y, size, size);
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
