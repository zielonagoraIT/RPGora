import type { QuestPlace } from './content/clock-quest';
import { streetScenes, streetSpots, streetTexts, type StreetSceneText } from './content/street';
import { exactDistance, type Position } from './core/city-map';
import { addFound, splitFound } from './core/finds';
import type { Level, Puzzle } from './core/puzzle';
import type { SaveGame } from './core/save';
import { finishScene, openStreet, walkStreet, type Street, type StreetScene } from './core/street';
import type { Game } from './game/create-game';
import { showDialogue } from './ui/dialogue';
import { showPuzzle, type PuzzleHelp } from './ui/puzzle-panel';

export interface StreetOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly save: () => SaveGame;
  readonly keep: (changes: Partial<SaveGame>) => void;
  /** Stops the city and returns what to call when the window is closed. `then` may open another. */
  readonly pause: (then?: () => void) => () => void;
  /** Says this together with what else is new. */
  readonly announce: (text: string) => void;
  /** Says this only when nothing more important is on the screen. */
  readonly hint: (text: string) => void;
  /** Called when a scene has ended, so nobody offers to begin it again. */
  readonly onFinished: () => void;
  readonly puzzleHelp: () => PuzzleHelp;
  /** Called when the player prefers the other version of the puzzles. */
  readonly onLevel: (level: Level) => void;
}

export interface StreetLife {
  /** Called on every step of the hero in the city. */
  readonly walkedTo: (hero: Position, towards: Position | undefined) => void;
  /** People who still need help. */
  readonly places: () => readonly QuestPlace[];
  /** Begins the scene with this id. False when there is no such scene on the street. */
  readonly begin: (id: string) => boolean;
  /** The hero has left the city, and everything on the street is over. */
  readonly clear: () => void;
}

/** From here one hears somebody calling. */
const EARSHOT = 10;

/** Connects the little scenes on the street with their windows, the map and the save. */
export function startStreet(options: StreetOptions): StreetLife {
  const { ui, game, save, keep, pause } = options;
  const fresh = (): Street => openStreet(streetScenes, save().helped ?? []);
  let street = fresh();
  /** Scenes whose people have already called the hero. */
  let heard: readonly string[] = [];

  const textOf = (id: string): StreetSceneText | undefined =>
    streetScenes.find((scene) => scene.id === id);
  const active = (): readonly StreetScene[] => street.on.filter(({ over }) => !over);

  function change(next: Street): void {
    const isSame = next.on === street.on;
    street = next;
    if (isSame) return;
    const sights = street.on.flatMap((scene) => {
      const text = textOf(scene.id);
      // A backpack without its owner beside it is gone once it is returned.
      if (!text || (scene.over && !text.look)) return [];
      const { look, thing, task } = text;
      const runaway = 'runaway' in task ? task.runaway : undefined;
      const mood = scene.over ? ('happy' as const) : ('calls' as const);
      return [{ id: scene.id, x: scene.x, y: scene.y, look, thing, runaway, mood }];
    });
    game.showStreet(sights, finish);
  }

  function finish(id: string): void {
    const text = textOf(id);
    if (!text || !active().some((scene) => scene.id === id)) return;
    change(finishScene(street, id));
    options.onFinished();
    const before = save().helped ?? [];
    const helped = addFound(before, id);
    if (helped === before) {
      options.announce(text.thanks);
      return;
    }
    keep({ helped });
    const count = splitFound(streetScenes, helped).found.length;
    options.announce(`${text.thanks} ${streetTexts.helped(count, streetScenes.length)}`);
  }

  function ask(id: string, puzzles: Record<Level, Puzzle>, level: Level): void {
    const other: Level = level === 'easy' ? 'hard' : 'easy';
    let next: (() => void) | undefined;
    showPuzzle(ui, puzzles[level], {
      ...options.puzzleHelp(),
      onSolved: () => {
        next = () => {
          finish(id);
        };
      },
      otherLevel: {
        level: other,
        onSwitch: () => {
          options.onLevel(other);
          next = () => {
            ask(id, puzzles, other);
          };
        },
      },
      onClosed: pause(() => next?.()),
    });
  }

  return {
    walkedTo(hero, towards) {
      change(walkStreet(street, { plans: streetScenes, spots: streetSpots, hero, towards }));
      heard = heard.filter((id) => street.on.some((scene) => scene.id === id));
      const caller = active().find(
        (scene) => !heard.includes(scene.id) && exactDistance(scene, hero) <= EARSHOT,
      );
      const call = caller && textOf(caller.id)?.call;
      if (!caller || !call) return;
      heard = [...heard, caller.id];
      options.hint(call);
    },
    places: () =>
      active().flatMap(({ id, x, y }) => {
        const text = textOf(id);
        return text
          ? [{ id, x, y, name: text.speaker, shortName: text.speaker, action: text.action }]
          : [];
      }),
    begin(id) {
      const text = active().some((scene) => scene.id === id) ? textOf(id) : undefined;
      if (!text) return false;
      const { speaker, lines, look, task } = text;
      let read = false;
      showDialogue(
        ui,
        { speaker, lines },
        {
          look,
          onRead: () => {
            read = true;
          },
          onClosed: pause(() => {
            if (read && 'puzzles' in task) ask(id, task.puzzles, save().quest?.level ?? 'easy');
          }),
        },
      );
      return true;
    },
    clear() {
      heard = [];
      change(fresh());
    },
  };
}
