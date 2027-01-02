import { fountainAndBusSprites } from './fountain-and-bus.ts';
import { landmarkSprites } from './landmark-sprites.ts';
import { Pixels } from './pixels.ts';
import {
  bench,
  bin,
  cellarHatch,
  chessTable,
  figure,
  lamp,
  parasol,
  planter,
  plaque,
  pretzelStall,
  seesaw,
  slide,
  tree,
} from './street-things.ts';

/** Where a sprite lies in the sheet. Its bottom centre stands on the bottom of its tile. */
export interface Frame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SpriteSheet {
  readonly image: Pixels;
  readonly frames: Readonly<Record<string, Frame>>;
}

/** Every picture has 32 pixels for each metre. */
export function drawSprites(): SpriteSheet {
  const sprites: Record<string, Pixels> = {
    'tree-1': tree('#6fae56', 1, 1.6),
    'tree-2': tree('#86b951', 2, 1.45),
    'tree-3': tree('#5a9c5c', 3, 1.75),
    'young-tree-1': tree('#6fae56', 1),
    'young-tree-2': tree('#86b951', 2),
    'young-tree-3': tree('#5a9c5c', 3),
    lamp: lamp(),
    planter: planter(),
    'parasol-1': parasol('#d85a55'),
    'parasol-2': parasol('#4f9a70'),
    figure: figure(),
    plaque: plaque(),
    'chess-table': chessTable(),
    'cellar-hatch': cellarHatch(),
    'pretzel-stall': pretzelStall(),
    bench: bench(),
    bin: bin(),
    seesaw: seesaw(),
    slide: slide(),
    ...landmarkSprites(),
    ...fountainAndBusSprites(),
  };
  const names = Object.keys(sprites);
  const width = 1024;
  const frames: Record<string, Frame> = {};
  let [x, y, rowHeight] = [0, 0, 0];
  for (const name of names) {
    const sprite = sprites[name];
    if (!sprite) continue;
    if (x + sprite.width > width) {
      x = 0;
      y += rowHeight + 1;
      rowHeight = 0;
    }
    frames[name] = { x, y, width: sprite.width, height: sprite.height };
    x += sprite.width + 1;
    rowHeight = Math.max(rowHeight, sprite.height);
  }
  const image = new Pixels(width, y + rowHeight);
  for (const name of names) {
    const [sprite, frame] = [sprites[name], frames[name]];
    if (sprite && frame) image.draw(sprite, frame.x, frame.y);
  }
  return { image, frames };
}
