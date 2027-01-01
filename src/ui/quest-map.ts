import { busStops } from '../content/bus';
import { districtOf, districts } from '../content/districts';
import { missionTexts, type Mission } from '../content/missions';
import { cellars } from '../content/underground';
import { nearestOnFoot, nextStop, wayTo } from '../content/ways';
import type { Position } from '../core/city-map';
import { button, element } from './dom';
import { openGameWindow, type Info } from './game-window';
import { cellarSign, overviewOf } from './minimap';

/** CSS pixels for each tile. One more step out shows the whole district instead. */
const SCALES = [2, 3, 5] as const;
/** Pins closer than this many pixels could not be touched one by one. */
const PIN_ROOM = 30;

export interface KnownPlace extends Position {
  readonly name: string;
}

/** A mission of the city, or an adventure from a file. */
export type MapMission = Omit<Mission, 'id'> & { readonly id: string };

export interface QuestMapOptions {
  /** Instead of the number of finished missions. */
  readonly title?: string;
  readonly hero: Position;
  readonly missions: readonly MapMission[];
  readonly chosen: () => string | undefined;
  readonly onChoose: (mission: string) => void;
  /** Where the hero has already been and can go at once. */
  readonly known: readonly KnownPlace[];
  /** Called just before the window closes. */
  readonly onTravel: (place: Position) => void;
  readonly onClosed: () => void;
}

/** Something on the map to touch. */
interface Sign {
  readonly key: string;
  readonly place: Position;
  readonly info: Info;
  readonly className: string;
  readonly face: string | HTMLElement;
  /** Pins make room for each other. Other signs stay exactly where they belong. */
  readonly isPin?: boolean;
}

/** The city with everything there is to do. Touching a sign tells what it is. */
export function showQuestMap(root: HTMLElement, options: QuestMapOptions): void {
  const { hero, missions, chosen, onChoose, known, onTravel, onClosed } = options;
  let district = districtOf(hero);
  /** Counts steps in from the view of the whole district. */
  let zoom = 2;
  let middle: Position = hero;

  const current = (): MapMission | undefined => missions.find(({ id }) => id === chosen());
  let touched = missionSigns()[0]?.key;

  const stage = element('div', { className: 'map-stage' });
  const view = element('div', { className: 'map-view' }, stage);
  view.tabIndex = 0;
  view.dataset.key = 'map';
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
  const frame = element(
    'div',
    { className: 'map-frame' },
    view,
    element('div', { className: 'map-zoom' }, zoomIn, zoomOut),
  );

  const window = openGameWindow(root, {
    title:
      options.title ??
      missionTexts.title(missions.filter(({ done }) => done).length, missions.length),
    close: missionTexts.close,
    onClosed,
    first: districts.indexOf(district),
    tabs: () =>
      districts.map((shown) => ({
        name: shown.name,
        draw: () => {
          if (shown !== district) {
            district = shown;
            middle = shown === districtOf(hero) ? hero : shown.start;
          }
          return {
            content: [frame],
            info: signs().find(({ key }) => key === touched)?.info ?? {
              name: missionTexts.heading,
              text: missionTexts.allFinished,
            },
          };
        },
        onShown: paint,
      })),
  });

  function scaleNow(): number {
    return zoom === 0
      ? Math.min(view.clientWidth / district.width, view.clientHeight / district.height)
      : (SCALES[zoom - 1] ?? 1);
  }

  /** What the player sees in the middle now stays there. */
  function keepMiddle(): void {
    const scale = scaleNow();
    middle = {
      x: district.left + (view.scrollLeft + view.clientWidth / 2) / scale,
      y: district.top + (view.scrollTop + view.clientHeight / 2) / scale,
    };
  }

  function zoomTo(next: number): void {
    keepMiddle();
    zoom = Math.max(0, Math.min(SCALES.length, next));
    paint();
  }

  function touch(key: string): void {
    keepMiddle();
    touched = key;
    window.draw();
  }

  /** The chosen mission comes first, with all its places. Others show only the nearest one. */
  function missionSigns(): readonly Sign[] {
    const leading = current();
    const inOrder = missions
      .filter(({ done }) => !done)
      .sort((one, other) => Number(other === leading) - Number(one === leading));
    return inOrder.flatMap((mission) => {
      const isLeading = mission === leading;
      const nearest = nearestOnFoot(mission.places, hero);
      // The next step of some missions, such as a message to read, goes along with the hero.
      const places = nearest
        ? [nearest, ...(isLeading ? mission.places.filter((place) => place !== nearest) : [])]
        : [hero];
      return places.map((place): Sign => ({
        key: `mission-${mission.id}-${String(place.x)}-${String(place.y)}`,
        place,
        info: {
          name: mission.name,
          text: nearest ? `${mission.goal} ${wayTo(hero, place)}` : mission.goal,
          action: isLeading
            ? {
                text: missionTexts.start,
                run: () => {
                  window.close();
                },
              }
            : {
                text: missionTexts.lead,
                run: () => {
                  keepMiddle();
                  onChoose(mission.id);
                  window.draw();
                },
              },
        },
        className: isLeading ? 'map-pin chosen' : 'map-pin',
        face: '!',
        isPin: true,
      }));
    });
  }

  function signs(): readonly Sign[] {
    return [
      ...busStops.map((stop) => ({
        key: `stop-${stop.id}`,
        place: stop,
        info: {
          name: `${missionTexts.busStop}: ${stop.name}`,
          text: missionTexts.busStopHint,
        },
        className: 'map-stop',
        face: 'A',
      })),
      ...cellars.map(({ id, hatch }) => ({
        key: `cellar-${id}`,
        place: hatch,
        info: { name: missionTexts.entrance, text: missionTexts.entranceHint },
        className: 'map-entrance',
        face: cellarSign(),
      })),
      ...missionSigns(),
      ...known.map((place) => ({
        key: `known-${place.name}`,
        place,
        info: {
          name: place.name,
          text: missionTexts.known,
          action: {
            text: missionTexts.travel,
            run: () => {
              onTravel(place);
              window.close();
            },
          },
        },
        className: 'map-pin house',
        face: '⌂',
        isPin: true,
      })),
    ];
  }

  function paint(): void {
    const scale = scaleNow();
    const { left, top, width, height } = district;
    const at = ({ x, y }: Position): Position => ({
      x: (x + 0.5 - left) * scale,
      y: (y + 0.5 - top) * scale,
    });
    const put = <Shown extends HTMLElement>(sign: Shown, { x, y }: Position): Shown => {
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

    const pins: Position[] = [];
    const roomFor = (place: Position): Position => {
      let free = place;
      while (pins.some(({ x, y }) => Math.hypot(x - free.x, y - free.y) < PIN_ROOM)) {
        free = { x: free.x + PIN_ROOM / 2, y: free.y };
      }
      pins.push(free);
      return free;
    };
    const shown = signs()
      .filter(({ place }) => isShown(place))
      .map(({ key, place, info, className, face, isPin }) => {
        const sign = button(
          '',
          () => {
            touch(key);
          },
          className,
        );
        sign.append(face);
        sign.dataset.key = key;
        sign.title = info.name;
        sign.setAttribute('aria-label', info.name);
        sign.setAttribute('aria-pressed', String(key === touched));
        return put(sign, isPin ? roomFor(at(place)) : at(place));
      });
    stage.replaceChildren(picture);
    if (isShown(hero)) {
      const leading = current();
      const next = leading && nextStop(leading.places, hero);
      if (next) stage.append(drawWay(at(hero), at(next)));
      stage.append(
        put(element('span', { className: 'map-hero', text: missionTexts.you }), at(hero)),
      );
    }
    stage.append(...shown);

    const { x, y } = at(middle);
    view.scrollTo(x - view.clientWidth / 2, y - view.clientHeight / 2);
    zoomIn.disabled = zoom === SCALES.length;
    zoomOut.disabled = zoom === 0;
  }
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
