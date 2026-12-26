import type { QuestPlace } from './content/clock-quest';
import {
  chests,
  figures,
  findTexts,
  sportsCards,
  type Chest,
  type SportsCard,
} from './content/finds';
import { itemTexts } from './content/items';
import {
  cellars,
  cellarsWithPieces,
  cellarsWithSecrets,
  cellarsWithSigns,
  chestKey,
  glowKey,
  pieceKey,
} from './content/underground';
import { wayTo as wayBetween } from './content/ways';
import type { Position } from './core/city-map';
import { addFound, splitFound } from './core/finds';
import { placeInReach } from './core/places';
import type { Level } from './core/puzzle';
import type { SaveGame } from './core/save';
import type { Game } from './game/create-game';
import type { CollectionsState } from './ui/collections-tab';
import { showLoot } from './ui/loot';
import { showPuzzle, type PuzzleHelp } from './ui/puzzle-panel';

export interface FindOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly save: () => SaveGame;
  readonly keep: (changes: Partial<SaveGame>) => void;
  /** Stops the city and returns what to call when the window is closed. `then` may open another. */
  readonly pause: (then?: () => void) => () => void;
  /** Says this together with what else is new. */
  readonly announce: (text: string) => void;
  readonly puzzleHelp: () => PuzzleHelp;
  /** Called when the player prefers the other version of the puzzles. */
  readonly onLevel: (level: Level) => void;
}

/** Everything on the tab with the collections except the postcards. */
export type FoundThings = Omit<CollectionsState, 'postcards' | 'onPostcard'>;

export interface Finds {
  /** Gives the hero the little figure standing here, if there is one. */
  readonly collectAt: (position: Position) => void;
  readonly closedChests: () => readonly QuestPlace[];
  /** Asks the puzzle of this chest. False when there is no such chest. */
  readonly openChest: (id: string) => boolean;
  readonly collections: (position: Position | undefined) => FoundThings;
}

/** Connects little figures, chests and cards with their windows and the save. */
export function startFinds(options: FindOptions): Finds {
  const { ui, game, save, keep, pause } = options;
  const splitFigures = () => splitFound(figures, save().figures ?? []);
  const splitChests = () => splitFound(chests, save().chests ?? []);
  const cards = (): readonly SportsCard[] => splitChests().found.flatMap(cardsIn);

  const inCellar = (key: string): boolean => save().underground?.includes(key) ?? false;

  const mark = (): void => {
    const { found: open, missing: closed } = splitChests();
    game.markFinds([
      ...splitFigures().missing.map(({ id, x, y }) => ({ kind: id, x, y })),
      ...closed.map(({ x, y }) => ({ kind: 'closed-chest' as const, x, y })),
      ...open.map(({ x, y }) => ({ kind: 'open-chest' as const, x, y })),
    ]);
  };
  mark();

  function ask(chest: Chest, level: Level): void {
    const other: Level = level === 'easy' ? 'hard' : 'easy';
    let next: (() => void) | undefined;
    const puzzle = chest.puzzles[level];
    showPuzzle(
      ui,
      { ...puzzle, question: `${findTexts.inside(contentsOf(chest))} ${puzzle.question}` },
      {
        ...options.puzzleHelp(),
        onSolved: () => {
          keep({ chests: addFound(save().chests ?? [], chest.id) });
          mark();
          next = () => {
            showLoot(ui, chest.holds, pause());
          };
        },
        otherLevel: {
          level: other,
          onSwitch: () => {
            options.onLevel(other);
            next = () => {
              ask(chest, other);
            };
          },
        },
        onClosed: pause(() => next?.()),
      },
    );
  }

  return {
    collectAt(position) {
      const figure = placeInReach(splitFigures().missing, position);
      if (!figure) return;
      keep({ figures: addFound(save().figures ?? [], figure.id) });
      mark();
      options.announce(findTexts.newFigure(figure, splitFigures().found.length, figures.length));
    },
    closedChests: () => splitChests().missing,
    openChest(id) {
      const chest = splitChests().missing.find((known) => known.id === id);
      if (chest) ask(chest, save().quest?.level ?? 'easy');
      return chest !== undefined;
    },
    collections(position) {
      const wayTo = (place: Position): string | undefined =>
        position && wayBetween(position, place);
      return {
        figures: figures.map((figure) => ({
          figure,
          found: splitFigures().found.includes(figure),
          way: wayTo(figure),
        })),
        cards: Object.values(sportsCards).map((card) => ({ card, found: cards().includes(card) })),
        chests: chests.map((chest) => ({
          name: chest.name,
          inside: findTexts.inside(contentsOf(chest)),
          open: splitChests().found.includes(chest),
          way: wayTo(chest),
        })),
        cellars: cellars.map((cellar) => ({
          name: cellar.name,
          way: wayTo(cellar.hatch),
          finds: {
            ...(cellarsWithPieces.includes(cellar) && { piece: inCellar(pieceKey(cellar.id)) }),
            ...(cellarsWithSecrets.includes(cellar) && { secret: inCellar(chestKey(cellar.id)) }),
            ...(cellarsWithSigns.includes(cellar) && { sign: inCellar(glowKey(cellar.id)) }),
          },
        })),
        letters: cellarsWithSigns
          .filter(({ id }) => inCellar(glowKey(id)))
          .map(({ letter = '' }) => letter),
        signs: cellarsWithSigns.length,
      };
    },
  };
}

const cardsIn = ({ holds }: Chest): readonly SportsCard[] =>
  'cards' in holds ? holds.cards.map((id) => sportsCards[id]) : [];

const contentsOf = ({ holds }: Chest): string =>
  'cards' in holds ? findTexts.twoCards : findTexts.amulet(itemTexts[holds.amulet].name);
