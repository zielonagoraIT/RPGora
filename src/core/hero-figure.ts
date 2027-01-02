import { grain, mix, paintOf, shadeOf, type Brush, type Paint } from './brush';
import type { HairStyle } from './hero';
import type { Facing } from './movement';

/*
 * The people of the city, drawn from simple shapes. All numbers are units of a sixteenth of a
 * metre. Our own drawing: about three heads tall, so that a face can be read on a phone.
 */

/** Facing right is facing left in a mirror, so it is not drawn separately. */
export type DrawnFacing = Exclude<Facing, 'right'>;

/** Standing still, then the left and the right step. */
export type Step = 0 | 1 | 2;

export interface Figure {
  readonly facing: DrawnFacing;
  readonly step: Step;
  readonly hairStyle: HairStyle;
  readonly backpack: boolean;
  /** Feet apart, as on a skateboard. */
  readonly riding: boolean;
  readonly colours: {
    readonly skin: string;
    readonly hair: string;
    readonly top: string;
    readonly trousers: string;
  };
}

/** The middle of the board from left to right. */
const MIDDLE = 16;
/** Heights above the ground. */
const HIP = 6.8;
const NECK = 14.2;
const EYES = 20;
const HEAD = { rx: 6.1, ry: 5.9 } as const;
const HALF_CHEST = 3.9;
const LEG = 1.7;
const ARM = 1.4;
/** The body rises by this much, one pixel, in the middle of a step. */
const LIFT = 0.5;
const STRIDE = 3.4;

const SHOES = '#8a5138';
const SOLES = paintOf('#f0e4d0');
const BELT = paintOf('#5b3b3a');
const BUCKLE = paintOf('#eec25c');
const BUTTONS = paintOf('#fff4d8');
const PACK = '#e0a23c';
const PACK_SEAM = paintOf('#9a6428');
const PACK_CLASP = paintOf('#fff0c0');
const EYE = paintOf('#35213a');
const EYE_WHITE = paintOf('#fffaf2');
const MOUTH = paintOf('#b2504c');
const BLUSH = paintOf('#f0746a');
const NOSE = paintOf('#a0503a');

/** Where the head is, for whatever is put on it. */
export interface HeadPlace {
  readonly x: number;
  readonly y: number;
}

export function headOf(
  { facing, step }: Pick<Figure, 'facing' | 'step'>,
  ground: number,
): HeadPlace {
  return { x: MIDDLE - (facing === 'left' ? 0.4 : 0), y: ground - EYES - (step ? LIFT : 0) };
}

/** Draws a person who stands on `ground`, counted from the top of the board. */
export function drawFigure(brush: Brush, figure: Figure, ground: number): void {
  const heightOf = (height: number) => ground - height - (figure.step ? LIFT : 0);
  if (figure.facing === 'left') drawBodyFromSide(brush, figure, ground, heightOf);
  else drawBody(brush, figure, ground, heightOf);
  drawHead(brush, figure, headOf(figure, ground));
}

type HeightOf = (height: number) => number;

function drawShoe(brush: Brush, x: number, ground: number, width: number, light: number): void {
  brush.ball(x, ground - 1.5, width, 1.4, SHOES, { light });
  brush.rect(x - 1.8, ground - 0.5, 3.6, 0.5, SOLES);
}

/** From the front and from behind. */
function drawBody(brush: Brush, figure: Figure, ground: number, heightOf: HeightOf): void {
  const { colours, step, backpack, riding, facing } = figure;
  const { skin, top, trousers } = colours;
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  const spread = riding ? 0.8 : 0;
  const shoulder = heightOf(NECK - ARM);
  const hand = heightOf(HIP + 0.8);

  for (const side of [-1, 1] as const) {
    const raised = side === swing ? 1.3 : 0;
    const foot = MIDDLE + side * (LEG * 1.2 + spread);
    brush.limb(
      [MIDDLE + side * LEG * 1.12, heightOf(HIP)],
      [foot, ground - 2 - raised],
      [LEG, LEG * 0.92],
      trousers,
      { light: side > 0 ? -0.1 : 0, within: (_, y) => y < ground - 1.2 - raised },
    );
    drawShoe(brush, foot + side * 0.3, ground - raised, 2, side > 0 ? -0.06 : 0.04);
  }
  for (const side of [-1, 1] as const) {
    const reach = side * swing * 0.9;
    const out = HALF_CHEST + (riding ? 2.4 : 1.4);
    brush.limb(
      [MIDDLE + side * HALF_CHEST, shoulder],
      [MIDDLE + side * out, hand + reach],
      [ARM, ARM * 0.9],
      top,
      { light: side > 0 ? -0.12 : 0.02 },
    );
    const light = side > 0 ? -0.08 : 0;
    brush.ball(MIDDLE + side * (out + 0.2), hand + reach + 0.9, 1.25, 1.2, skin, { light });
  }
  drawChest(brush, HALF_CHEST, top, heightOf);

  const waist = heightOf(HIP + 0.9);
  if (facing === 'up') {
    if (backpack) drawBackpack(brush, MIDDLE, HALF_CHEST * 0.95, shoulder, heightOf(HIP));
    return;
  }
  brush.fill([MIDDLE - 1.5, heightOf(NECK), MIDDLE + 1.5, heightOf(NECK - 2.2)], (x, y) => {
    const depth = (y - heightOf(NECK)) / 2.2;
    return Math.abs(x - MIDDLE) < 1.5 * (1 - depth) ? paintOf(skin) : undefined;
  });
  brush.rect(MIDDLE - 0.6, waist, 1.2, 0.9, BUCKLE);
  brush.rect(MIDDLE - 0.2, heightOf(NECK - 2.4), 0.5, NECK - HIP - 3.4, shadeOf(top, 0.15));
  for (const down of [3.4, 5.2]) brush.rect(MIDDLE + 0.5, heightOf(NECK - down), 0.5, 0.5, BUTTONS);
  if (!backpack) return;
  for (const side of [-1, 1] as const) {
    const x = MIDDLE + side * HALF_CHEST * 0.68;
    brush.limb([x, heightOf(NECK - 0.4)], [x, heightOf(HIP + 1.6)], [0.6, 0.6], PACK, {
      light: side > 0 ? -0.15 : 0,
    });
  }
}

/** Facing left. */
function drawBodyFromSide(brush: Brush, figure: Figure, ground: number, heightOf: HeightOf): void {
  const { colours, step, backpack, riding } = figure;
  const { skin, top, trousers } = colours;
  const swing = step === 1 ? 1 : step === 2 ? -1 : 0;
  const shoulder = heightOf(NECK - ARM);
  const hand = heightOf(HIP + 0.8);

  for (const leg of [1, -1] as const) {
    const ahead = (riding ? 1 : swing) * leg * STRIDE;
    const raised = !riding && ahead > 0 ? 0.5 : 0;
    const light = leg > 0 ? -0.14 : 0;
    brush.limb(
      [MIDDLE, heightOf(HIP)],
      [MIDDLE + ahead, ground - 1.9 - raised],
      [LEG, LEG * 0.92],
      trousers,
      { light, within: (_, y) => y < ground - 1.2 },
    );
    drawShoe(brush, MIDDLE + ahead - 0.7, ground - raised, 2.5, light);
  }
  const reach = swing * STRIDE * 0.8;
  brush.limb([MIDDLE + 0.4, shoulder], [MIDDLE + 0.4 - reach, hand], [ARM, ARM * 0.9], top, {
    light: -0.16,
  });
  const chest = HALF_CHEST * 0.82;
  if (backpack) drawBackpack(brush, MIDDLE + HALF_CHEST * 0.9 + 0.6, 2.3, shoulder, heightOf(HIP));
  drawChest(brush, chest, top, heightOf);
  const near = MIDDLE + 0.3 + reach;
  brush.limb([MIDDLE + 0.3, shoulder + 0.3], [near, hand], [ARM, ARM * 0.9], top, { light: 0.06 });
  brush.ball(near - 0.1 + reach * 0.12, hand + 0.9, 1.25, 1.2, skin);
}

function drawChest(brush: Brush, half: number, top: string, heightOf: HeightOf): void {
  brush.limb(
    [MIDDLE, heightOf(NECK - half * 0.75)],
    [MIDDLE, heightOf(HIP - 1)],
    [half, half * 0.93],
    top,
    { within: (_, y) => y < heightOf(HIP - 0.2) },
  );
  brush.rect(MIDDLE - half * 0.93, heightOf(HIP + 0.9), half * 1.86, 0.9, BELT);
}

function drawBackpack(brush: Brush, x: number, half: number, top: number, bottom: number): void {
  const middle = (top + bottom) / 2 + 0.3;
  brush.ball(x, middle, half, (NECK - HIP) * 0.52, PACK);
  if (half < 3) return;
  brush.rect(x - half * 0.74, middle - 0.7, half * 1.48, 0.5, PACK_SEAM);
  brush.rect(x - 0.6, middle - 0.7, 1.2, 1.5, PACK_CLASP);
}

function drawHead(brush: Brush, { facing, hairStyle, colours }: Figure, { x, y }: HeadPlace): void {
  const { skin, hair } = colours;
  const { rx, ry } = HEAD;
  const isSide = facing === 'left';
  const isBack = facing === 'up';
  const isLoose = hairStyle === 'bob' || hairStyle === 'long';

  if (isLoose) {
    // Leaves the neck free, or the hair would look like a hood.
    const isHair = (px: number, py: number) =>
      isBack || py < y || (isSide ? px > x + rx * 0.1 : Math.abs(px - x) > rx * 0.62);
    brush.ball(x + (isSide ? 0.8 : 0), y + ry * 0.24, rx * (isSide ? 1.06 : 1.2), ry * 1.12, hair, {
      light: -0.14,
      within: isHair,
    });
  }
  if (hairStyle === 'long') {
    for (const side of isSide ? [0.8] : [-0.9, 0.9]) {
      brush.limb([x + rx * side, y + 2], [x + rx * side, y + ry * 1.75], [1.9, 1.3], hair, {
        light: side > 0 && !isSide ? -0.14 : -0.06,
      });
    }
    if (isBack) brush.limb([x, y + 4], [x, y + ry * 1.5], [5, 4.4], hair, { light: -0.06 });
  } else if (!isLoose && facing === 'down') {
    brush.ball(x - rx, y + 0.8, 1, 1.4, skin);
    brush.ball(x + rx, y + 0.8, 1, 1.4, skin, { light: -0.1 });
  }
  brush.ball(x, y + 0.3, rx, ry, skin, { light: 0.06, mixing: 0.1 });
  if (isSide) brush.ball(x - rx, y + ry * 0.3, 0.8, 0.7, skin, { light: 0.05 });
  drawHair(brush, facing, hairStyle, hair, { x, y });
  if (!isBack) drawFace(brush, isSide, colours, { x, y });
}

/** How far down the forehead the hair reaches, `across` units from the middle of the head. */
function hairline(style: HairStyle, isSide: boolean, across: number): number {
  const { ry } = HEAD;
  const teeth = (width: number) => (Math.floor((across + 36) / width) % 2 ? 0.7 : 0);
  if (style === 'fringe') return -ry * 0.14 + teeth(2);
  if (style === 'short') return -ry * 0.42 + teeth(1.6);
  return isSide ? -ry * 0.3 : -ry * 0.25 - (across + 2) * 0.22;
}

function isHairAt(facing: DrawnFacing, style: HairStyle, across: number, down: number): boolean {
  const { rx, ry } = HEAD;
  const isLoose = style === 'bob' || style === 'long';
  if (facing === 'up') return isLoose || down < ry * 0.86 - 0.6;
  if (down < hairline(style, facing === 'left', across)) return true;
  if (facing === 'down') return Math.abs(across) > rx * 0.86 && down < ry * (isLoose ? 0.9 : 0.12);
  const isEar = across < rx * 0.42 && down > -0.2 && down < 2;
  return across > rx * 0.18 && down < ry * (isLoose ? 0.95 : 0.34) && !isEar;
}

/** A cap of hair with strands and a band of light. */
function drawHair(
  brush: Brush,
  facing: DrawnFacing,
  style: HairStyle,
  hair: string,
  { x, y }: HeadPlace,
): void {
  const { rx, ry } = HEAD;
  const [width, height] = [rx * 1.14, ry * 1.2];
  const middle = x + (facing === 'left' ? 0.5 : 0);
  const box = [middle - width, y - height - 0.6, middle + width, y + height] as const;
  brush.fill(box, (px, py, order) => {
    const u = (px - middle) / width;
    const v = (py - y + 0.6) / height;
    if (u * u + v * v >= 1 || !isHairAt(facing, style, px - x, py - y)) return undefined;
    const isStrand = grain((px + (py - y) * u * 0.6) * 1.4, 1) > 0.66;
    const isShine = Math.abs(py - (y - ry * 0.72 + u * u * 2.4)) < 0.7 && u > -0.75 && u < 0.35;
    const light = 0.56 - u * 0.14 - v * 0.14 + (isStrand ? -0.14 : 0) + (isShine ? 0.24 : 0);
    return shadeOf(hair, light + order * 0.1);
  });
}

function drawFace(
  brush: Brush,
  isSide: boolean,
  { skin, hair }: Figure['colours'],
  { x, y }: HeadPlace,
): void {
  const { rx, ry } = HEAD;
  const blush: Paint = mix(paintOf(skin), BLUSH, 0.45);
  const brow = shadeOf(hair, 0.15);
  const mouth = y + ry * 0.7;
  const eye = (at: number, look: number) => {
    const level = y + ry * 0.26;
    brush.disc(at, level, 1.05, 1.5, EYE_WHITE).disc(at + look, level + 0.15, 0.85, 1.3, EYE);
    brush.rect(at - 0.5, level - 0.9, 0.5, 0.5, [255, 255, 255]);
    brush.rect(at - 0.9, level - 2.3, 1.8, 0.5, brow);
  };
  if (isSide) {
    eye(x - rx * 0.56, -0.1);
    brush.disc(x - rx * 0.3, y + ry * 0.58, 0.9, 0.55, blush);
    brush.rect(x - rx * 0.72, mouth, 1.4, 0.5, MOUTH);
    return;
  }
  for (const side of [-1, 1] as const) {
    eye(x + side * rx * 0.44, 0.05);
    brush.disc(x + side * rx * 0.68, y + ry * 0.58, 1, 0.6, blush);
  }
  brush.rect(x - 0.3, y + ry * 0.47, 0.6, 0.5, mix(paintOf(skin), NOSE, 0.45));
  brush.rect(x - 1, mouth + 0.2, 2, 0.5, MOUTH);
  for (const at of [x - 1.5, x + 1]) brush.rect(at, mouth - 0.2, 0.5, 0.5, MOUTH);
}
