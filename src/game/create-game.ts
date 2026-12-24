import Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { CityScene, type WalkOptions } from './city-scene';
import { THROW_EVENT } from './fight-layer';
import { TitleScene } from './title-scene';

export interface Game {
  /** Leaves the title screen and puts the player in the city. */
  readonly startWalk: (options: WalkOptions) => void;
  /** Stops the city and everyone in it while the player reads something. */
  readonly setPaused: (paused: boolean) => void;
  /** The same as pressing Space. */
  readonly throwBubble: () => void;
  readonly markTargets: (targets: readonly Position[]) => void;
  readonly markPostcards: (places: readonly Position[]) => void;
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
  let paused = false;
  const applyPause = (): void => {
    const city = game.scene.getScene('city').scene;
    if (paused) city.pause();
    else if (city.isPaused()) city.resume();
  };
  return {
    startWalk: (options) => {
      game.scene.stop('title');
      game.scene.start('city', options);
      // A scene that is still loading cannot be paused, so an early request waits for it.
      game.scene.getScene('city').events.once(Phaser.Scenes.Events.CREATE, applyPause);
    },
    setPaused: (wanted) => {
      paused = wanted;
      if (game.scene.isActive('city') || game.scene.isPaused('city')) applyPause();
    },
    throwBubble: () => {
      game.events.emit(THROW_EVENT);
    },
    markTargets: (targets) => {
      city.markTargets(targets);
    },
    markPostcards: (places) => {
      city.markPostcards(places);
    },
  };
}
