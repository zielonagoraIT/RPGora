import Phaser from 'phaser';
import { DETAIL } from '../core/brush';
import { cityFile } from '../core/city-files';
import {
  chooseStart,
  decodeCity,
  exactDistance,
  withObstacles,
  type CityFile,
  type CityMap,
  type Position,
} from '../core/city-map';
import { cityOpponents } from '../content/combat';
import { cityFood } from '../content/food';
import { districtOf, oldTown, type District } from '../content/districts';
import { addOpponents, createFight, type OpponentPost } from '../core/combat';
import { isInside } from '../core/districts';
import type { HatId } from '../core/gear';
import {
  energeticPace,
  quicker,
  ridingPace,
  runningPace,
  steadyPace,
  type PlayerPlace,
} from '../core/movement';
import { OVERVIEW_DETAIL, TILE_SIZE } from '../core/viewport';
import { followOnMap } from './camera';
import { FightLayer, type FightOptions } from './fight-layer';
import { drawPerson, type Person } from './person-sprite';
import { dressPlayer } from './player-sprite';
import { GroundMarkers, type GroundThing } from './ground-markers';
import { SeeThroughProps } from './see-through-props';
import { StreetLayer, type OnCaught, type StreetSight } from './street-layer';
import { HouseLayer } from './house-layer';
import { Scenery, type SceneryProp } from './scenery';
import { TargetMarkers } from './target-markers';
import { WalkingHero, type Outfit } from './walking-hero';

const TILES = 'city-tiles';
const SPRITES = 'city-sprites';
const FRAMES = 'city-frames';

/** What lies on the ground is below every prop: their depth is their y, which can be negative. */
const GROUND_DEPTH = Number.MIN_SAFE_INTEGER;

/** A busy server gets this long to rest before the city asks for the missing files again. */
const RETRY_PAUSE = 2000;

export interface WalkOptions extends FightOptions, Outfit {
  /** Residents, who stand still and cannot be walked through. */
  readonly people?: readonly Person[];
  /** Where to begin. Ignored when nobody can stand there. */
  readonly start?: Position & { readonly facing?: PlayerPlace['facing'] };
  /** Where the bus stands that has just brought the hero. */
  readonly bus?: Position | undefined;
  /** The hero rides a skateboard wherever nobody stands in the way. */
  readonly riding?: boolean;
  /** Called with the first place and then on every tile the player enters. */
  readonly onPlayerMoved?: (place: PlayerPlace) => void;
  /** Called each time a file of the city could not be loaded and will be asked for again. */
  readonly onLoadingAgain?: () => void;
}

interface Frame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The city the player walks through. The rules are in `src/core`; this class draws them. */
export class CityScene extends Phaser.Scene {
  private district: District = oldTown;
  private map!: CityMap;
  private hero!: WalkingHero;
  private houses!: HouseLayer;
  private fight!: FightLayer;
  private options!: WalkOptions;
  private fighting = false;
  private energetic = false;
  private riding = false;
  private hat: HatId | undefined;
  /** Whether the hero is drawn on the skateboard now. */
  private onSkateboard = false;
  private readonly markers = new TargetMarkers();
  private readonly postcards = new GroundMarkers();
  private readonly finds = new GroundMarkers();
  private readonly street = new StreetLayer();
  private readonly scenery = new Scenery(SPRITES);
  private readonly seeThrough = new SeeThroughProps();
  /** Opponents brought by a quest, and where the hero rests after losing to them. */
  private guests: readonly OpponentPost[] = [];
  private guestsRest: Position | undefined;
  /** Those who have come since the city opened, so nobody chased away comes again. */
  private readonly arrived = new Set<OpponentPost>();
  private open = false;

  constructor() {
    super('city');
  }

  init(options: WalkOptions): void {
    this.options = options;
    this.district = districtOf(options.start ?? oldTown.start);
    this.riding = options.riding ?? false;
    this.hat = options.hat;
    this.onSkateboard = false;
    this.arrived.clear();
    this.open = false;
  }

  /**
   * Points at these tiles with a bobbing arrow, and at `next` also with one beside the hero. Can
   * be called before the city has loaded.
   */
  markTargets(targets: readonly Position[], next?: Position): void {
    this.markers.show(targets, next);
  }

  /** Shows a card lying on each of these tiles. Can be called before the city has loaded. */
  markPostcards(places: readonly Position[]): void {
    this.postcards.show(places.map(({ x, y }) => ({ kind: 'postcard', x, y })));
  }

  /** Shows chests and little figures. Can be called before the city has loaded. */
  markFinds(things: readonly GroundThing[]): void {
    this.finds.show(things);
  }

  /** Shows the little scenes on the street. Can be called before the city has loaded. */
  showStreet(sights: readonly StreetSight[], onCaught: OnCaught): void {
    this.street.show(sights, onCaught);
  }

  /** Shows what a quest has changed in the city. Can be called before the city has loaded. */
  showScenery(props: readonly SceneryProp[]): void {
    this.scenery.show(props);
  }

  /** Can be called before the city has loaded, and again with the same opponents. */
  bringOpponents(posts: readonly OpponentPost[], rest: Position): void {
    this.guests = posts;
    this.guestsRest = rest;
    if (this.open) this.letGuestsIn();
  }

  private letGuestsIn(): void {
    const coming = this.guests.filter(
      (post) => !this.arrived.has(post) && isInside(this.district, post),
    );
    if (coming.length === 0) return;
    for (const post of coming) this.arrived.add(post);
    this.fight.change((fight) => addOpponents(fight, coming));
  }

  /** The nearer of the start of the district and the place given by a quest that brings opponents. */
  private restPlace(): Position {
    const { start } = this.map;
    const rest = this.guests.length > 0 ? this.guestsRest : undefined;
    const { position } = this.hero;
    return rest && exactDistance(position, rest) < exactDistance(position, start) ? rest : start;
  }

  private get mapKey(): string {
    return `city-map-${this.district.id}`;
  }

  /** The district from far above, one pixel for each tile. */
  private get overviewKey(): string {
    return `city-overview-${this.district.id}`;
  }

  preload(): void {
    this.requestFiles();
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, () => {
      // During the walk only houses are loaded, and they ask for themselves again.
      if (!this.open) this.loadAgain();
    });
  }

  /** Without all its files the city cannot open. Files that are already here are not asked for. */
  private requestFiles(): void {
    this.load.json(this.mapKey, cityFile(`${this.district.id}.json`));
    this.load.image(TILES, cityFile('tiles.png'));
    this.load.image(this.overviewKey, cityFile(`${this.district.id}-overview.png`));
    HouseLayer.preload(this, this.district, this.options.start ?? this.district.start);
    this.load.image(SPRITES, cityFile('sprites.png'));
    this.load.json(FRAMES, cityFile('sprites.json'));
  }

  /**
   * Phaser itself tries a lost connection for about three seconds, and an error from the server
   * not at all. Files waiting in the queue keep the loader from finishing without them.
   */
  private loadAgain(): void {
    const { load } = this;
    this.requestFiles();
    load.maxParallelDownloads = 0;
    window.setTimeout(() => {
      load.maxParallelDownloads = this.game.config.loaderMaxParallelDownloads;
    }, RETRY_PAUSE);
    this.options.onLoadingAgain?.();
  }

  create(): void {
    const isHere = (at: Position): boolean => isInside(this.district, at);
    const people = (this.options.people ?? []).filter(isHere);
    this.map = withObstacles(decodeCity(this.cache.json.get(this.mapKey) as CityFile), people);
    this.drawGround();
    this.drawProps();
    for (const person of people) drawPerson(this, person);
    this.markers.attach(this);
    this.postcards.attach(this);
    this.finds.attach(this);
    this.street.attach(this, this.map);
    this.scenery.attach(this);

    const { start, bus, look, hat, toy, powers, onPlayerMoved, onFightChanged, onFightEvent } =
      this.options;
    const [opponents, food] = [cityOpponents.filter(isHere), cityFood.filter(isHere)];
    const place = { ...chooseStart(this.map, start), facing: start?.facing ?? 'down' };
    // Before the hero, whose pace depends on it.
    this.fight = new FightLayer(this, this.map, createFight(opponents, toy, powers, food), {
      onFightChanged: (report) => {
        this.fighting = report.fighting;
        this.energetic = report.energy > 0;
        onFightChanged?.(report);
      },
      onFightEvent: (event) => {
        // A lost fight costs nothing but the walk back.
        if (event.type === 'hero-tired') this.moveHero(this.restPlace());
        onFightEvent?.(event);
      },
    });
    this.hero = new WalkingHero(this, this.map, {
      look,
      hat,
      place,
      passesObstacles: true,
      pace: (stepsInARow) => this.pace(stepsInARow),
    });
    followOnMap(this, this.map, this.hero.sprite);
    // A window may open at once and pause the game, so the houses must not wait for a frame.
    const { x, y } = this.hero.sprite;
    this.houses.update({ x, y, width: 1, height: 1 }, this.time.now);
    if (bus) this.showBus(bus);
    this.open = true;
    this.letGuestsIn();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.open = false;
      this.houses.clear();
      this.seeThrough.clear();
    });
    onPlayerMoved?.(place);
  }

  override update(time: number, delta: number): void {
    if (this.hero.update(delta)) this.options.onPlayerMoved?.(this.hero.place);
    this.changeVehicle();
    // In a fight the arrow would only get in the way of aiming.
    this.markers.leadFrom(this.hero.position, !this.fighting);
    this.street.update(this.hero.place, delta);
    const { facing } = this.hero.place;
    this.fight.update(this.hero.sprite, { ...this.hero.position, facing }, delta);
    this.seeThrough.update(this.hero.sprite, delta);
    this.houses.update(this.cameras.main.worldView, time);
  }

  private pace(stepsInARow: number): number {
    if (this.riding && !this.fighting) return quicker(ridingPace, this.fight.haste)(stepsInARow);
    // Opponents could never catch a running hero.
    const calm = this.fighting ? steadyPace : runningPace;
    return quicker(this.energetic ? energeticPace : calm, this.fight.haste)(stepsInARow);
  }

  /** Gets on the skateboard or off it. */
  ride(riding: boolean): void {
    this.riding = riding;
  }

  /** The skateboard waits aside during a fight, and the hero gets back on it afterwards. */
  private changeVehicle(): void {
    const onSkateboard = this.riding && !this.fighting;
    if (onSkateboard === this.onSkateboard) return;
    this.onSkateboard = onSkateboard;
    this.drawOutfit();
  }

  private drawOutfit(): void {
    dressPlayer(this, this.options.look, { hat: this.hat, skateboard: this.onSkateboard });
  }

  /** Puts the hero somewhere else in this district at once, for example at the end of a shortcut. */
  moveHero(to: Position, bus?: Position): void {
    this.hero.moveTo({ ...chooseStart(this.map, to), facing: 'down' });
    this.cameras.main.fadeIn(900);
    if (bus) this.showBus(bus);
    this.options.onPlayerMoved?.(this.hero.place);
  }

  /** Changes the hat during the walk. */
  dressHero(hat: HatId | undefined): void {
    this.hat = hat;
    this.drawOutfit();
  }

  /** The bus waits for a moment and drives away. */
  private showBus({ x, y }: Position): void {
    const bottom = (y + 1) * TILE_SIZE;
    const bus = this.add
      .image((x + 0.5) * TILE_SIZE, bottom, SPRITES, 'bus')
      .setOrigin(0.5, 1)
      .setScale(1 / DETAIL)
      .setDepth(bottom);
    this.tweens.add({
      targets: bus,
      x: bus.x - 6 * TILE_SIZE,
      alpha: 0,
      delay: 1500,
      duration: 1500,
      ease: 'Quad.easeIn',
      onComplete: () => {
        bus.destroy();
      },
    });
  }

  private drawGround(): void {
    const { left, top, layers } = this.map;
    const corner = [left * TILE_SIZE, top * TILE_SIZE] as const;
    // There is no ground below houses, so this shows where their pictures have not arrived yet.
    this.add
      .image(...corner, this.overviewKey)
      .setOrigin(0)
      .setScale(TILE_SIZE / OVERVIEW_DETAIL)
      .setDepth(GROUND_DEPTH);
    this.houses = new HouseLayer(this, this.district.id, this.map, GROUND_DEPTH + 2);
    for (const [data, depth] of [
      [layers.ground, GROUND_DEPTH + 1],
      [layers.edges, GROUND_DEPTH + 3],
    ] as const) {
      const tilemap = this.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
      const tiles = tilemap.addTilesetImage(TILES);
      if (!tiles) throw new Error('The city tiles are missing');
      tilemap.createLayer(0, tiles, ...corner).setDepth(depth);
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
      const image = this.add
        .image((x + 0.5) * TILE_SIZE, bottom, SPRITES, kind)
        .setOrigin(0.5, 1)
        .setScale(1 / DETAIL)
        .setDepth(bottom);
      this.seeThrough.add(image);
    }
  }
}
