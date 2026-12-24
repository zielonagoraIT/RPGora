import Phaser from 'phaser';
import { CityScene, type WalkOptions } from './city-scene';
import { TitleScene } from './title-scene';

export interface Game {
  /** Leaves the title screen and puts the player in the city. */
  readonly startWalk: (options?: WalkOptions) => void;
}

export function createGame(parent: HTMLElement): Game {
  const game = new Phaser.Game({
    parent,
    pixelArt: true,
    backgroundColor: '#1d2433',
    scale: { mode: Phaser.Scale.RESIZE },
    scene: [TitleScene, CityScene],
  });
  return {
    startWalk: (options = {}) => {
      game.scene.stop('title');
      game.scene.start('city', options);
    },
  };
}
