import { DETAIL } from '../../src/core/brush.ts';
import { decodeCity, type CityFile } from '../../src/core/city-map.ts';
import { marketView } from '../../src/core/market.ts';
import type { Houses } from './houses.ts';
import { Pixels } from './pixels.ts';
import type { SpriteSheet } from './sprites.ts';
import { TILE, tileOf } from './tileset.ts';

/** The market square for the home page, which does not load a whole district. */
export function drawMarket(
  file: CityFile,
  tiles: Pixels,
  houses: Pick<Houses, 'at' | 'picture'>,
  { image, frames }: SpriteSheet,
): Pixels {
  const { left, top, width, height } = marketView;
  const { layers, props, left: cityLeft, top: cityTop } = decodeCity(file);
  const size = TILE * DETAIL;
  const detailed = new Pixels(width * size, height * size);
  // Houses and sprites have twice as many pixels as the tiles.
  const tileFrom = (rows: readonly (readonly number[])[]) => (x: number, y: number) => {
    const tile = rows[y]?.[x] ?? -1;
    return tile < 0 ? undefined : tileOf(tiles, tile).doubled();
  };
  const houseAt = (x: number, y: number) => {
    const house = houses.at(x, y);
    return house && houses.picture(house.picture);
  };
  for (const tileAt of [tileFrom(layers.ground), houseAt, tileFrom(layers.edges)]) {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const tile = tileAt(x + left - cityLeft, y + top - cityTop);
        if (tile) detailed.draw(tile, x * size, y * size);
      }
    }
  }

  // Tall things reach far above the tile they stand on, so a few rows below the view count too.
  const nearby = props.filter(
    ({ x, y }) => x >= left - 3 && x < left + width + 3 && y >= top && y < top + height + 8,
  );
  for (const { kind, x, y } of nearby) {
    const frame = frames[kind];
    if (!frame) throw new Error(`There is no sprite called ${kind}`);
    detailed.draw(
      image.crop(frame.x, frame.y, frame.width, frame.height),
      Math.round((x - left + 0.5) * size - frame.width / 2),
      (y - top + 1) * size - frame.height,
    );
  }
  return detailed;
}
