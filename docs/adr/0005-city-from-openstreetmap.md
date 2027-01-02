# 0005: The city is built ahead of time from OpenStreetMap, on fixed coordinates

Status: accepted, 2026-12-24. How houses are drawn has changed, see [0013](0013-houses-from-outlines.md).

## Context

The game takes place in the real old town at one tile per metre: 216,000 tiles with about 400 buildings. Drawing that by hand would take weeks and would have to be repeated for each new district. Players save their position, so the meaning of a position must survive changes to the map.

## Decision

- A script in `tools/city` turns OpenStreetMap data into tiles. The data, the script and the result are all in the repository, and a test fails when the result does not match the other two.
- Positions are whole metres east and south of a fixed point at the town hall. They can be negative. The map file says which part of this grid it covers.
- Ordinary houses get their colours from a stable random choice. Landmarks get theirs from photographs, in one table.
- Buildings stay exactly on their real outline. The visible wall takes the southern part of that outline instead of covering the street behind.

## Consequences

- A new district means a larger region and one command. Old saved positions stay valid.
- The anchor in `tools/city/osm.ts` must never move.
- Only walls facing south are visible, as in most tile games. Buildings known by another side need a sprite of their own.
- OpenStreetMap does not know the colours of houses, so ordinary ones do not match reality yet.
- The map data is under the ODbL, separate from the licence of the code, and the credit stays on the screen.
