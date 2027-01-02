import { decodeCity, type CityFile } from '../../src/core/city-map.ts';
import type { Houses } from './houses.ts';
import { OVERVIEW_DETAIL as DETAIL } from '../../src/core/viewport.ts';
import { hex, Pixels, type Colour } from './pixels.ts';
import { tileOf } from './tileset.ts';

/** Crowns of trees: dark below on the right, light above on the left. */
const [TREE, TREE_LIGHT, TREE_DARK] = [hex('#4f8a4c'), hex('#72ad5a'), hex('#356a45')];

/**
 * The district seen from far above. The map with quests and the minimap show it. What lies outside
 * the walking area is faded.
 */
export function drawOverview(
  file: CityFile,
  tiles: Pixels,
  houses: Pick<Houses, 'at' | 'picture'>,
  walkingArea?: readonly (readonly boolean[])[],
): Pixels {
  const city = decodeCity(file);
  const picture = new Pixels(city.width * DETAIL, city.height * DETAIL);
  const { ground, edges } = city.layers;
  const tile = (number: number) => tileOf(tiles, number);
  for (const [numberAt, pictureOf] of [
    [(x: number, y: number) => ground[y]?.[x] ?? -1, tile],
    [(x: number, y: number) => houses.at(x, y)?.picture ?? -1, houses.picture],
    [(x: number, y: number) => edges[y]?.[x] ?? -1, tile],
  ] as const) {
    const known = new Map<number, Pixels>();
    for (let y = 0; y < city.height; y += 1) {
      for (let x = 0; x < city.width; x += 1) {
        const number = numberAt(x, y);
        if (number < 0) continue;
        const small = known.get(number) ?? shrunk(pictureOf(number));
        known.set(number, small);
        picture.draw(small, x * DETAIL, y * DETAIL);
      }
    }
  }
  for (const { kind, x, y } of city.props) {
    if (!kind.startsWith('tree')) continue;
    const [left, top] = [(x - city.left) * DETAIL, (y - city.top - 1) * DETAIL];
    picture.rect(left, top - 1, 4, 6, TREE).rect(left - 1, top, 6, 4, TREE);
    picture.rect(left, top, 2, 2, TREE_LIGHT).rect(left + 1, top + 4, 3, 1, TREE_DARK);
    picture.rect(left + 4, top + 1, 1, 3, TREE_DARK);
  }
  return fewerColours(
    picture.map((colour, x, y) => {
      const row = walkingArea?.[Math.floor(y / DETAIL)];
      return (row?.[Math.floor(x / DETAIL)] ?? true) ? colour : faded(colour);
    }),
  );
}

/**
 * Rare colours turn into the most similar common one. Then all of them fit in a palette, which
 * makes the file several times smaller.
 */
function fewerColours(picture: Pixels, most = 256): Pixels {
  const counts = new Map<string, number>();
  picture.map((colour) => {
    counts.set(colour.join(), (counts.get(colour.join()) ?? 0) + 1);
    return colour;
  });
  const ranked = [...counts]
    .sort(([, one], [, other]) => other - one)
    .map(([key]) => key.split(',').map(Number) as unknown as Colour);
  const common = ranked.slice(0, most);
  const away = (one: Colour, other: Colour) =>
    one.reduce<number>((sum, part = 255, index) => sum + (part - (other[index] ?? 255)) ** 2, 0);
  const similar = new Map(
    ranked.map((colour) => [
      colour.join(),
      common.reduce((best, one) => (away(one, colour) < away(best, colour) ? one : best)),
    ]),
  );
  return picture.map((colour) => similar.get(colour.join()) ?? colour);
}

/** Each pixel is the mean of a part of the tile. */
function shrunk(tile: Pixels): Pixels {
  const side = tile.width / DETAIL;
  return new Pixels(DETAIL, DETAIL).map((_, x, y) =>
    averageOf(tile.crop(x * side, y * side, side, side)),
  );
}

/** All but grey. */
function faded([red, green, blue, cover = 255]: Colour): Colour {
  const grey = Math.round((red + green + blue) * 0.13 + 55);
  return [grey, grey, grey, cover];
}

/** The mean of a tile, where transparent pixels make the result more transparent. */
function averageOf(tile: Pixels): Colour {
  let [red, green, blue, cover] = [0, 0, 0, 0];
  for (let y = 0; y < tile.height; y += 1) {
    for (let x = 0; x < tile.width; x += 1) {
      const [r, g, b, a = 255] = tile.get(x, y);
      red += r * a;
      green += g * a;
      blue += b * a;
      cover += a;
    }
  }
  if (cover === 0) return [0, 0, 0, 0];
  const mean = (sum: number) => Math.round(sum / cover);
  return [mean(red), mean(green), mean(blue), Math.round(cover / (tile.width * tile.height))];
}
