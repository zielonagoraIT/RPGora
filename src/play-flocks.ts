import { flocksNow, flockTexts, restByStall, type Flock } from './content/pigeon-quest';
import { visitPlace } from './content/story';
import type { Position } from './core/city-map';
import type { Opponent } from './core/combat';
import type { QuestState } from './core/quest';
import type { Game } from './game/create-game';

export interface FlockOptions {
  readonly game: Game;
  readonly quest: () => QuestState;
  readonly setQuest: (next: QuestState) => void;
}

export interface Flocks {
  /** Brings the flocks that the quest needs now. */
  readonly show: () => void;
  /** For a city entered anew, where a flock chased away only in part is whole again. */
  readonly regroup: () => void;
  /** Returns the news when a whole flock has flown away. */
  readonly chasedAway: (opponent: Opponent) => string | undefined;
}

const keyOf = ({ x, y }: Position): string => `${String(x)},${String(y)}`;

/** Connects the flocks of pigeons in the streets with their quest. */
export function startFlocks({ game, quest, setQuest }: FlockOptions): Flocks {
  const gone = new Set<string>();
  const isGone = ({ posts }: Flock): boolean => posts.every((post) => gone.has(keyOf(post)));

  return {
    show() {
      const posts = flocksNow(quest()).flatMap((flock) => flock.posts);
      game.bringOpponents(posts, restByStall);
    },
    regroup() {
      gone.clear();
    },
    chasedAway({ kind, home }) {
      const flock = flocksNow(quest()).find(({ posts }) =>
        posts.some((post) => post.kind === kind && keyOf(post) === keyOf(home)),
      );
      if (!flock) return undefined;
      gone.add(keyOf(home));
      if (!isGone(flock)) return undefined;
      const left = flocksNow(quest()).length - 1;
      setQuest(visitPlace(quest(), flock.id));
      return flock.id === 'flock-chief' ? flockTexts.chiefGone : flockTexts.gone(left);
    },
  };
}
