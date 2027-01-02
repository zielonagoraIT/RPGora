import { readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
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

/** One part of a PNG file: its length, name, content and checksum. */
function chunk(name: string, content: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), content]);
  const [length, checksum] = [Buffer.alloc(4), Buffer.alloc(4)];
  length.writeUInt32BE(content.length);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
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

  /** The same picture in a file several times smaller, for at most 256 colours. */
  saveWithPalette(path: string): void {
    const { width, height, data } = this;
    const numbers = new Map<number, number>();
    const rows = Buffer.alloc((width + 1) * height);
    const pixels = new DataView(data.buffer, data.byteOffset, data.byteLength);
    for (let at = 0; at < width * height; at += 1) {
      const colour = pixels.getUint32(at * 4);
      const number = numbers.get(colour) ?? numbers.size;
      numbers.set(colour, number);
      // Every row begins with a 0, which says that its pixels are written as they are.
      rows[at + Math.floor(at / width) + 1] = number;
    }
    if (numbers.size > 256) throw new Error(`${path} has ${String(numbers.size)} colours`);
    const colours = [...numbers.keys()];
    const header = Buffer.alloc(13);
    header.writeUInt32BE(width, 0);
    header.writeUInt32BE(height, 4);
    header.set([8, 3], 8); // 8 bits for each pixel, which are numbers in the palette.
    const palette = colours.flatMap((c) => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255]);
    writeFileSync(
      path,
      Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', header),
        chunk('PLTE', Buffer.from(palette)),
        chunk('tRNS', Buffer.from(colours.map((c) => c & 255))),
        chunk('IDAT', deflateSync(rows, { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
      ]),
    );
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
    if (a === 255) {
      const at = (y * this.width + x) * 4;
      this.data[at] = Math.round(r);
      this.data[at + 1] = Math.round(g);
      this.data[at + 2] = Math.round(b);
      this.data[at + 3] = 255;
      return this;
    }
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

  /** Every pixel becomes a square of four. */
  doubled(): Pixels {
    return new Pixels(this.width * 2, this.height * 2).map((_, x, y) =>
      this.get(Math.floor(x / 2), Math.floor(y / 2)),
    );
  }

  /** Half as wide and high: one pixel from every square of four. */
  halved(): Pixels {
    return new Pixels(Math.floor(this.width / 2), Math.floor(this.height / 2)).map((_, x, y) =>
      this.get(x * 2, y * 2),
    );
  }

  map(change: (colour: Colour, x: number, y: number) => Colour): Pixels {
    const result = new Pixels(this.width, this.height);
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) result.set(x, y, change(this.get(x, y), x, y));
    }
    return result;
  }
}
