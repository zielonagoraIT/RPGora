# 0014: People with 32 pixels for each metre

Status: accepted, 2027-01-02

## Context

Everything in the game had 16 pixels for each metre, and a person had to fit in one tile. A face was a few dots, and residents looked alike. The game should stay pixel art, but show more.

## Decision

- People have 32 pixels for each metre. Other drawings follow step by step: trees, benches, lamps and other small things on the streets are done as well, in `tools/city/street-things.ts`. The slabs of the promenade stay as they are.
- A tile is still one metre and 16 units of the scene. Detailed pictures are shown at half their size, so positions, collisions and the map do not change.
- People are drawn by code from shapes, not as text with one letter per pixel. At this size a text drawing of every hair style, hat, direction and step would be too much to draw and to keep consistent.
- A person is about 1.7 metres tall and three heads high, so that a face can be read on a phone.

## Consequences

- Until the other drawings follow, people are finer than what surrounds them.
- At zoom 2, the one on phones, a pixel of a person is one CSS pixel. At zoom 3 it is one and a half, so on screens with a low density some pixels are wider than others.
- Ids of looks and hats stay the same, so saves keep them.
- All frames of the hero are drawn again when a hat or the skateboard changes, which took about 6 ms on the computer where it was measured.
