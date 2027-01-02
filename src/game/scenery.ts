import Phaser from 'phaser';
import { DETAIL } from '../core/brush';
import type { Position, Prop } from '../core/city-map';
import { TILE_SIZE } from '../core/viewport';

/** A thing that a quest puts in the city. When it appears in front of the player, it flies `from` there. */
export interface SceneryProp extends Prop {
  readonly from?: Position;
}

const FLIGHT_TIME = 1600;
const FLIGHT_HEIGHT = 9 * TILE_SIZE;
/** Moving water. Other things stand still. */
const WATER = 'fountain-running';

const keyOf = ({ kind, x, y }: Prop): string => `${kind} ${String(x)},${String(y)}`;

/** Things that come and go with the quests. Remembers them until the city is ready. */
export class Scenery {
  private props: readonly SceneryProp[] = [];
  private scene: Phaser.Scene | undefined;
  private readonly images = new Map<string, Phaser.GameObjects.Image>();
  private readonly sheet: string;

  constructor(sheet: string) {
    this.sheet = sheet;
  }

  attach(scene: Phaser.Scene): void {
    this.scene = scene;
    this.images.clear();
    // The pictures disappear with the city when the hero goes elsewhere.
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene = undefined;
      this.images.clear();
    });
    for (const prop of this.props) this.add(scene, prop);
  }

  show(props: readonly SceneryProp[]): void {
    this.props = props;
    const { scene } = this;
    if (!scene) return;
    const wanted = new Set(props.map(keyOf));
    for (const [key, image] of this.images) {
      if (wanted.has(key)) continue;
      scene.tweens.killTweensOf(image);
      image.destroy();
      this.images.delete(key);
    }
    for (const prop of props) {
      if (this.images.has(keyOf(prop))) continue;
      const image = this.add(scene, prop);
      if (prop.from) fly(scene, image, prop.from);
    }
  }

  private add(scene: Phaser.Scene, prop: SceneryProp): Phaser.GameObjects.Image {
    const { x, y } = groundOf(prop);
    const image = scene.add
      .image(x, y, this.sheet, prop.kind)
      .setOrigin(0.5, 1)
      .setScale(1 / DETAIL)
      .setDepth(y);
    this.images.set(keyOf(prop), image);
    if (prop.kind === WATER) {
      scene.tweens.add({
        targets: image,
        scaleY: 0.92 / DETAIL,
        duration: 420,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    }
    return image;
  }
}

const groundOf = ({ x, y }: Position) => ({ x: (x + 0.5) * TILE_SIZE, y: (y + 1) * TILE_SIZE });

/** High over the square and down to where the thing belongs. */
function fly(scene: Phaser.Scene, image: Phaser.GameObjects.Image, from: Position): void {
  const [start, end] = [groundOf(from), { x: image.x, y: image.y }];
  image.setPosition(start.x, start.y).setDepth(Number.MAX_SAFE_INTEGER);
  scene.tweens.addCounter({
    from: 0,
    to: 1,
    duration: FLIGHT_TIME,
    onUpdate: (tween) => {
      const part = tween.getValue() ?? 1;
      // The player can pick it up before it lands.
      if (!image.active) return;
      const height = Math.sin(part * Math.PI) * FLIGHT_HEIGHT;
      image
        .setPosition(
          start.x + (end.x - start.x) * part,
          start.y + (end.y - start.y) * part - height,
        )
        .setAngle(part * 720);
    },
    onComplete: () => {
      if (image.active) image.setPosition(end.x, end.y).setAngle(0).setDepth(end.y);
    },
  });
}
