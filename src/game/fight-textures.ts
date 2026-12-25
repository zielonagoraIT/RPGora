import type Phaser from 'phaser';
import type { Opponent, OpponentKind, Shot } from '../core/combat';
import { paintDrawing, type Drawing } from '../core/drawing';
import { foodArt } from '../core/food-art';
import { FOOD_KINDS, type FoodKind } from '../core/food';
import {
  balloon,
  boomerang,
  bubble,
  dart,
  disc,
  fighterArt,
  fighterColours,
  giantBubble,
  keg,
  letter,
  paperPlane,
  yoyo,
} from '../core/fighter-art';

/** What flies, by the kind of shot. */
export const shotTexture = (kind: Shot['kind']): string => `shot-${kind}`;
export const foodTexture = (kind: FoodKind): string => `food-${kind}`;
export const PAPER_PLANE = 'fight-paper-plane';

/** The texture of one of the two frames of an opponent. */
export const fighterTexture = (
  { kind, masksOff }: Pick<Opponent, 'kind' | 'masksOff'>,
  frame: number,
): string => `fighter-${kind}-${String(masksOff)}-${String(frame)}`;

/** Adds a drawing as a texture. Textures outlive scenes, so each is made only once. */
export function addDrawing(
  scene: Phaser.Scene,
  key: string,
  drawing: Drawing,
  colours = fighterColours,
): void {
  if (scene.textures.exists(key)) return;
  const width = drawing[0]?.length ?? 0;
  const texture = scene.textures.createCanvas(key, width, drawing.length);
  if (!texture) throw new Error(`Could not draw ${key}`);
  texture.context.putImageData(new ImageData(paintDrawing(drawing, colours), width), 0, 0);
  texture.refresh();
}

export function createFightTextures(scene: Phaser.Scene): void {
  for (const kind of Object.keys(fighterArt) as OpponentKind[]) {
    fighterArt[kind].forEach((frames, masksOff) => {
      frames.forEach((drawing, frame) => {
        addDrawing(scene, fighterTexture({ kind, masksOff }, frame), drawing);
      });
    });
  }
  for (const kind of FOOD_KINDS) addDrawing(scene, foodTexture(kind), foodArt[kind]);
  const shots: Record<Shot['kind'], Drawing> = {
    bubbles: bubble,
    boomerang,
    darts: dart,
    balloon,
    disc,
    giant: giantBubble,
    yoyo,
    keg,
    letter,
  };
  for (const kind of Object.keys(shots) as Shot['kind'][]) {
    addDrawing(scene, shotTexture(kind), shots[kind]);
  }
  addDrawing(scene, PAPER_PLANE, paperPlane);
}
