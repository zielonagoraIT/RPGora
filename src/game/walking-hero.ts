import type Phaser from 'phaser';
import type { WalkMap, Position } from '../core/city-map';
import type { HatId } from '../core/gear';
import type { HeroLook } from '../core/hero';
import { step, stepAround, type Pace, type PlayerPlace } from '../core/movement';
import { TILE_SIZE } from '../core/viewport';
import { seenAt, standAt, walk, type Walker } from '../core/walker';
import { createPlayer, showPlayer } from './player-sprite';
import { WalkInput } from './walk-input';

/** How the hero looks today. */
export interface Outfit {
  readonly look: HeroLook;
  readonly hat?: HatId | undefined;
}

interface WalkingHeroOptions extends Outfit {
  readonly place: PlayerPlace;
  readonly pace: Pace;
  /** Walks around people, lamps and benches. Off where leaning on things does something. */
  readonly passesObstacles?: boolean;
}

/** The hero on any map, steered by the player: the city, or the inside of a building. */
export class WalkingHero {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly map: WalkMap;
  private readonly input: WalkInput;
  private readonly pace: Pace;
  private readonly passesObstacles: boolean;
  private walker: Walker;
  private stepsInARow = 0;
  private leaning = false;
  /** Chosen when a step begins, so a change of pace never makes the hero jump. */
  private stepDuration: number;

  constructor(
    scene: Phaser.Scene,
    map: WalkMap,
    { look, hat, place, pace, passesObstacles = false }: WalkingHeroOptions,
  ) {
    this.map = map;
    this.pace = pace;
    this.passesObstacles = passesObstacles;
    this.stepDuration = pace(0);
    this.sprite = createPlayer(scene, look, { hat });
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
    return seenAt(this.walker, this.stepDuration);
  }

  /** True while the player wants to walk where something stands in the way. */
  get isLeaning(): boolean {
    return this.leaning;
  }

  private next(place: PlayerPlace): PlayerPlace {
    const { directions, goesFurther } = this.input.wanted(this.sprite, TILE_SIZE);
    const move = this.passesObstacles && goesFurther ? stepAround : step;
    const next = move(this.map, place, directions);
    this.leaning = directions.length > 0 && next.x === place.x && next.y === place.y;
    return next;
  }

  /** Returns true when the hero has just entered another tile. */
  update(delta: number): boolean {
    const from = this.walker.place;
    this.walker = walk(this.walker, delta, this.stepDuration, (place) => this.next(place));
    const moved = from.x !== this.place.x || from.y !== this.place.y;
    if (moved) this.stepDuration = this.pace(this.stepsInARow++);
    if (this.walker.stepTime === undefined) this.stepsInARow = 0;
    this.draw();
    return moved;
  }

  moveTo(place: PlayerPlace): void {
    this.walker = standAt(place);
    this.stepsInARow = 0;
    this.draw();
  }

  private draw(): void {
    const { x, y } = this.position;
    showPlayer(this.sprite, this.place.facing, this.walker.stepTime !== undefined);
    this.sprite.setPosition((x + 0.5) * TILE_SIZE, (y + 1) * TILE_SIZE).setDepth(this.sprite.y);
  }
}
