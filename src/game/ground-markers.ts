import type Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { chestArt, figureArt, findColours } from '../core/find-art';
import type { FigureId } from '../core/finds';
import { TILE_SIZE } from '../core/viewport';
import { addDrawing } from './fight-textures';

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
        .setDepth(bottom);
      if (!still) {
        scene.tweens.add({ targets: image, y: image.y - 3, duration: 700, yoyo: true, repeat: -1 });
      }
      return image;
    });
  }
}

function drawTextures(scene: Phaser.Scene): void {
  drawPostcard(scene, textureOf('postcard'));
  addDrawing(scene, textureOf('closed-chest'), chestArt.closed, findColours);
  addDrawing(scene, textureOf('open-chest'), chestArt.open, findColours);
  for (const id of Object.keys(figureArt) as FigureId[]) {
    addDrawing(scene, textureOf(id), figureArt[id], findColours);
  }
}

/** A little landscape in a white frame with a stamp. */
function drawPostcard(scene: Phaser.Scene, texture: string): void {
  if (scene.textures.exists(texture)) return;
  const pen = scene.make.graphics({}, false);
  pen.fillStyle(0x2e1d1d).fillRect(0, 0, 18, 14);
  pen.fillStyle(0xfff8e6).fillRect(1, 1, 16, 12);
  pen.fillStyle(0x8fcdea).fillRect(2, 2, 14, 10);
  pen.fillStyle(0x6fae56).fillRect(2, 9, 14, 3);
  pen.fillStyle(0xead9b0).fillRect(5, 5, 4, 6);
  pen.fillStyle(0xc2504d).fillRect(4, 4, 6, 1).fillRect(5, 3, 4, 1).fillRect(13, 2, 3, 3);
  pen.generateTexture(texture, 18, 14);
  pen.destroy();
}
