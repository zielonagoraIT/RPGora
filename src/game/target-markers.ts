import Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { TILE_SIZE } from '../core/viewport';

const TEXTURE = 'target-marker';

/** Arrows above the places the quest leads to. Remembers them until the city is ready. */
export class TargetMarkers {
  private targets: readonly Position[] = [];
  private scene: Phaser.Scene | undefined;
  private arrows: Phaser.GameObjects.Image[] = [];

  attach(scene: Phaser.Scene): void {
    this.scene = scene;
    this.arrows = [];
    // The arrows disappear with the city when the hero goes elsewhere.
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene = undefined;
      this.arrows = [];
    });
    drawTexture(scene);
    this.draw();
  }

  show(targets: readonly Position[]): void {
    this.targets = targets;
    this.draw();
  }

  private draw(): void {
    const { scene } = this;
    if (!scene) return;
    for (const arrow of this.arrows) {
      scene.tweens.killTweensOf(arrow);
      arrow.destroy();
    }
    this.arrows = this.targets.map(({ x, y }) => {
      const arrow = scene.add
        .image((x + 0.5) * TILE_SIZE, (y - 0.4) * TILE_SIZE, TEXTURE)
        .setOrigin(0.5, 1)
        // Above trees and towers, or the arrow would hide exactly where it is needed.
        .setDepth(Number.MAX_SAFE_INTEGER);
      scene.tweens.add({ targets: arrow, y: arrow.y - 3, duration: 500, yoyo: true, repeat: -1 });
      return arrow;
    });
  }
}

function drawTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEXTURE)) return;
  const pen = scene.make.graphics({}, false);
  pen.fillStyle(0x2e1d1d).fillRect(3, 0, 5, 7).fillRect(0, 5, 11, 4).fillRect(2, 8, 7, 3);
  pen.fillRect(4, 10, 3, 2);
  pen.fillStyle(0xffd24a).fillRect(4, 1, 3, 6).fillRect(1, 6, 9, 2).fillRect(3, 8, 5, 2);
  pen.fillRect(5, 10, 1, 1);
  pen.generateTexture(TEXTURE, 11, 12);
  pen.destroy();
}
