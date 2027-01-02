import { DETAIL } from '../../src/core/brush.ts';
import type { Position } from '../../src/core/city-map.ts';
import { PIECE, pieceAt, pieceName } from '../../src/core/house-pieces.ts';
import { TILE_SIZE } from '../../src/core/viewport.ts';
import { chance, lookOf, storeys } from './dress.ts';
import type { Look } from './landmarks.ts';
import { axisOf, sidesOf, simplify, type Side } from './outline.ts';
import {
  ridgeColour,
  roofTexture,
  wallTexture,
  type RoofPart,
  type WallPart,
} from './house-textures.ts';
import { hex, Pixels, shade, type Colour } from './pixels.ts';
import type { Building, CityPlan } from './plan.ts';
import { fillPolygon, strokeLine, type Visit } from './raster.ts';
import { OUTLINE } from './tileset.ts';
import type { PaintedBuilding } from './town-hall.ts';

/** Pixels on each side of a tile, twice as many as in the tiles of the ground. */
export const HOUSE_TILE = TILE_SIZE * DETAIL;
const TILE = HOUSE_TILE;

/** Walls take about this share of a building, so it still looks like one from above. */
const WALL_SHARE = 0.55;
/** A house this close to a pedestrian street has shops on the ground floor. */
const SHOP_DISTANCE = 6;
/** A wall that turns further away from the viewer than this is not seen from the front. */
const FACES_VIEWER = 0.12;
const STEEP = 0.35;
/** Bends of the outline smaller than this, in metres, do not change walls and roofs. */
const TOLERANCE = 0.8;
/** A building that fills this much of the box around it has a simple roof with two slopes. */
const SIMPLE_SHAPE = 0.8;
/** Metres. Passages are cut as wide as the tiles that `planCity` opens. */
const PASSAGE_WIDTH = 4;
/** In pixels. */
const RIDGE = 5;
const TRIM = 5;
/**
 * Over one pixel the slope changes by 2 at most. When it is above `SURE` in the middle of a square,
 * every pixel of the square is on the same side and away from the ridge.
 */
const SQUARE = 8;
const SURE = SQUARE * Math.SQRT2 + 2 * RIDGE + 1;
const TRIM_COLOUR = hex('#efe3c4');
const EAVE_COLOUR = hex('#fbf7ee');

export interface HouseTile {
  /** The place in the picture of its piece. */
  readonly number: number;
  /** The same for equal tiles anywhere in the district. */
  readonly picture: number;
  /** The ground shows through. */
  readonly open: boolean;
  /** How much of the tile the houses take, from 0 to 1. */
  readonly share: number;
}

export interface Houses {
  /** Parts of the district, by `pieceName`, each with its different tiles in rows. */
  readonly pieces: ReadonlyMap<string, Pixels>;
  /** A tile by its `picture`. */
  readonly picture: (number: number) => Pixels;
  /** What stands on a tile of the plan, counted from the corner of its region. */
  readonly at: (x: number, y: number) => HouseTile | undefined;
}

/** Colours by number, because a district has tens of millions of pixels. 0 is transparent. */
class Paints {
  readonly colours: Colour[] = [[0, 0, 0, 0]];
  private readonly numbers = new Map<string, number>();

  number(colour: Colour): number {
    const key = colour.slice(0, 3).join();
    const known = this.numbers.get(key) ?? this.colours.length;
    if (known === this.colours.length) this.colours.push(colour);
    this.numbers.set(key, known);
    return known;
  }
}

/** A wall that the viewer sees, divided into places for windows one tile wide. */
interface Front {
  readonly side: Side;
  readonly left: number;
  readonly right: number;
  readonly cells: number;
  /** Where the first place begins. What is left over is shared between both ends. */
  readonly start: number;
  readonly shops: boolean;
  /** Too narrow from here for windows to look like windows. */
  readonly steep: boolean;
  /** Turned away from the light, which comes from the left. */
  readonly dark: boolean;
}

function frontOf(side: Side, shops: boolean): Front {
  const left = Math.min(side.a.x, side.b.x);
  const right = Math.max(side.a.x, side.b.x);
  const cells = Math.floor((right - left) / TILE);
  const start = left + (right - left - cells * TILE) / 2;
  return {
    side,
    left,
    right,
    cells,
    start,
    shops,
    steep: side.normal.y < STEEP,
    dark: side.normal.x > 0.25,
  };
}

/** What is on a wall. `cell` counts from its left end and `floor` from the ground, in tiles. */
export function wallPart(
  { cells, shops }: Pick<Front, 'cells' | 'shops'>,
  cell: number,
  floor: number,
  height: number,
  { windows }: Pick<Look, 'windows'>,
  hasDoor: boolean,
): WallPart {
  const middle = Math.floor((cells - 1) / 2);
  const beside = cell < 0 || cell >= cells;
  const isEnd = cell <= 0 || cell >= cells - 1;
  if (floor < 2 && height >= 2) {
    if (hasDoor && cell === middle) return floor === 0 ? 'door-base' : 'door-top';
    if (!windows && shops && !isEnd && Math.abs(cell - middle) > 1) {
      return floor === 0 ? 'shop-base' : 'shop-top';
    }
  }
  if (windows === 'tall' && height >= 3) {
    if (floor === 0) return 'base';
    if (isEnd || cell % 3 !== (middle + 1) % 3) return 'plain';
    if (floor === height - 1) return 'tall-window-top';
    return floor === height - 2 ? 'tall-window-base' : 'plain';
  }
  // The ground floor is two tiles high, so a door fits. Only one of them has windows.
  if (floor === 1) return 'cornice';
  const isShort = cells < 4;
  const hasWindow = !beside && (isShort || (!isEnd && cell % 2 === (middle + 1) % 2));
  if (floor === 0) return hasWindow ? 'base-window' : 'base';
  return hasWindow ? 'window' : 'plain';
}

/** The slopes of a roof, each given by the side of the building it goes down to. */
interface Slopes {
  readonly light: readonly Side[];
  readonly dark: readonly Side[];
  /** Two slopes that meet in one straight ridge. */
  readonly simple: boolean;
}

function slopesOf(sides: readonly Side[], wall: number, rings: number): Slopes {
  const { direction, length, width } = axisOf(sides);
  const area = Math.abs(sides.reduce((sum, { a, b }) => sum + a.x * b.y - b.x * a.y, 0)) / 2;
  const simple = rings === 1 && area > SIMPLE_SHAPE * length * width;
  const isAlong = ({ a, b, length: own }: Side) =>
    Math.abs((b.x - a.x) * direction.x + (b.y - a.y) * direction.y) > 0.8 * own;
  const longest = Math.max(...sides.map((side) => side.length));
  const important = sides.filter((side) =>
    simple
      ? isAlong(side) && side.length > length / 4
      : side.length > Math.max(2 * TILE, longest / 6),
  );
  // Above a wall the roof begins higher.
  const raised = important.map((side): Side => {
    if (side.normal.y <= FACES_VIEWER) return side;
    const up = ({ x, y }: Position) => ({ x, y: y - wall });
    return { ...side, a: up(side.a), b: up(side.b) };
  });
  const isLight = ({ normal }: Side) => normal.y + normal.x * 0.75 < 0.02;
  return {
    light: raised.filter(isLight),
    dark: raised.filter((side) => !isLight(side)),
    simple,
  };
}

/** The nearest of these sides, or of the lines they lie on when `endless`. */
function nearestOf(
  sides: readonly Side[],
  x: number,
  y: number,
  endless: boolean,
): { readonly distance: number; readonly across: number } {
  let [nearest, acrossNearest] = [Infinity, 0];
  for (const { a, b, length, normal } of sides) {
    const [dx, dy] = [x - a.x, y - a.y];
    const across = Math.abs(dx * normal.x + dy * normal.y);
    let distance = across;
    if (!endless) {
      const along = (dx * (b.x - a.x) + dy * (b.y - a.y)) / length;
      const beyond = Math.max(0, -along, along - length);
      distance = beyond > 0 ? Math.sqrt(across * across + beyond * beyond) : across;
    }
    if (distance < nearest) [nearest, acrossNearest] = [distance, across];
  }
  return { distance: nearest, across: acrossNearest };
}

/**
 * Above 0 on the light slopes, below 0 on the dark ones, close to 0 where they meet. Rough numbers
 * leave it at 0 behind a corner, where both sides are equally near.
 */
function slopeAt({ light, dark, simple }: Slopes, x: number, y: number, rough = false): number {
  const [toLight, toDark] = [nearestOf(light, x, y, simple), nearestOf(dark, x, y, simple)];
  const difference = toDark.distance - toLight.distance;
  if (rough || Math.abs(difference) >= 0.01) return difference;
  // The side that faces the place more is the right one.
  return toLight.across - toDark.across;
}

/**
 * How many pixels away is the nearest one of another owner, looking along rows and columns. 0 when
 * it is further than `TRIM`.
 */
function edgesOf(owners: Uint16Array, height: number): Uint8Array {
  const edges = new Uint8Array(owners.length);
  /** Goes from a border back into the house. */
  const mark = (from: number, back: number): void => {
    const owner = owners[from];
    for (let step = 0; step < TRIM && owner; step += 1) {
      const at = from + back * step;
      if (owners[at] !== owner) return;
      const known = edges[at] ?? 0;
      if (known === 0 || known > step + 1) edges[at] = step + 1;
    }
  };
  for (let at = 0; at < owners.length; at += 1) {
    const below = at % height === height - 1 ? at : at + 1;
    const right = at + height < owners.length ? at + height : at;
    for (const other of [below, right]) {
      if (owners[at] === owners[other]) continue;
      mark(at, at - other);
      mark(other, other - at);
    }
  }
  return edges;
}

/**
 * Paints every house of a district from its real outline, pixel by pixel, so that walls at an
 * angle to the grid stay straight. The result is cut into tiles, and equal ones are kept once.
 */
export function drawHouses(plan: CityPlan, painted: readonly PaintedBuilding[] = []): Houses {
  const { region, buildings, passages, terrain, buildingAt } = plan;
  const [width, height] = [region.width * TILE, region.height * TILE];
  /** Column by column, because houses are painted from the ground up. */
  const at = (x: number, y: number) => x * height + y;
  const board = new Uint16Array(width * height);
  /** The place in `list` of the building on each pixel, counted from 1. */
  const owners = new Uint16Array(width * height);
  const list = [...buildings.values()];
  const paints = new Paints();

  const inside = (visit: Visit): Visit => {
    return (x, y) => {
      if (x >= 0 && y >= 0 && x < width && y < height) visit(x, y);
    };
  };
  const inPixels = (line: readonly Position[]) =>
    line.map(({ x, y }) => ({ x: x * TILE, y: y * TILE }));
  const own = (owner: number): Visit =>
    inside((x, y) => {
      owners[at(x, y)] = owner;
    });
  list.forEach(({ rings }, index) => {
    fillPolygon(rings.map(inPixels), own(index + 1));
  });
  for (const line of passages) strokeLine(inPixels(line), PASSAGE_WIDTH * TILE, own(0));
  /** Undefined outside the district, where nobody knows what stands. */
  const ownerAt = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height ? undefined : owners[at(x, y)];

  const edges = edgesOf(owners, height);

  const textures = new Map<string, Uint16Array>();
  const texture = (key: string, draw: () => Pixels, dark = false): Uint16Array => {
    const known = textures.get(key);
    if (known) return known;
    const tile = draw();
    const made = Uint16Array.from({ length: TILE * TILE }, (_, pixel) => {
      const colour = tile.get(pixel % TILE, Math.floor(pixel / TILE));
      return paints.number(dark ? shade(colour, 0.86) : colour);
    });
    textures.set(key, made);
    return made;
  };
  const [line, trim, eave] = [OUTLINE, TRIM_COLOUR, EAVE_COLOUR].map((c) => paints.number(c)) as [
    number,
    number,
    number,
  ];

  const isNearSlabs = ({ a, b, normal }: Side): boolean =>
    Array.from({ length: SHOP_DISTANCE }, (_, i) => i + 1).some((metres) => {
      const x = Math.floor((a.x + b.x) / 2 / TILE + normal.x * metres);
      const y = Math.floor((a.y + b.y) / 2 / TILE + normal.y * metres);
      return terrain[y]?.[x] === 'slabs' && buildingAt[y]?.[x] === 0;
    });
  const isFree = ({ a, b, normal }: Side): boolean => {
    const free = [0.25, 0.5, 0.75].filter((share) => {
      const x = Math.round(a.x + (b.x - a.x) * share + normal.x * 6 * DETAIL);
      const y = Math.round(a.y + (b.y - a.y) * share + Math.max(4, normal.y * 6) * DETAIL);
      return ownerAt(x, y) === 0;
    });
    return free.length >= 2;
  };

  const paintHouse = (building: Building, owner: number): void => {
    const rings = building.rings.map((ring) => inPixels(simplify(ring, TOLERANCE)));
    const sides = sidesOf(rings);
    const look = lookOf(building, region);
    const points = building.rings.flatMap(inPixels);
    const left = Math.max(0, Math.floor(Math.min(...points.map(({ x }) => x))));
    const right = Math.min(width - 1, Math.ceil(Math.max(...points.map(({ x }) => x))));
    const top = Math.max(0, Math.floor(Math.min(...points.map(({ y }) => y))));
    const bottom = Math.min(height - 1, Math.ceil(Math.max(...points.map(({ y }) => y))));

    let area = 0;
    let columns = 0;
    for (let x = left; x <= right; x += 1) {
      let own = 0;
      for (let y = top; y <= bottom; y += 1) if (ownerAt(x, y) === owner) own += 1;
      area += own;
      if (own > 0) columns += 1;
    }
    if (area === 0) return;
    // The same for the whole building, or the line under the roof would not be straight.
    const levels = look.levels ?? storeys(building, region);
    const depth = Math.floor((area / columns / TILE) * WALL_SHARE);
    const floors = Math.max(1, Math.min(levels + 1, depth));
    const wall = floors * TILE;

    const fronts = sides
      .filter(({ normal }) => normal.y > FACES_VIEWER)
      .map((side) => frontOf(side, isNearSlabs(side)));
    const main = fronts
      .filter(({ side, cells, steep }) => cells >= 3 && !steep && isFree(side))
      .sort((one, other) => other.cells - one.cells)[0];
    const frontAt = (x: number, foot: number): Front | undefined => {
      let best: Front | undefined;
      let nearest = Infinity;
      for (const front of fronts) {
        if (x < front.left - 1 || x > front.right + 1) continue;
        const { a, b } = front.side;
        const y = a.y + ((x - a.x) / (b.x - a.x)) * (b.y - a.y);
        const distance = Math.abs(y - foot);
        if (distance < nearest) [best, nearest] = [front, distance];
      }
      return best;
    };

    const lightWalls: Partial<Record<WallPart, Uint16Array>> = {};
    const darkWalls: Partial<Record<WallPart, Uint16Array>> = {};
    const paintWall = (x: number, up: number, front: Front | undefined): number => {
      const fromTop = wall - 1 - up;
      if (fromTop === 0) return line;
      if (fromTop < TRIM) return eave;
      const floor = Math.floor(up / TILE);
      const along = Math.floor(x - (front?.start ?? 0));
      const cell = Math.floor(along / TILE);
      const part = wallPart(
        front && !front.steep ? front : { cells: 0, shops: false },
        cell,
        floor,
        floors,
        look,
        front !== undefined && front === main,
      );
      const column = along - cell * TILE;
      const row = TILE - 1 - (up % TILE);
      const walls = front?.dark ? darkWalls : lightWalls;
      const picture =
        walls[part] ??
        texture(
          `${look.wall} ${part}${front?.dark ? ' dark' : ''}`,
          () => wallTexture(look.wall, part),
          front?.dark,
        );
      walls[part] = picture;
      return picture[row * TILE + column] ?? 0;
    };

    const slopes = slopesOf(sides, wall, rings.length);
    const roofPart = (part: RoofPart) =>
      texture(`roof ${look.roof} ${part}`, () => roofTexture(look.roof, part));
    const ridge = paints.number(ridgeColour(look.roof));
    const isFlat = look.roof === 'flat' || slopes.light.length === 0 || slopes.dark.length === 0;
    const isLightAt = (x: number, y: number) => isFlat || slopeAt(slopes, x, y) >= 0;
    const changesNear = (x: number, y: number, isLight: boolean, reach: number) =>
      isLightAt(x + reach, y) !== isLight ||
      isLightAt(x - reach, y) !== isLight ||
      isLightAt(x, y + reach) !== isLight ||
      isLightAt(x, y - reach) !== isLight;
    /** The slope in the middle of a small square, worked out once for all its pixels. */
    const known = new Map<number, number>();
    const slopeAround = (x: number, y: number): number => {
      const [column, row] = [Math.floor(x / SQUARE), Math.floor(y / SQUARE)];
      const key = row * width + column;
      const slope =
        known.get(key) ?? slopeAt(slopes, (column + 0.5) * SQUARE, (row + 0.5) * SQUARE, true);
      known.set(key, slope);
      return slope;
    };
    const [lightRoof, darkRoof] = [roofPart('light'), roofPart('dark')];
    const paintRoof = (x: number, y: number): number => {
      const pixel = (y % TILE) * TILE + (x % TILE);
      if (isFlat) return lightRoof[pixel] ?? 0;
      const around = slopeAround(x, y);
      const slope = Math.abs(around) > SURE ? around : slopeAt(slopes, x, y);
      const isLight = slope >= 0;
      const isNearRidge = Math.abs(slope) < 2 * RIDGE + 1;
      if (isLight) {
        return isNearRidge && changesNear(x, y, true, RIDGE) ? ridge : (lightRoof[pixel] ?? 0);
      }
      return isNearRidge && changesNear(x, y, false, 1) ? line : (darkRoof[pixel] ?? 0);
    };
    const facesGround = (x: number, foot: number) =>
      // A gap of a few pixels between two houses is not a street.
      ownerAt(x, foot + 1) === 0 &&
      [4, 7, 11].every((step) => (ownerAt(x, foot + step * DETAIL) ?? 0) === 0);

    for (let x = left; x <= right; x += 1) {
      let foot = -1;
      let hasWall = false;
      let front: Front | undefined;
      for (let y = bottom; y >= top; y -= 1) {
        if (ownerAt(x, y) !== owner) {
          foot = -1;
          continue;
        }
        if (foot < 0) {
          foot = y;
          hasWall = facesGround(x, foot);
          front = hasWall ? frontAt(x + 0.5, foot) : undefined;
        }
        const edge = edges[at(x, y)] ?? 0;
        const isWall = hasWall && foot - y < wall;
        let paint = isWall ? paintWall(x, foot - y, front) : paintRoof(x, y);
        if (edge === 1) paint = line;
        else if (!isWall && edge > 0) paint = trim;
        board[at(x, y)] = paint;
      }
    }

    // A hatch in the larger roofs, well away from the ridge and the edges.
    if (look.roof === 'glass' || chance(building.id, 7) > 0.5 || area < 120 * TILE * TILE) return;
    const hatchLeft = Math.round((left + right) / 2 / TILE) * TILE;
    const hatchTop = Math.round((top + (bottom - wall - top) * 0.35) / TILE) * TILE;
    const plain = new Set<number | undefined>([...lightRoof, ...(isFlat ? [] : darkRoof)]);
    const corners = [-4, TILE + 3].flatMap((dx) => [-4, TILE + 3].map((dy) => [dx, dy] as const));
    const fits = corners.every(
      ([dx, dy]) =>
        ownerAt(hatchLeft + dx, hatchTop + dy) === owner &&
        plain.has(board[at(hatchLeft + dx, hatchTop + dy)]),
    );
    const slopesAt = new Set(corners.map(([dx, dy]) => isLightAt(hatchLeft + dx, hatchTop + dy)));
    if (!fits || slopesAt.size > 1) return;
    for (let y = 2 * DETAIL; y < 14 * DETAIL; y += 1) {
      for (let x = 3 * DETAIL; x < 13 * DETAIL; x += 1) {
        const paint = roofPart('hatch')[y * TILE + x] ?? 0;
        board[at(hatchLeft + x, hatchTop + y)] = paint;
      }
    }
  };
  list.forEach((building, index) => {
    if (!painted.some((one) => one.building === building.id)) paintHouse(building, index + 1);
  });
  for (const { building, left, top, image } of painted) {
    if (!buildings.has(building)) continue;
    const [fromX, fromY] = [(left - region.left) * TILE, (top - region.top) * TILE];
    for (let y = 0; y < image.height; y += 1) {
      for (let x = 0; x < image.width; x += 1) {
        const from = (y * image.width + x) * 4;
        const [r = 0, g = 0, b = 0, a = 0] = image.pixels.subarray(from, from + 4);
        const place = at(fromX + x, fromY + y);
        // Neighbours lie over it where the two meet.
        if (a && !board[place]) board[place] = paints.number([r, g, b]);
      }
    }
  }

  return cut(board, paints, region);
}

/** Cuts the board into tiles, and puts the different ones of every piece into one picture. */
function cut(
  board: Uint16Array,
  { colours }: Paints,
  { width, height }: CityPlan['region'],
): Houses {
  const places = new Map<number, HouseTile>();
  const pictures = new Map<string, number>();
  const different: Uint16Array[] = [];
  /** What is in each piece: the number that every picture has there. */
  const inPieces = new Map<string, Map<number, number>>();
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      // Column by column, like the board.
      const tile = new Uint16Array(TILE * TILE);
      for (let column = 0; column < TILE; column += 1) {
        const from = ((x * TILE + column) * height + y) * TILE;
        tile.set(board.subarray(from, from + TILE), column * TILE);
      }
      let covered = 0;
      for (const paint of tile) if (paint > 0) covered += 1;
      if (covered === 0) continue;
      const key = Buffer.from(tile.buffer).toString('latin1');
      const picture = pictures.get(key) ?? different.length;
      if (picture === different.length) different.push(tile);
      pictures.set(key, picture);
      const name = pieceName(pieceAt({ x, y }));
      const piece = inPieces.get(name) ?? new Map<number, number>();
      inPieces.set(name, piece);
      const number = piece.get(picture) ?? piece.size;
      piece.set(picture, number);
      const share = covered / tile.length;
      places.set(y * width + x, { number, picture, open: share < 1, share });
    }
  }
  const paint = (image: Pixels, left: number, top: number, picture: number): Pixels => {
    const tile = different[picture] ?? [];
    for (let at = 0; at < tile.length; at += 1) {
      const colour = colours[tile[at] ?? 0];
      if (!colour || tile[at] === 0) continue;
      const pixel = ((top + (at % TILE)) * image.width + left + Math.floor(at / TILE)) * 4;
      image.data[pixel] = colour[0];
      image.data[pixel + 1] = colour[1];
      image.data[pixel + 2] = colour[2];
      image.data[pixel + 3] = 255;
    }
    return image;
  };
  const pieces = [...inPieces].map(([name, tiles]) => {
    const columns = Math.min(tiles.size, PIECE);
    const image = new Pixels(columns * TILE, Math.ceil(tiles.size / PIECE) * TILE);
    for (const [picture, number] of tiles) {
      paint(image, (number % PIECE) * TILE, Math.floor(number / PIECE) * TILE, picture);
    }
    return [name, image] as const;
  });
  return {
    pieces: new Map(pieces),
    picture: (number) => paint(new Pixels(TILE, TILE), 0, 0, number),
    at: (x, y) => (x < 0 || x >= width ? undefined : places.get(y * width + x)),
  };
}
