import type Phaser from 'phaser';

const PAUSED = 'paused';

/** True while a panel above the game asks it to wait, also when a scene is still loading. */
export const isGamePaused = (game: Phaser.Game): boolean => game.registry.get(PAUSED) === true;

export const rememberPause = (game: Phaser.Game, paused: boolean): void => {
  game.registry.set(PAUSED, paused);
};
