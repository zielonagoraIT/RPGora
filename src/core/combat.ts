import { isWalkable, type WalkMap, type Position } from './city-map';
import { directionsTowards, neighbour, step, type Facing } from './movement';
import { seenAt, standAt, walk, type Walker } from './walker';

/*
 * Make-believe combat. Nobody is hurt: the hero throws soap bubbles, and an opponent who runs
 * out of strength gives up and leaves. Distances are in tiles and times in milliseconds.
 */

interface KindRules {
  /** Bubbles needed before the opponent gives up. */
  readonly strength: number;
  readonly stepDuration: number;
  /** How far the opponent sees the hero. */
  readonly sight: number;
  /** How far from home the opponent follows the hero. */
  readonly roam: number;
  /** Stops coming closer at this distance. */
  readonly closest: number;
  /** Pause between letters thrown at the hero. Without it the opponent only bumps. */
  readonly letterPause?: number;
}

export const opponentKinds = {
  pigeon: { strength: 2, stepDuration: 260, sight: 6, roam: 9, closest: 1 },
  spam: { strength: 3, stepDuration: 340, sight: 7, roam: 11, closest: 1 },
  impostor: {
    strength: 8,
    stepDuration: 420,
    sight: 30,
    roam: 30,
    closest: 3,
    letterPause: 1900,
  },
} as const satisfies Record<string, KindRules>;

export type OpponentKind = keyof typeof opponentKinds;

const rulesOf = (kind: OpponentKind): KindRules => opponentKinds[kind];

export interface OpponentPost extends Position {
  readonly kind: OpponentKind;
  /** Masks an impostor has already lost. Each one makes the letters come faster. */
  readonly masksOff?: number;
}

export interface Opponent {
  readonly id: number;
  readonly kind: OpponentKind;
  readonly masksOff: number;
  readonly home: Position;
  readonly walker: Walker;
  readonly strength: number;
  /** True while the opponent sees the hero and follows. */
  readonly alert: boolean;
  /** Time left before the opponent acts again. */
  readonly rest: number;
  /** Time left before the next letter. */
  readonly letterIn: number;
}

export interface Shot extends Position {
  readonly by: 'hero' | 'opponent';
  /** Direction, one tile long. */
  readonly dx: number;
  readonly dy: number;
  /** Tiles left to fly. */
  readonly range: number;
}

export interface Fight {
  readonly heroStrength: number;
  /** Time left during which nothing can bump the hero again. */
  readonly heroSafe: number;
  /** Time without any opponent nearby, counted towards the next point of strength. */
  readonly calm: number;
  /** Time left before the next bubble. */
  readonly bubbleIn: number;
  readonly opponents: readonly Opponent[];
  readonly shots: readonly Shot[];
}

export type FightEvent =
  | { readonly type: 'opponent-hit'; readonly id: number }
  | { readonly type: 'opponent-gave-up'; readonly opponent: Opponent }
  | { readonly type: 'hero-bumped' }
  | { readonly type: 'hero-tired' };

export const HERO_STRENGTH = 5;
const HERO_SAFE_TIME = 1300;
const REST_AFTER_BUMP = 900;
const CALM_PER_POINT = 2500;

const BUBBLE_PAUSE = 320;
const BUBBLE_RANGE = 6;
const SPEED: Readonly<Record<Shot['by'], number>> = { hero: 11 / 1000, opponent: 5 / 1000 };
const LETTER_RANGE = 12;
const LETTER_HURRY = 300;
const HIT_DISTANCE = 0.75;
const BUMP_DISTANCE = 1.1;
/** A hero this far away has left, and an opponent stuck behind a corner can go home unseen. */
const OUT_OF_SIGHT = 30;
/** Longer frames are split, so a fast bubble cannot jump over anyone. */
const LONGEST_TICK = 40;

const FACING_VECTORS: Readonly<Record<Facing, Position>> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const letterPause = (kind: OpponentKind, masksOff: number): number =>
  (rulesOf(kind).letterPause ?? 0) - masksOff * LETTER_HURRY;

export function createOpponent(id: number, { kind, x, y, masksOff = 0 }: OpponentPost): Opponent {
  const rules = rulesOf(kind);
  return {
    id,
    kind,
    masksOff,
    home: { x, y },
    walker: standAt({ x, y, facing: 'down' }),
    strength: rules.strength,
    alert: false,
    rest: 0,
    letterIn: letterPause(kind, masksOff),
  };
}

export function createFight(posts: readonly OpponentPost[]): Fight {
  return {
    heroStrength: HERO_STRENGTH,
    heroSafe: 0,
    calm: 0,
    bubbleIn: 0,
    opponents: posts.map((post, id) => createOpponent(id, post)),
    shots: [],
  };
}

const sendHome = ({ id, kind, masksOff, home }: Opponent): Opponent =>
  createOpponent(id, { kind, masksOff, ...home });

/** After a lost fight: the hero is rested, and those who had not given up are back at home. */
export function restartFight(fight: Fight): Fight {
  return {
    ...createFight([]),
    opponents: fight.opponents.map(sendHome),
  };
}

export function isFighting(fight: Fight): boolean {
  return fight.opponents.some(({ alert }) => alert);
}

export function opponentPosition({ kind, walker }: Opponent): Position {
  return seenAt(walker, opponentKinds[kind].stepDuration);
}

function distance(a: Position, b: Position): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

const tileOf = ({ x, y }: Position): Position => ({ x: Math.round(x), y: Math.round(y) });

/** False when a wall or a tree stands between the two. */
export function hasClearWay(map: WalkMap, from: Position, to: Position): boolean {
  const samples = Math.ceil(distance(from, to) * 2);
  for (let i = 1; i < samples; i += 1) {
    const part = i / samples;
    const point = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    if (!isWalkable(map, tileOf(point))) return false;
  }
  return true;
}

function shoot(by: Shot['by'], from: Position, to: Position, range: number): Shot {
  const length = distance(from, to) || 1;
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  return { by, x: from.x, y: from.y, dx, dy, range };
}

/**
 * The bubble flies at the closest opponent in reach, or straight ahead when there is none.
 * Aiming by hand would be too hard on a phone, so the skill is in moving and timing.
 */
export function throwBubble(
  fight: Fight,
  map: WalkMap,
  hero: Position & { readonly facing: Facing },
): Fight {
  if (fight.bubbleIn > 0) return fight;
  const [target] = fight.opponents
    .map(opponentPosition)
    .filter((at) => distance(at, hero) <= BUBBLE_RANGE && hasClearWay(map, hero, at))
    .sort((a, b) => distance(a, hero) - distance(b, hero));
  const ahead = FACING_VECTORS[hero.facing];
  const aim = target ?? { x: hero.x + ahead.x, y: hero.y + ahead.y };
  const bubble = shoot('hero', hero, aim, BUBBLE_RANGE);
  return { ...fight, bubbleIn: BUBBLE_PAUSE, shots: [...fight.shots, bubble] };
}

export interface FightResult {
  readonly fight: Fight;
  readonly events: readonly FightEvent[];
}

export function advanceFight(
  fight: Fight,
  map: WalkMap,
  hero: Position,
  delta: number,
): FightResult {
  const events: FightEvent[] = [];
  let current = fight;
  for (let left = delta; left > 0 && current.heroStrength > 0; left -= LONGEST_TICK) {
    current = tick(current, map, hero, Math.min(left, LONGEST_TICK), events);
  }
  return { fight: current, events };
}

function tick(
  fight: Fight,
  map: WalkMap,
  hero: Position,
  delta: number,
  events: FightEvent[],
): Fight {
  const moved = moveOpponents(fight.opponents, map, hero, delta);
  const letters = moved
    .filter(({ alert, letterIn, kind }) => alert && letterIn <= 0 && rulesOf(kind).letterPause)
    .map((opponent) => shoot('opponent', opponentPosition(opponent), hero, LETTER_RANGE));
  const flying = flyShots([...fight.shots, ...letters], map, delta);

  const { opponents: hit, shots: missed } = popBubbles(moved, flying, events);
  const struck = missed.filter((shot) => shot.by === 'opponent' && touches(shot, hero));
  const bumping = hit.filter(
    (opponent) =>
      opponent.alert &&
      opponent.rest <= 0 &&
      distance(opponentPosition(opponent), hero) <= BUMP_DISTANCE,
  );

  const heroSafe = Math.max(0, fight.heroSafe - delta);
  const bumped = heroSafe === 0 && struck.length + bumping.length > 0;
  const { heroStrength, calm } = recover(fight, hit, delta);
  const strength = heroStrength - (bumped ? 1 : 0);
  if (bumped) events.push({ type: strength > 0 ? 'hero-bumped' : 'hero-tired' });

  return {
    heroStrength: strength,
    heroSafe: bumped ? HERO_SAFE_TIME : heroSafe,
    calm,
    bubbleIn: Math.max(0, fight.bubbleIn - delta),
    opponents: hit.map((opponent) => ({
      ...opponent,
      rest: bumped && bumping.includes(opponent) ? REST_AFTER_BUMP : opponent.rest,
      letterIn:
        opponent.letterIn > 0 ? opponent.letterIn : letterPause(opponent.kind, opponent.masksOff),
    })),
    shots: missed.filter((shot) => !struck.includes(shot)),
  };
}

const touches = (shot: Shot, target: Position): boolean => distance(shot, target) <= HIT_DISTANCE;

function moveOpponents(
  opponents: readonly Opponent[],
  map: WalkMap,
  hero: Position,
  delta: number,
): Opponent[] {
  const moved = [...opponents];
  opponents.forEach((opponent, index) => {
    const others = moved.filter((_, other) => other !== index).map(({ walker }) => walker.place);
    moved[index] = moveOpponent(opponent, others, map, hero, delta);
  });
  return moved;
}

function moveOpponent(
  opponent: Opponent,
  others: readonly Position[],
  map: WalkMap,
  hero: Position,
  delta: number,
): Opponent {
  const { kind, home } = opponent;
  const rules = rulesOf(kind);
  const from = opponentPosition(opponent);
  const away = distance(from, hero);
  if (away > OUT_OF_SIGHT) {
    return opponent.walker.place.x === home.x && opponent.walker.place.y === home.y
      ? opponent
      : sendHome(opponent);
  }

  const alert =
    away <= rules.sight && distance(home, hero) <= rules.roam && hasClearWay(map, from, hero);
  const rest = Math.max(0, opponent.rest - delta);
  const target = alert ? hero : home;
  const walker = walk(opponent.walker, delta, rules.stepDuration, (place) => {
    if (rest > 0 || (alert && distance(place, hero) <= rules.closest)) return place;
    const wanted = directionsTowards(target.x - place.x, target.y - place.y).filter((facing) => {
      const next = neighbour(place, facing);
      return others.every(({ x, y }) => x !== next.x || y !== next.y);
    });
    return step(map, place, wanted);
  });
  const letterIn = alert ? Math.max(0, opponent.letterIn - delta) : opponent.letterIn;
  return { ...opponent, walker, alert, rest, letterIn };
}

function flyShots(shots: readonly Shot[], map: WalkMap, delta: number): Shot[] {
  return shots
    .map((shot) => {
      const flown = SPEED[shot.by] * delta;
      return {
        ...shot,
        x: shot.x + shot.dx * flown,
        y: shot.y + shot.dy * flown,
        range: shot.range - flown,
      };
    })
    .filter((shot) => shot.range > 0 && isWalkable(map, tileOf(shot)));
}

/** Each bubble tires at most one opponent. */
function popBubbles(
  opponents: readonly Opponent[],
  shots: readonly Shot[],
  events: FightEvent[],
): { opponents: Opponent[]; shots: Shot[] } {
  let left = [...opponents];
  const missed = shots.filter((shot) => {
    if (shot.by !== 'hero') return true;
    const target = left.find((opponent) => touches(shot, opponentPosition(opponent)));
    if (!target) return true;
    const tired = { ...target, strength: target.strength - 1 };
    if (tired.strength > 0) {
      left = left.map((opponent) => (opponent === target ? tired : opponent));
      events.push({ type: 'opponent-hit', id: target.id });
    } else {
      left = left.filter((opponent) => opponent !== target);
      events.push({ type: 'opponent-gave-up', opponent: tired });
    }
    return false;
  });
  return { opponents: left, shots: missed };
}

/** Strength comes back by itself when nobody is around. */
function recover(
  { heroStrength, calm }: Fight,
  opponents: readonly Opponent[],
  delta: number,
): Pick<Fight, 'heroStrength' | 'calm'> {
  if (heroStrength >= HERO_STRENGTH || opponents.some(({ alert }) => alert)) {
    return { heroStrength, calm: 0 };
  }
  const waited = calm + delta;
  return waited < CALM_PER_POINT
    ? { heroStrength, calm: waited }
    : { heroStrength: heroStrength + 1, calm: waited - CALM_PER_POINT };
}
