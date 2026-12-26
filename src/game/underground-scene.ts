import Phaser from 'phaser';
import type { Position, WalkMap } from '../core/city-map';
import { createFight, type OpponentPost } from '../core/combat';
import type { FoodPost } from '../core/food';
import type { HatId } from '../core/gear';
import { neighbour, quicker, steadyPace, type Facing, type PlayerPlace } from '../core/movement';
import { readRoom, type Room } from '../core/room';
import type { Walls } from '../core/room-art';
import { LAMP_RADIUS } from '../core/light';
import { showRoom } from './camera';
import { Darkness } from './darkness';
import { FightLayer, type FightOptions } from './fight-layer';
import { dressPlayer } from './player-sprite';
import { drawRoom } from './room-drawing';
import { WalkingHero, type Outfit } from './walking-hero';

export interface UndergroundOptions extends FightOptions, Outfit {
  /** The cellar as it is now, drawn as text. */
  readonly rows: readonly string[];
  readonly walls: Walls;
  /** Where the hero comes in, and rests after a lost fight. */
  readonly start: PlayerPlace;
  readonly opponents: readonly OpponentPost[];
  readonly food: readonly FoodPost[];
  /** How far the lantern shines in a dark cellar. Missing where there is light. */
  readonly lanternRadius?: number | undefined;
  /** Called with the first place and then on every tile the hero enters. */
  readonly onMoved: (place: Position) => void;
  /** Called when the hero leans on a barrel. */
  readonly onPush: (barrel: Position, facing: Facing) => void;
  /** Called when the hero walks onto the stairs or into a passage. */
  readonly onLeft: (by: Position) => void;
}

const LEAN_TIME = 140;

/** A cellar to explore. What a lever or a crack does is decided outside; this class shows it. */
export class UndergroundScene extends Phaser.Scene {
  private options!: UndergroundOptions;
  private room!: Room;
  private drawn: Phaser.GameObjects.Image[] = [];
  private hero!: WalkingHero;
  private fight!: FightLayer;
  private darkness?: Darkness | undefined;
  private over = false;
  /** How long the hero has been leaning on a barrel. */
  private leaning = 0;

  constructor() {
    super('underground');
  }

  init(options: UndergroundOptions): void {
    this.options = options;
    this.over = false;
  }

  /** Changes the hat during the visit. */
  dressHero(hat: HatId | undefined): void {
    dressPlayer(this, this.options.look, { hat });
  }

  create(): void {
    const { rows, start, look, hat, toy, powers, opponents, food } = this.options;
    const { onFightChanged, onFightEvent } = this.options;
    this.room = readRoom(rows);
    this.drawn = drawRoom(this, this.room, this.options.walls);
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
      place: start,
      pace: quicker(steadyPace, powers?.haste ?? 0),
    });
    this.darkness = this.options.lanternRadius ? new Darkness(this, this.room) : undefined;
    this.shine();
    showRoom(this, this.room, this.hero.sprite);
    this.fight = new FightLayer(this, map, createFight(opponents, toy, powers, food), {
      ...(onFightChanged && { onFightChanged }),
      onFightEvent: (event) => {
        // A lost fight costs only the way from the door. Whatever was opened stays open.
        if (event.type === 'hero-tired') {
          this.hero.moveTo(start);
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
  change(rows: readonly string[], quietly = false): void {
    for (const image of this.drawn) image.destroy();
    this.room = readRoom(rows);
    this.drawn = drawRoom(this, this.room, this.options.walls);
    if (!quietly) this.cameras.main.shake(150, 0.003);
    this.shine();
  }

  /** A moment of leaning, so that nobody moves a barrel by walking into it by mistake. */
  private push(delta: number): void {
    const { facing } = this.hero.place;
    const ahead = neighbour(this.hero.place, facing);
    const isBarrel = this.room.tiles[ahead.y]?.[ahead.x] === 'loose-barrel';
    this.leaning = isBarrel && this.hero.isLeaning ? this.leaning + delta : 0;
    if (this.leaning < LEAN_TIME) return;
    this.leaning = 0;
    this.options.onPush(ahead, facing);
  }

  private shine(): void {
    const { lanternRadius } = this.options;
    if (!this.darkness || !lanternRadius) return;
    const lamps = this.room.tiles.flatMap((row, y) =>
      row.flatMap((tile, x) => (tile === 'lit-lamp' ? [{ x, y, radius: LAMP_RADIUS }] : [])),
    );
    this.darkness.shine(this.hero.position, lanternRadius, lamps);
  }

  override update(_time: number, delta: number): void {
    if (this.over) return;
    const moved = this.hero.update(delta);
    this.push(delta);
    const { x, y, facing } = this.hero.place;
    if (moved) {
      const tile = this.room.tiles[y]?.[x];
      if (tile === 'stairs' || tile === 'passage') {
        this.over = true;
        this.options.onLeft({ x, y });
        return;
      }
      this.options.onMoved({ x, y });
    }
    this.shine();
    this.fight.update(this.hero.sprite, { ...this.hero.position, facing }, delta);
  }
}
