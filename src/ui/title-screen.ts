import { texts } from '../content/pl';

/** Shows the title as HTML, which stays sharp at any size and works with screen readers. */
export function showTitleScreen(root: HTMLElement): void {
  const heading = document.createElement('h1');
  heading.textContent = texts.title;

  const tagline = document.createElement('p');
  tagline.className = 'tagline';
  tagline.textContent = texts.tagline;

  const status = document.createElement('p');
  status.textContent = texts.status;

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.append(heading, tagline, status);
  root.replaceChildren(panel);
}
