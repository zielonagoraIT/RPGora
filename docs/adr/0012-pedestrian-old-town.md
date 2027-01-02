# 0012: The old town is its pedestrian zone

Status: accepted, 2027-01-02

## Context

The map of the old town was a rectangle of 400 by 540 metres. Children walked too far between missions, and some ways led across streets with cars, which is a bad example.

## Decision

- An outline in `tools/city/walking-area.ts` says which part is open. It follows streets and walls, so that no landmark is cut.
- Roads are closed, also inside the outline. A railing stands wherever open ground meets closed ground.
- Everything keeps its real size and place: one tile is still one metre.
- Invented people may move closer to the market square. Landmarks may not.
- Asphalt without traffic inside the outline, such as lanes to yards, is drawn as paving. This differs from the real city, but asphalt would look like a street to cross.

## Consequences

- The hero reaches every mission, landmark and stop without crossing a road. A test checks it.
- Ids stay the same, so saves keep all progress. Positions on closed ground fall back to the market square, as `chooseStart` always did.
- Three bus stops lie behind closed streets and are gone from the game.
- The theatre, the philharmonic and the cathedral stay, because postcards and adventures of teachers use them.

## Wine Hill

The same rules apply there since 2027-01-02. The outline holds the park, the vineyards and the pavement with the bus stop. Wrocławska and Zarugiewicza streets, Sky Park and the houses by Ceglana street are closed.

The maze is the one place with a changed size. Its hedges in OpenStreetMap stand 2 metres apart and run diagonally, so on tiles of one metre some ways would close. `tools/city/maze.ts` keeps the order of all hedges and makes the whole 1.5 metres wider on each side at most.
