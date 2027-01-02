import { toRgb, type Drawing } from './drawing';
import type { HatId } from './gear';
import { gearColours, hatArt } from './gear-art';
import type { HeroLook } from './hero';
import { bodyArt, hairArt } from './hero-art';
import type { Facing } from './movement';
import { skateboardArt, skateboardColours } from './skateboard-art';
import { TILE_SIZE } from './viewport';

/** Width and height of one frame in pixels, the same as one map tile. */
export const HERO_FRAME_SIZE = TILE_SIZE;

/** Standing still, then the left and the right step. */
export const HERO_STEPS = [0, 1, 2] as const;
export type HeroStep = (typeof HERO_STEPS)[number];

/** What the hero wears and rides. */
export interface HeroExtras {
  readonly hat?: HatId | undefined;
  readonly skateboard?: boolean | undefined;
}

interface Shades {
  readonly main: string;
  readonly shade: string;
}

interface SkinShades extends Shades {
  readonly outline: string;
  readonly mouth: string;
}

const skins: Record<HeroLook['skin'], SkinShades> = {
  porcelain: { main: '#ffe0c2', shade: '#f4bf9f', outline: '#8d5243', mouth: '#dd8f7c' },
  peach: { main: '#ffc999', shade: '#f1b089', outline: '#8d5243', mouth: '#d98a6c' },
  honey: { main: '#e0a16c', shade: '#c98a5a', outline: '#75422f', mouth: '#b06a4a' },
  bronze: { main: '#b4734a', shade: '#9a603d', outline: '#5c3425', mouth: '#824a33' },
  cocoa: { main: '#96603f', shade: '#7f4f35', outline: '#40241c', mouth: '#653a29' },
};

const hairColours: Record<HeroLook['hairColour'], Shades> = {
  blond: { main: '#f2cd6b', shade: '#d6a94c' },
  ginger: { main: '#dc8652', shade: '#c57652' },
  brown: { main: '#8a5a3c', shade: '#714731' },
  black: { main: '#4a4450', shade: '#383340' },
  blue: { main: '#5d9fd6', shade: '#4a82b8' },
  pink: { main: '#ea8fb4', shade: '#cf7299' },
};

const tops: Record<HeroLook['top'], Shades> = {
  green: { main: '#42a379', shade: '#369069' },
  red: { main: '#c2504d', shade: '#a54240' },
  yellow: { main: '#ecb73f', shade: '#cf9a2f' },
  blue: { main: '#4a86c5', shade: '#3b6fa8' },
  violet: { main: '#8d6bb8', shade: '#75569c' },
  white: { main: '#ece8dc', shade: '#cbc6b8' },
};

const trousers: Record<HeroLook['trousers'], Shades> = {
  denim: { main: '#6f86b8', shade: '#5a6f9e' },
  sand: { main: '#d6d4aa', shade: '#c5b993' },
  black: { main: '#55525e', shade: '#43404b' },
  olive: { main: '#8a9150', shade: '#727840' },
  burgundy: { main: '#94495a', shade: '#7b3a4a' },
};

const shoes: Shades = { main: '#dc8652', shade: '#c57652' };
const EYE = '#2e1d1d';

/** The colour that stands for each choice, for example on the buttons of the hero creator. */
export const swatches = {
  skin: mainColours(skins),
  hairColour: mainColours(hairColours),
  top: mainColours(tops),
  trousers: mainColours(trousers),
};

function mainColours<Id extends string>(palette: Record<Id, Shades>): Record<Id, string> {
  const pairs = Object.entries<Shades>(palette).map(([id, { main }]) => [id, main]);
  return Object.fromEntries(pairs) as Record<Id, string>;
}

/** Draws one frame of the hero as RGBA pixels, four bytes each, row by row from the top left. */
export function drawHero(
  look: HeroLook,
  facing: Facing,
  step: HeroStep = 0,
  { hat, skateboard = false }: HeroExtras = {},
): Uint8ClampedArray<ArrayBuffer> {
  const pixels = new Uint8ClampedArray(HERO_FRAME_SIZE * HERO_FRAME_SIZE * 4);
  const mirrored = facing === 'right';
  const drawnFacing = mirrored ? 'left' : facing;

  const paint = (drawing: Drawing, top: number, colours: PaintBox): void => {
    drawing.forEach((row, y) => {
      Array.from(row).forEach((letter, x) => {
        const colour = colours.get(letter);
        if (!colour) return;
        const column = mirrored ? HERO_FRAME_SIZE - 1 - x : x;
        pixels.set([...colour, 255], ((y + top) * HERO_FRAME_SIZE + column) * 4);
      });
    });
  };

  // The body rises by one pixel with every step, and what is on the head has to follow it.
  // On a skateboard the hero stands still, one pixel higher.
  const pose = skateboard ? 0 : step;
  const lift = pose === 0 && !skateboard ? 0 : -1;
  const colours = paintBox(look);
  paint(bodyArt[drawnFacing][pose], skateboard ? -1 : 0, colours);
  paint(hairArt[look.hairStyle][drawnFacing], lift, colours);
  // Nobody rides without a helmet, whatever hat is on.
  const worn = skateboard ? 'helmet' : hat;
  if (worn) paint(hatArt[worn][drawnFacing], lift, toPaintBox(gearColours));
  if (skateboard) paint(skateboardArt[drawnFacing], 0, toPaintBox(skateboardColours));
  return pixels;
}

type PaintBox = ReadonlyMap<string, readonly number[]>;

const toPaintBox = (colours: Readonly<Record<string, string>>): PaintBox =>
  new Map(Object.entries(colours).map(([letter, hex]) => [letter, toRgb(hex)]));

function paintBox(look: HeroLook): PaintBox {
  const skin = skins[look.skin];
  const hair = hairColours[look.hairColour];
  const top = tops[look.top];
  const legs = trousers[look.trousers];
  return toPaintBox({
    ...{ o: skin.outline, s: skin.main, S: skin.shade, m: skin.mouth, e: EYE },
    ...{ h: hair.main, H: hair.shade, t: top.main, T: top.shade },
    ...{ p: legs.main, P: legs.shade, f: shoes.main, F: shoes.shade },
  });
}
