import { levelTexts, PHONE, type QuestPlace } from './content/clock-quest';
import { busStops, busTexts, type BusStop } from './content/bus';
import { chessResidents } from './content/chess';
import { districtOf } from './content/districts';
import { fightTexts } from './content/combat';
import { foodMessage, foodTexts } from './content/food';
import { historyAt } from './content/history';
import { findTexts } from './content/finds';
import { gearTexts } from './content/items';
import { questTexts } from './content/pl';
import { scooterTexts } from './content/scooter';
import { marketSquare } from './content/shortcuts';
import {
  dialogueAt,
  goalOf,
  puzzles,
  questPlaces,
  residents,
  story,
  targetPlaces,
  type PuzzleId,
} from './content/story';
import { beatenKinds, FIRST_WIN_POINTS } from './content/progress';
import { nearestOnFoot, nextStop, wayTo } from './content/ways';
import type { Position } from './core/city-map';
import { addFound } from './core/finds';
import { countFight, countStep, noRecords, type Score } from './core/records';
import { arrowTowards, distance, placeInReach } from './core/places';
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
import type { FightEvent, OpponentKind } from './core/combat';
import type { PlayerPlace } from './core/movement';
import type { SaveGame } from './core/save';
import type { Game } from './game/create-game';
import { startChess } from './play-chess';
import { startFinds } from './play-finds';
import { startPostcards } from './play-postcards';
import { startProgress } from './play-progress';
import { isRoom, startRooms } from './play-rooms';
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
import { createScooterButton } from './ui/scooter-button';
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
  let riding = false;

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
  const scooter = createScooterButton((on) => {
    riding = on;
    game.ride(on);
    if (on) fight.say(scooterTexts.on);
  });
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
  ui.append(element('div', { className: 'city-buttons' }, shortcuts, progress.button, scooter));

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
    scooter.hidden = shortcuts.hidden;
    joystick.hidden = menuOpen;
  }

  /** The way to the nearest card, for a hero who carries the compass. */
  function compass(): string | undefined {
    const card = position && nearestOnFoot(cards.missing(), position);
    if (!card || !position || progress.gear().trinket !== 'compass') return undefined;
    return gearTexts.compass(wayTo(position, card));
  }

  /** Where the quest leads comes first, for example the door rather than the board next to it. */
  function nearbyPlace(): QuestPlace | undefined {
    if (!position || menuOpen) return undefined;
    return (
      placeInReach(targetPlaces(quest()), position) ??
      placeInReach(
        [...questPlaces, ...chessResidents, ...busStops, ...finds.closedChests()],
        position,
      )
    );
  }

  function useNearbyPlace(): void {
    const place = nearbyPlace();
    const stop = busStops.find(({ id }) => id === place?.id);
    if (stop) waitForBus(stop);
    else if (place && !chess.talk(place.id) && !finds.openChest(place.id)) talk(place);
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
      currentStep(story, quest())?.id === 'meet' && targets(story, quest()).includes(place.id);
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
      asides: progress.has('history')
        ? historyAt(place.id, quest().level ?? 'easy', progress.hasUpgraded('history'))
        : [],
      onRead: () => {
        read = true;
        setQuest(visit(story, quest(), place.id));
      },
      onClosed: closed(() => {
        const puzzle = puzzleAt(story, quest(), place.id);
        if (!read || !puzzle) return;
        if (isRoom(puzzle)) rooms.enter(puzzle);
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
      way: wayTo(from, place),
      onChoose: () => {
        chosen = place;
      },
    }));
    showShortcuts(
      ui,
      places,
      closed(() => {
        if (chosen) goTo(chosen);
      }),
    );
  }

  function waitForBus(stop: BusStop): void {
    let chosen: BusStop | undefined;
    const others = busStops.filter((other) => other !== stop);
    showShortcuts(
      ui,
      others.map((other) => ({
        name: other.name,
        way: districtOf(other).name,
        onChoose: () => {
          chosen = other;
        },
      })),
      closed(() => {
        if (chosen) goTo(chosen, chosen);
      }),
      { heading: busTexts.heading(stop.name), hint: busTexts.hint, close: busTexts.stay },
    );
  }

  /** Puts the hero anywhere in the city. Another district has a map of its own to load. */
  function goTo(to: Position, stop?: BusStop): void {
    if (position && districtOf(position) === districtOf(to)) {
      game.moveHero(to, stop?.bus);
    } else {
      leaveCity();
      enterCity({ x: to.x, y: to.y, facing: 'down' }, stop?.bus);
    }
    if (stop) fight.say(busTexts.arrived(stop.name, districtOf(stop).name));
  }

  /** Until the hero is in the city again, nothing on the screen may speak of a place there. */
  function leaveCity(): void {
    position = undefined;
    guide();
    delete gameElement.dataset.player;
  }

  function openPhone(): void {
    const puzzle = puzzleAt(story, quest(), PHONE);
    if (puzzle && !isRoom(puzzle) && !menuOpen) ask(puzzle);
  }

  function ask(id: PuzzleId, place?: QuestPlace): void {
    const level = quest().level ?? 'easy';
    const other: Level = level === 'easy' ? 'hard' : 'easy';
    let next: (() => void) | undefined;
    showPuzzle(ui, puzzles[id][level], {
      ...progress.puzzleHelp(),
      onSolved: () => {
        setQuest(solve(story, quest(), id));
        // Solving one thing leads straight to the next: the message, or what is behind the door.
        next = () => {
          if (puzzleAt(story, quest(), PHONE)) openPhone();
          else if (place && puzzleAt(story, quest(), place.id)) talk(place);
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

  /** Remembers the first win over each kind, and returns the news about its points. */
  function firstWin(kind: OpponentKind): string | undefined {
    if (beatenKinds(current).includes(kind)) return undefined;
    keep({ beaten: addFound(current.beaten ?? [], kind) });
    return fightTexts.firstWin(FIRST_WIN_POINTS);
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
      const withMore = (...texts: readonly (string | undefined)[]): string =>
        [...texts, record, tip].filter(Boolean).join(' ');
      if (event.type === 'opponent-gave-up') {
        const { kind } = event.opponent;
        // The points may bring a new level.
        progress.announce(withMore(fightTexts.gaveUp[kind], firstWin(kind)));
      }
      if (event.type === 'food') fight.say(withMore(foodMessage(event)));
      if (event.type === 'hero-tired') fight.say(withMore(fightTexts.tired));
    },
  } satisfies FightOptions;

  /** Without a start the hero begins by the town hall. */
  function enterCity(start?: PlayerPlace, bus?: Position): void {
    game.startWalk({
      look: save.hero.look,
      people: [...residents, ...chessResidents],
      ...(start && { start }),
      bus,
      riding,
      onLoadingAgain: () => {
        fight.say(questTexts.weakConnection);
      },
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

  const rooms = startRooms({
    ui,
    game,
    quest,
    setQuest,
    puzzleHelp: progress.puzzleHelp,
    firstWin,
    announce: progress.announce,
    outfit: () => ({
      look: save.hero.look,
      toy: progress.toyInHand(),
      hat: progress.gear().hat,
      powers: progress.powers(),
    }),
    fightListeners,
    pause: closed,
    say: (text) => {
      fight.say(text);
    },
    onEntered: leaveCity,
    onLeft: () => {
      enterCity(current.place);
    },
  });

  // Saved before the city has loaded, so a slow connection cannot cost the player a new hero.
  setQuest(quest());
  enterCity(save.place);
}

function guidance(quest: QuestState, position: Position | undefined): Guidance {
  const place = position && nextStop(targetPlaces(quest), position);
  return {
    goal: goalOf(quest),
    direction:
      position && place
        ? questTexts.direction(
            arrowTowards(position, place),
            place.shortName,
            distance(position, place),
          )
        : undefined,
    showPhone: targets(story, quest).includes(PHONE),
  };
}
