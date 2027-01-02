import Phaser from 'phaser';
import { leadingArrow } from '../core/arrow-art';
import { exactDistance, type Position } from '../core/city-map';
import { HERO_HEIGHT } from '../core/hero-sprite';
import { bearing } from '../core/places';
import { TILE_SIZE } from '../core/viewport';

const TEXTURE = 'target-marker';
const LEADER = 'target-leader';
/** Drawn this many times larger than it is seen, so it stays smooth. */
const LEADER_DETAIL = 4;
/** The way is worth seeing, but the city matters more. */
const LEADER_ALPHA = 0.85;
/** Between the head of a resident and the arrow above, in tiles. */
const GAP = 0.25;

/** How far from the middle of the hero the leading arrow floats, in tiles. */
const LEADER_REACH = 1.75;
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
      .setScale(1 / LEADER_DETAIL)
      .setAlpha(LEADER_ALPHA)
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
        .image(
          (target.x + 0.5) * TILE_SIZE,
          (target.y + 1 - HERO_HEIGHT - GAP) * TILE_SIZE,
          TEXTURE,
        )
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
  pen.destroy();
  drawLeader(scene);
}

function drawLeader(scene: Phaser.Scene): void {
  const { width, height, corners, outline, colours } = leadingArrow;
  const texture = scene.textures.createCanvas(
    LEADER,
    width * LEADER_DETAIL,
    height * LEADER_DETAIL,
  );
  if (!texture) return;
  const pen = texture.context;
  pen.scale(LEADER_DETAIL, LEADER_DETAIL);
  pen.beginPath();
  for (const [x, y] of corners) pen.lineTo(x, y);
  pen.closePath();
  pen.lineJoin = 'round';
  pen.lineWidth = outline;
  pen.strokeStyle = colours.outline;
  pen.fillStyle = colours.fill;
  pen.fill();
  pen.stroke();
  texture.refresh();
  // It turns to any angle, which would tear the edges of whole pixels.
  texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
}
