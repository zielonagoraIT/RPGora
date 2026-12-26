import { cityFile } from '../core/city-files';
import type { Postcard } from '../content/postcards';
import { closeButton, openDialog } from './dialog';
import { element } from './dom';

/** One card in full. `button` says where closing it leads. */
export function showPostcard(
  root: HTMLElement,
  card: Postcard,
  options: { readonly note?: string; readonly button: string; readonly onClosed: () => void },
): void {
  const dialog = openDialog(root, options.onClosed);
  const close = closeButton(dialog, options.button);
  // A card can appear in the middle of a fight. The key held for throwing bubbles repeats, and
  // without this it would press the button before anyone has seen the picture.
  dialog.addEventListener('keydown', (event) => {
    if (event.repeat && (event.code === 'Space' || event.code === 'Enter')) event.preventDefault();
  });
  if (options.note) dialog.append(element('p', { className: 'tagline', text: options.note }));
  const picture = postcardPicture(card, card.picture);
  picture.className = 'postcard';
  dialog.append(
    picture,
    element('h2', { text: card.name }),
    element('p', { text: card.fact }),
    element('div', { className: 'actions' }, close),
  );
  close.focus();
}

export function postcardPicture({ id }: Postcard, alt: string): HTMLImageElement {
  const image = element('img');
  image.src = cityFile(`postcards/${id}.png`);
  image.alt = alt;
  return image;
}
