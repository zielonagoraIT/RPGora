import { cityFile } from '../core/city-files';
import { postcardTexts, type Postcard } from '../content/postcards';
import { openDialog } from './dialog';
import { button, element } from './dom';

export interface AlbumOptions {
  readonly found: readonly Postcard[];
  readonly missing: readonly { readonly card: Postcard; readonly way: string | undefined }[];
}

/** One card in full. `button` says where closing it leads. */
export function showPostcard(
  root: HTMLElement,
  card: Postcard,
  options: { readonly note?: string; readonly button: string; readonly onClosed: () => void },
): void {
  const dialog = openDialog(root, options.onClosed);
  const close = button(
    options.button,
    () => {
      dialog.close();
    },
    'primary',
  );
  // A card can appear in the middle of a fight. The key held for throwing bubbles repeats, and
  // without this it would press the button before anyone has seen the picture.
  dialog.addEventListener('keydown', (event) => {
    if (event.repeat && (event.code === 'Space' || event.code === 'Enter')) event.preventDefault();
  });
  if (options.note) dialog.append(element('p', { className: 'tagline', text: options.note }));
  dialog.append(
    picture(card, 'postcard'),
    element('h2', { text: card.name }),
    element('p', { text: card.fact }),
    element('div', { className: 'actions' }, close),
  );
  close.focus();
}

/** All cards at a glance. A missing one says which way to go instead of what is on it. */
export function showAlbum(root: HTMLElement, { found, missing }: AlbumOptions): void {
  const dialog = openDialog(root, () => undefined);
  const close = button(
    postcardTexts.close,
    () => {
      dialog.close();
    },
    'primary',
  );
  const cards = element('ul', { className: 'album' });
  for (const card of found) {
    const open = button('', () => {
      showPostcard(root, card, { button: postcardTexts.back, onClosed: () => undefined });
    });
    open.append(picture(card, 'stamp'), element('span', { text: card.name }));
    cards.append(element('li', {}, open));
  }
  for (const { card, way } of missing) {
    cards.append(
      element(
        'li',
        { className: 'missing' },
        element('span', { text: card.name }),
        element('span', { className: 'hint', text: way ?? postcardTexts.missing }),
      ),
    );
  }
  dialog.append(
    element('h2', {
      text: postcardTexts.count(found.length, found.length + missing.length),
    }),
    element('p', {
      className: 'hint',
      text: missing.length > 0 ? postcardTexts.albumHint : postcardTexts.allFound,
    }),
    cards,
    element('div', { className: 'actions' }, close),
  );
  close.focus();
}

function picture({ id, picture }: Postcard, className: string): HTMLImageElement {
  const image = element('img', { className });
  image.src = cityFile(`postcards/${id}.png`);
  image.alt = picture;
  return image;
}
