import { creatorTexts, lookOptionNames, lookPartNames, nameProblems } from '../content/pl';
import { statsTexts } from '../content/stats';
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
import { plainStats, type Stats } from '../core/stats';
import { button, element, notice, showPanel } from './dom';
import { createHeroPortrait } from './hero-portrait';
import { createStatPicker } from './stat-picker';

export interface HeroCreatorOptions {
  readonly onDone: (hero: Hero, stats: Stats) => void;
  readonly onBack: () => void;
}

const TURN_ORDER: readonly Facing[] = ['down', 'left', 'up', 'right'];
const STEPS = creatorTexts.headings.length;

interface Draft {
  look: HeroLook;
  /** As typed, so it may still be wrong. */
  name: string;
  stats: Stats;
}

/** Three screens: the look, the name and the statistics. Going back keeps every choice. */
export function showHeroCreator(root: HTMLElement, { onDone, onBack }: HeroCreatorOptions): void {
  // Starting from a random look shows at once how much can be changed.
  const draft: Draft = { look: randomLook(Math.random), name: '', stats: plainStats };
  const showLook = (): void => {
    showLookStep(root, draft, showName, onBack);
  };
  const showName = (): void => {
    showNameStep(root, draft, showStats, showLook);
  };
  const showStats = (): void => {
    showStatsStep(
      root,
      draft,
      () => {
        onDone({ name: tidyName(draft.name), look: draft.look }, draft.stats);
      },
      showName,
    );
  };
  showLook();
}

interface StepOptions {
  /** Counted from 1. */
  readonly step: number;
  readonly content: readonly HTMLElement[];
  readonly onNext: () => void;
  readonly onBack: () => void;
}

function stepForm({ step, content, onNext, onBack }: StepOptions) {
  const form = element('form', { className: 'panel creator' });
  form.noValidate = true;
  form.dataset.step = String(step);
  const heading = element('h2', { text: creatorTexts.headings[step - 1] ?? '' });
  // Takes the focus on screens without a field, so a screen reader says where the player is.
  heading.tabIndex = -1;
  const next = step < STEPS ? creatorTexts.next : creatorTexts.done;
  form.append(
    element(
      'div',
      { className: 'step' },
      element('p', { className: 'hint', text: creatorTexts.step(step, STEPS) }),
      heading,
    ),
    ...content,
    element(
      'div',
      { className: 'actions' },
      element('button', { className: 'primary', text: next }),
      button(creatorTexts.back, onBack),
    ),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onNext();
  });
  return { form, heading };
}

function showLookStep(root: HTMLElement, draft: Draft, onNext: () => void, onBack: () => void) {
  const portrait = createHeroPortrait('whole');
  let turns = 0;
  const refresh = (): void => {
    portrait.show(draft.look, TURN_ORDER[turns % TURN_ORDER.length]);
  };
  const turn = button(creatorTexts.turn, () => {
    turns += 1;
    refresh();
  });
  const surprise = button(creatorTexts.surprise, () => {
    draft.look = randomLook(Math.random);
    selectLook(form, draft.look);
    refresh();
  });
  const { form, heading } = stepForm({
    step: 1,
    content: [
      element('div', { className: 'preview' }, portrait.canvas, turn, surprise),
      element('div', { className: 'choices' }, ...lookParts.map(lookPartField)),
    ],
    onNext,
    onBack,
  });
  form.addEventListener('change', () => {
    draft.look = toLook(Object.fromEntries(new FormData(form)));
    refresh();
  });
  selectLook(form, draft.look);
  refresh();
  showPanel(root, form, heading);
}

function showNameStep(root: HTMLElement, draft: Draft, onNext: () => void, onBack: () => void) {
  const { field, input, problem } = nameField();
  input.value = draft.name;
  input.addEventListener('input', () => {
    draft.name = input.value;
  });
  const { form } = stepForm({
    step: 2,
    content: [heroPreview(draft.look), field],
    onNext: () => {
      const found = findNameProblem(tidyName(input.value));
      if (!found) {
        onNext();
        return;
      }
      problem.textContent = nameProblems[found];
      input.setAttribute('aria-invalid', 'true');
      input.focus();
    },
    onBack,
  });
  showPanel(root, form, input);
}

function showStatsStep(root: HTMLElement, draft: Draft, onNext: () => void, onBack: () => void) {
  const picker = createStatPicker({
    stats: draft.stats,
    level: 1,
    onChange: (stats) => {
      draft.stats = stats;
    },
  });
  const { form, heading } = stepForm({
    step: 3,
    content: [
      heroPreview(draft.look, tidyName(draft.name)),
      picker,
      element('p', { className: 'hint', text: statsTexts.forGood }),
    ],
    onNext,
    onBack,
  });
  showPanel(root, form, heading);
}

/** The hero chosen on the earlier screens. */
function heroPreview(look: HeroLook, name?: string): HTMLElement {
  const portrait = createHeroPortrait();
  portrait.show(look);
  return element(
    'div',
    { className: name ? 'preview small' : 'preview' },
    portrait.canvas,
    ...(name ? [element('b', { text: name })] : []),
  );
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
