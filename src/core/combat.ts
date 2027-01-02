import { exactDistance, isWalkable, type WalkMap, type Position } from './city-map';
import {
  createPantry,
  dropGrapes,
  eat,
  LURE_TIME,
  restPantry,
  type FoodEvent,
  type FoodPost,
  type Lure,
  type Pantry,
} from './food';
import { directionsTowards, FACINGS, neighbour, step, type Facing } from './movement';
import { FIRST_TOY, TOY_IDS, toyRules, toys, type InHand, type ToyId } from './toys';
import { seenAt, standAt, walk, type Walker } from './walker';

/*
 * Make-believe combat. Nobody is hurt: the hero throws toys, and an opponent who runs out of
 * life points gives up and leaves. Distances are in tiles and times in milliseconds.
 *
 * A rested hero has 100 life points, and an ordinary hit or bump takes 20, on both sides.
 */

interface KindRules {
  /** Life points. The opponent gives up without them. */
  readonly life: number;
  readonly stepDuration: number;
  /** How far the opponent sees the hero. */
  readonly sight: number;
  /** How far from home the opponent follows the hero. */
  readonly roam: number;
  /** Stops coming closer at this distance. */
  readonly closest: number;
  /** Pause between letters thrown at the hero. Without it the opponent only bumps. */
  readonly letterPause?: number;
  /** Forgets the hero when grapes lie nearby. */
  readonly likesGrapes?: true;
  /** Toys of a weaker hero fly right through. */
  readonly needsStrength?: number;
  /** Hits count double while this one eats. */
  readonly greedy?: true;
  /** Whistles for others while it sees the hero, never having more than the limit around it. */
  readonly callsHelp?: {
    readonly kind: 'rat' | 'pigeon';
    readonly pause: number;
    readonly limit: number;
  };
  /** Pauses for a puzzle instead of giving up, once for each royal robe, crown or mask. */
  readonly masks?: number;
}

export const opponentKinds = {
  pigeon: { life: 40, stepDuration: 260, sight: 6, roam: 9, closest: 1 },
  /** Not a boss with puzzles, only a pigeon as big as a loaf who coos for others. */
  'pigeon-chief': {
    life: 200,
    stepDuration: 320,
    sight: 9,
    roam: 16,
    closest: 1,
    callsHelp: { kind: 'pigeon', pause: 5000, limit: 2 },
  },
  spam: { life: 60, stepDuration: 340, sight: 7, roam: 11, closest: 1 },
  /** Weak alone, but quick and never alone. */
  rat: { life: 20, stepDuration: 210, sight: 7, roam: 10, closest: 1, likesGrapes: true },
  /** The quickest of all, but it sees badly by the light of a lantern. */
  bat: { life: 20, stepDuration: 190, sight: 5, roam: 9, closest: 1 },
  impostor: {
    life: 160,
    stepDuration: 420,
    sight: 30,
    roam: 30,
    closest: 3,
    letterPause: 1900,
    masks: 3,
  },
  /** Slow, but there are always a few of them, and a cellar has corners. */
  ghost: { life: 120, stepDuration: 400, sight: 7, roam: 30, closest: 1, needsStrength: 4 },
  'rat-king': {
    life: 240,
    stepDuration: 300,
    sight: 30,
    roam: 30,
    closest: 1,
    likesGrapes: true,
    greedy: true,
    callsHelp: { kind: 'rat', pause: 6000, limit: 2 },
    masks: 2,
  },
} as const satisfies Record<string, KindRules>;

export type OpponentKind = keyof typeof opponentKinds;

const rulesOf = (kind: OpponentKind): KindRules => opponentKinds[kind];

/** How many masks this kind has. Those with none give up for good when their life runs out. */
export const masksOf = (kind: OpponentKind): number => rulesOf(kind).masks ?? 0;

export interface OpponentPost extends Position {
  readonly kind: OpponentKind;
  /** Masks a boss has already lost. Each one makes the letters of an impostor come faster. */
  readonly masksOff?: number;
}

export interface Opponent {
  readonly id: number;
  readonly kind: OpponentKind;
  readonly masksOff: number;
  readonly home: Position;
  readonly walker: Walker;
  readonly life: number;
  /** True while the opponent sees the hero and follows. */
  readonly alert: boolean;
  /** Time left before the opponent acts again. */
  readonly rest: number;
  /** Time left before the next letter. */
  readonly letterIn: number;
  /** Time left before the next whistle for help. */
  readonly helpIn: number;
  /** True while busy with grapes. */
  readonly eating: boolean;
}

export interface Shot extends Position {
  readonly kind: ToyId | 'letter';
  /** Direction, one tile long. */
  readonly dx: number;
  readonly dy: number;
  /** Tiles left to fly. */
  readonly range: number;
  /** True for a boomerang on its way back to the hero. */
  readonly returning: boolean;
  /** Opponents already hit since the throw or the turn, by id. */
  readonly struck: readonly number[];
}

/** What a hero brings to a fight, apart from the toy. */
export interface HeroPowers {
  /** Life points of a rested hero. */
  readonly life: number;
  /** 1 to 5, see `src/core/stats.ts`. Every point after the first makes toys hit harder. */
  readonly strength: number;
  /** Life points that every hit takes from these on top of the usual ones. */
  readonly extraHit: Readonly<Partial<Record<OpponentKind, number>>>;
  /** These notice the hero only from half as far. */
  readonly hiddenFrom: readonly OpponentKind[];
  /** Quiet time needed to get back one life point. */
  readonly restPerPoint: number;
  /** How many times more life fruit and vegetables give back. */
  readonly healing: number;
  /** Time after a bump during which nothing can bump the hero again. */
  readonly safeTime: number;
  /** The part by which steps are quicker and pauses between throws shorter. */
  readonly haste: number;
  /** The part of their usual sight from which opponents notice the hero. */
  readonly noticedFrom: number;
  /** How long grapes on the ground keep rats busy. */
  readonly lureTime: number;
}

export const plainPowers: HeroPowers = {
  life: 100,
  strength: 1,
  extraHit: {},
  hiddenFrom: [],
  restPerPoint: 125,
  healing: 1,
  safeTime: 1300,
  haste: 0,
  noticedFrom: 1,
  lureTime: LURE_TIME,
};

export interface Fight {
  readonly powers: HeroPowers;
  readonly heroLife: number;
  /** Time left during which nothing can bump the hero again. */
  readonly heroSafe: number;
  /** Time without any opponent nearby, counted towards the next life point. */
  readonly calm: number;
  /** The toy in the hero's hand. Nobody bothers a hero who has nothing to answer with. */
  readonly toy: InHand;
  /** Time left before each toy can be thrown. Kept apart, so changing toys never saves time. */
  readonly throwIn: Readonly<Record<ToyId, number>>;
  /** Throws since the last loading, for toys that need it. */
  readonly thrown: Readonly<Record<ToyId, number>>;
  readonly opponents: readonly Opponent[];
  readonly shots: readonly Shot[];
  readonly pantry: Pantry;
}

export type FightEvent =
  | { readonly type: 'opponent-hit'; readonly id: number }
  | { readonly type: 'opponent-gave-up'; readonly opponent: Opponent }
  /** A toy flew through an opponent who needs a stronger hero. */
  | { readonly type: 'toy-passed'; readonly needsStrength: number }
  | { readonly type: 'help-called' }
  | { readonly type: 'hero-bumped' }
  | { readonly type: 'hero-tired' }
  | FoodEvent;

const REST_AFTER_BUMP = 900;
/** Life points taken by a bump or a letter. */
const BUMP = 20;
/** The part that each point of strength after the first adds to a toy. */
const PER_STRENGTH = 0.2;

const LETTER_SPEED = 5 / 1000;
const LETTER_RANGE = 12;
const LETTER_HURRY = 300;
/** How far rats smell grapes. */
const SMELL = 9;
/** With energy the hero gets ready for the next throw this many times sooner. */
const QUICK_HANDS = 2;
const HIT_DISTANCE = 0.75;
const BUMP_DISTANCE = 1.1;
/** A hero this far away has left, and an opponent stuck behind a corner can go home unseen. */
const OUT_OF_SIGHT = 30;
/** Longer frames are split, so a fast dart cannot jump over anyone. */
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
    life: rules.life,
    alert: false,
    rest: 0,
    letterIn: letterPause(kind, masksOff),
    helpIn: rules.callsHelp?.pause ?? 0,
    eating: false,
  };
}

const forEveryToy = (value: (toy: ToyId) => number): Record<ToyId, number> =>
  Object.fromEntries(TOY_IDS.map((toy) => [toy, value(toy)])) as Record<ToyId, number>;

export function createFight(
  posts: readonly OpponentPost[],
  toy: InHand = FIRST_TOY,
  powers: HeroPowers = plainPowers,
  food: readonly FoodPost[] = [],
): Fight {
  return {
    powers,
    heroLife: powers.life,
    heroSafe: 0,
    calm: 0,
    toy,
    throwIn: forEveryToy(() => 0),
    thrown: forEveryToy(() => 0),
    opponents: posts.map((post, id) => createOpponent(id, post)),
    shots: [],
    pantry: createPantry(food),
  };
}

/** For those who show up during a fight. */
export function addOpponents(fight: Fight, posts: readonly OpponentPost[]): Fight {
  const next = Math.max(-1, ...fight.opponents.map(({ id }) => id)) + 1;
  const added = posts.map((post, index) => createOpponent(next + index, post));
  return { ...fight, opponents: [...fight.opponents, ...added] };
}

const sendHome = ({ id, kind, masksOff, home }: Opponent): Opponent =>
  createOpponent(id, { kind, masksOff, ...home });

/** After a lost fight: the hero is rested, and those who had not given up are back at home. */
export function restartFight(fight: Fight): Fight {
  return {
    ...createFight([], fight.toy, fight.powers),
    opponents: fight.opponents.map(sendHome),
    pantry: restPantry(fight.pantry),
  };
}

export function isFighting(fight: Fight): boolean {
  return fight.opponents.some(({ alert }) => alert);
}

export function opponentPosition({ kind, walker }: Opponent): Position {
  return seenAt(walker, opponentKinds[kind].stepDuration);
}

const tileOf = ({ x, y }: Position): Position => ({ x: Math.round(x), y: Math.round(y) });

/** False when a wall or a tree stands between the two. */
export function hasClearWay(map: WalkMap, from: Position, to: Position): boolean {
  const samples = Math.ceil(exactDistance(from, to) * 2);
  for (let i = 1; i < samples; i += 1) {
    const part = i / samples;
    const point = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    if (!isWalkable(map, tileOf(point))) return false;
  }
  return true;
}

function directionTo(from: Position, to: Position): Pick<Shot, 'dx' | 'dy'> {
  const length = exactDistance(from, to) || 1;
  return { dx: (to.x - from.x) / length, dy: (to.y - from.y) / length };
}

function shoot(kind: Shot['kind'], from: Position, to: Position, range: number): Shot {
  const { x, y } = from;
  return { kind, x, y, ...directionTo(from, to), range, returning: false, struck: [] };
}

/** For a hero who has learned something new. More life comes with rest, not at once. */
export function changePowers(fight: Fight, powers: HeroPowers): Fight {
  return { ...fight, powers, heroLife: Math.min(fight.heroLife, powers.life) };
}

export function chooseToy(fight: Fight, toy: ToyId): Fight {
  return { ...fight, toy };
}

/** Grapes on the ground keep rats busy for a while. Does nothing without grapes in the bag. */
export function layLure(fight: Fight, hero: Position): Fight {
  return { ...fight, pantry: dropGrapes(fight.pantry, hero, fight.powers.lureTime) };
}

/**
 * The toy flies at the closest opponent in reach, or straight ahead when there is none.
 * Aiming by hand would be too hard on a phone, so the skill is in moving and timing.
 */
export function throwToy(
  fight: Fight,
  map: WalkMap,
  hero: Position & { readonly facing: Facing },
): Fight {
  const { toy } = fight;
  if (toy === 'nothing') return fight;
  const { range, pause, load, returns } = toyRules(toy);
  const stillFlying = returns && fight.shots.some(({ kind }) => kind === toy);
  if (fight.throwIn[toy] > 0 || stillFlying) return fight;
  const [target] = fight.opponents
    .map(opponentPosition)
    .filter((at) => exactDistance(at, hero) <= range && hasClearWay(map, hero, at))
    .sort((a, b) => exactDistance(a, hero) - exactDistance(b, hero));
  const ahead = FACING_VECTORS[hero.facing];
  const aim = target ?? { x: hero.x + ahead.x, y: hero.y + ahead.y };
  const thrown = fight.thrown[toy] + 1;
  const empty = load !== undefined && thrown >= load.size;
  return {
    ...fight,
    shots: [...fight.shots, shoot(toy, hero, aim, range)],
    throwIn: { ...fight.throwIn, [toy]: (empty ? load.time : pause) * (1 - fight.powers.haste) },
    thrown: { ...fight.thrown, [toy]: empty ? 0 : thrown },
  };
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
  for (let left = delta; left > 0 && current.heroLife > 0; left -= LONGEST_TICK) {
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
  const { life: fullLife, healing } = fight.powers;
  const eater = { life: fight.heroLife, fullLife, healing };
  const meal = eat(fight.pantry, hero, eater, delta);
  events.push(...meal.events);
  const moved = callHelpers(moveOpponents(fight, map, hero, delta), map, hero, events);
  const letters = moved
    .filter(({ alert, letterIn, kind }) => alert && letterIn <= 0 && rulesOf(kind).letterPause)
    .map((opponent) => shoot('letter', opponentPosition(opponent), hero, LETTER_RANGE));
  const flying = flyShots([...fight.shots, ...letters], map, hero, delta);

  const { opponents: hit, shots: missed } = hitOpponents(moved, flying, fight.powers, events);
  const struck = missed.filter((shot) => shot.kind === 'letter' && touches(shot, hero));
  const bumping = hit.filter(
    (opponent) =>
      opponent.alert &&
      opponent.rest <= 0 &&
      exactDistance(opponentPosition(opponent), hero) <= BUMP_DISTANCE,
  );

  const heroSafe = Math.max(0, fight.heroSafe - delta);
  const bumped = heroSafe === 0 && struck.length + bumping.length > 0;
  const { heroLife, calm } = recover({ ...fight, heroLife: meal.life }, hit, delta);
  const life = Math.max(0, heroLife - (bumped ? BUMP : 0));
  if (bumped) events.push({ type: life > 0 ? 'hero-bumped' : 'hero-tired' });

  const handsDelta = fight.pantry.energy > 0 ? delta * QUICK_HANDS : delta;
  return {
    powers: fight.powers,
    heroLife: life,
    heroSafe: bumped ? fight.powers.safeTime : heroSafe,
    calm,
    toy: fight.toy,
    throwIn: forEveryToy((toy) => Math.max(0, fight.throwIn[toy] - handsDelta)),
    thrown: fight.thrown,
    opponents: hit.map((opponent) => ({
      ...opponent,
      rest: bumped && bumping.includes(opponent) ? REST_AFTER_BUMP : opponent.rest,
      letterIn:
        opponent.letterIn > 0 ? opponent.letterIn : letterPause(opponent.kind, opponent.masksOff),
    })),
    shots: missed.filter((shot) => !struck.includes(shot)),
    pantry: meal.pantry,
  };
}

/** Those whose time has come whistle, and a helper runs out from right beside them. */
function callHelpers(
  opponents: readonly Opponent[],
  map: WalkMap,
  hero: Position,
  events: FightEvent[],
): readonly Opponent[] {
  let all = opponents;
  for (const caller of opponents) {
    const help = rulesOf(caller.kind).callsHelp;
    if (!help || caller.helpIn > 0) continue;
    const { place } = caller.walker;
    const free = FACINGS.map((facing) => neighbour(place, facing)).find(
      (at) =>
        isWalkable(map, at) &&
        exactDistance(at, hero) >= 1 &&
        all.every(({ walker }) => walker.place.x !== at.x || walker.place.y !== at.y),
    );
    all = all.map((one) => (one === caller ? { ...one, helpIn: help.pause } : one));
    const around = all.filter(
      (one) =>
        one.kind === help.kind &&
        exactDistance(one.walker.place, place) <= rulesOf(caller.kind).roam,
    );
    if (!free || around.length >= help.limit) continue;
    const id = Math.max(...all.map((one) => one.id)) + 1;
    all = [...all, createOpponent(id, { kind: help.kind, ...free })];
    events.push({ type: 'help-called' });
  }
  return all;
}

const touches = (shot: Shot, target: Position): boolean =>
  exactDistance(shot, target) <= HIT_DISTANCE;

function moveOpponents(
  { opponents, powers, pantry, toy }: Fight,
  map: WalkMap,
  hero: Position,
  delta: number,
): Opponent[] {
  const moved = [...opponents];
  if (toy === 'nothing') return moved;
  opponents.forEach((opponent, index) => {
    const others = moved.filter((_, other) => other !== index).map(({ walker }) => walker.place);
    moved[index] = moveOpponent(opponent, others, map, hero, powers, pantry.lure, delta);
  });
  return moved;
}

function moveOpponent(
  opponent: Opponent,
  others: readonly Position[],
  map: WalkMap,
  hero: Position,
  { hiddenFrom, noticedFrom }: HeroPowers,
  lure: Lure | undefined,
  delta: number,
): Opponent {
  const { kind, home } = opponent;
  const rules = rulesOf(kind);
  const from = opponentPosition(opponent);
  const away = exactDistance(from, hero);
  if (away > OUT_OF_SIGHT) {
    return opponent.walker.place.x === home.x && opponent.walker.place.y === home.y
      ? opponent
      : sendHome(opponent);
  }

  // Somebody who already follows the hero is not fooled any more.
  const unseen = opponent.alert ? 1 : noticedFrom * (hiddenFrom.includes(kind) ? 0.5 : 1);
  const sight = rules.sight * unseen;
  const bait =
    rules.likesGrapes && lure && exactDistance(from, lure) <= SMELL && hasClearWay(map, from, lure)
      ? lure
      : undefined;
  const alert =
    !bait &&
    away <= sight &&
    exactDistance(home, hero) <= rules.roam &&
    hasClearWay(map, from, hero);
  const rest = Math.max(0, opponent.rest - delta);
  const target = bait ?? (alert ? hero : home);
  const stopsAt = bait ? 1 : alert ? rules.closest : 0;
  const walker = walk(opponent.walker, delta, rules.stepDuration, (place) => {
    if (rest > 0 || (stopsAt > 0 && exactDistance(place, target) <= stopsAt)) return place;
    const wanted = directionsTowards(target.x - place.x, target.y - place.y).filter((facing) => {
      const next = neighbour(place, facing);
      return others.every(({ x, y }) => x !== next.x || y !== next.y);
    });
    return step(map, place, wanted);
  });
  const letterIn = alert ? Math.max(0, opponent.letterIn - delta) : opponent.letterIn;
  const helpIn = alert ? Math.max(0, opponent.helpIn - delta) : opponent.helpIn;
  const eating = bait !== undefined && exactDistance(walker.place, bait) <= 1;
  return { ...opponent, walker, alert, rest, letterIn, helpIn, eating };
}

const speedOf = ({ kind }: Shot): number => (kind === 'letter' ? LETTER_SPEED : toys[kind].speed);

function flyShots(shots: readonly Shot[], map: WalkMap, hero: Position, delta: number): Shot[] {
  return shots.flatMap((shot) => {
    const flown = speedOf(shot) * delta;
    // On the way back it follows the hero, above walls, so it can never be lost.
    const { dx, dy } = shot.returning ? directionTo(shot, hero) : shot;
    const next: Shot = {
      ...shot,
      ...{ dx, dy },
      x: shot.x + dx * flown,
      y: shot.y + dy * flown,
      range: shot.range - flown,
    };
    if (shot.returning) return touches(next, hero) ? [] : [next];
    if (next.range > 0 && isWalkable(map, tileOf(next))) return [next];
    const comesBack = shot.kind !== 'letter' && toyRules(shot.kind).returns;
    return comesBack ? [{ ...shot, returning: true, struck: [] }] : [];
  });
}

/** A toy tires the first opponent it meets and is gone, unless it is one that flies on. */
function hitOpponents(
  opponents: readonly Opponent[],
  shots: readonly Shot[],
  { strength, extraHit }: HeroPowers,
  events: FightEvent[],
): { opponents: Opponent[]; shots: Shot[] } {
  let left = [...opponents];
  const force = 1 + (strength - 1) * PER_STRENGTH;
  const needed = ({ kind }: Opponent): number => rulesOf(kind).needsStrength ?? 0;
  const flying = shots.flatMap((shot) => {
    if (shot.kind === 'letter') return [shot];
    const { returns, pierces, splash = 0, dizzy = 0, power } = toyRules(shot.kind);
    const target = left.find(
      (opponent) => !shot.struck.includes(opponent.id) && touches(shot, opponentPosition(opponent)),
    );
    if (!target) return [shot];
    if (strength < needed(target)) {
      events.push({ type: 'toy-passed', needsStrength: needed(target) });
      return [{ ...shot, struck: [...shot.struck, target.id] }];
    }
    left = left.flatMap((opponent) => {
      const inSplash = exactDistance(shot, opponentPosition(opponent)) <= splash;
      if (opponent !== target && (!inSplash || strength < needed(opponent))) return [opponent];
      const easy = opponent.eating && rulesOf(opponent.kind).greedy ? 2 : 1;
      const hit = Math.round(power * force) + (extraHit[opponent.kind] ?? 0);
      const tired: Opponent = {
        ...opponent,
        life: opponent.life - hit * easy,
        rest: Math.max(opponent.rest, dizzy),
      };
      if (tired.life > 0) {
        events.push({ type: 'opponent-hit', id: opponent.id });
        return [tired];
      }
      events.push({ type: 'opponent-gave-up', opponent: tired });
      return [];
    });
    return returns || pierces ? [{ ...shot, struck: [...shot.struck, target.id] }] : [];
  });
  return { opponents: left, shots: flying };
}

/** Life comes back by itself when nobody is around. */
function recover(
  { heroLife, calm, powers }: Fight,
  opponents: readonly Opponent[],
  delta: number,
): Pick<Fight, 'heroLife' | 'calm'> {
  if (heroLife >= powers.life || opponents.some(({ alert }) => alert)) {
    return { heroLife, calm: 0 };
  }
  const waited = calm + delta;
  const points = Math.floor(waited / powers.restPerPoint);
  return {
    heroLife: Math.min(powers.life, heroLife + points),
    calm: waited - points * powers.restPerPoint,
  };
}
