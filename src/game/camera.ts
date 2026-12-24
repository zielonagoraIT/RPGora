import Phaser from 'phaser';
import type { CityMap } from '../core/city-map';
import { chooseZoom, TILE_SIZE } from '../core/viewport';

/** Keeps the target in the middle and the zoom right for any window, until the scene ends. */
export function followOnMap(
  scene: Phaser.Scene,
  { left, top, width, height }: Pick<CityMap, 'left' | 'top' | 'width' | 'height'>,
  target: Phaser.GameObjects.Sprite,
): void {
  const camera = scene.cameras.main;
  camera.setBounds(left * TILE_SIZE, top * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
  camera.startFollow(target, true);
  const fit = (size: Phaser.Structs.Size): void => {
    camera.setZoom(chooseZoom({ width: size.width, height: size.height }));
  };
  fit(scene.scale.gameSize);
  scene.scale.on(Phaser.Scale.Events.RESIZE, fit);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, fit);
  });
}
