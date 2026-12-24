import type Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { TILE_SIZE } from '../core/viewport';

const TEXTURE = 'postcard';

/** Cards lying next to the landmarks. Remembers them until the city is ready. */
export class PostcardMarkers {
  private places: readonly Position[] = [];
  private scene: Phaser.Scene | undefined;
  private cards: Phaser.GameObjects.Image[] = [];

  attach(scene: Phaser.Scene): void {
    this.scene = scene;
    this.cards = [];
    drawTexture(scene);
    this.draw();
  }

  show(places: readonly Position[]): void {
    this.places = places;
    this.draw();
  }

  private draw(): void {
    const { scene } = this;
    if (!scene) return;
    for (const card of this.cards) {
      scene.tweens.killTweensOf(card);
      card.destroy();
    }
    this.cards = this.places.map(({ x, y }) => {
      const bottom = (y + 1) * TILE_SIZE;
      const card = scene.add
        .image((x + 0.5) * TILE_SIZE, bottom - 2, TEXTURE)
        .setOrigin(0.5, 1)
        .setDepth(bottom);
      scene.tweens.add({ targets: card, y: card.y - 3, duration: 700, yoyo: true, repeat: -1 });
      return card;
    });
  }
}

/** A little landscape in a white frame with a stamp. */
function drawTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEXTURE)) return;
  const pen = scene.make.graphics({}, false);
  pen.fillStyle(0x2e1d1d).fillRect(0, 0, 18, 14);
  pen.fillStyle(0xfff8e6).fillRect(1, 1, 16, 12);
  pen.fillStyle(0x8fcdea).fillRect(2, 2, 14, 10);
  pen.fillStyle(0x6fae56).fillRect(2, 9, 14, 3);
  pen.fillStyle(0xead9b0).fillRect(5, 5, 4, 6);
  pen.fillStyle(0xc2504d).fillRect(4, 4, 6, 1).fillRect(5, 3, 4, 1).fillRect(13, 2, 3, 3);
  pen.generateTexture(TEXTURE, 18, 14);
  pen.destroy();
}
