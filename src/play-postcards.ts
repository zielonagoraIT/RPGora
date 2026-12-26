import { postcards, postcardTexts, type Postcard } from './content/postcards';
import type { Position } from './core/city-map';
import { placeInReach } from './core/places';
import { addFound, splitFound, type Found } from './core/finds';
import type { Game } from './game/create-game';
import { showPostcard } from './ui/postcards';

export interface PostcardOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly found: Found;
  readonly onFound: (found: Found) => void;
  /** Stops the city and returns what to call when the card is closed. */
  readonly pause: () => () => void;
}

export interface Postcards {
  /** Gives the hero the card lying here, if there is one. */
  readonly collectAt: (position: Position) => void;
  /** Shows a card that has been found once more, over the window with the collections. */
  readonly show: (card: Postcard) => void;
  readonly found: () => readonly Postcard[];
  readonly missing: () => readonly Postcard[];
}

/** Connects the cards lying in the city, the windows that show them and the save. */
export function startPostcards(options: PostcardOptions): Postcards {
  const { ui, game } = options;
  let ids = options.found;
  const split = () => splitFound(postcards, ids);
  const count = () => postcardTexts.count(split().found.length, postcards.length);

  game.markPostcards(split().missing);
  return {
    found: () => split().found,
    missing: () => split().missing,
    collectAt(position) {
      const card = placeInReach(split().missing, position);
      if (!card) return;
      ids = addFound(ids, card.id);
      options.onFound(ids);
      game.markPostcards(split().missing);
      showPostcard(ui, card, {
        note: `${postcardTexts.newCard} ${count()}. ${postcardTexts.newShortcut}`,
        button: postcardTexts.keep,
        onClosed: options.pause(),
      });
    },
    show(card) {
      showPostcard(ui, card, { button: postcardTexts.back, onClosed: () => undefined });
    },
  };
}
