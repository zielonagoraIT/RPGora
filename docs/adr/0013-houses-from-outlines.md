# 0013: Houses are painted from their real outlines

Status: accepted, 2027-01-02. [0014](0014-detailed-people.md) has changed the size of the drawings and how they are saved. Replaces the part of [0005](0005-city-from-openstreetmap.md) about how buildings look.

## Context

Most houses of the old town stand at an angle to the grid of tiles. Put together from shared tiles, their walls and roofs broke into steps, which the owner of the project and players saw as ugly and blurred. Turning the houses to the grid would have moved streets and left the real city.

## Decision

- `tools/city/houses.ts` paints each building pixel by pixel from its outline in OpenStreetMap: straight walls, windows that lean with the wall, and a roof with slopes that go down to its sides. Colours and textures are those of the shared tiles.
- The painting is cut into tiles, and equal ones are kept once. Each district has a picture of its own, so a visitor of one does not download the other.
- Collisions stay on the grid. A tile is closed when its middle is inside a house, as before, or when houses take more than half of it.
- The town hall keeps its own drawing in `town-hall.ts`. Streets and lawns keep their steps.

## Consequences

- The game still draws plain layers of tiles, so the speed on phones does not depend on the number of houses.
- The old town downloads about 1 MB more, once. The picture is saved with a palette, which makes it five times smaller, so all houses together may have at most 255 colours.
- The picture is 4096 pixels wide, the most that old phones can show. A district with far more houses would need two pictures.
- A wall can reach up to half a metre over ground where the hero walks. The hero is drawn in front of it.
- `npm run city:build` takes about 15 seconds instead of two.
