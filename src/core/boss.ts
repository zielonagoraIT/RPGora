import {
  createOpponent,
  masksOf,
  opponentKinds,
  type Fight,
  type Opponent,
  type OpponentPost,
} from './combat';

/*
 * A boss wears masks: Podszywacz three of them, and the Rat King a robe and a crown. Toys only
 * make a boss pause, and each mask comes off with the right answer to a puzzle. A mask once taken
 * off stays off, also after a lost fight.
 */

/** A moment to look around after a puzzle before the fight goes on. */
const TIME_TO_LOOK = 1500;

export const isBoss = ({ kind }: Pick<Opponent, 'kind'>): boolean => masksOf(kind) > 0;

/** For a boss who shows up during a fight, after everyone else has gone. */
export function addBoss(fight: Fight, post: OpponentPost): Fight {
  const id = Math.max(-1, ...fight.opponents.map((opponent) => opponent.id)) + 1;
  return { ...fight, opponents: [...fight.opponents, createOpponent(id, post)] };
}

/**
 * The fight after a puzzle, continued from where the boss paused. A wrong answer costs only a few
 * more throws. With the last mask off everyone else leaves too, and there is nobody left to fight.
 */
export function continueAfterPuzzle(fight: Fight, paused: Opponent, right: boolean): Fight {
  const { kind, home, walker } = paused;
  const masksOff = paused.masksOff + (right ? 1 : 0);
  const { strength } = opponentKinds[kind];
  const rested: Opponent = {
    ...createOpponent(paused.id, { kind, masksOff, ...home }),
    walker,
    strength: right ? strength : Math.ceil(strength / 2),
    rest: TIME_TO_LOOK,
  };
  return {
    ...fight,
    // Every mask is a small victory, so the next round starts with full strength.
    heroStrength: right ? fight.powers.strength : fight.heroStrength,
    shots: [],
    heroSafe: TIME_TO_LOOK,
    opponents: masksOff < masksOf(kind) ? [...fight.opponents, rested] : [],
  };
}
