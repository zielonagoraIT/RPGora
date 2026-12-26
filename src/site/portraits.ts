import { toLook, type HeroLook } from '../core/hero';
import { drawHero, HERO_FRAME_SIZE, type HeroStep } from '../core/hero-sprite';
import type { Facing } from '../core/movement';

export function showLook(
  canvas: HTMLCanvasElement,
  look: HeroLook,
  facing: Facing = 'down',
  step: HeroStep = 0,
): void {
  const image = new ImageData(drawHero(look, facing, step), HERO_FRAME_SIZE);
  canvas.getContext('2d')?.putImageData(image, 0, 0);
}

export const lookOf = (canvas: HTMLCanvasElement): HeroLook =>
  toLook(JSON.parse(canvas.dataset.look ?? '{}') as Record<string, unknown>);

export function fillPortraits(root: ParentNode): void {
  for (const canvas of root.querySelectorAll<HTMLCanvasElement>('canvas[data-look]')) {
    showLook(canvas, lookOf(canvas));
  }
}
