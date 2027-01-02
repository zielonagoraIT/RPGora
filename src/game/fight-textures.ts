import type Phaser from 'phaser';
import type { Opponent, OpponentKind, Shot } from '../core/combat';
import { fighterArt, paperPlane } from '../core/fighter-art';
import { FOOD_KINDS, type FoodKind } from '../core/food';
import { foodArt } from '../core/food-art';
import { paintSketch, type Sketch } from '../core/sketch';
import { shotArt } from '../core/toy-art';

/** What flies, by the kind of shot. */
export const shotTexture = (kind: Shot['kind']): string => `shot-${kind}`;
export const foodTexture = (kind: FoodKind): string => `food-${kind}`;
export const PAPER_PLANE = 'fight-paper-plane';

/** The texture of one of the two frames of an opponent. */
export const fighterTexture = (
  { kind, masksOff }: Pick<Opponent, 'kind' | 'masksOff'>,
  frame: number,
): string => `fighter-${kind}-${String(masksOff)}-${String(frame)}`;

/**
 * Adds a sketch as a texture. Whoever shows it makes it smaller by `SKETCH_SCALE`. Textures outlive
 * scenes, so each is made only once.
 */
export function addSketch(scene: Phaser.Scene, key: string, sketch: Sketch): void {
  if (scene.textures.exists(key)) return;
  const { pixels, width, height } = paintSketch(sketch);
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) throw new Error(`Could not draw ${key}`);
  texture.context.putImageData(new ImageData(pixels, width), 0, 0);
  texture.refresh();
}

export function createFightTextures(scene: Phaser.Scene): void {
  for (const kind of Object.keys(fighterArt) as OpponentKind[]) {
    fighterArt[kind].forEach((frames, masksOff) => {
      frames.forEach((sketch, frame) => {
        addSketch(scene, fighterTexture({ kind, masksOff }, frame), sketch);
      });
    });
  }
  for (const kind of FOOD_KINDS) addSketch(scene, foodTexture(kind), foodArt[kind]);
  for (const kind of Object.keys(shotArt) as Shot['kind'][]) {
    addSketch(scene, shotTexture(kind), shotArt[kind]);
  }
  addSketch(scene, PAPER_PLANE, paperPlane);
}
