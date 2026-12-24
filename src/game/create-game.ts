import Phaser from 'phaser';
import { TitleScene } from './title-scene';

export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    parent,
    pixelArt: true,
    backgroundColor: '#1d2433',
    scale: { mode: Phaser.Scale.RESIZE },
    scene: [TitleScene],
  });
}
