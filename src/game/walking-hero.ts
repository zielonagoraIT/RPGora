import type Phaser from 'phaser';
import type { CityMap, Position } from '../core/city-map';
import type { HeroLook } from '../core/hero';
import { step, STEP_DURATION_MS, type PlayerPlace } from '../core/movement';
import { TILE_SIZE } from '../core/viewport';
import { seenAt, standAt, walk, type Walker } from '../core/walker';
import { createPlayer, showPlayer } from './player-sprite';
import { WalkInput } from './walk-input';

/** The hero on any map, steered by the player: the city, or the inside of a building. */
export class WalkingHero {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly map: CityMap;
  private readonly input: WalkInput;
  private walker: Walker;

  constructor(scene: Phaser.Scene, map: CityMap, look: HeroLook, place: PlayerPlace) {
    this.map = map;
    this.sprite = createPlayer(scene, look);
    this.input = new WalkInput(scene);
    this.walker = standAt(place);
    this.draw();
  }

  /** The tile the hero is on, or is just stepping onto. */
  get place(): PlayerPlace {
    return this.walker.place;
  }

  /** Where the hero is seen, usually between two tiles. */
  get position(): Position {
    return seenAt(this.walker, STEP_DURATION_MS);
  }

  /** Returns true when the hero has just entered another tile. */
  update(delta: number): boolean {
    const from = this.walker.place;
    this.walker = walk(this.walker, delta, STEP_DURATION_MS, (place) =>
      step(this.map, place, this.input.wanted(this.sprite, TILE_SIZE)),
    );
    this.draw();
    return from.x !== this.place.x || from.y !== this.place.y;
  }

  moveTo(place: PlayerPlace): void {
    this.walker = standAt(place);
    this.draw();
  }

  private draw(): void {
    const { x, y } = this.position;
    showPlayer(this.sprite, this.place.facing, this.walker.stepTime !== undefined);
    this.sprite.setPosition((x + 0.5) * TILE_SIZE, (y + 1) * TILE_SIZE).setDepth(this.sprite.y);
  }
}
