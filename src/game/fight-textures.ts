import type Phaser from 'phaser';
import type { Opponent, OpponentKind, Shot } from '../core/combat';
import { paintDrawing, type Drawing } from '../core/drawing';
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

/** Textures outlive scenes, so each is made only once. */
function addPicture(scene: Phaser.Scene, key: string, paint: () => ImageData): void {
  if (scene.textures.exists(key)) return;
  const image = paint();
  const texture = scene.textures.createCanvas(key, image.width, image.height);
  if (!texture) throw new Error(`Could not draw ${key}`);
  texture.context.putImageData(image, 0, 0);
  texture.refresh();
}

/** Adds a drawing as a texture with one pixel for each unit of the scene. */
export function addDrawing(
  scene: Phaser.Scene,
  key: string,
  drawing: Drawing,
  colours: Readonly<Record<string, string>>,
): void {
  const width = drawing[0]?.length ?? 0;
  addPicture(scene, key, () => new ImageData(paintDrawing(drawing, colours), width));
}

/** Adds a sketch as a texture. Whoever shows it makes it smaller by `SKETCH_SCALE`. */
export function addSketch(scene: Phaser.Scene, key: string, sketch: Sketch): void {
  addPicture(scene, key, () => {
    const { pixels, width } = paintSketch(sketch);
    return new ImageData(pixels, width);
  });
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
