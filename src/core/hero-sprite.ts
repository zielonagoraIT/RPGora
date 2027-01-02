import { Brush, DETAIL } from './brush';
import type { HatId } from './gear';
import type { HeroLook } from './hero';
import { drawFigure, headOf, type Step } from './hero-figure';
import { BOARD_HEIGHT, drawBoard, drawHat } from './hero-hats';
import type { Facing } from './movement';

/** In units of a sixteenth of a metre, like everything in the drawing of a person. */
const SIDE = 32;
/** The soles are one pixel above the lower edge, which leaves room for the outline. */
const GROUND = SIDE - 0.5;

/** Width and height of one frame in pixels. A person takes the middle of it. */
export const HERO_FRAME_SIZE = SIDE * DETAIL;

/** How much a frame is made smaller to have the same scale as the map. */
export const HERO_SCALE = 1 / DETAIL;

/** How far the top of the hair is above the ground, in tiles of the map. */
export const HERO_HEIGHT = 1.8;

/** A square part of a frame, in pixels. */
export interface FrameView {
  readonly left: number;
  readonly top: number;
  readonly size: number;
}

/** From head to toe. */
export const WHOLE_VIEW: FrameView = { left: 0, top: 0, size: HERO_FRAME_SIZE };

/** Only the head, for small pictures. A hat needs more room above and at the sides. */
export const faceView = (hat?: HatId): FrameView =>
  hat ? { left: 13, top: 0, size: 38 } : { left: 16, top: 6, size: 32 };

/** Standing still, then the left and the right step. */
export const HERO_STEPS = [0, 1, 2] as const satisfies readonly Step[];
export type HeroStep = Step;

/** What the hero wears and rides. */
export interface HeroExtras {
  readonly hat?: HatId | undefined;
  readonly skateboard?: boolean | undefined;
  /** Only the hero carries one, which tells the hero from the residents. */
  readonly backpack?: boolean | undefined;
  /** A soft shadow on the ground. */
  readonly shadow?: boolean | undefined;
}

const skins: Record<HeroLook['skin'], string> = {
  porcelain: '#ffdcc0',
  peach: '#fbc096',
  honey: '#dd9e6a',
  bronze: '#b4734a',
  cocoa: '#96603f',
};

const hairColours: Record<HeroLook['hairColour'], string> = {
  blond: '#eec25c',
  ginger: '#d9773f',
  brown: '#87543a',
  black: '#4a4256',
  blue: '#559bd8',
  pink: '#ea8fb4',
};

const tops: Record<HeroLook['top'], string> = {
  green: '#3fa076',
  red: '#cf4c4a',
  yellow: '#ecb73f',
  blue: '#4a86c5',
  violet: '#8f68bd',
  white: '#ece4d8',
};

const trousers: Record<HeroLook['trousers'], string> = {
  denim: '#637fb8',
  sand: '#cfc39a',
  black: '#55506a',
  olive: '#878f4c',
  burgundy: '#94495a',
};

/** The colour that stands for each choice, for example on the buttons of the hero creator. */
export const swatches = { skin: skins, hairColour: hairColours, top: tops, trousers };

/** Draws one frame of the hero as RGBA pixels, four bytes each, row by row from the top left. */
export function drawHero(
  look: HeroLook,
  facing: Facing,
  step: HeroStep = 0,
  { hat, skateboard = false, backpack = false, shadow = false }: HeroExtras = {},
): Uint8ClampedArray<ArrayBuffer> {
  const isMirrored = facing === 'right';
  const drawnFacing = isMirrored ? 'left' : facing;
  const brush = new Brush(SIDE);
  // On a skateboard the hero stands still.
  const figure = {
    facing: drawnFacing,
    step: skateboard ? 0 : step,
    hairStyle: look.hairStyle,
    backpack,
    riding: skateboard,
    colours: {
      skin: skins[look.skin],
      hair: hairColours[look.hairColour],
      top: tops[look.top],
      trousers: trousers[look.trousers],
    },
  };
  const ground = skateboard ? GROUND - BOARD_HEIGHT : GROUND;
  if (skateboard) drawBoard(brush, SIDE / 2, GROUND, drawnFacing);
  drawFigure(brush, figure, ground);
  // Nobody rides without a helmet, whatever hat is on.
  const worn = skateboard ? 'helmet' : hat;
  if (worn) drawHat(brush, worn, headOf(figure, ground), drawnFacing);
  brush.outline();
  const drawn = isMirrored ? brush.mirrored() : brush;
  // After the mirror, because the light always comes from the left.
  if (shadow) drawn.shadow(SIDE / 2 + 2.6, GROUND - 1.4, skateboard ? 9.5 : 7.5, 1.9);
  return drawn.pixels;
}
