import Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { CityScene, type WalkOptions } from './city-scene';
import { TitleScene } from './title-scene';

export interface Game {
  /** Leaves the title screen and puts the player in the city. */
  readonly startWalk: (options: WalkOptions) => void;
  /** Stops everything in the city while the player reads or solves something. */
  readonly setPaused: (paused: boolean) => void;
  readonly markTargets: (targets: readonly Position[]) => void;
}

export function createGame(parent: HTMLElement): Game {
  const city = new CityScene();
  const game = new Phaser.Game({
    parent,
    pixelArt: true,
    backgroundColor: '#1d2433',
    scale: { mode: Phaser.Scale.RESIZE },
    scene: [TitleScene, city],
  });
  return {
    startWalk: (options) => {
      game.scene.stop('title');
      game.scene.start('city', options);
    },
    setPaused: (paused) => {
      if (paused) game.scene.pause('city');
      else game.scene.resume('city');
    },
    markTargets: (targets) => {
      city.markTargets(targets);
    },
  };
}
