import { missionTexts } from '../content/missions';
import { questTexts } from '../content/pl';
import type { Position } from '../core/city-map';
import { button, element } from './dom';
import { createMinimap } from './minimap';

export interface Guidance {
  readonly goal: string;
  /** Which way to go, for example "↗ Pani Zofia, 45 m". */
  readonly direction?: string | undefined;
  /** What the compass shows, when the hero carries one. */
  readonly compass?: { readonly text: string; readonly next: Position } | undefined;
  readonly showPhone: boolean;
  /** Missing while the hero is not in the city. */
  readonly hero?: Position | undefined;
  /** Where to walk now. */
  readonly target?: Position | undefined;
}

export interface QuestOverlay {
  guide(guidance: Guidance): void;
  /** Offers to use a nearby place, or hides the offer. */
  offer(action: string | undefined): void;
}

export interface QuestOverlayOptions {
  /** Stays at the bottom of the goal all the time. */
  readonly note?: string;
  readonly onMap: () => void;
  readonly onPhone: () => void;
  readonly onUse: () => void;
}

/** What is on the screen while walking: the goal at the top and the talk button at the bottom. */
export function showQuestOverlay(
  root: HTMLElement,
  { note, onMap, onPhone, onUse }: QuestOverlayOptions,
): QuestOverlay {
  const goal = element('p');
  const direction = element('p', { className: 'direction' });
  // The minimap shows the same to those who can see it.
  const compass = element('p', { className: 'unseen' });
  const phone = button(questTexts.phone, onPhone, 'primary');
  const minimap = createMinimap();
  const map = button('', onMap, 'map-button');
  map.append(minimap.element, element('span', { text: missionTexts.open }));
  map.setAttribute('aria-keyshortcuts', missionTexts.key);
  map.title = `${missionTexts.heading} (${missionTexts.key})`;
  map.hidden = true;
  const way = element('div', {}, direction, compass, phone);
  const tracker = element('section', { className: 'tracker' }, goal, map, way);
  if (note) tracker.append(element('p', { className: 'note', text: note }));
  tracker.setAttribute('aria-label', questTexts.tracker);

  const action = element('span');
  const use = button('', onUse, 'primary use-button');
  use.append(action, element('kbd', { text: 'E' }));
  use.setAttribute('aria-keyshortcuts', 'E');
  use.hidden = true;
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.code === 'KeyM' && !map.hidden && !isInDialog(event.target)) onMap();
    if (use.hidden) return;
    // Enter on a focused button already presses that button.
    const pressed = event.code === 'KeyE' || (event.code === 'Enter' && !isButton(event.target));
    if (!pressed || isInDialog(event.target)) return;
    event.preventDefault();
    onUse();
  });

  root.append(tracker, use);
  return {
    guide(guidance) {
      goal.textContent = guidance.goal;
      direction.textContent = guidance.direction ?? '';
      direction.hidden = !guidance.direction;
      compass.textContent = guidance.compass?.text ?? '';
      compass.hidden = !guidance.compass;
      phone.hidden = !guidance.showPhone;
      map.hidden = !guidance.hero;
      if (guidance.hero) {
        minimap.show(guidance.hero, guidance.target, guidance.compass?.next);
      }
    },
    offer(text) {
      use.hidden = !text;
      if (text) action.textContent = text;
    },
  };
}

function isButton(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest('button, a') !== null;
}

function isInDialog(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.closest('dialog, input') !== null;
}
