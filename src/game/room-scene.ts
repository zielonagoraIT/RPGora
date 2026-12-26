import Phaser from 'phaser';
import { neighbour, quicker, steadyPace } from '../core/movement';
import { addBoss, continueAfterPuzzle, isBoss } from '../core/boss';
import { createFight, masksOf, type Opponent } from '../core/combat';
import { chameleon, fighterColours } from '../core/fighter-art';
import type { HatId } from '../core/gear';
import { findTile, readRoom, type Room, type RoomPlan } from '../core/room';
import { showRoom } from './camera';
import { FightLayer, type FightOptions } from './fight-layer';
import { addDrawing, fighterTexture } from './fight-textures';
import { isGamePaused } from './pause';
import { dressPlayer } from './player-sprite';
import { drawRoom } from './room-drawing';
import { WalkingHero, type Outfit } from './walking-hero';

const CHAMELEON = 'chameleon';
/** Long enough to see who was under the masks. */
const TIME_TO_LOOK = 2700;
/** Long enough to notice that life has run out. */
const TIME_TO_REST = 400;
const FADE = 500;
/** Quiet between the last guard and the boss. */
const TIME_BEFORE_BOSS = 1800;

const entranceOf = (room: Room) =>
  findTile(room, room.tiles.flat().includes('stairs') ? 'stairs' : 'door');

export interface RoomOptions extends FightOptions, Outfit {
  readonly plan: RoomPlan;
  /** True when everyone but the boss left during an earlier visit. */
  readonly guardsGone?: boolean;
  readonly onGuardsGone?: () => void;
  /** How many masks came off during earlier visits, always fewer than the boss has. */
  readonly masksOff: number;
  /**
   * Shows the puzzle that holds this mask, counted from 0, and tells whether the answer was right.
   * The room stands still until then. After a wrong answer the same mask is asked again later.
   */
  readonly askPuzzle: (mask: number) => Promise<boolean>;
  /** Called with 1 and more. Worth saving at once: a lost fight never puts a mask back. */
  readonly onMaskOff: (masksOff: number) => void;
  /** Lets the boss tell the truth. The hero stays in the room until then, and leaves after it. */
  readonly onWon: () => Promise<void>;
  /** Called when a lost fight has taken the hero out of the room. */
  readonly onLost: () => void;
  /** Called when the hero is out after a win, or by the stairs. A room with a door has no stairs. */
  readonly onLeft: () => void;
}

/** A fight in a room: guards first, if there are any, and then a boss with puzzles. */
export class RoomScene extends Phaser.Scene {
  private options!: RoomOptions;
  private room!: Room;
  private hero!: WalkingHero;
  private fight!: FightLayer;
  private asking = false;
  private over = false;

  constructor() {
    super('room');
  }

  init(options: RoomOptions): void {
    this.options = options;
    this.asking = false;
    this.over = false;
  }

  /** Changes the hat during the visit. */
  dressHero(hat: HatId | undefined): void {
    dressPlayer(this, this.options.look, { hat });
  }

  create(): void {
    const { plan } = this.options;
    this.room = readRoom(plan.rows);
    const { room } = this;
    addDrawing(this, CHAMELEON, chameleon, fighterColours);
    drawRoom(this, room);
    const place = { ...neighbour(entranceOf(room), 'up'), facing: 'up' } as const;
    this.hero = new WalkingHero(this, room, {
      look: this.options.look,
      hat: this.options.hat,
      place,
      pace: quicker(steadyPace, this.options.powers?.haste ?? 0),
    });
    showRoom(this, room, this.hero.sprite);
    const { masksOff, guardsGone, toy, powers, onFightChanged, onFightEvent } = this.options;
    const guards = guardsGone ? [] : plan.guards;
    const boss = { ...plan.boss, masksOff };
    const fight = createFight(guards.length > 0 ? guards : [boss], toy, powers, plan.food);
    this.fight = new FightLayer(this, room, fight, {
      ...(onFightChanged && { onFightChanged }),
      onFightEvent: (event) => {
        onFightEvent?.(event);
        if (event.type === 'opponent-gave-up') {
          if (isBoss(event.opponent)) void this.ask(event.opponent);
          else if (this.fight.isOver) this.callBoss();
        }
        if (event.type === 'hero-tired') {
          this.over = true;
          this.time.delayedCall(TIME_TO_REST, () => {
            this.fadeAway(this.options.onLost);
          });
        }
      },
    });
    // Closing the menu resumes the game, but a puzzle on the screen still has to be answered.
    const keepWaiting = (): void => {
      if (this.asking) this.scene.pause();
    };
    this.events.on(Phaser.Scenes.Events.RESUME, keepWaiting);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, keepWaiting);
    });
    this.cameras.main.fadeIn(500);
  }

  override update(_time: number, delta: number): void {
    if (this.over || this.asking) return;
    const moved = this.hero.update(delta);
    const { x, y, facing } = this.hero.place;
    if (moved && this.room.tiles[y]?.[x] === 'stairs') {
      this.over = true;
      this.options.onLeft();
      return;
    }
    this.fight.update(this.hero.sprite, { ...this.hero.position, facing }, delta);
  }

  private async ask(paused: Opponent): Promise<void> {
    this.asking = true;
    this.scene.pause();
    const right = await this.options.askPuzzle(paused.masksOff);
    this.asking = false;
    if (!isGamePaused(this.game)) this.scene.resume();

    this.fight.change((fight) => continueAfterPuzzle(fight, paused, right));
    if (!right) return;
    const masksOff = paused.masksOff + 1;
    this.options.onMaskOff(masksOff);
    this.cameras.main.flash(250);
    if (masksOff < masksOf(paused.kind)) return;
    const { unmasked } = this.options.plan;
    this.fight.reveal(
      paused.id,
      unmasked === 'chameleon' ? CHAMELEON : fighterTexture({ kind: unmasked, masksOff: 0 }, 0),
    );
    this.over = true;
    this.time.delayedCall(TIME_TO_LOOK, () => {
      void this.options.onWon().then(() => {
        this.fadeAway(this.options.onLeft);
      });
    });
  }

  /** The last guard has gone. */
  private callBoss(): void {
    this.options.onGuardsGone?.();
    this.time.delayedCall(TIME_BEFORE_BOSS, () => {
      this.fight.change((fight) => addBoss(fight, this.options.plan.boss));
    });
  }

  private fadeAway(then: () => void): void {
    this.cameras.main.fadeOut(FADE);
    this.time.delayedCall(FADE, then);
  }
}
