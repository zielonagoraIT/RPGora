# 0007: Each district has its own map, joined by a bus

Status: accepted, 2026-12-24

## Context

[ADR 0005](0005-city-from-openstreetmap.md) expected new districts to enlarge the one map. The second district, Wine Hill, lies 130 metres beyond its edge. One rectangle around both would have 488,000 tiles instead of 289,000, most of the new ones with nothing to do there, and every further district would make it worse. The engine keeps three objects in memory for each tile, and the game has to work on phones.

## Decision

- A district is a rectangle with its own map file. Only the map of the district where the hero is gets loaded.
- All districts keep the grid from ADR 0005, counted from the town hall, and never overlap. A position alone therefore says which district it is in, and saves do not change.
- A bus joins the districts. There is no way to walk from one to another.

## Consequences

- The first screen loads as fast as before, however many districts there are.
- A ride to another district loads its map, which takes a moment on a slow connection.
- Everything that shows the way has to know about districts, so it goes through `src/content/ways.ts`.
- Two districts that touch each other would need a way to walk across. That is a new decision.
