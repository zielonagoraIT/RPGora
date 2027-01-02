const WALKING_KEYS = /^(Arrow(Up|Down|Left|Right)|Key[WASD])$/;

let last: 'touch' | 'keys' | undefined;

window.addEventListener(
  'pointerdown',
  ({ pointerType }) => {
    if (pointerType !== 'mouse') last = 'touch';
  },
  { capture: true },
);
window.addEventListener(
  'keydown',
  ({ code }) => {
    if (WALKING_KEYS.test(code)) last = 'keys';
  },
  { capture: true },
);

/**
 * Whether advice should speak of fingers rather than keys. What the player has used last decides,
 * because a tablet can have a keyboard and a laptop a touch screen. Before that it is the same
 * question that shows the joystick in the style sheet.
 */
export const usesTouch = (): boolean =>
  last ? last === 'touch' : window.matchMedia('(pointer: coarse)').matches;
