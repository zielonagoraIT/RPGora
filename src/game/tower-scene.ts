import Phaser from 'phaser';
import { impostorPost, towerRoom } from '../content/tower';
import { neighbour, quicker, steadyPace } from '../core/movement';
import type { Opponent } from '../core/combat';
import { chameleon, fighterColours } from '../core/fighter-art';
import { continueAfterPuzzle, createImpostorFight, MASKS } from '../core/impostor';
import { findTile, readRoom, type Room, type RoomTile } from '../core/room';
import { barrel, roomArt, roomColours } from '../core/room-art';
import { TILE_SIZE } from '../core/viewport';
import { showRoom } from './camera';
import { FightLayer, type FightOptions } from './fight-layer';
import { addDrawing } from './fight-textures';
import { isGamePaused } from './pause';
import { WalkingHero, type Outfit } from './walking-hero';

const CHAMELEON = 'chameleon';
const BARREL = 'room-barrel-front';
const FLOOR_DEPTH = Number.MIN_SAFE_INTEGER;
/** Long enough to see who was under the masks, or to notice that life has run out. */
const TIME_TO_LEAVE = { won: 3200, lost: 900 };

const roomTexture = (tile: RoomTile): string => `room-${tile}`;

export interface TowerOptions extends FightOptions, Outfit {
  /** 0 to 2: how many masks came off during earlier visits. */
  readonly masksOff: number;
  /**
   * Shows the puzzle that holds this mask, counted from 0, and tells whether the answer was right.
   * The tower stands still until then. After a wrong answer the same mask is asked again later.
   */
  readonly askPuzzle: (mask: number) => Promise<boolean>;
  /** Called with 1 to 3. Worth saving at once: a lost fight never puts a mask back. */
  readonly onMaskOff: (masksOff: number) => void;
  readonly onWon: () => void;
  readonly onLost: () => void;
}

/** The fight with Podszywacz inside the tower. */
export class TowerScene extends Phaser.Scene {
  private options!: TowerOptions;
  private hero!: WalkingHero;
  private fight!: FightLayer;
  private asking = false;
  private over = false;

  constructor() {
    super('tower');
  }

  init(options: TowerOptions): void {
    this.options = options;
    this.asking = false;
    this.over = false;
  }

  create(): void {
    const room = readRoom(towerRoom);
    this.drawRoom(room);
    const place = { ...neighbour(findTile(room, 'door'), 'up'), facing: 'up' } as const;
    this.hero = new WalkingHero(this, room, {
      look: this.options.look,
      hat: this.options.hat,
      place,
      pace: quicker(steadyPace, this.options.powers?.haste ?? 0),
    });
    showRoom(this, room, this.hero.sprite);
    const { masksOff, toy, powers, onFightChanged, onFightEvent } = this.options;
    const fight = createImpostorFight(impostorPost, masksOff, toy, powers);
    this.fight = new FightLayer(this, room, fight, {
      ...(onFightChanged && { onFightChanged }),
      onFightEvent: (event) => {
        onFightEvent?.(event);
        if (event.type === 'opponent-gave-up') void this.ask(event.opponent);
        if (event.type === 'hero-tired') this.leave('lost');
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
    this.hero.update(delta);
    const { facing } = this.hero.place;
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
    if (masksOff < MASKS) return;
    this.fight.reveal(paused.id, CHAMELEON);
    this.leave('won');
  }

  private leave(result: keyof typeof TIME_TO_LEAVE): void {
    this.over = true;
    const time = TIME_TO_LEAVE[result];
    const fade = 500;
    this.time.delayedCall(time - fade, () => {
      this.cameras.main.fadeOut(fade);
    });
    this.time.delayedCall(time, () => {
      if (result === 'won') this.options.onWon();
      else this.options.onLost();
    });
  }

  private drawRoom({ tiles }: Room): void {
    addDrawing(this, CHAMELEON, chameleon, fighterColours);
    addDrawing(this, BARREL, barrel, roomColours);
    for (const [tile, drawing] of Object.entries(roomArt)) {
      addDrawing(this, roomTexture(tile as RoomTile), drawing, roomColours);
    }
    tiles.forEach((row, y) => {
      row.forEach((tile, x) => {
        if (tile === 'nothing') return;
        const [left, top] = [x * TILE_SIZE, y * TILE_SIZE];
        this.add.image(left, top, roomTexture(tile)).setOrigin(0).setDepth(FLOOR_DEPTH);
        if (tile !== 'barrel') return;
        this.add
          .image(left, top, BARREL)
          .setOrigin(0)
          .setDepth(top + TILE_SIZE);
      });
    });
  }
}
