import { busStops } from '../content/bus';
import { districtOf, districts, type District } from '../content/districts';
import { missionTexts, type Mission, type MissionId } from '../content/missions';
import { cellars } from '../content/underground';
import { nearestOnFoot, nextStop, wayTo } from '../content/ways';
import type { Position } from '../core/city-map';
import { openDialog } from './dialog';
import { button, element } from './dom';
import { cellarSign, overviewOf } from './minimap';

/** CSS pixels for each tile. One more step out shows the whole district instead. */
const SCALES = [2, 3, 5] as const;

export interface QuestMapOptions {
  readonly hero: Position;
  readonly missions: readonly Mission[];
  readonly chosen: () => MissionId | undefined;
  readonly onChoose: (mission: MissionId) => void;
  readonly onClosed: () => void;
}

/** The city with everything there is to do. Choosing a mission decides where the arrow leads. */
export function showQuestMap(root: HTMLElement, options: QuestMapOptions): void {
  const { hero, missions, chosen, onChoose, onClosed } = options;
  const dialog = openDialog(root, onClosed);
  dialog.classList.add('quest-map');

  let district = districtOf(hero);
  /** Counts steps in from the view of the whole district. */
  let zoom = 2;
  let middle: Position = hero;

  const stage = element('div', { className: 'map-stage' });
  const view = element('div', { className: 'map-view' }, stage);
  view.tabIndex = 0;
  view.setAttribute('role', 'group');
  view.setAttribute('aria-label', missionTexts.heading);
  letMouseDrag(view);

  const zoomIn = button('+', () => {
    zoomTo(zoom + 1);
  });
  zoomIn.setAttribute('aria-label', missionTexts.zoomIn);
  const zoomOut = button('−', () => {
    zoomTo(zoom - 1);
  });
  zoomOut.setAttribute('aria-label', missionTexts.zoomOut);
  const tabs = districts.map((other) => {
    const tab = button(other.name, () => {
      show(other, other === districtOf(hero) ? hero : other.start);
    });
    return { other, tab };
  });

  const scaleNow = (): number =>
    zoom === 0
      ? Math.min(view.clientWidth / district.width, view.clientHeight / district.height)
      : (SCALES[zoom - 1] ?? 1);

  function zoomTo(next: number): void {
    const { left, top } = district;
    const scale = scaleNow();
    // What the player sees in the middle now stays there.
    middle = {
      x: left + (view.scrollLeft + view.clientWidth / 2) / scale,
      y: top + (view.scrollTop + view.clientHeight / 2) / scale,
    };
    zoom = Math.max(0, Math.min(SCALES.length, next));
    draw();
  }

  function show(next: District, centre: Position): void {
    district = next;
    middle = centre;
    draw();
  }

  function draw(): void {
    const scale = scaleNow();
    const { left, top, width, height } = district;
    const at = ({ x, y }: Position) => ({
      x: (x + 0.5 - left) * scale,
      y: (y + 0.5 - top) * scale,
    });
    const put = <Sign extends HTMLElement>(sign: Sign, place: Position): Sign => {
      const { x, y } = at(place);
      sign.style.left = `${String(x)}px`;
      sign.style.top = `${String(y)}px`;
      return sign;
    };
    const isShown = (place: Position): boolean => districtOf(place) === district;

    const picture = element('img');
    picture.src = overviewOf(district.id);
    picture.alt = '';
    picture.draggable = false;
    stage.style.width = `${String(width * scale)}px`;
    stage.style.height = `${String(height * scale)}px`;

    const current = missions.find(({ id }) => id === chosen());
    const next = current && nextStop(current.places, hero);
    const stops = busStops
      .filter(isShown)
      .map((stop) => put(element('span', { className: 'map-stop', text: 'A' }), stop));
    const entrances = cellars
      .map(({ hatch }) => hatch)
      .filter(isShown)
      .map((hatch) => put(cellarSign(), hatch));
    const pins = missions.flatMap((mission, index) =>
      placesOf(mission, current, hero)
        .filter(isShown)
        .map((place) => {
          const pin = button(String(index + 1), () => {
            choose(mission);
          });
          pin.className = mission === current ? 'map-pin chosen' : 'map-pin';
          // The list says the same to those who do not see the map.
          pin.tabIndex = -1;
          return put(pin, place);
        }),
    );
    const signs = element('div', {}, ...stops, ...entrances, ...pins);
    signs.setAttribute('aria-hidden', 'true');
    stage.replaceChildren(picture);
    if (isShown(hero)) {
      if (next) stage.append(drawWay(at(hero), at(next)));
      signs.append(put(element('span', { className: 'map-hero', text: missionTexts.you }), hero));
    }
    stage.append(signs);

    const { x, y } = at(middle);
    view.scrollTo(x - view.clientWidth / 2, y - view.clientHeight / 2);
    zoomIn.disabled = zoom === SCALES.length;
    zoomOut.disabled = zoom === 0;
    for (const { other, tab } of tabs) {
      tab.setAttribute('aria-pressed', String(other === district));
    }
    for (const { mission, card } of cards) {
      card.setAttribute('aria-pressed', String(mission === current));
    }
  }

  const cards = missions.map((mission, index) => {
    const nearest = nearestOnFoot(mission.places, hero);
    const card = button('', () => {
      choose(mission);
    });
    card.disabled = mission.done;
    card.append(
      element('span', { className: 'map-pin', text: mission.done ? '✓' : String(index + 1) }),
      element(
        'span',
        {},
        element('strong', { text: mission.name }),
        element('span', { text: mission.goal }),
        element('span', {
          className: 'hint',
          text: mission.done ? missionTexts.done : nearest ? wayTo(hero, nearest) : '',
        }),
        element('span', { className: 'chosen-mark', text: missionTexts.chosen }),
      ),
    );
    return { mission, card };
  });

  function choose(mission: Mission): void {
    onChoose(mission.id);
    const place = nearestOnFoot(mission.places, hero);
    if (place) show(districtOf(place), place);
    else draw();
    // On a phone the list can be far below the map that has just changed.
    dialog.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const start = button(
    missionTexts.start,
    () => {
      dialog.close();
    },
    'primary',
  );
  dialog.append(
    element('h2', { text: missionTexts.heading }),
    element(
      'div',
      { className: 'map-side' },
      element(
        'div',
        { className: 'map-frame' },
        view,
        element('div', { className: 'map-zoom' }, zoomIn, zoomOut),
      ),
      element('div', { className: 'map-tabs' }, ...tabs.map(({ tab }) => tab)),
    ),
    element(
      'div',
      { className: 'map-missions' },
      element('p', { className: 'hint', text: missionTexts.hint }),
      element('ul', { className: 'things' }, ...cards.map(({ card }) => element('li', {}, card))),
    ),
    element('div', { className: 'actions' }, start),
  );
  start.focus();
  draw();
}

/** Every place of the chosen mission, but only the nearest of others, or pins would hide pins. */
function placesOf(
  mission: Mission,
  current: Mission | undefined,
  hero: Position,
): readonly Position[] {
  if (mission === current) return mission.places;
  const nearest = nearestOnFoot(mission.places, hero);
  return nearest ? [nearest] : [];
}

/** A straight dashed line, because it says "that way" rather than "through this gate". */
function drawWay(from: Position, to: Position): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'map-way');
  for (const className of ['edge', 'dashes']) {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('class', className);
    for (const [name, value] of Object.entries({ x1: from.x, y1: from.y, x2: to.x, y2: to.y })) {
      line.setAttribute(name, String(value));
    }
    svg.append(line);
  }
  return svg;
}

/** Fingers scroll by themselves. A mouse expects to grab a map. */
function letMouseDrag(view: HTMLElement): void {
  view.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('button')) return;
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener('pointermove', (event) => {
    if (view.hasPointerCapture(event.pointerId) && event.pointerType === 'mouse') {
      view.scrollBy(-event.movementX, -event.movementY);
    }
  });
}
