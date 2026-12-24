/** What the hero has done at the chess tables. Kept in the save. */
export interface ChessProgress {
  /** Ids of solved tasks. */
  readonly solved: readonly string[];
  /** Ids of residents the hero has beaten. */
  readonly won: readonly string[];
  /** Moves of unfinished games, by the resident's id. */
  readonly games: Readonly<Record<string, readonly string[]>>;
}

export const noChess: ChessProgress = { solved: [], won: [], games: {} };

export function addOnce(ids: readonly string[], id: string): readonly string[] {
  return ids.includes(id) ? ids : [...ids, id];
}

/** Remembers the moves of a game, or forgets it when there is nothing to come back to. */
export function keepGame(
  progress: ChessProgress,
  resident: string,
  moves: readonly string[],
): ChessProgress {
  const others = Object.entries(progress.games).filter(([id]) => id !== resident);
  return {
    ...progress,
    games: Object.fromEntries(moves.length > 0 ? [...others, [resident, moves]] : others),
  };
}

/** Reads progress from a save. Whether the moves are allowed is checked when the game is opened. */
export function parseChess(value: unknown): ChessProgress | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const { solved, won, games } = value as Record<string, unknown>;
  const saved = typeof games === 'object' && games !== null ? Object.entries(games) : [];
  return {
    solved: toTexts(solved),
    won: toTexts(won),
    games: Object.fromEntries(
      saved.map(([id, moves]) => [id, toTexts(moves)] as const).filter(([, moves]) => moves.length),
    ),
  };
}

function toTexts(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((text) => typeof text === 'string') : [];
}
