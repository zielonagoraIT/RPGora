import type { HatId } from '../core/gear';
import type { HeroLook } from '../core/hero';
import { drawHero, HERO_FRAME_SIZE } from '../core/hero-sprite';
import type { Facing } from '../core/movement';
import { element } from './dom';

export interface HeroPortrait {
  readonly canvas: HTMLCanvasElement;
  show(look: HeroLook, facing?: Facing, hat?: HatId): void;
}

/** A picture of the hero. It repeats what the text beside it says, so screen readers skip it. */
export function createHeroPortrait(): HeroPortrait {
  const canvas = element('canvas', { className: 'portrait' });
  canvas.width = HERO_FRAME_SIZE;
  canvas.height = HERO_FRAME_SIZE;
  canvas.setAttribute('aria-hidden', 'true');
  return {
    canvas,
    show(look, facing = 'down', hat) {
      const image = new ImageData(drawHero(look, facing, 0, { hat }), HERO_FRAME_SIZE);
      canvas.getContext('2d')?.putImageData(image, 0, 0);
    },
  };
}
