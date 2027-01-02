import type Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { chestArt, figureArt, postcardArt } from '../core/find-art';
import type { FigureId } from '../core/finds';
import { SKETCH_SCALE } from '../core/sketch';
import { TILE_SIZE } from '../core/viewport';
import { addSketch } from './fight-textures';

/** A thing lying in the city. A chest stands still, and the rest bobs to catch the eye. */
export interface GroundThing extends Position {
  readonly kind: 'postcard' | 'closed-chest' | 'open-chest' | FigureId;
}

const textureOf = (kind: GroundThing['kind']): string => `ground-${kind}`;
const isChest = (kind: GroundThing['kind']): boolean => kind.endsWith('-chest');

/** Things waiting to be found. Remembers them until the city is ready. */
export class GroundMarkers {
  private things: readonly GroundThing[] = [];
  private scene: Phaser.Scene | undefined;
  private images: Phaser.GameObjects.Image[] = [];

  attach(scene: Phaser.Scene): void {
    this.scene = scene;
    this.images = [];
    drawTextures(scene);
    this.draw();
  }

  show(things: readonly GroundThing[]): void {
    this.things = things;
    this.draw();
  }

  private draw(): void {
    const { scene } = this;
    if (!scene) return;
    for (const image of this.images) {
      scene.tweens.killTweensOf(image);
      image.destroy();
    }
    this.images = this.things.map(({ kind, x, y }) => {
      const bottom = (y + 1) * TILE_SIZE;
      const still = isChest(kind);
      const image = scene.add
        .image((x + 0.5) * TILE_SIZE, still ? bottom : bottom - 2, textureOf(kind))
        .setOrigin(0.5, 1)
        .setScale(SKETCH_SCALE)
        .setDepth(bottom);
      if (!still) {
        scene.tweens.add({ targets: image, y: image.y - 3, duration: 700, yoyo: true, repeat: -1 });
      }
      return image;
    });
  }
}

function drawTextures(scene: Phaser.Scene): void {
  addSketch(scene, textureOf('postcard'), postcardArt);
  addSketch(scene, textureOf('closed-chest'), chestArt.closed);
  addSketch(scene, textureOf('open-chest'), chestArt.open);
  for (const id of Object.keys(figureArt) as FigureId[]) {
    addSketch(scene, textureOf(id), figureArt[id]);
  }
}
