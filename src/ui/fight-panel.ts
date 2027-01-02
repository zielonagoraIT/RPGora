import { fightTexts, toyTexts } from '../content/combat';
import { foodTexts } from '../content/food';
import { foodArt } from '../core/food-art';
import { toyIcons } from '../core/toy-art';
import type { ToyId } from '../core/toys';
import { button, element } from './dom';
import { createPicture } from './drawing-picture';

export interface FightPanel {
  /** Keeps the bars up to date. Energy and grapes show only while the hero has them. */
  show(state: {
    readonly life: number;
    readonly fullLife: number;
    /** Tenths, 0 to 10. */
    readonly energy: number;
    readonly grapes: number;
    readonly canLure: boolean;
  }): void;
  /** Hides everything but the messages until the hero has a toy. */
  arm(ready: boolean): void;
  /** Shows the toy in the hero's hand on the round button. */
  hold(toy: ToyId): void;
  /** Adds the numbers to the life bar, or leaves the bar alone. */
  showNumbers(shown: boolean): void;
  /** Shows a message for a moment. */
  say(text: string): void;
  /** Shows a message only when there is no other. */
  hint(text: string): void;
}

export interface FightPanelOptions {
  readonly onThrow: () => void;
  readonly onLure: () => void;
}

/** Long texts stay longer: a young reader needs about a second for fifteen letters. */
const messageTime = (text: string): number => Math.max(4000, text.length * 65);

/** From this part of full life down the bar changes its colour. */
const LOW_LIFE = 0.4;

/** The hero's life, the button for throwing, and short messages. */
export function showFightPanel(root: HTMLElement, options: FightPanelOptions): FightPanel {
  const { onThrow, onLure } = options;
  const lifeBar = element('progress');
  const points = element('span');
  points.hidden = true;
  const life = element('label', { className: 'life', text: fightTexts.life }, points, lifeBar);
  life.hidden = true;
  const throwing = button('', () => undefined, 'primary throw');
  onPress(throwing, onThrow);

  const energyBar = element('progress');
  energyBar.max = 10;
  const energy = element('label', { className: 'energy', text: foodTexts.energy }, energyBar);
  energy.hidden = true;

  const bunches = element('span');
  const lure = button('', () => undefined, 'lure');
  lure.append(
    createPicture(foodArt.grapes),
    bunches,
    element('kbd', { text: foodTexts.grapesKey }),
  );
  lure.setAttribute('aria-keyshortcuts', foodTexts.grapesKey);
  lure.hidden = true;
  const lay = (): void => {
    if (!lure.hidden && !lure.disabled) onLure();
  };
  onPress(lure, lay);

  const controls = element('div', { className: 'fight' }, life, energy, lure, throwing);
  const message = element('p', { className: 'fight-message' });
  message.setAttribute('role', 'status');
  root.append(controls, message);

  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, dialog')) return;
    if (event.code === 'KeyG') lay();
  });

  let timer: number | undefined;
  function say(text: string): void {
    message.textContent = text;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      message.textContent = '';
    }, messageTime(text));
  }
  return {
    arm(ready) {
      controls.hidden = !ready;
    },
    hold(toy) {
      throwing.replaceChildren(
        createPicture(toyIcons[toy]),
        element('small', { text: fightTexts.throwKey }),
      );
      throwing.setAttribute('aria-label', fightTexts.throwToy(toyTexts[toy].name));
    },
    show({ life: left, fullLife, energy: tenths, grapes, canLure }) {
      life.hidden = false;
      energy.hidden = tenths === 0;
      energyBar.value = tenths;
      lure.hidden = grapes === 0;
      lure.disabled = !canLure;
      lure.setAttribute('aria-label', foodTexts.grapes(grapes));
      bunches.textContent = `×${String(grapes)}`;
      lifeBar.max = fullLife;
      lifeBar.value = left;
      // A hero with more life has a longer bar, so the gain shows without any numbers.
      life.style.setProperty('--full-life', String(fullLife));
      life.classList.toggle('low', left <= fullLife * LOW_LIFE);
      points.textContent = fightTexts.lifePoints(left, fullLife);
    },
    showNumbers(shown) {
      points.hidden = !shown;
    },
    say,
    hint(text) {
      if (!message.textContent) say(text);
    },
  };
}

/**
 * A click would come too late, and never while another finger is steering the hero, so these
 * buttons react to the first touch.
 */
function onPress(target: HTMLButtonElement, action: () => void): void {
  target.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    action();
  });
  target.addEventListener('keydown', ({ key }) => {
    if (key === 'Enter') action();
  });
}
