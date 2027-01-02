import { noChess } from '../core/chess-progress';
import { splitFound } from '../core/finds';
import { newQuest } from '../core/quest';
import type { SaveGame } from '../core/save';
import { chessResidents } from './chess';
import type { Destination } from './clock-quest';
import { chests } from './finds';
import { goalOf, hasBegun, quests, targetPlaces, type QuestId } from './story';

/** Kept in the save as the player's choice, so never rename one. */
export type MissionId = QuestId | 'chess' | 'chests';

/** Something to do in the city that the player can choose on the map. */
export interface Mission {
  readonly id: MissionId;
  readonly name: string;
  /** What to do now, or what has been achieved. */
  readonly goal: string;
  /** Where to go now, in any order. Empty when the next step needs no walking. */
  readonly places: readonly Destination[];
  readonly done: boolean;
}

export const missionTexts = {
  open: 'Mapa',
  key: 'M',
  heading: 'Mapa misji',
  /** With how many missions are over. */
  title: (done: number, all: number) => `Misje: ${String(done)} z ${String(all)}`,
  close: 'Wróć do gry',
  lead: 'Prowadź',
  start: 'Idziemy!',
  you: 'Ty',
  known: 'Znasz to miejsce, więc możesz się tu od razu przenieść.',
  travel: 'Przenieś mnie',
  busStop: 'Przystanek autobusu',
  busStopHint: 'Stąd jeździ autobus do innej dzielnicy.',
  entrance: 'Wejście do piwnicy',
  entranceHint: 'Winogrona to wejścia do piwnic winiarskich.',
  zoomIn: 'Przybliż mapę',
  zoomOut: 'Oddal mapę',
  finished: (name: string) => `Misja ukończona: „${name}”! Następną wybierzesz na mapie.`,
  /** Shown instead of a goal when no quest is left. */
  allFinished: 'Całe miasto ma spokój! Jest Twoje. Ciąg dalszy nastąpi.',
} as const;

const QUEST_DONE: Record<QuestId, string> = {
  clock: 'Zegar na ratuszu znowu chodzi.',
  cellar: 'W piwnicy pana Wita jest spokój.',
  pigeons: 'Precle pana Bruna są bezpieczne.',
  fountain: 'Fontanna przy filharmonii znowu tryska.',
  levers: 'Kawałek planu z piwnicy z dźwigniami odnaleziony.',
  dark: 'W ciemnej piwnicy znowu świecą lampy.',
  treasure: 'Duch kupca ma spokój, a kronika czytelników.',
  barrels: 'Każda beczka stoi na swojej płycie.',
  keys: 'Kawałek planu z piwnicy z kluczami odnaleziony.',
};

type Deeds = Pick<SaveGame, 'quest' | 'chess' | 'chests' | 'guided'>;

/**
 * Finished steps, of any quests, after which a new player sees the mission on the map. Nothing is
 * locked: whoever talks to its people first begins it, and then it is on the map too.
 */
const STEPS_BEFORE: Record<MissionId, number> = {
  clock: 0,
  // The time on the clock is known.
  pigeons: 2,
  chess: 2,
  chests: 2,
  // The fight in the tower is over.
  cellar: 6,
  fountain: 6,
  levers: 7,
  keys: 7,
  dark: 7,
  barrels: 7,
  treasure: 7,
};

/** Everything the player can choose, quests first. */
export function missionsOf({ quest = newQuest, chess = noChess, chests: open }: Deeds): Mission[] {
  const { won } = chess;
  const { found, missing } = splitFound(chests, open ?? []);
  const opponents = chessResidents.filter(({ id }) => !won.includes(id));
  return [
    ...quests.map(({ id, name }): Mission => {
      const goal = goalOf(id, quest);
      return {
        id,
        name,
        goal: goal ?? QUEST_DONE[id],
        places: targetPlaces(id, quest),
        done: goal === undefined,
      };
    }),
    {
      id: 'chess',
      name: 'Mistrzostwa rynku w szachach',
      goal:
        opponents.length > 0
          ? `Wygraj partię szachów. Czeka: ${opponents.map(({ shortName }) => shortName).join(', ')}.`
          : 'Wszystkie partie na rynku wygrane.',
      places: opponents,
      done: opponents.length === 0,
    },
    {
      id: 'chests',
      name: 'Skrzynki z zagadkami',
      goal: `Znajdź skrzynki i rozwiąż ich zagadki. Otwarte: ${String(found.length)} z ${String(chests.length)}.`,
      places: missing,
      done: missing.length === 0,
    },
  ];
}

const isDue = (id: MissionId, { guided, quest = newQuest }: Deeds): boolean =>
  !guided || quest.done.length >= STEPS_BEFORE[id];

/** What the map shows. A new player gets to know the city little by little. */
export function missionsOnMap(deeds: Deeds): Mission[] {
  const { quest = newQuest, chess = noChess, chests: open = [] } = deeds;
  const isBegun = (id: MissionId): boolean => {
    if (id === 'chess') return chess.solved.length + chess.won.length > 0;
    if (id === 'chests') return open.length > 0;
    return hasBegun(id, quest);
  };
  return missionsOf(deeds).filter(
    ({ id }) => isDue(id, deeds) || id === quest.chosen || isBegun(id),
  );
}

/** Whether a new player has just come far enough to see more missions. */
export const bringsMissions = (before: Deeds, after: Deeds): boolean =>
  after.guided === true &&
  missionsOf(after).some(({ id }) => isDue(id, after) && !isDue(id, before));

/**
 * What the arrow leads to: the player's choice, or the first unfinished quest when there was none
 * or it is over. Nothing when all quests are finished and no other mission has been chosen.
 */
export function chosenMission(deeds: Deeds): Mission | undefined {
  const open = missionsOnMap(deeds).filter(({ done }) => !done);
  const isQuest = ({ id }: Mission): boolean => quests.some((quest) => quest.id === id);
  return open.find(({ id }) => id === deeds.quest?.chosen) ?? open.find(isQuest);
}
