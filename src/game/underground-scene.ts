import Phaser from 'phaser';
import type { Position, WalkMap } from '../core/city-map';
import { createFight, type OpponentPost } from '../core/combat';
import type { FoodPost } from '../core/food';
import { neighbour, quicker, steadyPace, type PlayerPlace } from '../core/movement';
import { findTile, readRoom, type Room } from '../core/room';
import { showRoom } from './camera';
import { FightLayer, type FightOptions } from './fight-layer';
import { drawRoom } from './room-drawing';
import { WalkingHero, type Outfit } from './walking-hero';

export interface UndergroundOptions extends FightOptions, Outfit {
  /** The cellar as it is now, drawn as text. */
  readonly rows: readonly string[];
  readonly opponents: readonly OpponentPost[];
  readonly food: readonly FoodPost[];
  /** Called with the first place and then on every tile the hero enters. */
  readonly onMoved: (place: Position) => void;
  /** Called when the hero walks out by the stairs. */
  readonly onLeft: () => void;
}

/** A cellar to explore. What a lever or a crack does is decided outside; this class shows it. */
export class UndergroundScene extends Phaser.Scene {
  private options!: UndergroundOptions;
  private room!: Room;
  private drawn: Phaser.GameObjects.Image[] = [];
  private hero!: WalkingHero;
  private fight!: FightLayer;
  private over = false;

  constructor() {
    super('underground');
  }

  init(options: UndergroundOptions): void {
    this.options = options;
    this.over = false;
  }

  create(): void {
    const { rows, look, hat, toy, powers, opponents, food } = this.options;
    const { onFightChanged, onFightEvent } = this.options;
    this.room = readRoom(rows);
    this.drawn = drawRoom(this, this.room);
    // Gates move while the hero and the opponents walk, so they always ask for the present room.
    const present = (): Room => this.room;
    const map: WalkMap = {
      left: 0,
      top: 0,
      get blocked() {
        return present().blocked;
      },
    };
    this.hero = new WalkingHero(this, map, {
      look,
      hat,
      place: this.entrance,
      pace: quicker(steadyPace, powers?.haste ?? 0),
    });
    showRoom(this, this.room, this.hero.sprite);
    this.fight = new FightLayer(this, map, createFight(opponents, toy, powers, food), {
      ...(onFightChanged && { onFightChanged }),
      onFightEvent: (event) => {
        // A lost fight costs only the way from the stairs. Whatever was opened stays open.
        if (event.type === 'hero-tired') {
          this.hero.moveTo(this.entrance);
          this.cameras.main.fadeIn(900);
          this.options.onMoved(this.hero.place);
        }
        onFightEvent?.(event);
      },
    });
    this.cameras.main.fadeIn(500);
    this.options.onMoved(this.hero.place);
  }

  /** Shows the cellar after something in it has moved. */
  change(rows: readonly string[]): void {
    for (const image of this.drawn) image.destroy();
    this.room = readRoom(rows);
    this.drawn = drawRoom(this, this.room);
    this.cameras.main.shake(150, 0.003);
  }

  override update(_time: number, delta: number): void {
    if (this.over) return;
    const moved = this.hero.update(delta);
    const { x, y, facing } = this.hero.place;
    if (moved) {
      if (this.room.tiles[y]?.[x] === 'stairs') {
        this.over = true;
        this.options.onLeft();
        return;
      }
      this.options.onMoved({ x, y });
    }
    this.fight.update(this.hero.sprite, { ...this.hero.position, facing }, delta);
  }

  /** Beside the stairs. */
  private get entrance(): PlayerPlace {
    return { ...neighbour(findTile(this.room, 'stairs'), 'up'), facing: 'up' };
  }
}
