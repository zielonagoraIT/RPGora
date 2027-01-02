import Phaser from 'phaser';
import type { Position } from '../core/city-map';
import { CityScene, type WalkOptions } from './city-scene';
import type { HeroPowers, OpponentPost } from '../core/combat';
import type { HatId } from '../core/gear';
import type { ToyId } from '../core/toys';
import { CHOOSE_EVENT, LURE_EVENT, POWERS_EVENT, THROW_EVENT } from './fight-layer';
import type { Facing } from '../core/movement';
import type { GroundThing } from './ground-markers';
import { isGamePaused, rememberPause } from './pause';
import type { OnCaught, StreetSight } from './street-layer';
import type { SceneryProp } from './scenery';
import { TitleScene } from './title-scene';
import { RoomScene, type RoomOptions } from './room-scene';
import { UndergroundScene, type UndergroundOptions } from './underground-scene';
import { rememberSteering } from './walk-input';

export interface Game {
  /** Puts the player in the city, from the title screen or from a room. */
  readonly startWalk: (options: WalkOptions) => void;
  /** Puts the player in a room with a fight, such as the tower. */
  readonly enterRoom: (options: RoomOptions) => void;
  /** Puts the player in a cellar to explore. */
  readonly enterCellar: (options: UndergroundOptions) => void;
  /** Shows the cellar after something in it has moved. */
  readonly changeCellar: (rows: readonly string[], quietly?: boolean) => void;
  /**
   * Points at places in the city, now and whenever the hero returns to it. An arrow beside the
   * hero leads to `next`.
   */
  readonly markTargets: (targets: readonly Position[], next?: Position) => void;
  /** Stops the scene and everyone in it while the player reads something. */
  readonly setPaused: (paused: boolean) => void;
  /** Walks in the first free direction until called with none, like holding arrow keys. */
  readonly steer: (directions: readonly Facing[]) => void;
  /** The same as pressing Space. */
  readonly throwToy: () => void;
  readonly chooseToy: (toy: ToyId) => void;
  /** Puts grapes from the bag on the ground. */
  readonly layLure: () => void;
  /** For a hero who has learned something during the walk. */
  readonly setPowers: (powers: HeroPowers) => void;
  readonly markPostcards: (places: readonly Position[]) => void;
  readonly markFinds: (things: readonly GroundThing[]) => void;
  /** Shows the little scenes on the street, and tells when somebody who ran away is caught. */
  readonly showStreet: (sights: readonly StreetSight[], onCaught: OnCaught) => void;
  /** Shows what quests have changed in the city, now and whenever the hero returns to it. */
  readonly showScenery: (props: readonly SceneryProp[]) => void;
  /**
   * Adds these opponents to those who always wait in the city, each one once until the hero comes
   * back from elsewhere. A hero who loses near `rest` gets up there.
   */
  readonly bringOpponents: (posts: readonly OpponentPost[], rest: Position) => void;
  /** Puts another hat on the hero, or takes it off. */
  readonly dressHero: (hat: HatId | undefined) => void;
  /**
   * Moves the hero within the district. Does nothing when the hero is not in the city. `bus` is
   * where the bus stands that brought the hero.
   */
  readonly moveHero: (to: Position, bus?: Position) => void;
  /** Puts the hero in the city on the skateboard, or back on foot. */
  readonly ride: (riding: boolean) => void;
}

/** Scenes in which the hero walks. Only one of them is on at a time. */
const PLACES = ['city', 'room', 'underground'] as const;

export function createGame(parent: HTMLElement): Game {
  const city = new CityScene();
  const room = new RoomScene();
  const underground = new UndergroundScene();
  const game = new Phaser.Game({
    parent,
    pixelArt: true,
    backgroundColor: '#1d2433',
    scale: { mode: Phaser.Scale.RESIZE },
    // Phaser would otherwise play the first 120 frames in slow motion on a slow computer.
    fps: { panicMax: 0 },
    scene: [TitleScene, city, room, underground],
  });
  const enter = (
    place: (typeof PLACES)[number],
    options: WalkOptions | RoomOptions | UndergroundOptions,
  ): void => {
    for (const other of ['title', ...PLACES]) game.scene.stop(other);
    game.scene.start(place, options);
    // A scene that is still loading cannot be paused, so an early request waits for it.
    const scene = game.scene.getScene(place);
    scene.events.once(Phaser.Scenes.Events.CREATE, () => {
      if (isGamePaused(game)) scene.scene.pause();
    });
  };
  const isOn = (place: (typeof PLACES)[number]): boolean =>
    game.scene.isActive(place) || game.scene.isPaused(place);
  return {
    startWalk: (options) => {
      enter('city', options);
    },
    enterRoom: (options) => {
      enter('room', options);
    },
    enterCellar: (options) => {
      enter('underground', options);
    },
    changeCellar: (rows, quietly) => {
      if (isOn('underground')) underground.change(rows, quietly);
    },
    markTargets: (targets, next) => {
      city.markTargets(targets, next);
    },
    markPostcards: (places) => {
      city.markPostcards(places);
    },
    markFinds: (things) => {
      city.markFinds(things);
    },
    showStreet: (sights, onCaught) => {
      city.showStreet(sights, onCaught);
    },
    showScenery: (props) => {
      city.showScenery(props);
    },
    bringOpponents: (posts, rest) => {
      city.bringOpponents(posts, rest);
    },
    moveHero: (to, bus) => {
      if (game.scene.isActive('city')) city.moveHero(to, bus);
    },
    ride: (riding) => {
      if (isOn('city')) city.ride(riding);
    },
    dressHero: (hat) => {
      if (isOn('city')) city.dressHero(hat);
      if (isOn('room')) room.dressHero(hat);
      if (isOn('underground')) underground.dressHero(hat);
    },
    setPaused: (paused) => {
      rememberPause(game, paused);
      for (const place of PLACES) {
        if (paused && game.scene.isActive(place)) game.scene.pause(place);
        if (!paused && game.scene.isPaused(place)) game.scene.resume(place);
      }
    },
    steer: (directions) => {
      rememberSteering(game, directions);
    },
    throwToy: () => {
      game.events.emit(THROW_EVENT);
    },
    chooseToy: (toy) => {
      game.events.emit(CHOOSE_EVENT, toy);
    },
    layLure: () => {
      game.events.emit(LURE_EVENT);
    },
    setPowers: (powers) => {
      game.events.emit(POWERS_EVENT, powers);
    },
  };
}
