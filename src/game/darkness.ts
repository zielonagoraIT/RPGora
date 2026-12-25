import Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { SHADES_PER_TILE, shadesOf, type Light } from '../core/light';
import type { Room } from '../core/room';
import { TILE_SIZE } from '../core/viewport';

const KEY = 'darkness';
/** Above everyone who walks, and below life bars and flying letters. */
const DEPTH = 1_000_000;

/** A veil over the whole room with holes where light falls. */
export class Darkness {
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly room: Room;
  private seen = '';

  constructor(scene: Phaser.Scene, room: Room) {
    this.room = room;
    // Rooms differ in size, so the texture of the last one is of no use.
    if (scene.textures.exists(KEY)) scene.textures.remove(KEY);
    const { width, height } = room;
    const texture = scene.textures.createCanvas(
      KEY,
      width * SHADES_PER_TILE,
      height * SHADES_PER_TILE,
    );
    if (!texture) throw new Error('Could not draw the darkness');
    this.texture = texture;
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    scene.add
      .image(0, 0, KEY)
      .setOrigin(0)
      .setDisplaySize(width * TILE_SIZE, height * TILE_SIZE)
      .setDepth(DEPTH);
  }

  /** Draws the shades again when a light has moved. */
  shine(hero: Position, radius: number, lamps: readonly Light[]): void {
    // An eighth of a tile is too little to see, and phones have better things to do.
    const [x, y] = [Math.round(hero.x * 8) / 8, Math.round(hero.y * 8) / 8];
    const now = `${String(x)},${String(y)},${String(lamps.length)}`;
    if (now === this.seen) return;
    this.seen = now;
    const { width, height, context } = this.texture;
    const pixels = context.createImageData(width, height);
    shadesOf(this.room, [{ x, y, radius }, ...lamps]).forEach((shade, index) => {
      pixels.data.set([18, 14, 28, shade], index * 4);
    });
    context.putImageData(pixels, 0, 0);
    this.texture.refresh();
  }
}
