import { beginningTexts } from '../content/beginning';
import { button, element } from './dom';

export interface Lesson {
  /** Shows this text, or hides the lesson. */
  readonly show: (text: string | undefined) => void;
}

/** Tells a new player how to walk, close to where the hands or the eyes are. */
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
