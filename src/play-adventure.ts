import {
  adventureDialogue,
  adventureResidents,
  adventureTexts,
  puzzleOf,
} from './content/adventure';
import { busStops, busTexts, type BusStop } from './content/bus';
import type { Resident } from './content/clock-quest';
import { fightTexts } from './content/combat';
import { districtOf } from './content/districts';
import { foodMessage, foodTexts } from './content/food';
import { fountainScenery } from './content/fountain-quest';
import { outfitOf } from './content/outfit';
import { gameTexts, questTexts } from './content/pl';
import { skateboardTexts } from './content/skateboard';
import { marketSquare } from './content/shortcuts';
import { nextStop } from './content/ways';
import { finishStep, stepNow, type AdventureGame } from './core/adventure-game';
import type { AdventureStep } from './core/adventure';
import type { Position } from './core/city-map';
import { arrowTowards, distance, placeInReach } from './core/places';
import { newQuest } from './core/quest';
import type { Game } from './game/create-game';
import type { AdventureStore } from './storage/adventure-store';
import { confirmEnd } from './ui/adventure-screen';
import { showBusStops } from './ui/bus-window';
import { showDialogue } from './ui/dialogue';
import { button, element, notice, showPanel } from './ui/dom';
import { showFightPanel } from './ui/fight-panel';
import { showJoystick } from './ui/joystick';
import { showPuzzle } from './ui/puzzle-panel';
import { showQuestMap } from './ui/quest-map';
import { showQuestOverlay } from './ui/quest-overlay';
import { createSkateboardButton } from './ui/skateboard-button';

export interface AdventureOptions {
  readonly start: AdventureGame;
  readonly store: AdventureStore;
  readonly game: Game;
  readonly gameElement: HTMLElement;
  readonly ui: HTMLElement;
  /** Called when the player has had enough, or has finished. */
  readonly onEnd: () => void;
}

/**
 * Connects an adventure from a file with the city. The streets, opponents and food are those of
 * the ordinary game. Its quests, chests and cellars are not here, so nothing in it can change.
 */
export function startAdventure(options: AdventureOptions): void {
  const { start, store, game, gameElement, ui, onEnd } = options;
  const { adventure, player, role } = start;
  const people = adventureResidents(adventure);
  const outfit = outfitOf(player);
  let current = start;
  let position: Position | undefined;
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
  fight.hold(outfit.toy);
  const overlay = showQuestOverlay(ui, {
    note: adventureTexts.note,
    onMap: openMap,
    onPhone: () => undefined,
    onUse: useNearbyPlace,
  });
  showJoystick(ui, { surface: gameElement, onSteer: game.steer });
  const skateboard = createSkateboardButton((on) => {
    riding = on;
    game.ride(on);
    if (on) fight.say(skateboardTexts.on);
  });
  const end = button(adventureTexts.endShort, () => {
    confirmEnd(ui, { onEnd, onClosed: pause() });
  });
  end.setAttribute('aria-label', adventureTexts.end);
  ui.append(element('div', { className: 'city-buttons' }, end, skateboard));

  function keep(next: AdventureGame): void {
    current = next;
    const text = store.store(next) ? '' : gameTexts.notSaved;
    if (warning.textContent !== text) warning.textContent = text;
  }

  /** The city stands still while a window is open. `then` may open the next one. */
  function pause(then?: () => void): () => void {
    game.setPaused(true);
    return () => {
      game.setPaused(false);
      guide();
      then?.();
    };
  }

  const wanted = (): readonly Resident[] =>
    people.filter(({ id }) => id === stepNow(current)?.person);

  const goal = (): string => stepNow(current)?.goal ?? adventureTexts.finished;

  function guide(): void {
    const next = position && nextStop(wanted(), position);
    game.markTargets(wanted(), next);
    overlay.guide({
      goal: goal(),
      direction:
        position && next
          ? questTexts.direction(
              arrowTowards(position, next),
              next.shortName,
              distance(position, next),
            )
          : undefined,
      showPhone: false,
      hero: position,
      target: next,
    });
    overlay.offer(nearbyPlace()?.action);
    skateboard.hidden = !position;
  }

  function nearbyPlace(): Resident | BusStop | undefined {
    if (!position) return undefined;
    return placeInReach(wanted(), position) ?? placeInReach([...people, ...busStops], position);
  }

  function useNearbyPlace(): void {
    const place = nearbyPlace();
    if (!place) return;
    if ('bus' in place) waitForBus(place);
    else talk(place);
  }

  function talk(person: Resident): void {
    const step = stepNow(current);
    const isWanted = step?.person === person.id;
    let read = false;
    showDialogue(ui, adventureDialogue(current, person), {
      look: person.look,
      ...(isWanted && { finish: questTexts.toPuzzle }),
      onRead: () => {
        read = true;
      },
      onClosed: pause(() => {
        if (read && isWanted) ask(step);
      }),
    });
  }

  function ask(step: AdventureStep): void {
    showPuzzle(ui, puzzleOf(step, role), {
      onSolved: () => {
        keep(finishStep(current));
      },
      onClosed: pause(() => {
        if (!stepNow(current)) tell(adventure.ending, adventureTexts.end, onEnd);
      }),
    });
  }

  /** The author speaks at the beginning and at the end. */
  function tell(lines: readonly string[], finish?: string, then?: () => void): void {
    let read = false;
    showDialogue(
      ui,
      { speaker: adventure.title, lines },
      {
        finish,
        onRead: () => {
          read = true;
        },
        onClosed: pause(() => {
          if (read) then?.();
        }),
      },
    );
  }

  function openMap(): void {
    if (!position) return;
    let destination: Position | undefined;
    const helped = adventure.steps.slice(0, current.done).map(({ person }) => person);
    const id = 'adventure';
    showQuestMap(ui, {
      title: adventure.title,
      hero: position,
      missions: [
        { id, name: adventure.title, goal: goal(), places: wanted(), done: !stepNow(current) },
      ],
      chosen: () => id,
      onChoose: () => undefined,
      // Whoever has been helped was reached on foot.
      known: [marketSquare, ...people.filter((person) => helped.includes(person.id))],
      onTravel: (place) => {
        destination = place;
      },
      onClosed: pause(() => {
        if (destination) goTo(destination);
      }),
    });
  }

  function waitForBus(stop: BusStop): void {
    let chosen: BusStop | undefined;
    const rides = busStops
      .filter((other) => other !== stop)
      .map((other) => ({
        name: other.name,
        district: districtOf(other).name,
        onChoose: () => {
          chosen = other;
        },
      }));
    showBusStops(
      ui,
      stop,
      rides,
      pause(() => {
        if (chosen) goTo(chosen, chosen);
      }),
    );
  }

  /** Another district has a map of its own to load. */
  function goTo(to: Position, stop?: BusStop): void {
    if (position && districtOf(position) === districtOf(to)) {
      game.moveHero(to, stop?.bus);
    } else {
      position = undefined;
      guide();
      delete gameElement.dataset.player;
      enterCity(to, stop?.bus);
    }
    if (stop) fight.say(busTexts.arrived(stop.name, districtOf(stop).name));
  }

  function enterCity(at?: Position, bus?: Position): void {
    game.startWalk({
      ...outfit,
      people,
      ...(at && { start: { x: at.x, y: at.y } }),
      bus,
      riding,
      onLoadingAgain: () => {
        fight.say(questTexts.weakConnection);
      },
      onPlayerMoved: ({ x, y }) => {
        position = { x, y };
        keep({ ...current, place: position });
        guide();
        // Lets browser tests see where the player stands; the canvas itself says nothing.
        gameElement.dataset.player = `${String(x)},${String(y)}`;
      },
      onFightChanged: (report) => {
        fight.show(report);
      },
      onFightEvent: (event) => {
        if (event.type === 'opponent-gave-up') fight.say(fightTexts.gaveUp[event.opponent.kind]);
        if (event.type === 'food') fight.say(foodMessage(event));
        if (event.type === 'hero-tired') fight.say(fightTexts.tired);
      },
    });
  }

  game.showScenery(fountainScenery(player.quest ?? newQuest));
  keep(current);
  guide();
  enterCity(start.place);
  if (!start.place) tell(adventure.intro);
}
