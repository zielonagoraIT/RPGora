/** A picture as text: one row for each line of pixels and one letter for each pixel. */
export type Drawing = readonly string[];

/** `'#4a86c5'` as red, green and blue from 0 to 255. */
export function toRgb(hex: string): number[] {
  return [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
}

/** Turns a drawing into RGBA pixels, four bytes each. Letters without a colour stay transparent. */
export function paintDrawing(
  drawing: Drawing,
  colours: Readonly<Record<string, string>>,
): Uint8ClampedArray<ArrayBuffer> {
  const width = drawing[0]?.length ?? 0;
  const pixels = new Uint8ClampedArray(width * drawing.length * 4);
  drawing.forEach((row, y) => {
    Array.from(row).forEach((sign, x) => {
      const colour = colours[sign];
      if (colour) pixels.set([...toRgb(colour), 255], (y * width + x) * 4);
    });
  });
  return pixels;
}
