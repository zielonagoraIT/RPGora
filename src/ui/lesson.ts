import { beginningTexts } from '../content/beginning';
import { button, element } from './dom';

export interface Lesson {
  /** Shows this text, or hides the lesson. */
  readonly show: (text: string | undefined) => void;
}

/** The same question decides in the style sheet whether there is a joystick. */
export const hasJoystick = (): boolean => window.matchMedia('(pointer: coarse)').matches;

/** Tells a new player how to walk, in the corner where the toy will be later. */
export function showLesson(root: HTMLElement, onSkip: () => void): Lesson {
  const text = element('p');
  text.setAttribute('role', 'note');
  const lesson = element(
    'section',
    { className: 'lesson' },
    text,
    button(beginningTexts.skip, onSkip),
  );
  lesson.hidden = true;
  root.append(lesson);
  return {
    show(next) {
      lesson.hidden = next === undefined;
      if (next !== undefined && text.textContent !== next) text.textContent = next;
    },
  };
}
