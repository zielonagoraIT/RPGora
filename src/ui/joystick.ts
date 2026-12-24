import { pushStick } from '../core/joystick';
import type { Facing } from '../core/movement';
import { element } from './dom';

export interface JoystickOptions {
  /** The part of the page where a finger leads the hero. */
  readonly surface: HTMLElement;
  /** Called with directions to walk in, best first, and with none when the finger is lifted. */
  readonly onSteer: (directions: readonly Facing[]) => void;
}

/**
 * The joystick waits in the corner. A finger put down elsewhere on the map brings it along, so it
 * works for either hand and the player never has to look for it.
 */
export function showJoystick(
  root: HTMLElement,
  { surface, onSteer }: JoystickOptions,
): HTMLElement {
  const knob = element('div', { className: 'knob' });
  const stick = element('div', { className: 'joystick' }, knob);
  // Everything else on the screen can be used without it, and the keyboard walks too.
  stick.setAttribute('aria-hidden', 'true');
  root.append(stick);

  let finger: number | undefined;
  let middle = { x: 0, y: 0 };

  const lead = ({ clientX, clientY }: PointerEvent): void => {
    const push = pushStick(clientX - middle.x, clientY - middle.y);
    knob.style.translate = `${String(push.knob.x)}px ${String(push.knob.y)}px`;
    onSteer(push.directions);
  };
  const letGo = (): void => {
    finger = undefined;
    stick.classList.remove('held');
    stick.style.translate = '';
    knob.style.translate = '';
    onSteer([]);
  };

  surface.addEventListener('pointerdown', (event) => {
    // A mouse button held on the map leads the hero there by itself.
    if (event.pointerType === 'mouse' || finger !== undefined) return;
    finger = event.pointerId;
    stick.classList.add('held');
    const { left, top, width, height } = stick.getBoundingClientRect();
    middle = { x: left + width / 2, y: top + height / 2 };
    const [dx, dy] = [event.clientX - middle.x, event.clientY - middle.y];
    if (Math.hypot(dx, dy) > width / 2) {
      stick.style.translate = `${String(dx)}px ${String(dy)}px`;
      middle = { x: event.clientX, y: event.clientY };
    }
    lead(event);
  });
  surface.addEventListener('pointermove', (event) => {
    if (event.pointerId === finger) lead(event);
  });
  for (const type of ['pointerup', 'pointercancel'] as const) {
    surface.addEventListener(type, (event) => {
      if (event.pointerId === finger) letGo();
    });
  }
  // A finger lifted while another app covers the game may send no event here.
  window.addEventListener('blur', letGo);
  return stick;
}
