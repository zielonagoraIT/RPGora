import { cityFile } from '../core/city-files';
import { districtOf } from '../content/districts';
import { cellars, type Cellar } from '../content/underground';
import { leadingArrow } from '../core/arrow-art';
import type { Position } from '../core/city-map';
import { bearing, distance } from '../core/places';
import { element } from './dom';

/** In CSS pixels. Whole streets fit in the circle, and single houses can still be told apart. */
const TILE = 1.25;
/** This close the hero needs no arrow any more. */
const THERE = 3;

export interface Minimap {
  readonly element: HTMLElement;
  /**
   * Puts the hero in the middle and points the arrow at the target. A dot shows the way to
   * `card`, on the edge when it is further away.
   */
  show(hero: Position, target: Position | undefined, card?: Position): void;
}

/** The surroundings of the hero in a circle. The arrow on its edge always shows where to go. */
export function createMinimap(): Minimap {
  const picture = element('img');
  picture.alt = '';
  picture.draggable = false;
  const signs = element('span', { className: 'minimap-cellars' }, ...cellars.map(signOf));
  const pin = element('span', { className: 'minimap-pin' });
  const ground = element('span', { className: 'minimap-ground' }, picture, signs, pin);
  const arrow = element('span', { className: 'minimap-arrow' });
  arrow.append(drawArrow());
  const hero = element('span', { className: 'minimap-hero' });
  const cardDot = element('span');
  const cardWay = element('span', { className: 'minimap-card' }, cardDot);
  // The line of text beside it says the same.
  const circle = element('span', { className: 'minimap' }, ground, hero, cardWay, arrow);
  circle.setAttribute('aria-hidden', 'true');
  let shown = '';

  return {
    element: circle,
    show(from, target, card) {
      const { id, left, top, width, height } = districtOf(from);
      if (shown !== id) {
        shown = id;
        picture.src = overviewOf(id);
        picture.width = width * TILE;
        picture.height = height * TILE;
      }
      const shift = (tiles: number): string => `${String(tiles * TILE)}px`;
      picture.style.translate = `${shift(left - from.x - 0.5)} ${shift(top - from.y - 0.5)}`;
      signs.style.translate = `${shift(-from.x)} ${shift(-from.y)}`;
      cardWay.hidden = !card;
      if (card) {
        const steps = Math.hypot(card.x - from.x, card.y - from.y);
        cardWay.style.rotate = `${String(bearing(from, card))}deg`;
        cardDot.style.left = `min(100%, 50% + ${shift(steps)})`;
      }
      pin.hidden = !target;
      arrow.hidden = !target || distance(from, target) < THERE;
      if (!target) return;
      pin.style.translate = `${shift(target.x - from.x)} ${shift(target.y - from.y)}`;
      arrow.style.rotate = `${String(bearing(from, target))}deg`;
    },
  };
}

/** The board with grapes that stands over every wine cellar in the city. */
export function cellarSign(): HTMLImageElement {
  const sign = element('img', { className: 'cellar-sign' });
  sign.src = cityFile('cellar-sign.png');
  sign.alt = '';
  sign.draggable = false;
  return sign;
}

function signOf({ hatch }: Cellar): HTMLImageElement {
  const sign = cellarSign();
  sign.style.left = `${String(hatch.x * TILE)}px`;
  sign.style.top = `${String(hatch.y * TILE)}px`;
  return sign;
}

function drawArrow(): SVGSVGElement {
  const { width, height, corners, outline, colours } = leadingArrow;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${String(width)} ${String(height)}`);
  const shape = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  shape.setAttribute('points', corners.join(' '));
  shape.setAttribute('fill', colours.fill);
  shape.setAttribute('stroke', colours.outline);
  shape.setAttribute('stroke-width', String(outline));
  shape.setAttribute('stroke-linejoin', 'round');
  svg.append(shape);
  return svg;
}

/** Drawn by tools/city, one pixel for each tile. */
export const overviewOf = (district: string): string => cityFile(`${district}-overview.png`);
