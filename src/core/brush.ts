/*
 * A drawing board for figures that are too detailed to be written as text. Shapes are given in
 * units of a sixteenth of a metre, and everything ends up as whole pixels in a few shades.
 */

/** Pixels for each unit. A metre of the city has 16 units, so figures have 32 pixels. */
export const DETAIL = 2;

/** Red, green and blue, 0 to 255. */
export type Paint = readonly [number, number, number];

/** Says if a place, in units, belongs to a shape. */
type Inside = (x: number, y: number) => boolean;

export interface Shading {
  /** Above 0 is lighter. A shape is 7 shades deep, and 0.14 is about one of them. */
  readonly light?: number;
  /** Mixes the pixels of two shades where they meet. */
  readonly mixing?: number;
  /** Cuts a part of the shape off. */
  readonly within?: Inside;
}

const SHADES = 7;
const SHADOW: Paint = [51, 33, 79];
const SUN: Paint = [255, 241, 196];
const INK: Paint = [44, 33, 64];
/** How much of the colour it touches the dark line around a figure takes. */
const INK_TINT = 0.22;
/** The usual order in which the pixels of a square of 4 × 4 change their shade. */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export const mix = (a: Paint, b: Paint, share: number): Paint => [
  Math.round(a[0] + (b[0] - a[0]) * share),
  Math.round(a[1] + (b[1] - a[1]) * share),
  Math.round(a[2] + (b[2] - a[2]) * share),
];

export function paintOf(hex: string): Paint {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

const knownShades = new Map<string, readonly Paint[]>();

/** From dark to light. The middle is the colour itself; shade leans to violet, light to yellow. */
function shadesOf(hex: string): readonly Paint[] {
  const known = knownShades.get(hex);
  if (known) return known;
  const colour = paintOf(hex);
  const shades = Array.from({ length: SHADES }, (_, index) => {
    const level = (index / (SHADES - 1)) * 2 - 1;
    return level < 0 ? mix(colour, SHADOW, -level * 0.6) : mix(colour, SUN, level * 0.5);
  });
  knownShades.set(hex, shades);
  return shades;
}

/** One shade of a colour: 0 is the darkest, 1 the lightest. */
export function shadeOf(hex: string, level: number): Paint {
  const shades = shadesOf(hex);
  const index = Math.max(0, Math.min(SHADES - 1, Math.floor(level * SHADES)));
  return shades[index] ?? INK;
}

/** A number from 0 to 1 that looks random and is always the same for the same place. */
export function grain(x: number, y: number): number {
  let hash = (Math.imul(Math.floor(x), 374761393) + Math.imul(Math.floor(y), 668265263)) | 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) & 0xffff) / 65535;
}

export class Brush {
  /** In pixels. */
  readonly width: number;
  /** In pixels. */
  readonly height: number;
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;

  /** Both sides are given in units. */
  constructor(width: number, height = width) {
    this.width = width * DETAIL;
    this.height = height * DETAIL;
    this.pixels = new Uint8ClampedArray(this.width * this.height * 4);
  }

  private put(x: number, y: number, [r, g, b]: Paint): void {
    const at = (y * this.width + x) * 4;
    this.pixels[at] = r;
    this.pixels[at + 1] = g;
    this.pixels[at + 2] = b;
    this.pixels[at + 3] = 255;
  }

  /** Asks for the colour of every pixel in a box. Undefined leaves it as it was. */
  fill(
    [left, top, right, bottom]: readonly [number, number, number, number],
    colourAt: (x: number, y: number, mixing: number) => Paint | undefined,
  ): this {
    const from = (value: number) => Math.max(0, Math.floor(value * DETAIL));
    const to = (value: number, most: number) => Math.min(most, Math.ceil(value * DETAIL));
    for (let row = from(top); row < to(bottom, this.height); row += 1) {
      for (let column = from(left); column < to(right, this.width); column += 1) {
        const order = ORDER[(row % 4) * 4 + (column % 4)] ?? 0;
        const mixing = (order / 16 - 0.47) / SHADES;
        const colour = colourAt((column + 0.5) / DETAIL, (row + 0.5) / DETAIL, mixing);
        if (colour) this.put(column, row, colour);
      }
    }
    return this;
  }

  /** Never thinner than one pixel. */
  rect(x: number, y: number, width: number, height: number, colour: Paint): this {
    const [left, top] = [Math.round(x * DETAIL), Math.round(y * DETAIL)];
    const right = Math.max(left + 1, Math.round((x + width) * DETAIL));
    const bottom = Math.max(top + 1, Math.round((y + height) * DETAIL));
    return this.fill([left / DETAIL, top / DETAIL, right / DETAIL, bottom / DETAIL], () => colour);
  }

  /** Tints what is already there, for shadows on walls. */
  glaze(x: number, y: number, width: number, height: number, colour: Paint, share: number): this {
    return this.fill([x, y, x + width, y + height], (px, py) => {
      const at = (Math.floor(py * DETAIL) * this.width + Math.floor(px * DETAIL)) * 4;
      const [r = 0, g = 0, b = 0, a = 0] = this.pixels.subarray(at, at + 4);
      return a ? mix([r, g, b], colour, share) : undefined;
    });
  }

  /** Copies another drawing with its upper left corner here. Its empty pixels change nothing. */
  paste(source: Brush, left: number, top: number): this {
    const corner = [left, top, left + source.width / DETAIL, top + source.height / DETAIL] as const;
    return this.fill(corner, (x, y) => {
      const [column, row] = [Math.floor((x - left) * DETAIL), Math.floor((y - top) * DETAIL)];
      const at = (row * source.width + column) * 4;
      const [r = 0, g = 0, b = 0, a = 0] = source.pixels.subarray(at, at + 4);
      return a ? [r, g, b] : undefined;
    });
  }

  /** A flat oval. */
  disc(cx: number, cy: number, rx: number, ry: number, colour: Paint): this {
    return this.fill([cx - rx, cy - ry, cx + rx, cy + ry], (x, y) =>
      ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 ? colour : undefined,
    );
  }

  /** Any flat shape given by its corners. Shaded when `colour` is a function. */
  polygon(
    corners: readonly (readonly [number, number])[],
    colour: Paint | ((x: number, y: number, mixing: number) => Paint),
  ): this {
    const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
    const paint = typeof colour === 'function' ? colour : () => colour;
    return this.fill(box, (x, y, mixing) => {
      const crossed = corners.filter(([ax, ay], index) => {
        const [bx, by] = corners[(index + 1) % corners.length] ?? [ax, ay];
        return ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay);
      });
      // A line from inside crosses the edge an odd number of times.
      return crossed.length % 2 === 1 ? paint(x, y, mixing) : undefined;
    });
  }

  /** A round thing in the light from the upper left. */
  ball(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    hex: string,
    { light = 0, mixing = 0.3, within }: Shading = {},
  ): this {
    return this.fill([cx - rx, cy - ry, cx + rx, cy + ry], (x, y, order) => {
      const [dx, dy] = [(x - cx) / rx, (y - cy) / ry];
      const reach = dx * dx + dy * dy;
      if (reach >= 1 || (within && !within(x, y))) return undefined;
      const slope = -dx * 0.5 - dy * 0.62 + Math.sqrt(1 - reach) * 0.45 - 0.25;
      return shadeOf(hex, 0.47 + slope * 0.55 + light + order * mixing);
    });
  }

  /** A rounded stick from one place to another, with its thickness at both ends. */
  limb(
    from: readonly [number, number],
    to: readonly [number, number],
    [start, end]: readonly [number, number],
    hex: string,
    { light = 0, mixing = 0.3, within }: Shading = {},
  ): this {
    const [x1, y1] = from;
    const [x2, y2] = to;
    const length = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
    const most = Math.max(start, end);
    return this.fill(
      [
        Math.min(x1, x2) - most,
        Math.min(y1, y2) - most,
        Math.max(x1, x2) + most,
        Math.max(y1, y2) + most,
      ],
      (x, y, order) => {
        const along = ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / length;
        const share = Math.max(0, Math.min(1, along));
        const radius = start + (end - start) * share;
        const dx = (x - x1 - share * (x2 - x1)) / radius;
        const dy = (y - y1 - share * (y2 - y1)) / radius;
        if (dx * dx + dy * dy >= 1 || (within && !within(x, y))) return undefined;
        return shadeOf(hex, 0.5 + (-dx * 0.55 - dy * 0.35) * 0.5 + light + order * mixing);
      },
    );
  }

  /** A dark line around everything drawn so far, tinted by what it touches. */
  outline(): this {
    const { width, height, pixels } = this;
    const line: [number, number, Paint][] = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (pixels[(y * width + x) * 4 + 3]) continue;
        const neighbours = [
          [x, y - 1] as const,
          [x - 1, y] as const,
          [x + 1, y] as const,
          [x, y + 1] as const,
        ];
        const touched = neighbours.find(
          ([nx, ny]) =>
            nx >= 0 && ny >= 0 && nx < width && ny < height && pixels[(ny * width + nx) * 4 + 3],
        );
        if (!touched) continue;
        const at = (touched[1] * width + touched[0]) * 4;
        const [r = 0, g = 0, b = 0] = pixels.subarray(at, at + 3);
        line.push([x, y, mix(INK, [r, g, b], INK_TINT)]);
      }
    }
    for (const [x, y, colour] of line) this.put(x, y, colour);
    return this;
  }

  /** Paints only where nothing is yet, half transparent. */
  shadow(cx: number, cy: number, rx: number, ry: number): this {
    return this.fill([cx - rx, cy - ry, cx + rx, cy + ry], (x, y) => {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 >= 1) return undefined;
      const at = (Math.floor(y * DETAIL) * this.width + Math.floor(x * DETAIL)) * 4;
      if (!this.pixels[at + 3]) this.pixels.set([...SHADOW, 88], at);
      return undefined;
    });
  }

  /** The same picture in a mirror. */
  mirrored(): Brush {
    const { width, height, pixels } = this;
    const mirror = new Brush(width / DETAIL, height / DETAIL);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const from = (y * width + x) * 4;
        mirror.pixels.set(pixels.subarray(from, from + 4), (y * width + width - 1 - x) * 4);
      }
    }
    return mirror;
  }
}
