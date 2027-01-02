import type Phaser from 'phaser';
import { DETAIL } from '../core/brush';
import { fade, hides, type StandingThing } from '../core/see-through';

/** In milliseconds. Reading pixels of a picture is too slow for every frame on an old phone. */
const PAUSE = 100;

interface Known {
  readonly image: Phaser.GameObjects.Image;
  readonly thing: StandingThing;
}

/** Things in the city that let the hero be seen when they stand in front. */
export class SeeThroughProps {
  private readonly known: Known[] = [];
  private hiding = new Set<Known>();
  /** Those that are not fully visible now. */
  private readonly faded = new Set<Known>();
  private rest = 0;

  add(image: Phaser.GameObjects.Image): void {
    const { textures } = image.scene;
    const { key } = image.texture;
    const { name } = image.frame;
    const left = image.x - image.displayWidth * image.originX;
    const top = image.y - image.displayHeight * image.originY;
    const thing: StandingThing = {
      ...{ left, top, width: image.displayWidth, height: image.displayHeight },
      covers: (x, y) =>
        Boolean(textures.getPixelAlpha(Math.floor(x * DETAIL), Math.floor(y * DETAIL), key, name)),
    };
    this.known.push({ image, thing });
  }

  clear(): void {
    this.known.length = 0;
    this.hiding.clear();
    this.faded.clear();
  }

  update({ x, y }: { readonly x: number; readonly y: number }, delta: number): void {
    this.rest -= delta;
    if (this.rest <= 0) {
      this.rest = PAUSE;
      this.hiding = new Set(this.known.filter(({ thing }) => hides(thing, { x, y })));
      for (const one of this.hiding) this.faded.add(one);
    }
    for (const one of this.faded) {
      const alpha = fade(one.image.alpha, this.hiding.has(one), delta);
      one.image.setAlpha(alpha);
      if (alpha === 1) this.faded.delete(one);
    }
  }
}
