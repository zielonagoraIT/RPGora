import { postcards, postcardTexts, type Postcard } from './content/postcards';
import { questTexts } from './content/pl';
import type { Position } from './core/city-map';
import { arrowTowards, distance, placeInReach } from './core/places';
import { addPostcard, splitPostcards, type FoundPostcards } from './core/postcards';
import type { Game } from './game/create-game';
import { showAlbum, showPostcard } from './ui/postcards';

export interface PostcardOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly found: FoundPostcards;
  readonly onFound: (found: FoundPostcards) => void;
  /** Stops the city and returns what to call when the card is closed. */
  readonly pause: () => () => void;
}

export interface Postcards {
  /** Gives the hero the card lying here, if there is one. */
  readonly collectAt: (position: Position) => void;
  readonly openAlbum: (position: Position | undefined) => void;
  readonly count: () => string;
  readonly found: () => readonly Postcard[];
  readonly missing: () => readonly Postcard[];
}

/** Connects the cards lying in the city, the windows that show them and the save. */
export function startPostcards(options: PostcardOptions): Postcards {
  const { ui, game } = options;
  let ids = options.found;
  const split = () => splitPostcards(postcards, ids);
  const count = () => postcardTexts.count(split().found.length, postcards.length);

  game.markPostcards(split().missing);
  return {
    count,
    found: () => split().found,
    missing: () => split().missing,
    collectAt(position) {
      const card = placeInReach(split().missing, position);
      if (!card) return;
      ids = addPostcard(ids, card.id);
      options.onFound(ids);
      game.markPostcards(split().missing);
      showPostcard(ui, card, {
        note: `${postcardTexts.newCard} ${count()}. ${postcardTexts.newShortcut}`,
        button: postcardTexts.keep,
        onClosed: options.pause(),
      });
    },
    openAlbum(position) {
      const { found, missing } = split();
      showAlbum(ui, {
        found,
        missing: missing.map((card) => ({
          card,
          way: position && questTexts.way(arrowTowards(position, card), distance(position, card)),
        })),
      });
    },
  };
}
