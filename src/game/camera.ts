import Phaser from 'phaser';
import type { Room } from '../core/room';
import type { CityMap } from '../core/city-map';
import { chooseRoomZoom, chooseZoom, TILE_SIZE, type Size } from '../core/viewport';

/** Keeps the target in the middle and the zoom right for any window, until the scene ends. */
export function followOnMap(
  scene: Phaser.Scene,
  { left, top, width, height }: CityMap,
  target: Phaser.GameObjects.Sprite,
): void {
  const camera = scene.cameras.main;
  camera.setBounds(left * TILE_SIZE, top * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
  camera.startFollow(target, true);
  onEverySize(scene, (size) => {
    camera.setZoom(chooseZoom(size));
  });
}

/** Shows a whole room in the middle of the window. */
export function showRoom(scene: Phaser.Scene, room: Room): void {
  const camera = scene.cameras.main;
  onEverySize(scene, (size) => {
    camera
      .setZoom(chooseRoomZoom(size, room))
      .centerOn((room.width * TILE_SIZE) / 2, (room.height * TILE_SIZE) / 2);
  });
}

function onEverySize(scene: Phaser.Scene, fit: (size: Size) => void): void {
  const listener = ({ width, height }: Phaser.Structs.Size): void => {
    fit({ width, height });
  };
  listener(scene.scale.gameSize);
  scene.scale.on(Phaser.Scale.Events.RESIZE, listener);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.scale.off(Phaser.Scale.Events.RESIZE, listener);
  });
}
