import Phaser from 'phaser';
import {
  chooseStart,
  decodeCity,
  withObstacles,
  type CityFile,
  type CityMap,
  type Position,
} from '../core/city-map';
import type { HeroLook } from '../core/hero';
import { step, STEP_DURATION_MS, type PlayerPlace } from '../core/movement';
import { chooseZoom, TILE_SIZE } from '../core/viewport';
import { drawPerson, type Person } from './person-sprite';
import { createPlayer, showPlayer } from './player-sprite';
import { TargetMarkers } from './target-markers';
import { WalkInput } from './walk-input';

const MAP = 'city-map';
const TILES = 'city-tiles';
const SPRITES = 'city-sprites';
const FRAMES = 'city-frames';

export interface WalkOptions {
  readonly look: HeroLook;
  /** Residents, who stand still and cannot be walked through. */
  readonly people?: readonly Person[];
  /** Where to begin. Ignored when nobody can stand there. */
  readonly start?: Position & { readonly facing?: PlayerPlace['facing'] };
  /** Called with the first place and then on every tile the player enters. */
  readonly onPlayerMoved?: (place: PlayerPlace) => void;
}

interface Frame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The city the player walks through. The rules are in `src/core`; this class draws them. */
export class CityScene extends Phaser.Scene {
  private map!: CityMap;
  private player!: Phaser.GameObjects.Sprite;
  private walkInput!: WalkInput;
  private options!: WalkOptions;
  private place!: PlayerPlace;
  private previous!: PlayerPlace;
  /** Milliseconds since the current step began, or nothing when the player stands. */
  private stepTime: number | undefined;
  private readonly markers = new TargetMarkers();

  constructor() {
    super('city');
  }

  init(options: WalkOptions): void {
    this.options = options;
    this.stepTime = undefined;
  }

  /** Points at these tiles with a bobbing arrow. Can be called before the city has loaded. */
  markTargets(targets: readonly Position[]): void {
    this.markers.show(targets);
  }

  preload(): void {
    this.load.json(MAP, 'city/map.json');
    this.load.image(TILES, 'city/tiles.png');
    this.load.image(SPRITES, 'city/sprites.png');
    this.load.json(FRAMES, 'city/sprites.json');
  }

  create(): void {
    const { people = [] } = this.options;
    this.map = withObstacles(decodeCity(this.cache.json.get(MAP) as CityFile), people);
    this.drawGround();
    this.drawProps();
    for (const person of people) drawPerson(this, person);
    this.markers.attach(this);

    const { start, onPlayerMoved } = this.options;
    this.place = { ...chooseStart(this.map, start), facing: start?.facing ?? 'down' };
    this.previous = this.place;
    this.player = createPlayer(this, this.options.look);
    this.walkInput = new WalkInput(this);
    this.drawPlayer(1);

    const camera = this.cameras.main;
    const { left, top, width, height } = this.map;
    camera.setBounds(left * TILE_SIZE, top * TILE_SIZE, width * TILE_SIZE, height * TILE_SIZE);
    camera.startFollow(this.player, true);
    this.fitScreen(this.scale.gameSize);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitScreen);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.fitScreen);
    });
    onPlayerMoved?.(this.place);
  }

  override update(_time: number, delta: number): void {
    const elapsed = (this.stepTime ?? 0) + delta;
    if (this.stepTime !== undefined && elapsed < STEP_DURATION_MS) {
      this.stepTime = elapsed;
      this.drawPlayer(elapsed / STEP_DURATION_MS);
      return;
    }
    // Time left over from the finished step goes to the next one, so walking keeps an even pace.
    const leftover =
      this.stepTime === undefined ? 0 : (elapsed - STEP_DURATION_MS) % STEP_DURATION_MS;
    this.beginStep(leftover);
  }

  private beginStep(leftover: number): void {
    const wanted = this.walkInput.wanted(this.player, TILE_SIZE);
    const next = step(this.map, this.place, wanted);
    const moves = next.x !== this.place.x || next.y !== this.place.y;
    this.previous = this.place;
    this.place = next;
    this.stepTime = moves ? leftover : undefined;
    showPlayer(this.player, next.facing, moves);
    this.drawPlayer(moves ? leftover / STEP_DURATION_MS : 1);
    if (moves) this.options.onPlayerMoved?.(next);
  }

  /** Draws the player between the previous tile and the current one. */
  private drawPlayer(progress: number): void {
    const x = Phaser.Math.Linear(this.previous.x, this.place.x, progress);
    const y = Phaser.Math.Linear(this.previous.y, this.place.y, progress);
    this.player.setPosition((x + 0.5) * TILE_SIZE, (y + 1) * TILE_SIZE);
    this.player.setDepth(this.player.y);
  }

  private drawGround(): void {
    const { left, top, layers } = this.map;
    for (const data of [layers.ground, layers.buildings, layers.edges]) {
      const tilemap = this.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
      const tiles = tilemap.addTilesetImage(TILES);
      if (!tiles) throw new Error('The city tiles are missing');
      tilemap
        .createLayer(0, tiles, left * TILE_SIZE, top * TILE_SIZE)
        // Below every prop: their depth is their y, which can be negative.
        .setDepth(Number.MIN_SAFE_INTEGER);
    }
  }

  private drawProps(): void {
    const texture = this.textures.get(SPRITES);
    const frames = this.cache.json.get(FRAMES) as Record<string, Frame>;
    for (const [name, { x, y, width, height }] of Object.entries(frames)) {
      texture.add(name, 0, x, y, width, height);
    }
    for (const { kind, x, y } of this.map.props) {
      const bottom = (y + 1) * TILE_SIZE;
      this.add
        .image((x + 0.5) * TILE_SIZE, bottom, SPRITES, kind)
        .setOrigin(0.5, 1)
        .setDepth(bottom);
    }
  }

  private readonly fitScreen = ({ width, height }: Phaser.Structs.Size): void => {
    this.cameras.main.setZoom(chooseZoom({ width, height }));
  };
}
