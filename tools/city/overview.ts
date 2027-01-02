import { decodeCity, type CityFile } from '../../src/core/city-map.ts';
import type { Houses } from './houses.ts';
import { hex, Pixels, type Colour } from './pixels.ts';
import { tileOf } from './tileset.ts';

const TREE = hex('#4f8a4c');

/**
 * The district seen from far above, one pixel for each tile. The map with quests shows it. What lies
 * outside the walking area is faded.
 */
export function drawOverview(
  file: CityFile,
  tiles: Pixels,
  houses: Pick<Houses, 'at' | 'picture'>,
  walkingArea?: readonly (readonly boolean[])[],
): Pixels {
  const city = decodeCity(file);
  const picture = new Pixels(city.width, city.height);
  const { ground, edges } = city.layers;
  const tile = (number: number) => tileOf(tiles, number);
  for (const [numberAt, pictureOf] of [
    [(x: number, y: number) => ground[y]?.[x] ?? -1, tile],
    [(x: number, y: number) => houses.at(x, y)?.picture ?? -1, houses.picture],
    [(x: number, y: number) => edges[y]?.[x] ?? -1, tile],
  ] as const) {
    const colours = new Map<number, Colour>();
    for (let y = 0; y < city.height; y += 1) {
      for (let x = 0; x < city.width; x += 1) {
        const number = numberAt(x, y);
        if (number < 0) continue;
        const colour = colours.get(number) ?? averageOf(pictureOf(number));
        colours.set(number, colour);
        picture.set(x, y, colour);
      }
    }
  }
  for (const { kind, x, y } of city.props) {
    if (kind.startsWith('tree')) picture.rect(x - city.left, y - city.top - 1, 2, 2, TREE);
  }
  walkingArea?.forEach((row, y) => {
    row.forEach((isInside, x) => {
      if (!isInside) picture.set(x, y, faded(picture.get(x, y)));
    });
  });
  return picture;
}

function faded([red, green, blue, cover = 255]: Colour): Colour {
  const grey = (red + green + blue) / 3;
  const fade = (value: number) => Math.round(value * 0.1 + grey * 0.3 + 55);
  return [fade(red), fade(green), fade(blue), cover];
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
