import { findTexts, sportsCards, type Chest, type Figure, type SportsCard } from '../content/finds';
import { itemTexts } from '../content/items';
import { undergroundTexts } from '../content/underground';
import { cardArt, chestArt, figureArt, findColours } from '../core/find-art';
import { amuletIcons, gearColours } from '../core/gear-art';
import type { Records } from '../core/records';
import { openDialog } from './dialog';
import { button, element } from './dom';
import { createPicture } from './drawing-picture';

export interface CollectionsState {
  readonly figures: readonly {
    readonly figure: Figure;
    readonly found: boolean;
    readonly way: string | undefined;
  }[];
  readonly cards: readonly { readonly card: SportsCard; readonly found: boolean }[];
  readonly chests: readonly {
    readonly name: string;
    readonly inside: string;
    readonly open: boolean;
    readonly way: string | undefined;
  }[];
  /** How many cellars have given their piece of the plan and their secret. */
  readonly cellars: {
    readonly pieces: number;
    readonly allPieces: number;
    readonly secrets: number;
    readonly all: number;
    /** What the glowing signs found so far say. */
    readonly letters: readonly string[];
    readonly signs: number;
  };
  readonly records: Records;
}

/** Figures, cards, chests and records in one window. A missing thing says where to look for it. */
export function showCollections(root: HTMLElement, state: CollectionsState): void {
  const { figures, cards, chests, cellars, records } = state;
  const dialog = openDialog(root, () => undefined);
  const close = closeButton(dialog, findTexts.close);
  dialog.append(
    element('h2', { text: findTexts.heading }),

    element('h3', { text: findTexts.figures(count(figures), figures.length) }),
    element('p', { className: 'hint', text: findTexts.figuresHint }),
    tiles(
      figures.map(({ figure, found, way }) =>
        tile(found, createPicture(figureArt[figure.id], findColours), figure.name, [
          found ? figure.description : (way ?? ''),
        ]),
      ),
    ),

    element('h3', { text: findTexts.cards(count(cards), cards.length) }),
    element('p', { className: 'hint', text: findTexts.cardsHint }),
    tiles(cards.map(({ card, found }) => cardTile(card, found))),

    element('h3', {
      text: findTexts.chests(chests.filter(({ open }) => open).length, chests.length),
    }),
    element('p', { className: 'hint', text: findTexts.chestsHint }),
    tiles(
      chests.map(({ name, inside, open, way }) => {
        const picture = createPicture(chestArt[open ? 'open' : 'closed'], findColours);
        const chest = tile(open, picture, name, [inside, open ? findTexts.chestOpen : (way ?? '')]);
        // There is nothing to guess about a chest: it says what is inside.
        chest.classList.add('known');
        return chest;
      }),
    ),

    element('h3', { text: undergroundTexts.heading }),
    element('p', { text: undergroundTexts.pieces(cellars.pieces, cellars.allPieces) }),
    element('p', { text: undergroundTexts.secrets(cellars.secrets, cellars.all) }),
    element('p', { text: undergroundTexts.signs(cellars.letters, cellars.signs) }),
    element('p', { className: 'hint', text: undergroundTexts.hint }),

    element('h3', { text: findTexts.records }),
    recordList(records),
    element('p', { className: 'hint', text: findTexts.recordsHint }),
    element('div', { className: 'actions' }, close),
  );
  // The button is at the bottom, but reading starts at the top.
  close.focus({ preventScroll: true });
}

/** What was in a chest. */
export function showLoot(root: HTMLElement, holds: Chest['holds'], onClosed: () => void): void {
  const dialog = openDialog(root, onClosed);
  const close = closeButton(dialog, findTexts.take);
  const things =
    'cards' in holds
      ? holds.cards.map((id) => cardTile(sportsCards[id], true))
      : [
          tile(
            true,
            createPicture(amuletIcons[holds.amulet], gearColours),
            itemTexts[holds.amulet].name,
            [itemTexts[holds.amulet].description],
          ),
        ];
  dialog.append(
    element('h2', { text: findTexts.loot }),
    tiles(things),
    element('div', { className: 'actions' }, close),
  );
  close.focus({ preventScroll: true });
}

const count = (things: readonly { readonly found: boolean }[]): number =>
  things.filter(({ found }) => found).length;

function closeButton(dialog: HTMLDialogElement, text: string): HTMLButtonElement {
  return button(
    text,
    () => {
      dialog.close();
    },
    'primary',
  );
}

const cardTile = (card: SportsCard, found: boolean): HTMLElement =>
  tile(
    found,
    createPicture(cardArt[card.id], findColours),
    found ? `${card.name}, ${card.sport}` : card.sport,
    found ? [card.power, card.fact] : [findTexts.cardMissing],
  );

function tile(
  found: boolean,
  picture: HTMLCanvasElement,
  name: string,
  lines: readonly string[],
): HTMLElement {
  return element(
    'div',
    { className: found ? 'have' : 'missing' },
    picture,
    element('strong', { text: name }),
    ...lines
      .filter((text) => text !== '')
      .map((text) => element('span', { className: 'hint', text })),
  );
}

function tiles(things: readonly HTMLElement[]): HTMLElement {
  return element(
    'ul',
    { className: 'things gear' },
    ...things.map((thing) => element('li', {}, thing)),
  );
}

function recordList({ steps, chased, bestStreak }: Records): HTMLElement {
  const rows: readonly (readonly [string, string])[] = [
    [findTexts.walked, findTexts.metres(steps)],
    [findTexts.chased, String(chased)],
    [findTexts.bestStreak, String(bestStreak)],
  ];
  return element(
    'dl',
    { className: 'records' },
    ...rows.map(([name, value]) =>
      element('div', {}, element('dt', { text: name }), element('dd', { text: value })),
    ),
  );
}
