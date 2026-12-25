import { fightTexts, toyTexts } from '../content/combat';
import { foodTexts } from '../content/food';
import { fighterColours, toyIcons } from '../core/fighter-art';
import { foodArt } from '../core/food-art';
import type { ToyId } from '../core/toys';
import { button, element } from './dom';
import { createPicture } from './drawing-picture';

export interface FightPanel {
  /** The toys stay on the screen. The bars hide when nobody is around and the hero is rested. */
  show(state: {
    readonly fighting: boolean;
    readonly life: number;
    readonly fullLife: number;
    /** Tenths, 0 to 10. */
    readonly energy: number;
    readonly grapes: number;
    readonly canLure: boolean;
  }): void;
  /** Shows the toys at hand, in the order of their keys, and which of them is in use. */
  arm(toys: readonly ToyId[], chosen: ToyId): void;
  /** Adds the numbers to the life bar, or leaves the bar alone. */
  showNumbers(shown: boolean): void;
  /** Shows a message for a moment. */
  say(text: string): void;
  /** Shows a message only when there is no other. */
  hint(text: string): void;
}

export interface FightPanelOptions {
  readonly onThrow: () => void;
  readonly onChoose: (toy: ToyId) => void;
  readonly onLure: () => void;
}

/** Long texts stay longer: a young reader needs about a second for fifteen letters. */
const messageTime = (text: string): number => Math.max(4000, text.length * 65);

/** From this part of full life down the bar changes its colour. */
const LOW_LIFE = 0.4;

/** The hero's life, the buttons for throwing and changing toys, and short messages. */
export function showFightPanel(root: HTMLElement, options: FightPanelOptions): FightPanel {
  const { onThrow, onChoose, onLure } = options;
  let toys: readonly ToyId[] = [];
  let choices: readonly HTMLButtonElement[] = [];
  const lifeBar = element('progress');
  const points = element('span');
  points.hidden = true;
  const life = element('label', { className: 'life', text: fightTexts.life }, points, lifeBar);
  life.hidden = true;
  const shout = element('span');
  const throwing = button('', () => undefined, 'primary throw');
  onPress(throwing, onThrow);
  throwing.append(shout, element('small', { text: fightTexts.throwKey }));

  const energyBar = element('progress');
  energyBar.max = 10;
  const energy = element('label', { className: 'energy', text: foodTexts.energy }, energyBar);
  energy.hidden = true;

  const bunches = element('span');
  const lure = button('', () => undefined, 'lure');
  lure.append(
    createPicture(foodArt.grapes, fighterColours),
    bunches,
    element('kbd', { text: foodTexts.grapesKey }),
  );
  lure.setAttribute('aria-keyshortcuts', foodTexts.grapesKey);
  lure.hidden = true;
  const lay = (): void => {
    if (!lure.hidden && !lure.disabled) onLure();
  };
  onPress(lure, lay);

  const picker = element('div', { className: 'toys' });
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', fightTexts.toys);

  const controls = element('div', { className: 'fight' }, life, energy, lure, picker, throwing);
  const message = element('p', { className: 'fight-message' });
  message.setAttribute('role', 'status');
  root.append(controls, message);

  const mark = (chosen: ToyId): void => {
    shout.textContent = toyTexts[chosen].shout;
    choices.forEach((choice, index) => {
      choice.setAttribute('aria-pressed', String(toys[index] === chosen));
    });
  };
  const choose = (toy: ToyId): void => {
    mark(toy);
    say(`${toyTexts[toy].name}. ${toyTexts[toy].description}`);
    onChoose(toy);
  };
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest('input, dialog')) return;
    if (event.code === 'KeyG') lay();
    const toy = toys[Number(/^(?:Digit|Numpad)(\d)$/.exec(event.code)?.[1] ?? 0) - 1];
    if (toy) choose(toy);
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
    arm(pockets, chosen) {
      toys = pockets;
      choices = toys.map((toy, index) => {
        const choice = button('', () => undefined, 'toy');
        choice.append(createPicture(toyIcons[toy], fighterColours));
        choice.setAttribute('aria-label', toyTexts[toy].name);
        choice.setAttribute('aria-keyshortcuts', String(index + 1));
        choice.title = toyTexts[toy].name;
        onPress(choice, () => {
          choose(toy);
        });
        return choice;
      });
      picker.replaceChildren(...choices);
      mark(chosen);
    },
    show({ fighting, life: left, fullLife, energy: tenths, grapes, canLure }) {
      const quiet = !fighting && left >= fullLife && tenths === 0;
      life.hidden = quiet;
      energy.hidden = tenths === 0;
      energyBar.value = tenths;
      lure.hidden = quiet || grapes === 0;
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
