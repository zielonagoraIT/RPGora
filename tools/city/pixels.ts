import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

/** Red, green, blue and an optional alpha, 0 to 255. */
export type Colour = readonly [number, number, number, number?];

export function hex(text: string): Colour {
  const value = Number.parseInt(text.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Below 1 darkens, above 1 lightens. */
export function shade([r, g, b, a = 255]: Colour, factor: number): Colour {
  const scale = (channel: number) => Math.max(0, Math.min(255, Math.round(channel * factor)));
  return [scale(r), scale(g), scale(b), a];
}

/** A small drawing board for pixel art. Everything is whole pixels, without smoothing. */
export class Pixels {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;

  constructor(width: number, height: number, data = new Uint8Array(width * height * 4)) {
    this.width = width;
    this.height = height;
    this.data = data;
  }

  static load(path: string): Pixels {
    const { width, height, data } = PNG.sync.read(readFileSync(path));
    return new Pixels(width, height, new Uint8Array(data));
  }

  save(path: string): void {
    const png = new PNG({ width: this.width, height: this.height });
    png.data = Buffer.from(this.data);
    writeFileSync(path, PNG.sync.write(png));
  }

  get(x: number, y: number): Colour {
    const at = (y * this.width + x) * 4;
    const [r = 0, g = 0, b = 0, a = 0] = this.data.subarray(at, at + 4);
    return [r, g, b, a];
  }

  /** Paints one pixel, blending when the colour is partly transparent. */
  set(x: number, y: number, colour: Colour): this {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return this;
    const [r, g, b, a = 255] = colour;
    const [oldR, oldG, oldB, oldA = 0] = this.get(x, y);
    const keep = (oldA * (255 - a)) / 255;
    const alpha = a + keep;
    if (alpha === 0) return this;
    const mix = (over: number, under: number) => Math.round((over * a + under * keep) / alpha);
    this.data.set(
      [mix(r, oldR), mix(g, oldG), mix(b, oldB), Math.round(alpha)],
      (y * this.width + x) * 4,
    );
    return this;
  }

  rect(x: number, y: number, width: number, height: number, colour: Colour): this {
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) this.set(column, row, colour);
    }
    return this;
  }

  frame(x: number, y: number, width: number, height: number, colour: Colour): this {
    return this.rect(x, y, width, 1, colour)
      .rect(x, y + height - 1, width, 1, colour)
      .rect(x, y + 1, 1, height - 2, colour)
      .rect(x + width - 1, y + 1, 1, height - 2, colour);
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, colour: Colour): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 0.99) this.set(x, y, colour);
      }
    }
    return this;
  }

  /** A symmetric shape given by its width at the top and at the bottom: roofs, spires, plinths. */
  taper(cx: number, top: number, bottom: number, from: number, to: number, colour: Colour): this {
    for (let y = top; y <= bottom; y += 1) {
      const width = from + ((to - from) * (y - top)) / Math.max(1, bottom - top);
      const left = Math.round(cx - width / 2);
      this.rect(left, y, Math.max(1, Math.round(width)), 1, colour);
    }
    return this;
  }

  /** Darkens the right part of what is already drawn, as if light came from the left. */
  shadeRight(fromX: number, factor: number): this {
    for (let y = 0; y < this.height; y += 1) {
      for (let x = fromX; x < this.width; x += 1) {
        const colour = this.get(x, y);
        if (colour[3]) this.set(x, y, shade(colour, factor));
      }
    }
    return this;
  }

  /** Adds a dark line around the drawing. Leave a free pixel at each side for it. */
  outline(colour: Colour): this {
    const solid = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < this.width && y < this.height && (this.get(x, y)[3] ?? 0) > 200;
    const border: [number, number][] = [];
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          border.push([x, y]);
        }
      }
    }
    for (const [x, y] of border) this.set(x, y, colour);
    return this;
  }

  draw(source: Pixels, x: number, y: number): this {
    for (let row = 0; row < source.height; row += 1) {
      for (let column = 0; column < source.width; column += 1) {
        this.set(x + column, y + row, source.get(column, row));
      }
    }
    return this;
  }

  crop(x: number, y: number, width: number, height: number): Pixels {
    const part = new Pixels(width, height);
    for (let row = 0; row < height; row += 1) {
      for (let column = 0; column < width; column += 1) {
        part.set(column, row, this.get(x + column, y + row));
      }
    }
    return part;
  }

  map(change: (colour: Colour, x: number, y: number) => Colour): Pixels {
    const result = new Pixels(this.width, this.height);
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) result.set(x, y, change(this.get(x, y), x, y));
    }
    return result;
  }
}
