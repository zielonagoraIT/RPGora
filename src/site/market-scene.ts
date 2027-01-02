import { siteTexts } from '../content/site-texts';
import type { Position } from '../core/city-map';
import { DETAIL } from '../core/brush';
import { fighterArt } from '../core/fighter-art';
import type { HeroLook } from '../core/hero';
import { drawHero, HERO_FRAME_SIZE, HERO_HEIGHT, HERO_SCALE } from '../core/hero-sprite';
import {
  advanceMarket,
  aim,
  FLOCK,
  nearestPigeon,
  openMarket,
  throwAt,
  type Yard,
} from '../core/market';
import type { Facing } from '../core/movement';
import { paintSketch, SKETCH_SCALE, type Sketch } from '../core/sketch';
import { shotArt } from '../core/toy-art';
import { TILE_SIZE } from '../core/viewport';

const GOLD = '#d9a441';
const OUTLINE = '#1d2433';

interface Townsperson extends Position {
  readonly look: HeroLook;
}

const NARROW = 900;
/** From this width the picture would not fill the screen when enlarged only twice. */
const VERY_WIDE = 2200;

/** In tiles of the picture. On a wide screen the text covers the left part of the square. */
const layouts = {
  narrow: {
    centre: { x: 46, y: 16.5 },
    hero: { x: 45, y: 20 },
    yard: { left: 41, right: 50.5, top: 13.5, bottom: 20.5 },
  },
  wide: {
    centre: { x: 43.5, y: 17.5 },
    hero: { x: 46, y: 22 },
    yard: { left: 40, right: 64, top: 13.5, bottom: 26 },
  },
} as const satisfies Record<string, { centre: Position; hero: Position; yard: Yard }>;

/** Runs the little game on the market square until the page is left. */
export function runMarket(canvas: HTMLCanvasElement, look: HeroLook): void {
  const context = canvas.getContext('2d');
  const panel = document.getElementById('throwing');
  const note = document.getElementById('market-note');
  if (!context || !panel || !note) return;

  const picture = new Image();
  picture.src = canvas.dataset.picture ?? '';
  const people = (JSON.parse(canvas.dataset.people ?? '[]') as Townsperson[]).map((one) => ({
    ...one,
    sprite: heroSprite(one.look, 'down'),
  }));
  const heroSprites: Record<Facing, HTMLCanvasElement> = {
    down: heroSprite(look, 'down'),
    up: heroSprite(look, 'up'),
    left: heroSprite(look, 'left'),
    right: heroSprite(look, 'right'),
  };
  const pigeonFrames = fighterArt.pigeon[0]?.map(sprite) ?? [];
  const bubbleSprite = sprite(shotArt.bubbles);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const narrow = window.matchMedia(`(max-width: ${String(NARROW)}px)`);
  let layout = narrow.matches ? layouts.narrow : layouts.wide;
  let market = openMarket(layout.hero, layout.yard, Math.random);
  let facing: Facing = 'down';
  let zoom = 2;
  let corner: Position = { x: 0, y: 0 };

  const measure = (): void => {
    const { clientWidth, clientHeight } = canvas;
    zoom = clientWidth > VERY_WIDE ? 3 : 2;
    const width = Math.ceil(clientWidth / zoom);
    const height = Math.ceil(clientHeight / zoom);
    // People have more pixels than the square they stand on.
    canvas.width = width * DETAIL;
    canvas.height = height * DETAIL;
    context.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
    context.imageSmoothingEnabled = false;
    const within = (value: number, room: number): number => Math.max(0, Math.min(room, value));
    corner = {
      x: Math.round(
        within(layout.centre.x * TILE_SIZE - width / 2, picture.width / DETAIL - width),
      ),
      y: Math.round(
        within(layout.centre.y * TILE_SIZE - height / 2, picture.height / DETAIL - height),
      ),
    };
    draw();
  };

  /** Puts a picture on a tile, in the middle of its lower edge. */
  const put = (
    image: HTMLCanvasElement,
    { x, y }: Position,
    { flipped = false, scale = 1 } = {},
  ): void => {
    const width = image.width * scale;
    const height = image.height * scale;
    const left = Math.round((x + 0.5) * TILE_SIZE - corner.x - width / 2);
    const top = Math.round((y + 1) * TILE_SIZE - corner.y - height);
    context.save();
    context.translate(left + (flipped ? width : 0), top);
    if (flipped) context.scale(-1, 1);
    context.drawImage(image, 0, 0, width, height);
    context.restore();
  };

  const draw = (): void => {
    context.clearRect(0, 0, canvas.width / DETAIL, canvas.height / DETAIL);
    context.drawImage(
      picture,
      -corner.x,
      -corner.y,
      picture.width / DETAIL,
      picture.height / DETAIL,
    );
    const actors = [
      ...people.map((one) => ({
        y: one.y,
        draw: () => {
          put(one.sprite, one, { scale: HERO_SCALE });
        },
      })),
      {
        y: market.hero.y,
        draw: () => {
          put(heroSprites[facing], market.hero, { scale: HERO_SCALE });
        },
      },
      ...market.pigeons.map((pigeon) => ({
        // Whoever flies is above everything else.
        y: pigeon.leaving ? Infinity : pigeon.y,
        draw: () => {
          const moving = pigeon.leaving || (pigeon.rest <= 0 && !calm.matches);
          const frame = moving
            ? Math.floor(performance.now() / (pigeon.leaving ? 90 : 220)) % 2
            : 0;
          const image = pigeonFrames[frame];
          const toRight = pigeon.leaving || pigeon.goal.x > pigeon.x;
          if (image) put(image, pigeon, { flipped: toRight, scale: SKETCH_SCALE });
        },
      })),
    ].sort((a, b) => a.y - b.y);
    for (const actor of actors) actor.draw();
    // Shows who throws, as the residents look alike.
    const tip = {
      x: Math.round((market.hero.x + 0.5) * TILE_SIZE - corner.x),
      y: Math.round((market.hero.y + 1 - HERO_HEIGHT) * TILE_SIZE - corner.y - 4),
    };
    for (const [colour, size] of [
      [OUTLINE, 6],
      [GOLD, 4],
    ] as const) {
      context.fillStyle = colour;
      const top = tip.y - (size === 6 ? 0 : 2);
      for (let row = 0; row < size; row += 1) {
        context.fillRect(tip.x - row - 1, top - row, 2 * row + 2, 1);
      }
    }
    for (const { x, y } of market.bubbles)
      put(bubbleSprite, { x: x + 0.2, y: y - 0.2 }, { scale: SKETCH_SCALE });
  };

  const throwTo = (target: Position): void => {
    const [dx, dy] = [target.x - market.hero.x, target.y - market.hero.y];
    if (Math.abs(dx) > Math.abs(dy)) facing = dx > 0 ? 'right' : 'left';
    else facing = dy > 0 ? 'down' : 'up';
    market = throwAt(market, target);
  };

  const tell = (): void => {
    const { won, count } = siteTexts.market;
    const text = market.chased >= FLOCK ? won : count(market.chased);
    if (note.textContent !== text) note.textContent = text;
  };

  let last = performance.now();
  let visible = true;
  const tick = (now: number): void => {
    // After a pause, for example in another tab, the pigeons go on from where they were.
    const time = Math.min(50, now - last);
    last = now;
    if (visible) {
      const { chased } = market;
      const next = advanceMarket(market, time, Math.random);
      market = calm.matches ? { ...next, pigeons: standing(next.pigeons, market.pigeons) } : next;
      if (market.chased !== chased) tell();
      draw();
    }
    requestAnimationFrame(tick);
  };

  void picture.decode().then(() => {
    panel.hidden = false;
    measure();
    new ResizeObserver(measure).observe(canvas);
    new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    }).observe(canvas);
    requestAnimationFrame(tick);
  });

  narrow.addEventListener('change', () => {
    layout = narrow.matches ? layouts.narrow : layouts.wide;
    market = { ...openMarket(layout.hero, layout.yard, Math.random), chased: market.chased };
    measure();
  });
  canvas.addEventListener('click', ({ offsetX, offsetY }) => {
    const at = {
      x: (offsetX / zoom + corner.x) / TILE_SIZE - 0.5,
      y: (offsetY / zoom + corner.y) / TILE_SIZE - 0.5,
    };
    throwTo(aim(market, at));
  });
  document.getElementById('throw')?.addEventListener('click', () => {
    const pigeon = nearestPigeon(market);
    if (pigeon) throwTo(pigeon);
  });
}

/** For people who asked for less motion: pigeons stay where they are until they are hit. */
function standing<Pigeon extends Position & { id: number; leaving: boolean }>(
  now: readonly Pigeon[],
  before: readonly Pigeon[],
): Pigeon[] {
  return now
    .filter(({ leaving }) => !leaving)
    .map((pigeon) => before.find(({ id }) => id === pigeon.id) ?? pigeon);
}

function heroSprite(look: HeroLook, facing: Facing): HTMLCanvasElement {
  return toCanvas(new ImageData(drawHero(look, facing, 0, { shadow: true }), HERO_FRAME_SIZE));
}

function sprite(sketch: Sketch): HTMLCanvasElement {
  const { pixels, width } = paintSketch(sketch);
  return toCanvas(new ImageData(pixels, width));
}

function toCanvas(image: ImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d')?.putImageData(image, 0, 0);
  return canvas;
}
