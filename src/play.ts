import { beginningTexts, guidedStart, isReady, lessonFor, withGift } from './content/beginning';
import { levelTexts, PHONE, type QuestPlace } from './content/clock-quest';
import {
  bringsMissions,
  chosenMission,
  missionsOf,
  missionsOnMap,
  missionTexts,
} from './content/missions';
import { busStops, busTexts, type BusStop } from './content/bus';
import { chessResidents } from './content/chess';
import { districtOf, oldTown } from './content/districts';
import { fightTexts } from './content/combat';
import { foodMessage, foodTexts } from './content/food';
import { historyAt } from './content/history';
import { findTexts } from './content/finds';
import { fountainScenery } from './content/fountain-quest';
import { trainer, trainerDialogue, trainerTexts } from './content/trainer';
import { gearTexts } from './content/items';
import { gameTexts, questTexts } from './content/pl';
import { postcards } from './content/postcards';
import { skateboardTexts } from './content/skateboard';
import { marketSquare } from './content/shortcuts';
import {
  catchUpStory,
  dialogueAt,
  isPuzzle,
  isWanted,
  puzzleHere,
  puzzles,
  residents,
  solvePuzzle,
  targetIds,
  usablePlaces,
  visitPlace,
  type PuzzleId,
} from './content/story';
import { openCellarAt } from './content/underground';
import { beatenKinds, FIRST_WIN_POINTS } from './content/progress';
import { nearestOnFoot, nextStop, wayTo } from './content/ways';
import type { Position } from './core/city-map';
import { addFound } from './core/finds';
import { countFight, countStep, noRecords, type Score } from './core/records';
import { arrowTowards, distance, placeInReach } from './core/places';
import { LEVELS } from './core/puzzle';
import { newQuest, type QuestState } from './core/quest';
import type { FightEvent, OpponentKind } from './core/combat';
import type { PlayerPlace } from './core/movement';
import type { SaveGame } from './core/save';
import type { Game } from './game/create-game';
import { startChess } from './play-chess';
import { startFinds } from './play-finds';
import { startFlocks } from './play-flocks';
import { startPostcards } from './play-postcards';
import { startProgress } from './play-progress';
import { isRoom, startRooms } from './play-rooms';
import { startUnderground } from './play-underground';
import { startStreet } from './play-street';
import type { FightOptions } from './game/fight-layer';
import { downloadSave } from './storage/save-file';
import type { SaveStore } from './storage/save-store';
import { showDialogue } from './ui/dialogue';
import { element, notice, showPanel } from './ui/dom';
import { showFightPanel } from './ui/fight-panel';
import { usesTouch } from './ui/controls';
import { showLesson } from './ui/lesson';
import { showJoystick } from './ui/joystick';
import { showPuzzle } from './ui/puzzle-panel';
import { showQuestMap } from './ui/quest-map';
import { showQuestOverlay, type Guidance } from './ui/quest-overlay';
import { showBusStops } from './ui/bus-window';
import { createSkateboardButton } from './ui/skateboard-button';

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
  let current: SaveGame = { ...save, quest: catchUpStory(save.quest ?? newQuest) };
  let position: Position | undefined;
  let saved = true;
  let openWindows = 0;
  let fighting = false;
  let riding = false;

  const warning = notice();
  showPanel(ui, element('div', { className: 'play' }, warning));
  const fight = showFightPanel(ui, {
    onThrow: game.throwToy,
    onLure: () => {
      game.layLure();
      fight.say(foodTexts.lured);
    },
  });
  const overlay = showQuestOverlay(ui, {
    onMap: openMap,
    onPhone: openPhone,
    onUse: useNearbyPlace,
  });

  showJoystick(ui, { surface: gameElement, onSteer: game.steer });
  const skateboard = createSkateboardButton((on) => {
    riding = on;
    game.ride(on);
    if (on) fight.say(skateboardTexts.on);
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
    onToy: (toy) => {
      fight.hold(toy);
      game.chooseToy(toy);
    },
    collections: () => ({
      ...finds.collections(position),
      postcards: postcards.map((card) => ({
        card,
        found: cards.found().includes(card),
        way: position && wayTo(position, card),
      })),
      onPostcard: cards.show,
    }),
    gameTab: () => ({
      level: quest().level ?? 'easy',
      onLevel: (level) => {
        setQuest({ ...quest(), level });
      },
      records: current.records ?? noRecords,
      saved,
      onBackup: () => {
        downloadSave(current, new Date());
      },
    }),
  });
  fight.hold(progress.toyInHand());
  ui.append(element('div', { className: 'city-buttons' }, progress.button, skateboard));

  const quest = (): QuestState => current.quest ?? newQuest;

  const lesson = showLesson(ui, () => {
    keep({ guided: false });
    game.moveHero(oldTown.start);
    guide();
    progress.announce();
  });
  /** A new hero learns to walk first, with nothing else on the screen. */
  function teach(offer: string | undefined): void {
    const ready = isReady(current);
    fight.arm(ready);
    progress.button.hidden = !ready;
    skateboard.hidden = !position || !ready;
    // Both would take the same corner of a small screen.
    lesson.show(position && !offer ? lessonFor(current, usesTouch()) : undefined);
  }

  const flocks = startFlocks({ game, quest, setQuest });

  /** Told when no window covers the message. */
  let news: readonly string[] = [];
  function keep(changes: Partial<SaveGame>): void {
    const before = current;
    const open = missionsOf(current).filter(({ done }) => !done);
    current = { ...current, ...changes };
    const over = missionsOf(current).find(
      ({ id, done }) => done && open.some((mission) => mission.id === id),
    );
    if (over) news = [missionTexts.finished(over.name)];
    if (bringsMissions(before, current)) news = [...news, beginningTexts.newMissions];
    if (isReady(current) && !isReady(before)) game.chooseToy(progress.toyInHand());
    saved = saves.store(current);
    const text = saved ? '' : gameTexts.notSaved;
    // Set only on a change, or a screen reader would repeat the warning with every step.
    if (warning.textContent !== text) warning.textContent = text;
  }

  function setQuest(next: QuestState): void {
    keep({ quest: next });
    guide();
  }

  function guide(): void {
    fight.showNumbers(quest().level === 'hard');
    const { next, ...guidance } = guidanceFor(current, position);
    game.showScenery(fountainScenery(quest()));
    flocks.show();
    game.markTargets(chosenMission(current)?.places ?? [], next);
    overlay.guide({ ...guidance, compass: compass(), hero: position });
    const offer = underground.action() ?? nearbyPlace()?.action;
    overlay.offer(offer);
    teach(offer);
  }

  /** The way to the nearest card, for a hero who carries the compass. */
  function compass(): Guidance['compass'] {
    if (!position) return undefined;
    const card = nearestOnFoot(cards.missing(), position);
    const next = nextStop(cards.missing(), position);
    if (!card || !next || progress.gear().trinket !== 'compass') return undefined;
    return { text: gearTexts.compass(wayTo(position, card)), next };
  }

  /**
   * Where the quest leads comes first, and so does a waiting puzzle: the door of the tower can be
   * tried even while the arrow still leads to the board next to it.
   */
  function nearbyPlace(): QuestPlace | undefined {
    if (!position) return undefined;
    const usable = [
      ...usablePlaces(quest()),
      ...chessResidents,
      ...busStops,
      trainer,
      ...finds.closedChests(),
      ...street.places(),
    ];
    const wanted = (chosenMission(current)?.places ?? []).map(({ id }) => id);
    return (
      placeInReach(
        usable.filter(({ id }) => wanted.includes(id) || puzzleHere(quest(), id)),
        position,
      ) ?? placeInReach(usable, position)
    );
  }

  function useNearbyPlace(): void {
    if (underground.use()) return;
    const place = nearbyPlace();
    const stop = busStops.find(({ id }) => id === place?.id);
    if (stop) waitForBus(stop);
    else if (place === trainer) train();
    else if (place && !isHandledElsewhere(place.id)) talk(place);
  }

  /** Chess, chests and scenes on the street open windows of their own. */
  const isHandledElsewhere = (id: string): boolean =>
    chess.talk(id) || finds.openChest(id) || street.begin(id);

  /** The city stands still while a window is open. `then` may open the next one. */
  function closed(then?: () => void): () => void {
    game.setPaused(true);
    openWindows += 1;
    return () => {
      openWindows -= 1;
      game.setPaused(false);
      guide();
      then?.();
      if (openWindows > 0) return;
      const text = news.join(' ');
      news = [];
      progress.announce(text);
    };
  }

  /** What the last button of a conversation here promises. Closing the window is not the point. */
  function whatFollows(place: string): string | undefined {
    const after = visitPlace(quest(), place);
    const puzzle = puzzleHere(after, place);
    if (openCellarAt(place, after) || (puzzle && isRoom(puzzle))) return questTexts.enter;
    return puzzle && isPuzzle(puzzle) ? questTexts.toPuzzle : undefined;
  }

  function talk(place: QuestPlace): void {
    const { hero } = current;
    // Any quest can be the first one.
    const choosesLevel = !quest().level && isWanted(quest(), place.id);
    let read = false;
    const said = dialogueAt(place, quest(), hero.name);
    const givesToy = place.id === 'halina' && !isReady(current);
    showDialogue(ui, givesToy ? withGift(said) : said, {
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
      finish: whatFollows(place.id),
      onRead: () => {
        read = true;
        setQuest(visitPlace(quest(), place.id));
      },
      onClosed: closed(() => {
        if (!read || underground.enter(place.id)) return;
        const puzzle = puzzleHere(quest(), place.id);
        if (!puzzle) return;
        if (isRoom(puzzle)) rooms.enter(puzzle);
        else if (isPuzzle(puzzle)) ask(puzzle, place);
      }),
    });
  }

  function train(): void {
    let again = false;
    showDialogue(ui, trainerDialogue(current.hero.name), {
      look: trainer.look,
      ending: {
        question: trainerTexts.question,
        choices: [
          {
            text: trainerTexts.yes,
            onChoose: () => {
              again = true;
            },
          },
          { text: trainerTexts.no, onChoose: () => undefined },
        ],
      },
      onClosed: closed(() => {
        if (again) progress.shareOutAgain();
      }),
    });
  }

  function openMap(): void {
    if (!position) return;
    let destination: Position | undefined;
    showQuestMap(ui, {
      hero: position,
      title: missionTexts.title(
        missionsOf(current).filter(({ done }) => done).length,
        missionsOf(current).length,
      ),
      missions: missionsOnMap(current),
      chosen: () => chosenMission(current)?.id,
      onChoose: (chosen) => {
        setQuest({ ...quest(), chosen });
      },
      // A postcard proves that the hero has been there on foot.
      known: [marketSquare, ...cards.found()],
      onTravel: (place) => {
        destination = place;
      },
      onClosed: closed(() => {
        if (destination) goTo(destination);
      }),
    });
  }

  function waitForBus(stop: BusStop): void {
    let chosen: BusStop | undefined;
    const others = busStops.filter((other) => other !== stop);
    showBusStops(
      ui,
      stop,
      others.map((other) => ({
        name: other.name,
        district: districtOf(other).name,
        onChoose: () => {
          chosen = other;
        },
      })),
      closed(() => {
        if (chosen) goTo(chosen, chosen);
      }),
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
    street.clear();
    guide();
    delete gameElement.dataset.player;
  }

  function openPhone(): void {
    const puzzle = puzzleHere(quest(), PHONE);
    if (puzzle && isPuzzle(puzzle)) ask(puzzle);
  }

  function ask(id: PuzzleId, place?: QuestPlace): void {
    let next: (() => void) | undefined;
    showPuzzle(ui, puzzles[id][quest().level ?? 'easy'], {
      ...progress.puzzleHelp(),
      onSolved: () => {
        setQuest(solvePuzzle(quest(), id));
        // Solving one thing leads straight to the next: the message, or what is behind the door.
        next = () => {
          if (puzzleHere(quest(), PHONE)) openPhone();
          else if (place && puzzleHere(quest(), place.id)) talk(place);
        };
      },
      onClosed: closed(() => next?.()),
    });
  }

  const cards = startPostcards({
    ui,
    game,
    found: save.postcards ?? [],
    onFound: (found) => {
      keep({ postcards: found });
    },
    pause: () => closed(),
  });

  const finds = startFinds({
    ui,
    game,
    save: () => current,
    keep,
    pause: closed,
    announce: progress.announce,
    puzzleHelp: progress.puzzleHelp,
  });

  const street = startStreet({
    ui,
    game,
    save: () => current,
    keep,
    pause: closed,
    announce: progress.announce,
    hint: (text) => {
      fight.hint(text);
    },
    onFinished: guide,
    puzzleHelp: progress.puzzleHelp,
  });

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
      const isFirst = report.fighting && !fighting && !current.beaten && current.guided;
      if (isFirst) {
        fight.say(usesTouch() ? beginningTexts.fightByTouch : beginningTexts.fightByKeys);
      }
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
        const first = firstWin(kind);
        const flock = flocks.chasedAway(event.opponent);
        // The points may bring a new level.
        progress.announce(withMore(fightTexts.gaveUp[kind], first, flock));
      }
      if (event.type === 'food') fight.say(withMore(foodMessage(event)));
      if (event.type === 'hero-tired') fight.say(withMore(fightTexts.tired));
    },
  } satisfies FightOptions;

  /** Without a start the hero begins by the town hall. */
  function enterCity(start?: PlayerPlace, bus?: Position): void {
    flocks.regroup();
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
        if (isReady(current))
          street.walkedTo(place, nextStop(chosenMission(current)?.places ?? [], place));
        guide();
        cards.collectAt(place);
        progress.introduceStats();
        finds.collectAt(place);
        // Lets browser tests see where the player stands; the canvas itself says nothing.
        gameElement.dataset.player = `${String(place.x)},${String(place.y)}`;
      },
      toy: isReady(current) ? progress.toyInHand() : 'nothing',
      hat: progress.gear().hat,
      powers: progress.powers(),
      ...fightListeners,
    });
  }

  const outfit = () => ({
    look: save.hero.look,
    toy: progress.toyInHand(),
    hat: progress.gear().hat,
    powers: progress.powers(),
  });
  const underground = startUnderground({
    ...{ ui, game, gameElement, keep, quest, setQuest, outfit, fightListeners },
    save: () => current,
    puzzleHelp: progress.puzzleHelp,
    pause: closed,
    say: (text) => {
      fight.say(text);
    },
    announce: progress.announce,
    onEntered: leaveCity,
    onMoved: guide,
    onLeft: enterCity,
  });
  const rooms = startRooms({
    ui,
    game,
    quest,
    setQuest,
    puzzleHelp: progress.puzzleHelp,
    firstWin,
    announce: progress.announce,
    outfit,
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
  enterCity(save.place ?? (save.guided ? { ...guidedStart, facing: 'up' } : undefined));
}

/** The goal of the chosen mission and the way there. `next` can be a bus stop on the way. */
function guidanceFor(
  save: SaveGame,
  position: Position | undefined,
): Guidance & { readonly next: Position | undefined } {
  const mission = chosenMission(save);
  const next = position && nextStop(mission?.places ?? [], position);
  return {
    goal: mission?.goal ?? missionTexts.allFinished,
    direction:
      position && next
        ? questTexts.direction(
            arrowTowards(position, next),
            next.shortName,
            distance(position, next),
          )
        : undefined,
    showPhone:
      mission?.id === 'clock' && targetIds('clock', save.quest ?? newQuest).includes(PHONE),
    target: next,
    next,
  };
}
