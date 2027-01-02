import Phaser from 'phaser';
import { isBoss } from '../core/boss';
import type { WalkMap, Position } from '../core/city-map';
import {
  advanceFight,
  changePowers,
  chooseToy,
  isFighting,
  layLure,
  opponentKinds,
  opponentPosition,
  restartFight,
  throwToy,
  type Fight,
  type FightEvent,
  type HeroPowers,
  type Opponent,
  type Shot,
} from '../core/combat';
import { canLure, FULL_ENERGY } from '../core/food';
import type { Facing } from '../core/movement';
import { SKETCH_SCALE } from '../core/sketch';
import type { InHand, ToyId } from '../core/toys';
import { TILE_SIZE } from '../core/viewport';
import {
  createFightTextures,
  fighterTexture,
  foodTexture,
  PAPER_PLANE,
  shotTexture,
} from './fight-textures';

/** Sent through the game's own events by the button on the screen, see `create-game.ts`. */
export const THROW_EVENT = 'throw-toy';
export const CHOOSE_EVENT = 'choose-toy';
export const LURE_EVENT = 'lay-lure';
export const POWERS_EVENT = 'change-powers';

/** What the panel outside the canvas shows. */
export interface FightReport {
  readonly fighting: boolean;
  readonly life: number;
  /** Life of a rested hero. */
  readonly fullLife: number;
  /** Tenths of full energy left after sweets, 0 to 10. */
  readonly energy: number;
  /** Bunches of grapes in the bag. */
  readonly grapes: number;
  /** False also while the last bunch is still on the ground. */
  readonly canLure: boolean;
}

export interface FightOptions {
  /** The toy the hero comes with. */
  readonly toy?: InHand | undefined;
  readonly powers?: HeroPowers;
  /** Called at the start and whenever the report changes. */
  readonly onFightChanged?: (report: FightReport) => void;
  readonly onFightEvent?: (event: FightEvent) => void;
}

const FRAME_TIME = 180;
const BAR_WIDTH = 14;
/** Shots fly at chest height, above the tile they are counted on. */
const CHEST = TILE_SIZE * 0.4;
const ABOVE_EVERYTHING = Number.MAX_SAFE_INTEGER;

const centreOf = ({ x, y }: Position) => ({ x: (x + 0.5) * TILE_SIZE, y: (y + 1) * TILE_SIZE });

/** Draws a fight and passes the player's throws to the rules in `src/core/combat.ts`. */
export class FightLayer {
  private fight: Fight;
  private readonly scene: Phaser.Scene;
  private readonly map: WalkMap;
  private readonly listeners: FightOptions;
  private readonly sprites = new Map<number, Phaser.GameObjects.Image>();
  private readonly food: Phaser.GameObjects.Image[] = [];
  private readonly lure: Phaser.GameObjects.Image;
  private readonly shots: Phaser.GameObjects.Image[] = [];
  private readonly bars: Phaser.GameObjects.Graphics;
  private report: FightReport | undefined;
  private wantsThrow = false;
  private wantsLure = false;
  private spaceHeld = false;

  constructor(scene: Phaser.Scene, map: WalkMap, fight: Fight, listeners: FightOptions) {
    this.scene = scene;
    this.map = map;
    this.fight = fight;
    this.listeners = listeners;
    createFightTextures(scene);
    this.bars = scene.add.graphics().setDepth(ABOVE_EVERYTHING);
    this.lure = scene.add
      .image(0, 0, foodTexture('grapes'))
      .setOrigin(0.5, 1)
      .setScale(SKETCH_SCALE);
    this.listen();
    this.draw();
    this.tell();
  }

  /** The part by which the hero walks quicker than most. */
  get haste(): number {
    return this.fight.powers.haste;
  }

  update(hero: Phaser.GameObjects.Sprite, at: Position & { facing: Facing }, delta: number): void {
    if (this.wantsThrow || this.spaceHeld) {
      this.fight = throwToy(this.fight, this.map, at);
      this.wantsThrow = false;
    }
    if (this.wantsLure) {
      this.fight = layLure(this.fight, at);
      this.wantsLure = false;
    }
    const { fight, events } = advanceFight(this.fight, this.map, at, delta);
    this.fight = fight;
    for (const event of events) this.show(event);
    if (events.some(({ type }) => type === 'hero-tired')) this.fight = restartFight(fight);
    this.draw();
    // Blinks while nothing can bump the hero.
    hero.setAlpha(this.fight.heroSafe > 0 && Math.floor(this.fight.heroSafe / 110) % 2 ? 0.35 : 1);
    this.tell();
    // Last, because a listener may end the scene.
    for (const event of events) this.listeners.onFightEvent?.(event);
  }

  /** True when nobody is left to fight. */
  get isOver(): boolean {
    return this.fight.opponents.length === 0;
  }

  /** Lets a scene with its own rules, such as a room with a boss, change the fight. */
  change(next: (fight: Fight) => Fight): void {
    const before = this.fight.opponents;
    this.fight = next(this.fight);
    const staying = new Set(this.fight.opponents.map(({ id }) => id));
    for (const opponent of before) if (!staying.has(opponent.id)) this.leave(opponent);
    this.draw();
    this.tell();
  }

  /** Shows who an opponent really was, with a small jump of surprise. */
  reveal(id: number, texture: string): void {
    const sprite = this.sprites.get(id);
    if (!sprite) return;
    this.sprites.delete(id);
    sprite.setTexture(texture);
    this.scene.tweens.add({
      targets: sprite,
      y: sprite.y - 6,
      duration: 160,
      yoyo: true,
      repeat: 2,
    });
  }

  private tell(): void {
    const { heroLife: life, powers, pantry } = this.fight;
    const next: FightReport = {
      fighting: isFighting(this.fight),
      life,
      fullLife: powers.life,
      energy: Math.ceil((pantry.energy / FULL_ENERGY) * 10),
      grapes: pantry.grapes,
      canLure: canLure(pantry),
    };
    const old = this.report;
    const parts = Object.keys(next) as (keyof FightReport)[];
    if (old && parts.every((part) => next[part] === old[part])) return;
    this.report = next;
    this.listeners.onFightChanged?.(next);
  }

  private show(event: FightEvent): void {
    if (event.type === 'opponent-hit') {
      const sprite = this.sprites.get(event.id);
      if (!sprite) return;
      this.scene.tweens.add({
        targets: sprite,
        scaleX: 1.3 * SKETCH_SCALE,
        scaleY: 0.75 * SKETCH_SCALE,
        duration: 70,
        yoyo: true,
      });
    } else if (event.type === 'opponent-gave-up') {
      this.leave(event.opponent);
    } else if (event.type === 'hero-bumped' || event.type === 'hero-tired') {
      this.scene.cameras.main.shake(120, 0.004);
    }
  }

  /** Nobody vanishes: a pigeon flies off, a ghost floats away, a rat runs and spam becomes a paper plane. */
  private leave(opponent: Opponent): void {
    const { id, kind } = opponent;
    const sprite = this.sprites.get(id);
    // A boss only pauses, and the room decides what comes next.
    if (!sprite || isBoss(opponent)) return;
    this.sprites.delete(id);
    if (kind === 'spam') sprite.setTexture(PAPER_PLANE);
    this.scene.tweens.killTweensOf(sprite);
    sprite.setScale(SKETCH_SCALE).setDepth(ABOVE_EVERYTHING).setFlipX(false);
    this.scene.tweens.add({
      targets: sprite,
      x: sprite.x - TILE_SIZE * 7,
      y: kind === 'rat' ? sprite.y : sprite.y - TILE_SIZE * 7,
      alpha: 0,
      duration: 1400,
      ease: 'Quad.easeIn',
      onComplete: () => {
        sprite.destroy();
      },
    });
  }

  private draw(): void {
    this.bars.clear();
    for (const opponent of this.fight.opponents) this.drawOpponent(opponent);
    this.drawFood();
    this.drawShots();
  }

  private drawFood(): void {
    const { foods, lure } = this.fight.pantry;
    foods.forEach((food, index) => {
      const { x, y } = centreOf(food);
      this.food[index] ??= this.scene.add
        .image(x, y - 2, foodTexture(food.kind))
        .setOrigin(0.5, 1)
        .setScale(SKETCH_SCALE)
        .setDepth(y - 1);
      this.food[index].setVisible(food.backIn === 0);
    });
    this.lure.setVisible(lure !== undefined);
    if (!lure) return;
    const { x, y } = centreOf(lure);
    this.lure.setPosition(x, y).setDepth(y - 1);
  }

  private drawOpponent(opponent: Opponent): void {
    const { id, kind, walker, life, alert } = opponent;
    const { x, y } = centreOf(opponentPosition(opponent));
    const moving = walker.stepTime !== undefined;
    const frame = moving ? Math.floor(this.scene.time.now / FRAME_TIME) % 2 : 0;
    const sprite =
      this.sprites.get(id) ??
      this.scene.add.image(x, y, fighterTexture(opponent, 0)).setScale(SKETCH_SCALE);
    this.sprites.set(id, sprite);
    sprite
      .setTexture(fighterTexture(opponent, frame))
      .setOrigin(0.5, 1)
      .setPosition(x, y)
      .setDepth(y)
      // Drawn facing left.
      .setFlipX(walker.place.facing === 'right');
    if (alert)
      this.drawBar(x, y - sprite.height * SKETCH_SCALE - 4, life / opponentKinds[kind].life);
  }

  private drawBar(x: number, y: number, part: number): void {
    const left = Math.round(x - BAR_WIDTH / 2);
    const top = Math.round(y);
    this.bars.fillStyle(0x2e2836).fillRect(left - 1, top - 1, BAR_WIDTH + 2, 4);
    this.bars.fillStyle(0xecb73f).fillRect(left, top, Math.ceil(BAR_WIDTH * part), 2);
  }

  private drawShots(): void {
    this.fight.shots.forEach((shot, index) => {
      const { x, y } = centreOf(shot);
      this.shots[index] ??= this.scene.add
        .image(0, 0, shotTexture(shot.kind))
        .setScale(SKETCH_SCALE);
      this.shots[index]
        .setTexture(shotTexture(shot.kind))
        .setRotation(this.turnOf(shot))
        .setPosition(x, y - CHEST)
        .setDepth(y)
        .setVisible(true);
    });
    for (const unused of this.shots.slice(this.fight.shots.length)) unused.setVisible(false);
  }

  private turnOf({ kind, dx, dy }: Shot): number {
    if (kind === 'boomerang' || kind === 'yoyo') return this.scene.time.now / 60;
    // Drawn flying left.
    return kind === 'darts' ? Math.atan2(-dy, -dx) : 0;
  }

  private listen(): void {
    const choose = (toy: ToyId): void => {
      this.fight = chooseToy(this.fight, toy);
    };
    const change = (powers: HeroPowers): void => {
      this.change((fight) => changePowers(fight, powers));
    };
    const order = (): void => {
      this.wantsThrow = !this.scene.scene.isPaused();
    };
    const lay = (): void => {
      this.wantsLure = !this.scene.scene.isPaused();
    };
    // Space would also press a button that has the keyboard focus, such as the menu.
    const press = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || this.scene.scene.isPaused()) return;
      event.preventDefault();
      this.spaceHeld = true;
      this.wantsThrow = true;
    };
    const release = (event: KeyboardEvent): void => {
      if (event.code !== 'Space' || !this.spaceHeld) return;
      event.preventDefault();
      this.spaceHeld = false;
    };
    const releaseAll = (): void => {
      this.spaceHeld = false;
    };
    this.scene.game.events.on(THROW_EVENT, order);
    this.scene.game.events.on(CHOOSE_EVENT, choose);
    this.scene.game.events.on(LURE_EVENT, lay);
    this.scene.game.events.on(POWERS_EVENT, change);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', release);
    window.addEventListener('blur', releaseAll);
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene.game.events.off(THROW_EVENT, order);
      this.scene.game.events.off(CHOOSE_EVENT, choose);
      this.scene.game.events.off(LURE_EVENT, lay);
      this.scene.game.events.off(POWERS_EVENT, change);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', release);
      window.removeEventListener('blur', releaseAll);
    });
  }
}
