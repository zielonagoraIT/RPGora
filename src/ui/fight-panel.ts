import { fightTexts, toyTexts } from '../content/combat';
import { fighterColours, toyIcons } from '../core/fighter-art';
import type { ToyId } from '../core/toys';
import { button, element } from './dom';
import { createPicture } from './drawing-picture';

export interface FightPanel {
  /** The panel hides when nobody is around and the hero is rested. */
  show(state: {
    readonly fighting: boolean;
    readonly strength: number;
    readonly fullStrength: number;
  }): void;
  /** Shows the toys at hand, in the order of their keys, and which of them is in use. */
  arm(toys: readonly ToyId[], chosen: ToyId): void;
  /** Shows a message for a moment. */
  say(text: string): void;
}

export interface FightPanelOptions {
  readonly onThrow: () => void;
  readonly onChoose: (toy: ToyId) => void;
}

/** Long texts stay longer: a young reader needs about a second for fifteen letters. */
const messageTime = (text: string): number => Math.max(4000, text.length * 65);

/** The hero's strength, the buttons for throwing and changing toys, and short messages. */
export function showFightPanel(root: HTMLElement, options: FightPanelOptions): FightPanel {
  const { onThrow, onChoose } = options;
  let toys: readonly ToyId[] = [];
  let choices: readonly HTMLButtonElement[] = [];
  const dots = element('span', { className: 'strength' });
  dots.setAttribute('role', 'img');
  const shout = element('span');
  const throwing = button('', () => undefined, 'primary throw');
  onPress(throwing, onThrow);
  throwing.append(shout, element('small', { text: fightTexts.throwKey }));

  const picker = element('div', { className: 'toys' });
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', fightTexts.toys);

  const controls = element('div', { className: 'fight' }, dots, picker, throwing);
  controls.hidden = true;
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
    show({ fighting, strength, fullStrength }) {
      controls.hidden = !fighting && strength >= fullStrength;
      dots.textContent = '♥'.repeat(strength) + '♡'.repeat(fullStrength - strength);
      dots.setAttribute('aria-label', fightTexts.strength(strength, fullStrength));
    },
    say,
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
