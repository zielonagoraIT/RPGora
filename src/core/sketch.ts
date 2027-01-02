import { Brush, DETAIL } from './brush';

/** A picture drawn from shapes. Both sides are in units of a sixteenth of a metre. */
export interface Sketch {
  readonly width: number;
  readonly height: number;
  readonly draw: (brush: Brush) => void;
  /** See-through things, such as bubbles, look better without a dark line around them. */
  readonly outlined: boolean;
}

/** How much a sketch is made smaller to have the same scale as the map. */
export const SKETCH_SCALE = 1 / DETAIL;

export const sketch = (
  width: number,
  height: number,
  draw: (brush: Brush) => void,
  { outlined = true } = {},
): Sketch => ({ width, height, draw, outlined });

export function paintSketch({ width, height, draw, outlined }: Sketch): Brush {
  const brush = new Brush(width, height);
  draw(brush);
  return outlined ? brush.outline() : brush;
}
