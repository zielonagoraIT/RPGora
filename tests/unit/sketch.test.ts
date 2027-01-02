import { describe, expect, it } from 'vitest';
import { Brush, DETAIL } from '../../src/core/brush';
import { masksOf, type OpponentKind } from '../../src/core/combat';
import { paintDrawing } from '../../src/core/drawing';
import { chameleon, fighterArt, paperPlane } from '../../src/core/fighter-art';
import { cardArt, chestArt, figureArt, postcardArt } from '../../src/core/find-art';
import { foodArt } from '../../src/core/food-art';
import { amuletIcons, hatIcons, trinketIcons } from '../../src/core/gear-art';
import { skateboardPicture } from '../../src/core/skateboard-art';
import { standingArt } from '../../src/core/room-things-art';
import { paintSketch, sketch, type Sketch } from '../../src/core/sketch';
import { skillIcons } from '../../src/core/skill-art';
import { moodArt, runawayArt, thingArt } from '../../src/core/street-art';
import { shotArt, toyIcons } from '../../src/core/toy-art';

const groups: Record<string, Readonly<Record<string, Sketch>>> = {
  ...{ cardArt, chestArt, figureArt, foodArt, amuletIcons, hatIcons, trinketIcons, skillIcons },
  ...{ moodArt, thingArt, shotArt, toyIcons },
  standingArt: standingArt,
  others: { chameleon, paperPlane, postcardArt, skateboardPicture },
};
const moving: [string, readonly [Sketch, Sketch]][] = [
  ...Object.entries(fighterArt).flatMap(([kind, looks]) =>
    looks.map((frames, look): [string, readonly [Sketch, Sketch]] => [
      `${kind} ${String(look)}`,
      frames,
    ]),
  ),
  ...Object.entries(runawayArt),
];
const everything: [string, Sketch][] = [
  ...Object.entries(groups).flatMap(([group, sketches]) =>
    Object.entries(sketches).map(([id, one]): [string, Sketch] => [`${group} ${id}`, one]),
  ),
  ...moving.flatMap(([name, frames]) =>
    frames.map((one, frame): [string, Sketch] => [`${name} ${String(frame)}`, one]),
  ),
];

const isPainted = ({ pixels, width }: Brush, x: number, y: number): boolean =>
  (pixels[(y * width + x) * 4 + 3] ?? 0) > 0;

describe('a sketch', () => {
  it('has a dark line around it, unless it is see-through', () => {
    const square = (outlined: boolean) =>
      paintSketch(sketch(3, 3, (brush) => brush.rect(1, 1, 1, 1, [255, 0, 0]), { outlined }));
    expect(isPainted(square(true), 2, 1)).toBe(true);
    expect(isPainted(square(false), 2, 1)).toBe(false);
  });

  it.each(everything)('%s is drawn, and its line fits on the board', (_, one) => {
    const brush = new Brush(one.width, one.height);
    one.draw(brush);
    const { width, height } = brush;
    const painted = Array.from({ length: width * height }, (_, at) => at).filter((at) =>
      isPainted(brush, at % width, Math.floor(at / width)),
    );
    expect(painted.length).toBeGreaterThan(width);
    if (!one.outlined) return;
    const cut = painted
      .map((at) => [at % width, Math.floor(at / width)] as const)
      .filter(([x, y]) => x === 0 || y === 0 || x === width - 1 || y === height - 1);
    expect(cut.map(([x, y]) => `${String(x / DETAIL)},${String(y / DETAIL)}`)).toEqual([]);
  });

  it.each(Object.entries(groups))('of %s differs from the others', (_, sketches) => {
    const pictures = Object.values(sketches).map((one) => paintSketch(one).pixels.join());
    expect(new Set(pictures).size).toBe(pictures.length);
  });

  it.each(moving)('%s moves', (_, [first, second]) => {
    expect(paintSketch(first).pixels).not.toEqual(paintSketch(second).pixels);
  });
});

it('shows every mask of every boss', () => {
  for (const kind of Object.keys(fighterArt) as OpponentKind[]) {
    expect(fighterArt[kind], kind).toHaveLength(Math.max(1, masksOf(kind)));
  }
});

it('paints a drawing made of text pixel by pixel', () => {
  expect([...paintDrawing(['.w'], { w: '#0102ff' })]).toEqual([0, 0, 0, 0, 1, 2, 255, 255]);
});
