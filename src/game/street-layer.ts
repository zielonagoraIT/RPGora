import Phaser from 'phaser';
import type { Position, WalkMap } from '../core/city-map';
import { advanceRunaway, letLoose, RUNAWAY_STEP_MS, type Runaway } from '../core/runaway';
import {
  moodArt,
  runawayArt,
  thingArt,
  type Mood,
  type RunawayKind,
  type StreetThing,
} from '../core/street-art';
import { HERO_HEIGHT } from '../core/hero-sprite';
import { SKETCH_SCALE } from '../core/sketch';
import { TILE_SIZE } from '../core/viewport';
import { seenAt } from '../core/walker';
import { addSketch } from './fight-textures';
import { drawPerson, type Person } from './person-sprite';

/** One scene on the street, at its spot. */
export interface StreetSight extends Position {
  readonly id: string;
  readonly look?: Person['look'] | undefined;
  readonly thing?: StreetThing | undefined;
  readonly runaway?: RunawayKind | undefined;
  readonly mood: Mood;
}

export type OnCaught = (id: string) => void;

interface Shown {
  readonly sight: StreetSight;
  readonly pictures: readonly Phaser.GameObjects.Image[];
  runaway?: { state: Runaway; readonly picture: Phaser.GameObjects.Image };
}

const FRAME_MS = 130;
const runawayTexture = (kind: RunawayKind, frame: number): string =>
  `runaway-${kind}-${String(frame)}`;

/**
 * Draws the scenes on the street and moves those who run away. Nobody here stands in the way: a
 * scene can come anywhere, and it must never close a passage.
 */
export class StreetLayer {
  private sights: readonly StreetSight[] = [];
  private onCaught: OnCaught = () => undefined;
  private city: { readonly scene: Phaser.Scene; readonly map: WalkMap } | undefined;
  private readonly shown = new Map<string, Shown>();

  attach(scene: Phaser.Scene, map: WalkMap): void {
    this.city = { scene, map };
    this.shown.clear();
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.city = undefined;
      this.shown.clear();
    });
    drawTextures(scene);
    this.draw();
  }

  show(sights: readonly StreetSight[], onCaught: OnCaught): void {
    this.sights = sights;
    this.onCaught = onCaught;
    this.draw();
  }

  update(hero: Position, delta: number): void {
    if (!this.city) return;
    for (const { sight, runaway } of [...this.shown.values()]) {
      if (!runaway) continue;
      const before = runaway.state;
      runaway.state = advanceRunaway(this.city.map, before, hero, delta);
      place(runaway.picture, sight, runaway.state);
      // Lets browser tests see where it is; the canvas itself says nothing.
      const { x, y } = runaway.state.walker.place;
      this.city.scene.game.canvas.dataset.runaway = `${String(x)},${String(y)}`;
      if (runaway.state.caught && !before.caught) this.onCaught(sight.id);
    }
  }

  private draw(): void {
    const { city } = this;
    if (!city) return;
    for (const [id, shown] of this.shown) {
      if (this.sights.includes(shown.sight)) continue;
      const next = this.sights.find((sight) => sight.id === id);
      for (const picture of shown.pictures) remove(city.scene, picture);
      // The same dog trots on when only the mood of its owner has changed.
      if (next)
        this.shown.set(id, { ...shown, sight: next, pictures: drawSight(city.scene, next) });
      else {
        if (shown.runaway) remove(city.scene, shown.runaway.picture);
        this.shown.delete(id);
      }
    }
    for (const sight of this.sights) {
      if (this.shown.has(sight.id)) continue;
      const pictures = drawSight(city.scene, sight);
      const { runaway: kind } = sight;
      if (!kind) {
        this.shown.set(sight.id, { sight, pictures });
        continue;
      }
      const state = letLoose(city.map, sight);
      const picture = city.scene.add
        .image(0, 0, runawayTexture(kind, 0))
        .setOrigin(0.5, 1)
        .setScale(SKETCH_SCALE);
      place(picture, sight, state);
      this.shown.set(sight.id, { sight, pictures, runaway: { state, picture } });
    }
  }
}

const feet = ({ x, y }: Position) => ({ x: (x + 0.5) * TILE_SIZE, y: (y + 1) * TILE_SIZE });

function drawSight(scene: Phaser.Scene, sight: StreetSight): Phaser.GameObjects.Image[] {
  const { id, look, thing, mood } = sight;
  const { x, y } = feet(sight);
  const pictures: Phaser.GameObjects.Image[] = [];
  if (look) pictures.push(drawPerson(scene, { id: `street-${id}`, look, x: sight.x, y: sight.y }));
  if (thing) {
    pictures.push(
      scene.add
        .image(look ? x + TILE_SIZE : x, y, `street-${thing}`)
        .setOrigin(0.5, 1)
        .setScale(SKETCH_SCALE)
        // Drawn on the ground, so everybody walks over it.
        .setDepth(thing === 'chalk' ? y - TILE_SIZE : y),
    );
  }
  const sign = scene.add
    .image(x, y - (look ? HERO_HEIGHT : 1) * TILE_SIZE - 1, `mood-${mood}`)
    .setOrigin(0.5, 1)
    .setScale(SKETCH_SCALE)
    .setDepth(y + TILE_SIZE);
  scene.tweens.add({ targets: sign, y: sign.y - 3, duration: 450, yoyo: true, repeat: -1 });
  return [...pictures, sign];
}

function remove(scene: Phaser.Scene, picture: Phaser.GameObjects.Image): void {
  scene.tweens.killTweensOf(picture);
  picture.destroy();
}

function place(
  picture: Phaser.GameObjects.Image,
  { runaway: kind }: StreetSight,
  { walker }: Runaway,
): void {
  if (!kind) return;
  const { x, y } = feet(seenAt(walker, RUNAWAY_STEP_MS));
  const isRunning = walker.stepTime !== undefined;
  const frame = isRunning ? Math.floor(picture.scene.time.now / FRAME_MS) % 2 : 0;
  picture.setTexture(runawayTexture(kind, frame)).setPosition(x, y).setDepth(y);
  const { facing } = walker.place;
  if (facing === 'left' || facing === 'right') picture.setFlipX(facing === 'right');
}

function drawTextures(scene: Phaser.Scene): void {
  for (const [kind, frames] of Object.entries(runawayArt)) {
    frames.forEach((picture, frame) => {
      addSketch(scene, runawayTexture(kind as RunawayKind, frame), picture);
    });
  }
  for (const [thing, picture] of Object.entries(thingArt)) {
    addSketch(scene, `street-${thing}`, picture);
  }
  for (const [mood, picture] of Object.entries(moodArt)) {
    addSketch(scene, `mood-${mood}`, picture);
  }
}
