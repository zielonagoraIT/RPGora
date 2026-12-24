import { scooterTexts } from '../content/scooter';
import { scooterArt, scooterColours } from '../core/scooter-art';
import { createPicture } from './drawing-picture';
import { button } from './dom';

const FIRST_ROW = 9;

/** Gets on the scooter and off it, also with a key. */
export function createScooterButton(onToggle: (riding: boolean) => void): HTMLButtonElement {
  let riding = false;
  const toggle = (): void => {
    riding = !riding;
    ride.setAttribute('aria-pressed', String(riding));
    onToggle(riding);
  };
  const ride = button('', toggle, 'scooter-button');
  // Without the empty rows above, where the rider is.
  const drawing = scooterArt.left.slice(FIRST_ROW);
  ride.append(createPicture(drawing, scooterColours));
  ride.title = `${scooterTexts.button} (${scooterTexts.key})`;
  ride.setAttribute('aria-label', scooterTexts.button);
  ride.setAttribute('aria-pressed', 'false');
  ride.setAttribute('aria-keyshortcuts', scooterTexts.key);
  ride.hidden = true;
  window.addEventListener('keydown', (event) => {
    if (ride.hidden || event.code !== 'KeyH' || event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog')) return;
    toggle();
  });
  return ride;
}
