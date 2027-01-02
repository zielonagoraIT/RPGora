import { decodeCity, type CityFile } from '../../src/core/city-map.ts';
import { hex, Pixels, type Colour } from './pixels.ts';
import { TILE, tileOf } from './tileset.ts';

const TREE = hex('#4f8a4c');

/** The district seen from far above, one pixel for each tile. The map with quests shows it. */
export function drawOverview(file: CityFile, tiles: Pixels, houses: Pixels): Pixels {
  const city = decodeCity(file);
  const picture = new Pixels(city.width, city.height);
  for (const [rows, source] of [
    [city.layers.ground, tiles],
    [city.layers.houses, houses],
    [city.layers.buildings, tiles],
    [city.layers.edges, tiles],
  ] as const) {
    const colours = new Map<number, Colour>();
    const colourOf = (tile: number): Colour => {
      const known = colours.get(tile) ?? averageOf(tileOf(source, tile));
      colours.set(tile, known);
      return known;
    };
    rows.forEach((row, y) => {
      row.forEach((tile, x) => {
        if (tile >= 0) picture.set(x, y, colourOf(tile));
      });
    });
  }
  for (const { kind, x, y } of city.props) {
    if (kind.startsWith('tree')) picture.rect(x - city.left, y - city.top - 1, 2, 2, TREE);
  }
  return picture;
}

/** The mean of a tile, where transparent pixels make the result more transparent. */
function averageOf(tile: Pixels): Colour {
  let [red, green, blue, cover] = [0, 0, 0, 0];
  for (let y = 0; y < TILE; y += 1) {
    for (let x = 0; x < TILE; x += 1) {
      const [r, g, b, a = 255] = tile.get(x, y);
      red += r * a;
      green += g * a;
      blue += b * a;
      cover += a;
    }
  }
  if (cover === 0) return [0, 0, 0, 0];
  const mean = (sum: number) => Math.round(sum / cover);
  return [mean(red), mean(green), mean(blue), Math.round(cover / TILE ** 2)];
}
