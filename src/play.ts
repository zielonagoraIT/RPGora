import {
  clockQuest,
  dialogueAt,
  goals,
  IMPOSTOR,
  levelTexts,
  PHONE,
  puzzles,
  questPlaces,
  residents,
  type PuzzleId,
  type QuestPlace,
} from './content/clock-quest';
import { chessResidents } from './content/chess';
import { fightTexts } from './content/combat';
import { foodMessage, foodTexts } from './content/food';
import { impostorPuzzles, impostorTale } from './content/impostor-puzzles';
import { askHistory, historyAt } from './content/history';
import { findTexts } from './content/finds';
import { gearTexts } from './content/items';
import { questTexts } from './content/pl';
import { marketSquare } from './content/shortcuts';
import { towerTexts } from './content/tower';
import type { Position } from './core/city-map';
import { countFight, countStep, noRecords, type Score } from './core/records';
import { arrowTowards, distance, nearest, placeInReach } from './core/places';
import { LEVELS, type Level } from './core/puzzle';
import {
  currentStep,
  newQuest,
  puzzleAt,
  solve,
  targets,
  visit,
  type QuestState,
} from './core/quest';
import type { FightEvent } from './core/combat';
import { MASKS } from './core/impostor';
import type { PlayerPlace } from './core/movement';
import type { SaveGame } from './core/save';
import type { Game } from './game/create-game';
import { startChess } from './play-chess';
import { startFinds } from './play-finds';
import { startPostcards } from './play-postcards';
import { startProgress } from './play-progress';
import type { FightOptions } from './game/fight-layer';
import { downloadSave } from './storage/save-file';
import type { SaveStore } from './storage/save-store';
import { showDialogue } from './ui/dialogue';
import { element } from './ui/dom';
import { showFightPanel } from './ui/fight-panel';
import { showGameMenu } from './ui/game-menu';
import { showJoystick } from './ui/joystick';
import { showPuzzle } from './ui/puzzle-panel';
import { showQuestOverlay, type Guidance } from './ui/quest-overlay';
import { createShortcutButton, showShortcuts } from './ui/shortcuts';

/** Shorter ones come too often to be news. */
const STREAK_WORTH_TELLING = 3;

export interface PlayOptions {
  readonly save: SaveGame;
  readonly saves: SaveStore;
  readonly game: Game;
  readonly gameElement: HTMLElement;
  readonly ui: HTMLElement;
}

/** Connects the city, the quest, the windows and the save while a hero is being played. */
export function startPlay({ save, saves, game, gameElement, ui }: PlayOptions): void {
  let current = save;
  let position: Position | undefined;
  let menuOpen = false;
  let openWindows = 0;
  let fighting = false;

  const menu = showGameMenu(ui, {
    hero: save.hero,
    onBackup: () => {
      downloadSave(current, new Date());
    },
    onAlbum: () => {
      cards.openAlbum(position);
    },
    onCollections: () => {
      finds.openCollections(position);
    },
    onToggle: (open) => {
      menuOpen = open;
      game.setPaused(open);
      guide();
    },
  });
  const fight = showFightPanel(ui, {
    onThrow: game.throwToy,
    onChoose: (toy) => {
      game.chooseToy(toy);
      keep({ toy });
    },
    onLure: () => {
      game.layLure();
      fight.say(foodTexts.lured);
    },
  });
  const overlay = showQuestOverlay(ui, { onPhone: openPhone, onUse: useNearbyPlace });

  const joystick = showJoystick(ui, { surface: gameElement, onSteer: game.steer });
  const shortcuts = createShortcutButton(openShortcuts);
  const progress = startProgress({
    ui,
    game,
    save: () => current,
    keep,
    pause: () => closed(),
    say: (text) => {
      fight.say(text);
    },
    fighting: () => fighting,
    onToys: (pockets, inHand) => {
      fight.arm(pockets, inHand);
      game.chooseToy(inHand);
    },
  });
  fight.arm(progress.gear().pockets, progress.toyInHand());
  ui.append(element('div', { className: 'city-buttons' }, shortcuts, progress.button));

  const quest = (): QuestState => current.quest ?? newQuest;

  function keep(changes: Partial<SaveGame>): void {
    current = { ...current, ...changes };
    menu.showSaved(saves.store(current));
  }

  function setQuest(next: QuestState): void {
    keep({ quest: next });
    game.markTargets(targetPlaces(next));
    guide();
  }

  function guide(): void {
    fight.showNumbers(quest().level === 'hard');
    overlay.guide({ ...guidance(quest(), position), compass: compass() });
    overlay.offer(nearbyPlace()?.action);
    shortcuts.hidden = !position || menuOpen;
    progress.button.hidden = shortcuts.hidden;
    joystick.hidden = menuOpen;
  }

  /** The way to the nearest card, for a hero who carries the compass. */
  function compass(): string | undefined {
    const card = position && nearest(cards.missing(), position);
    if (!card || !position || progress.gear().trinket !== 'compass') return undefined;
    return gearTexts.compass(
      questTexts.way(arrowTowards(position, card), distance(position, card)),
    );
  }

  /** Where the quest leads comes first, for example the door rather than the board next to it. */
  function nearbyPlace(): QuestPlace | undefined {
    if (!position || menuOpen) return undefined;
    return (
      placeInReach(targetPlaces(quest()), position) ??
      placeInReach([...questPlaces, ...chessResidents, ...finds.closedChests()], position)
    );
  }

  function useNearbyPlace(): void {
    const place = nearbyPlace();
    if (place && !chess.talk(place.id) && !finds.openChest(place.id)) talk(place);
  }

  /** The city stands still while a window is open. `then` may open the next one. */
  function closed(then?: () => void): () => void {
    game.setPaused(true);
    openWindows += 1;
    return () => {
      openWindows -= 1;
      game.setPaused(false);
      guide();
      then?.();
      if (openWindows === 0) progress.announce();
    };
  }

  function talk(place: QuestPlace): void {
    const { hero } = current;
    const choosesLevel =
      currentStep(clockQuest, quest())?.id === 'meet' &&
      targets(clockQuest, quest()).includes(place.id);
    const history = progress.has('history') && historyAt(place.id, quest().level ?? 'easy');
    let read = false;
    showDialogue(ui, dialogueAt(place, quest(), hero.name), {
      look: residents.find(({ id }) => id === place.id)?.look,
      ...(choosesLevel && {
        ending: {
          question: levelTexts.question,
          choices: LEVELS.map((level) => ({
            text: levelTexts[level],
            onChoose: () => {
              setQuest({ ...quest(), level });
            },
          })),
        },
      }),
      aside: history ? { question: askHistory, lines: history } : undefined,
      onRead: () => {
        read = true;
        setQuest(visit(clockQuest, quest(), place.id));
      },
      onClosed: closed(() => {
        const puzzle = puzzleAt(clockQuest, quest(), place.id);
        if (!read || !puzzle) return;
        if (puzzle === IMPOSTOR) enterTower();
        else ask(puzzle, place);
      }),
    });
  }

  /** A postcard proves that the hero has been there on foot, so it also opens the shortcut. */
  function openShortcuts(): void {
    const from = position;
    if (!from) return;
    let chosen: Position | undefined;
    const places = [marketSquare, ...cards.found()].map((place) => ({
      name: place.name,
      way: questTexts.way(arrowTowards(from, place), distance(from, place)),
      onChoose: () => {
        chosen = place;
      },
    }));
    showShortcuts(
      ui,
      places,
      closed(() => {
        if (chosen) game.moveHero(chosen);
      }),
    );
  }

  function openPhone(): void {
    const puzzle = puzzleAt(clockQuest, quest(), PHONE);
    if (puzzle && puzzle !== IMPOSTOR && !menuOpen) ask(puzzle);
  }

  function ask(id: PuzzleId, place?: QuestPlace): void {
    const level = quest().level ?? 'easy';
    const other: Level = level === 'easy' ? 'hard' : 'easy';
    let next: (() => void) | undefined;
    showPuzzle(ui, puzzles[id][level], {
      ...progress.puzzleHelp(),
      onSolved: () => {
        setQuest(solve(clockQuest, quest(), id));
        // Solving one thing leads straight to the next: the message, or what is behind the door.
        next = () => {
          if (puzzleAt(clockQuest, quest(), PHONE)) openPhone();
          else if (place && puzzleAt(clockQuest, quest(), place.id)) talk(place);
        };
      },
      otherLevel: {
        level: other,
        onSwitch: () => {
          setQuest({ ...quest(), level: other });
          next = () => {
            ask(id, place);
          };
        },
      },
      onClosed: closed(() => next?.()),
    });
  }

  const cards = startPostcards({
    ui,
    game,
    found: save.postcards ?? [],
    onFound: (postcards) => {
      keep({ postcards });
      menu.showPostcards(cards.count());
    },
    pause: () => closed(),
  });
  menu.showPostcards(cards.count());

  const finds = startFinds({
    ui,
    game,
    save: () => current,
    keep: (changes) => {
      keep(changes);
      menu.showCollections(finds.count());
    },
    pause: closed,
    announce: progress.announce,
    puzzleHelp: progress.puzzleHelp,
    onLevel: (level) => {
      setQuest({ ...quest(), level });
    },
  });
  menu.showCollections(finds.count());

  let streak = 0;
  /** Counts what happened in a fight, and returns the news when it beats the best streak. */
  function countRecords(event: FightEvent): string | undefined {
    const before: Score = { records: current.records ?? noRecords, streak };
    const after = countFight(before, event);
    streak = after.streak;
    if (after.records === before.records) return undefined;
    keep({ records: after.records });
    const beaten = after.records.bestStreak > before.records.bestStreak;
    return beaten && streak >= STREAK_WORTH_TELLING ? findTexts.newStreak(streak) : undefined;
  }

  const chess = startChess({ ui, save: () => current, keep, pause: closed });

  const fightListeners = {
    onFightChanged: (report) => {
      fighting = report.fighting;
      fight.show(report);
    },
    onFightEvent: (event) => {
      const tip = progress.tipFor(event);
      const record = countRecords(event);
      const say = (text: string): void => {
        fight.say([text, record, tip].filter(Boolean).join(' '));
      };
      if (event.type === 'opponent-gave-up') say(fightTexts.gaveUp[event.opponent.kind]);
      if (event.type === 'food') say(foodMessage(event));
      if (event.type === 'hero-tired') say(fightTexts.tired);
    },
  } satisfies FightOptions;

  /** Without a start the hero begins by the town hall. */
  function enterCity(start?: PlayerPlace): void {
    game.startWalk({
      look: save.hero.look,
      people: [...residents, ...chessResidents],
      ...(start && { start }),
      onPlayerMoved: (place) => {
        const records = countStep(current.records ?? noRecords, position, place);
        position = place;
        keep({ place, records });
        guide();
        cards.collectAt(place);
        progress.introduceStats();
        finds.collectAt(place);
        // Lets browser tests see where the player stands; the canvas itself says nothing.
        gameElement.dataset.player = `${String(place.x)},${String(place.y)}`;
      },
      toy: progress.toyInHand(),
      hat: progress.gear().hat,
      powers: progress.powers(),
      ...fightListeners,
    });
  }

  function enterTower(): void {
    const masksOff = quest().progress ?? 0;
    // The game was closed between the last mask and the end of the fight.
    if (masksOff >= MASKS) {
      finishFight();
      return;
    }
    position = undefined;
    guide();
    delete gameElement.dataset.player;
    game.startTower({
      look: save.hero.look,
      masksOff,
      askPuzzle: askImpostor,
      onMaskOff: (progress) => {
        setQuest({ ...quest(), progress });
        fight.say(progress < MASKS ? towerTexts.right : towerTexts.won);
      },
      onWon: () => {
        finishFight();
        enterCity(current.place);
      },
      onLost: () => {
        fight.say(towerTexts.lost);
        enterCity(current.place);
      },
      toy: progress.toyInHand(),
      hat: progress.gear().hat,
      powers: progress.powers(),
      onFightChanged: fightListeners.onFightChanged,
    });
  }

  function finishFight(): void {
    setQuest(solve(clockQuest, quest(), IMPOSTOR));
    showDialogue(ui, impostorTale, { onClosed: closed() });
  }

  /** One try for a mask. A wrong answer sends the hero back to the fight. */
  function askImpostor(mask: number): Promise<boolean> {
    const puzzle = impostorPuzzles[mask]?.[quest().level ?? 'easy'];
    if (!puzzle) throw new Error(`Mask ${String(mask)} has no puzzle`);
    return new Promise((resolve) => {
      let right = false;
      const window = showPuzzle(ui, puzzle, {
        ...progress.puzzleHelp(),
        onSolved: () => {
          right = true;
        },
        onWrong: () => {
          window.close();
        },
        onClosed: closed(() => {
          if (!right) fight.say(towerTexts.wrong);
          resolve(right);
        }),
      });
    });
  }

  // Saved before the city has loaded, so a slow connection cannot cost the player a new hero.
  setQuest(quest());
  enterCity(save.place);
}

function targetPlaces(quest: QuestState): readonly QuestPlace[] {
  const wanted = targets(clockQuest, quest);
  return questPlaces.filter(({ id }) => wanted.includes(id));
}

function guidance(quest: QuestState, position: Position | undefined): Guidance {
  const step = currentStep(clockQuest, quest);
  const place = position && nearest(targetPlaces(quest), position);
  return {
    goal: goals[step?.id ?? 'finished'],
    direction:
      position && place
        ? questTexts.direction(
            arrowTowards(position, place),
            place.shortName,
            distance(position, place),
          )
        : undefined,
    showPhone: targets(clockQuest, quest).includes(PHONE),
  };
}
