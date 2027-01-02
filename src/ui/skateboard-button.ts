import { skateboardTexts } from '../content/skateboard';
import { skateboardColours, skateboardPicture } from '../core/skateboard-art';
import { createPicture } from './drawing-picture';
import { button } from './dom';

/** Gets on the skateboard and off it, also with a key. */
export function createSkateboardButton(onToggle: (riding: boolean) => void): HTMLButtonElement {
  let riding = false;
  const toggle = (): void => {
    riding = !riding;
    ride.setAttribute('aria-pressed', String(riding));
    onToggle(riding);
  };
  const ride = button('', toggle, 'skateboard-button');
  ride.append(createPicture(skateboardPicture, skateboardColours));
  ride.title = `${skateboardTexts.button} (${skateboardTexts.key})`;
  ride.setAttribute('aria-label', skateboardTexts.button);
  ride.setAttribute('aria-pressed', 'false');
  ride.setAttribute('aria-keyshortcuts', skateboardTexts.key);
  ride.hidden = true;
  window.addEventListener('keydown', (event) => {
    if (ride.hidden || event.code !== 'KeyH' || event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog')) return;
    toggle();
  });
  return ride;
}
