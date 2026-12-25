import Phaser from 'phaser';
import { exactDistance, type Position } from '../core/city-map';
import { bearing } from '../core/places';
import { TILE_SIZE } from '../core/viewport';

const TEXTURE = 'target-marker';
const LEADER = 'target-leader';
/** Drawn larger than it is seen, so it stays smooth. */
const LEADER_SCALE = 1 / 4;

/** How far from the middle of the hero the leading arrow floats, in tiles. */
const LEADER_REACH = 2.25;
/** Closer than this the place itself is on the screen of any phone. */
const LEADER_FROM = 5;

const samePlaces = (a: readonly Position[], b: readonly Position[]): boolean =>
  a.length === b.length && a.every((place, index) => place === b[index]);

/**
 * Arrows above the places the quest leads to, and one beside the hero that shows the way to the
 * nearest of them. Remembers them until the city is ready.
 */
export class TargetMarkers {
  private targets: readonly Position[] = [];
  private next: Position | undefined;
  private scene: Phaser.Scene | undefined;
  private arrows: Phaser.GameObjects.Image[] = [];
  private leader: Phaser.GameObjects.Image | undefined;

  attach(scene: Phaser.Scene): void {
    this.scene = scene;
    this.arrows = [];
    // The arrows disappear with the city when the hero goes elsewhere.
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene = undefined;
      this.arrows = [];
      this.leader = undefined;
    });
    drawTextures(scene);
    this.leader = scene.add
      .image(0, 0, LEADER)
      .setScale(LEADER_SCALE)
      .setDepth(Number.MAX_SAFE_INTEGER)
      .setVisible(false);
    this.draw();
  }

  /** Called on every step, so it draws only what has changed. */
  show(targets: readonly Position[], next?: Position): void {
    // The next place can be a bus stop, which is not a target itself.
    const all = next && !targets.includes(next) ? [...targets, next] : targets;
    if (next === this.next && samePlaces(all, this.targets)) return;
    this.targets = all;
    this.next = next;
    this.draw();
  }

  /** Turns the arrow beside the hero, who can be between two tiles. */
  leadFrom(hero: Position, wanted: boolean): void {
    const { leader, next } = this;
    if (!leader) return;
    leader.setVisible(wanted && next !== undefined && exactDistance(hero, next) > LEADER_FROM);
    if (!next) return;
    const angle = bearing(hero, next);
    const turn = Phaser.Math.DegToRad(angle);
    leader
      .setAngle(angle)
      .setPosition(
        (hero.x + 0.5 + Math.cos(turn) * LEADER_REACH) * TILE_SIZE,
        (hero.y + 0.5 + Math.sin(turn) * LEADER_REACH) * TILE_SIZE,
      );
  }

  private draw(): void {
    const { scene } = this;
    if (!scene) return;
    for (const arrow of this.arrows) {
      scene.tweens.killTweensOf(arrow);
      arrow.destroy();
    }
    this.arrows = this.targets.map((target) => {
      const arrow = scene.add
        .image((target.x + 0.5) * TILE_SIZE, (target.y - 0.4) * TILE_SIZE, TEXTURE)
        .setOrigin(0.5, 1)
        .setScale(target === this.next ? 2 : 1)
        // Above trees and towers, or the arrow would hide exactly where it is needed.
        .setDepth(Number.MAX_SAFE_INTEGER);
      scene.tweens.add({ targets: arrow, y: arrow.y - 3, duration: 500, yoyo: true, repeat: -1 });
      return arrow;
    });
  }
}

function drawTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists(TEXTURE)) return;
  const pen = scene.make.graphics({}, false);
  pen.fillStyle(0x2e1d1d).fillRect(3, 0, 5, 7).fillRect(0, 5, 11, 4).fillRect(2, 8, 7, 3);
  pen.fillRect(4, 10, 3, 2);
  pen.fillStyle(0xffd24a).fillRect(4, 1, 3, 6).fillRect(1, 6, 9, 2).fillRect(3, 8, 5, 2);
  pen.fillRect(5, 10, 1, 1);
  pen.generateTexture(TEXTURE, 11, 12);
  pen.clear();
  // Points to the right, which is where an angle of 0 leads.
  pen.fillStyle(0x2e1d1d).fillTriangle(2, 2, 78, 40, 2, 78);
  pen.fillStyle(0xffd24a).fillTriangle(14, 20, 60, 40, 14, 60);
  pen.generateTexture(LEADER, 80, 80);
  // It turns to any angle, which would tear the edges of whole pixels.
  scene.textures.get(LEADER).setFilter(Phaser.Textures.FilterMode.LINEAR);
  pen.destroy();
}
