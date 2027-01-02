import type { HatId } from '../core/gear';
import type { HeroLook } from '../core/hero';
import { drawHero, faceView, HERO_FRAME_SIZE, WHOLE_VIEW } from '../core/hero-sprite';
import type { Facing } from '../core/movement';
import { element } from './dom';

export interface HeroPortrait {
  readonly canvas: HTMLCanvasElement;
  show(look: HeroLook, facing?: Facing, hat?: HatId): void;
}

/**
 * A picture of a person. It repeats what the text beside it says, so screen readers skip it.
 * Small pictures show only the face, because a whole figure would be too tiny to recognise.
 */
export function createHeroPortrait(part: 'face' | 'whole' = 'face'): HeroPortrait {
  const canvas = element('canvas', { className: 'portrait' });
  canvas.setAttribute('aria-hidden', 'true');
  return {
    canvas,
    show(look, facing = 'down', hat) {
      const { left, top, size } = part === 'face' ? faceView(hat) : WHOLE_VIEW;
      const image = new ImageData(drawHero(look, facing, 0, { hat }), HERO_FRAME_SIZE);
      // Also wipes the previous picture.
      canvas.width = size;
      canvas.height = size;
      canvas.getContext('2d')?.putImageData(image, -left, -top);
    },
  };
}
