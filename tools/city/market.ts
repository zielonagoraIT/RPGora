import { DETAIL } from '../../src/core/brush.ts';
import { decodeCity, type CityFile } from '../../src/core/city-map.ts';
import { marketView } from '../../src/core/market.ts';
import { Pixels } from './pixels.ts';
import type { SpriteSheet } from './sprites.ts';
import { TILE, tileOf } from './tileset.ts';

/** The market square for the home page, which does not load a whole district. */
export function drawMarket(
  file: CityFile,
  tiles: Pixels,
  houses: Pixels,
  { image, frames }: SpriteSheet,
): Pixels {
  const { left, top, width, height } = marketView;
  const { layers, props, left: cityLeft, top: cityTop } = decodeCity(file);
  const picture = new Pixels(width * TILE, height * TILE);

  for (const [rows, source] of [
    [layers.ground, tiles],
    [layers.buildings, tiles],
    [layers.houses, houses],
    [layers.edges, tiles],
  ] as const) {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const tile = rows[y + top - cityTop]?.[x + left - cityLeft] ?? -1;
        if (tile < 0) continue;
        picture.draw(tileOf(source, tile), x * TILE, y * TILE);
      }
    }
  }

  // Sprites have twice as many pixels as the tiles.
  const detailed = picture.doubled();
  // Tall things reach far above the tile they stand on, so a few rows below the view count too.
  const nearby = props.filter(
    ({ x, y }) => x >= left - 3 && x < left + width + 3 && y >= top && y < top + height + 8,
  );
  for (const { kind, x, y } of nearby) {
    const frame = frames[kind];
    if (!frame) throw new Error(`There is no sprite called ${kind}`);
    detailed.draw(
      image.crop(frame.x, frame.y, frame.width, frame.height),
      Math.round((x - left + 0.5) * TILE * DETAIL - frame.width / 2),
      (y - top + 1) * TILE * DETAIL - frame.height,
    );
  }
  return detailed;
}
