import { fightTexts } from '../content/combat';
import { HERO_STRENGTH } from '../core/combat';
import { button, element } from './dom';

export interface FightPanel {
  /** The panel hides when nobody is around and the hero is rested. */
  show(state: { readonly fighting: boolean; readonly strength: number }): void;
  /** Shows a message for a moment. */
  say(text: string): void;
}

const MESSAGE_TIME = 4000;

/** The hero's strength, the button for throwing bubbles, and short messages about the fight. */
export function showFightPanel(root: HTMLElement, onThrow: () => void): FightPanel {
  const dots = element('span', { className: 'strength' });
  dots.setAttribute('role', 'img');
  const throwing = button(fightTexts.throwBubble, () => undefined, 'primary throw');
  // A click would come too late, and never while another finger is steering the hero.
  throwing.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    onThrow();
  });
  throwing.addEventListener('keydown', ({ key }) => {
    if (key === 'Enter') onThrow();
  });
  throwing.append(element('small', { text: fightTexts.throwKey }));

  const controls = element('div', { className: 'fight' }, dots, throwing);
  controls.hidden = true;
  const message = element('p', { className: 'fight-message' });
  message.setAttribute('role', 'status');
  root.append(controls, message);

  let timer: number | undefined;
  return {
    show({ fighting, strength }) {
      controls.hidden = !fighting && strength >= HERO_STRENGTH;
      dots.textContent = '♥'.repeat(strength) + '♡'.repeat(HERO_STRENGTH - strength);
      dots.setAttribute('aria-label', fightTexts.strength(strength, HERO_STRENGTH));
    },
    say(text) {
      message.textContent = text;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        message.textContent = '';
      }, MESSAGE_TIME);
    },
  };
}
