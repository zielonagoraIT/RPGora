import { findTexts, type Figure, type SportsCard } from '../content/finds';
import { postcardTexts, type Postcard } from '../content/postcards';
import { undergroundTexts } from '../content/underground';
import { cardArt, chestArt, figureArt, findColours } from '../core/find-art';
import { element } from './dom';
import { createPicture } from './drawing-picture';
import { cell, type Info } from './game-window';
import { cellarSign } from './minimap';
import { postcardPicture } from './postcards';

/** The way there is missing while the hero is not in the city. */
type Way = string | undefined;

export interface CollectionsState {
  readonly postcards: readonly {
    readonly card: Postcard;
    readonly found: boolean;
    readonly way: Way;
  }[];
  readonly onPostcard: (card: Postcard) => void;
  readonly figures: readonly {
    readonly figure: Figure;
    readonly found: boolean;
    readonly way: Way;
  }[];
  readonly cards: readonly { readonly card: SportsCard; readonly found: boolean }[];
  readonly chests: readonly {
    readonly name: string;
    readonly inside: string;
    readonly open: boolean;
    readonly way: Way;
  }[];
  readonly cellars: readonly {
    readonly name: string;
    readonly way: Way;
    /** What can be found there and has been, or not yet. */
    readonly finds: {
      readonly piece?: boolean;
      readonly secret?: boolean;
      readonly sign?: boolean;
    };
  }[];
  /** What the glowing signs found so far say. */
  readonly letters: readonly string[];
  readonly signs: number;
}

interface Thing extends Info {
  readonly key: string;
  readonly picture: () => HTMLElement;
  readonly found: boolean;
  /** Only when it is more than having found something. */
  readonly complete?: boolean;
}

interface Row {
  readonly name: string;
  readonly things: readonly Thing[];
}

/** All collections at a glance. A missing thing says where to look for it. */
export function collectionsTab(
  state: CollectionsState,
  touched: string,
  onTouch: (key: string) => void,
): { readonly content: readonly HTMLElement[]; readonly info: Info } {
  const rows = rowsOf(state);
  const things = rows.flatMap((row) => row.things);
  return {
    content: [element('div', { className: 'collections' }, ...rows.map(show))],
    info: things.find(({ key }) => key === touched) ?? { name: '', text: '' },
  };

  function show({ name, things }: Row): HTMLElement {
    const found = things.filter((thing) => thing.complete ?? thing.found).length;
    return element(
      'section',
      {},
      element(
        'h3',
        {},
        element('span', { text: name }),
        element('span', { text: findTexts.count(found, things.length) }),
      ),
      element(
        'div',
        { className: 'row' },
        ...things.map((thing) =>
          cell({
            key: thing.key,
            label: thing.found ? thing.name : findTexts.missing(thing.name),
            picture: thing.picture(),
            touched: thing.key === touched,
            missing: !thing.found,
            onTouch: () => {
              onTouch(thing.key);
            },
          }),
        ),
      ),
    );
  }
}

/** The newest thing would need its time in the save, so the window opens on the first one. */
export function firstCollected(state: CollectionsState): string {
  const things = rowsOf(state).flatMap((row) => row.things);
  return (things.find(({ found }) => found) ?? things[0])?.key ?? '';
}

function rowsOf(state: CollectionsState): readonly Row[] {
  const { postcards, onPostcard, figures, cards, chests, cellars, letters, signs } = state;
  return [
    {
      name: findTexts.rows.postcards,
      things: postcards.map(({ card, found, way }) => ({
        key: card.id,
        name: card.name,
        // What is in the picture. The fact is on the card itself, which is worth a closer look.
        text: found ? `${card.picture}.` : findTexts.search(way),
        picture: () => postcardPicture(card, ''),
        found,
        ...(found && {
          action: {
            text: postcardTexts.look,
            run: () => {
              onPostcard(card);
            },
          },
        }),
      })),
    },
    {
      name: findTexts.rows.figures,
      things: figures.map(({ figure, found, way }) => ({
        key: `figure-${figure.id}`,
        name: figure.name,
        text: found ? figure.description : findTexts.search(way),
        picture: () => createPicture(figureArt[figure.id], findColours),
        found,
      })),
    },
    {
      name: findTexts.rows.cards,
      things: cards.map(({ card, found }) => ({
        key: `card-${card.id}`,
        name: found ? `${card.name}, ${card.sport}` : card.sport,
        text: found ? `${card.power} ${card.fact}` : findTexts.cardMissing,
        picture: () => createPicture(cardArt[card.id], findColours),
        found,
      })),
    },
    {
      name: findTexts.rows.chests,
      things: chests.map(({ name, inside, open, way }, index) => ({
        key: `chest-${String(index)}`,
        name,
        // There is nothing to guess about a chest: it says what is inside.
        text: `${open ? findTexts.chestOpen : findTexts.search(way)} ${inside}`,
        picture: () => createPicture(chestArt[open ? 'open' : 'closed'], findColours),
        found: open,
      })),
    },
    {
      name: findTexts.rows.cellars,
      things: cellars.map(({ name, way, finds }, index) => {
        const all = Object.values(finds);
        const found = all.includes(true);
        return {
          key: `cellar-${String(index)}`,
          // The names give away what waits below.
          name: found ? name : undergroundTexts.unknown,
          text: found
            ? [
                ...(finds.piece === undefined ? [] : [undergroundTexts.piecePlan(finds.piece)]),
                ...(finds.secret === undefined ? [] : [undergroundTexts.secret(finds.secret)]),
                undergroundTexts.signs(letters, signs),
              ].join(' ')
            : undergroundTexts.search(way),
          picture: cellarSign,
          found,
          complete: !all.includes(false),
        };
      }),
    },
  ];
}
