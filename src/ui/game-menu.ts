import { menuTexts, texts } from '../content/pl';
import type { Hero } from '../core/hero';
import { closeBar } from './dialog';
import { button, element, notice, showPanel } from './dom';
import { createHeroPortrait } from './hero-portrait';

export interface GameMenuOptions {
  readonly hero: Hero;
  readonly onBackup: () => void;
  readonly onAlbum: () => void;
  readonly onCollections: () => void;
  /** Called when the panel opens or closes, so the city can wait. */
  readonly onToggle: (open: boolean) => void;
}

export interface GameMenu {
  /** Tells the player whether progress is being kept. */
  showSaved(saved: boolean): void;
  /** Sets the text on the button that opens the album. */
  showPostcards(count: string): void;
  /** Sets the text on the button that opens the collections. */
  showCollections(count: string): void;
}

/** The menu button shown during play, and the panel behind it. */
export function showGameMenu(
  root: HTMLElement,
  { hero, onBackup, onAlbum, onCollections, onToggle }: GameMenuOptions,
): GameMenu {
  const warning = notice();
  const status = element('p', { text: menuTexts.autosave });
  const close = button(
    menuTexts.close,
    () => {
      panel.hidden = true;
      open.hidden = false;
      open.focus();
      onToggle(false);
    },
    'primary',
  );
  const album = button('', onAlbum);
  const collections = button('', onCollections);
  const portrait = createHeroPortrait();
  portrait.show(hero.look);

  const panel = element(
    'section',
    { className: 'panel' },
    closeBar(close),
    element(
      'h2',
      { className: 'saved-hero' },
      portrait.canvas,
      element('span', { text: hero.name }),
    ),
    element('div', { className: 'actions' }, album, collections),
    element('p', { text: texts.controls }),
    element('p', { text: texts.fighting }),
    status,
    element('p', { className: 'hint', text: menuTexts.backupHint }),
    element('div', { className: 'actions' }, button(menuTexts.backup, onBackup)),
  );
  panel.hidden = true;
  const open = button(
    menuTexts.open,
    () => {
      panel.hidden = false;
      open.hidden = true;
      close.focus();
      onToggle(true);
    },
    'menu-button',
  );

  const layer = element('div', { className: 'play' }, open, panel, warning);
  showPanel(root, layer);
  return {
    showPostcards(count) {
      album.textContent = count;
    },
    showCollections(count) {
      collections.textContent = count;
    },
    showSaved(saved) {
      status.hidden = !saved;
      const text = saved ? '' : menuTexts.notSaved;
      // Set only on a change, or a screen reader would repeat the warning with every step.
      if (warning.textContent !== text) warning.textContent = text;
    },
  };
}
