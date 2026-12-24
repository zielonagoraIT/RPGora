import type { Position } from './city-map';
import {
  createFight,
  createOpponent,
  opponentKinds,
  type Fight,
  type HeroPowers,
  type Opponent,
} from './combat';
import type { ToyId } from './toys';

/*
 * Podszywacz wears three masks. Bubbles only make him pause, and each mask comes off with the
 * right answer to a puzzle. A mask once taken off stays off, also after a lost fight.
 */

export const MASKS = 3;

/** A moment to look around after a puzzle before the fight goes on. */
const TIME_TO_LOOK = 1500;

export function createImpostorFight(
  at: Position,
  masksOff: number,
  toy?: ToyId,
  powers?: HeroPowers,
): Fight {
  return createFight([{ kind: 'impostor', masksOff, ...at }], toy, powers);
}

/**
 * The fight after a puzzle, continued from where the impostor paused. A wrong answer costs only a
 * few more bubbles. With the last mask off there is nobody left to fight.
 */
export function continueAfterPuzzle(fight: Fight, paused: Opponent, right: boolean): Fight {
  const masksOff = paused.masksOff + (right ? 1 : 0);
  const { strength } = opponentKinds.impostor;
  const rested: Opponent = {
    ...createOpponent(paused.id, { kind: 'impostor', masksOff, ...paused.home }),
    walker: paused.walker,
    strength: right ? strength : Math.ceil(strength / 2),
    rest: TIME_TO_LOOK,
  };
  return {
    ...fight,
    // Every mask is a small victory, so the next round starts with full strength.
    heroStrength: right ? fight.powers.strength : fight.heroStrength,
    shots: [],
    heroSafe: TIME_TO_LOOK,
    opponents: masksOff < MASKS ? [rested] : [],
  };
}
