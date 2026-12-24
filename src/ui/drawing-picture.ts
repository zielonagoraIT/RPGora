import { paintDrawing, type Drawing } from '../core/drawing';
import { element } from './dom';

/** A small picture beside or in place of a text, so screen readers skip it. */
export function createPicture(
  drawing: Drawing,
  colours: Readonly<Record<string, string>>,
): HTMLCanvasElement {
  const canvas = element('canvas');
  canvas.width = drawing[0]?.length ?? 0;
  canvas.height = drawing.length;
  canvas.setAttribute('aria-hidden', 'true');
  const image = new ImageData(paintDrawing(drawing, colours), canvas.width);
  canvas.getContext('2d')?.putImageData(image, 0, 0);
  return canvas;
}
