import Phaser from 'phaser';
import { chooseZoom, TILE_SIZE } from '../core/viewport';

const COBBLES = 'cobbles';

/** The backdrop of the title screen: an empty cobbled square waiting for the city map. */
export class TitleScene extends Phaser.Scene {
  private ground!: Phaser.GameObjects.TileSprite;

  constructor() {
    super('title');
  }

  create(): void {
    this.drawCobblesTexture();
    this.ground = this.add.tileSprite(0, 0, 1, 1, COBBLES).setOrigin(0);
    this.layOut(this.scale.gameSize);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.layOut);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layOut);
    });
  }

  private readonly layOut = ({ width, height }: Phaser.Structs.Size): void => {
    this.ground.setSize(width, height).setTileScale(chooseZoom({ width, height }));
  };

  /** Placeholder drawn in code, so the repository needs no art assets yet. */
  private drawCobblesTexture(): void {
    const half = TILE_SIZE / 2;
    const stone = half - 1;
    const pen = this.make.graphics({}, false);
    pen.fillStyle(0x3a4256).fillRect(0, 0, TILE_SIZE, TILE_SIZE);
    pen.fillStyle(0x566079).fillRect(0, 0, stone, stone).fillRect(half, half, stone, stone);
    pen.fillStyle(0x4b546b).fillRect(half, 0, stone, stone).fillRect(0, half, stone, stone);
    pen.generateTexture(COBBLES, TILE_SIZE, TILE_SIZE);
    pen.destroy();
  }
}
