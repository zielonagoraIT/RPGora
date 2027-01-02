# 0014: People with 32 pixels for each metre

Status: accepted, 2027-01-02

## Context

Everything in the game had 16 pixels for each metre, and a person had to fit in one tile. A face was a few dots, and residents looked alike. The game should stay pixel art, but show more.

## Decision

- People have 32 pixels for each metre. Other drawings follow step by step: trees, benches, lamps and other small things on the streets are done as well, in `tools/city/street-things.ts`. The slabs of the promenade stay as they are.
- Houses follow too, with textures from `tools/city/house-textures.ts`. All houses of the old town in one picture would take about 200 MB of memory, so each district is cut into pieces of 32 × 32 tiles, and the game keeps only those near the hero.
- Opponents, toys, food, little figures, chests, sports cards, gear and the scenes on the street are drawn from shapes too. Each is a `Sketch` (`src/core/sketch.ts`) in a file of its group, such as `src/core/fighter-art.ts`, and a test checks that none is cut off at the edge of its board. Their sizes in the scene stay the same. Rooms are sketches as well: `src/core/room-art.ts` has walls and floors, in a few versions that fit together, and `src/core/room-things-art.ts` what stands in them. Chess pieces are still text drawings.
- Landmarks, the bus and the fountain are drawn the same way, in `tools/city/landmark-sprites.ts` and `tools/city/fountain-and-bus.ts`. Of the things in the city, only the tiles of the ground are still enlarged.
- Postcards are drawn with 32 pixels for each metre, and the picture of a district on the map has 2 pixels for each metre on each side instead of one.
- A tile is still one metre and 16 units of the scene. Detailed pictures are shown at half their size, so positions, collisions and the map do not change.
- People are drawn by code from shapes, not as text with one letter per pixel. At this size a text drawing of every hair style, hat, direction and step would be too much to draw and to keep consistent.
- A person is about 1.7 metres tall and three heads high, so that a face can be read on a phone.

## Consequences

- A walk through the whole old town downloads about 7 MB of houses, and the start of the game well under 1 MB of them. A hero who moves far at once may see blurred houses for a moment.
- Walls with more than 256 colours in one piece are saved without a palette, in a larger file.
- `npm run city:build` takes about 40 seconds.
- Until the other drawings follow, people are finer than what surrounds them.
- At zoom 2, the one on phones, a pixel of a person is one CSS pixel. At zoom 3 it is one and a half, so on screens with a low density some pixels are wider than others.
- Ids of looks and hats stay the same, so saves keep them.
- All frames of the hero are drawn again when a hat or the skateboard changes, which took about 6 ms on the computer where it was measured.
