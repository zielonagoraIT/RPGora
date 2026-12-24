import { creatorTexts, lookOptionNames, lookPartNames, nameProblems } from '../content/pl';
import {
  findNameProblem,
  lookOptions,
  lookParts,
  NAME_MAX_LENGTH,
  randomLook,
  tidyName,
  toLook,
  type Hero,
  type HeroLook,
  type LookPart,
} from '../core/hero';
import { swatches } from '../core/hero-sprite';
import type { Facing } from '../core/movement';
import { button, element, notice, showPanel } from './dom';
import { createHeroPortrait } from './hero-portrait';

export interface HeroCreatorOptions {
  readonly onDone: (hero: Hero) => void;
  readonly onBack: () => void;
}

const TURN_ORDER: readonly Facing[] = ['down', 'left', 'up', 'right'];

/** Lets the player choose the hero's look and name. */
export function showHeroCreator(root: HTMLElement, { onDone, onBack }: HeroCreatorOptions): void {
  const form = element('form', { className: 'panel creator' });
  const portrait = createHeroPortrait();
  const { field, input, problem } = nameField();
  let turns = 0;

  // The form itself holds the choices, so there is no second copy to keep in step.
  const chosenLook = (): HeroLook => toLook(Object.fromEntries(new FormData(form)));
  const refresh = (): void => {
    portrait.show(chosenLook(), TURN_ORDER[turns % TURN_ORDER.length]);
  };
  const turn = button(creatorTexts.turn, () => {
    turns += 1;
    refresh();
  });
  const surprise = button(creatorTexts.surprise, () => {
    selectLook(form, randomLook(Math.random));
    refresh();
  });
  const done = element('button', { className: 'primary', text: creatorTexts.done });

  form.noValidate = true;
  form.append(
    element('h2', { text: creatorTexts.heading }),
    element('div', { className: 'preview' }, portrait.canvas, turn, surprise),
    element('div', { className: 'choices' }, field, ...lookParts.map(lookPartField)),
    element('div', { className: 'actions' }, done, button(creatorTexts.back, onBack)),
  );
  form.addEventListener('change', refresh);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = tidyName(input.value);
    const found = findNameProblem(name);
    if (!found) {
      onDone({ name, look: chosenLook() });
      return;
    }
    problem.textContent = nameProblems[found];
    input.setAttribute('aria-invalid', 'true');
    input.focus();
  });

  // Starting from a random look shows at once how much can be changed.
  selectLook(form, randomLook(Math.random));
  refresh();
  showPanel(root, form, input);
}

function nameField() {
  const input = element('input');
  input.id = 'hero-name';
  input.maxLength = NAME_MAX_LENGTH;
  // The browser must not offer the child's own saved name here.
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-describedby', 'hero-name-hint hero-name-problem');

  const label = element('label', { text: creatorTexts.name });
  label.htmlFor = input.id;
  const hint = element('p', { className: 'hint', text: creatorTexts.nameHint });
  hint.id = 'hero-name-hint';
  const problem = notice();
  problem.id = 'hero-name-problem';
  input.addEventListener('input', () => {
    problem.textContent = '';
    input.removeAttribute('aria-invalid');
  });
  const field = element('div', { className: 'name-field' }, label, input, hint, problem);
  return { field, input, problem };
}

/** Radio buttons underneath, so arrow keys and screen readers work without extra code. */
function lookPartField(part: LookPart): HTMLElement {
  const names: Record<string, string> = lookOptionNames[part];
  const colours: Record<string, string> | undefined =
    part === 'hairStyle' ? undefined : swatches[part];
  const options = lookOptions[part].map((id) => {
    const input = element('input');
    input.type = 'radio';
    input.name = part;
    input.value = id;
    const name = names[id] ?? id;
    const colour = colours?.[id];
    if (!colour)
      return element('label', { className: 'word' }, input, element('span', { text: name }));

    input.setAttribute('aria-label', name);
    const swatch = element('span', { className: 'swatch' });
    swatch.style.backgroundColor = colour;
    const label = element('label', {}, input, swatch);
    label.title = name;
    return label;
  });
  return element(
    'fieldset',
    {},
    element('legend', { text: lookPartNames[part] }),
    element('div', { className: 'options' }, ...options),
  );
}

function selectLook(form: HTMLFormElement, look: HeroLook): void {
  for (const input of form.querySelectorAll<HTMLInputElement>('input[type="radio"]')) {
    input.checked = look[input.name as LookPart] === input.value;
  }
}
