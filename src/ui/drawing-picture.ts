import { paintDrawing, type Drawing } from '../core/drawing';
import { paintSketch, type Sketch } from '../core/sketch';
import { element } from './dom';

/** A small picture beside or in place of a text, so screen readers skip it. */
function pictureOf(image: ImageData): HTMLCanvasElement {
  const canvas = element('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.getContext('2d')?.putImageData(image, 0, 0);
  return canvas;
}

export const drawingPicture = (
  drawing: Drawing,
  colours: Readonly<Record<string, string>>,
): HTMLCanvasElement =>
  pictureOf(new ImageData(paintDrawing(drawing, colours), drawing[0]?.length ?? 0));

export function createPicture(sketch: Sketch): HTMLCanvasElement {
  const { pixels, width } = paintSketch(sketch);
  return pictureOf(new ImageData(pixels, width));
}
