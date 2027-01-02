# The city map

```mermaid
flowchart LR
  osm[OpenStreetMap] -- city:fetch --> data[data/osm/*.json]
  data -- plan.ts --> plan[What stands on each metre]
  plan -- houses.ts --> houses[public/city/houses/*/*.png] --> map
  plan -- dress.ts --> map[public/city/old-town.json, wine-hill.json]
  kenney[art/kenney] --> art[tileset.ts, sprites.ts] --> png[public/city/*.png]
  art --> map
```

`npm run city:build` does everything after the download in about 40 seconds. Commit its output: the deployed game needs only `public/city`.

| File                  | Decides                                                             |
| --------------------- | ------------------------------------------------------------------- |
| `osm.ts`              | The fixed anchor, degrees to metres                                 |
| `plan.ts`             | Which street, building, tree or bench is on each square metre       |
| `landmarks.ts`        | The look of buildings people know, and the towers above their roofs |
| `town-hall.ts`        | The town hall, painted as one picture that is cut into tiles        |
| `outline.ts`          | The sides of a building and the way it is turned                    |
| `houses.ts`           | Every other building, painted from its real outline                 |
| `house-textures.ts`   | What walls, windows, doors and roofs look like                      |
| `maze.ts`             | The hedge maze by the palm house, drawn as a plan in text           |
| `walking-area.ts`     | Which part of a district is open to the hero                        |
| `dress.ts`            | Which tile lies on each square metre: ground, kerb, house           |
| `tileset.ts`          | How each tile is drawn                                              |
| `postcards.ts`        | The pictures on the postcards, made from the same sprites           |
| `overview.ts`         | The small picture of each district for the map and the minimap      |
| `sprites.ts`          | How things taller than one tile are drawn                           |
| `street-things.ts`    | Trees, benches, lamps and other small things, 32 pixels to a metre  |
| `landmark-sprites.ts` | Towers, the theatre, the philharmonic and the palm house            |
| `fountain-and-bus.ts` | The fountain and its valves, the bus and its stop, Bacchus          |
| `market.ts`           | The picture of the market square on the home page                   |

## Common changes

- **A street or building is wrong.** Correct it in [OpenStreetMap](https://www.openstreetmap.org), then run `city:fetch` and `city:build`.
- **More or less of a district should be open.** Move the outline in `walking-area.ts`, see [ADR 0012](adr/0012-pedestrian-old-town.md). Keep the region in `src/content/districts.ts` a few metres larger.
- **A building should look like the real one.** Add its OpenStreetMap id to `LANDMARK_LOOKS`.
- **Houses should look different.** Walls and roofs of all ordinary buildings are painted in `houses.ts`, see [ADR 0013](adr/0013-houses-from-outlines.md). Their textures come from `house-textures.ts`, with 32 pixels for each metre.
- **A building needs a drawing of its own.** Paint it like `town-hall.ts` and pass it to `drawHouses` in `build.ts`. It is cut into tiles like all houses, so people always walk in front of it. Draw the walls where the outline ends, or the hero will stop at nothing.
- **Something to find is hidden.** Trees are about six metres tall. When a test names a tree that hides a thing or a person, add it to `YOUNG_TREES` in `build.ts`, and it stays small.
- **A new district.** Add its region and start to `src/content/districts.ts`, run `npm run city:fetch -- its-id`, and add its map to `buildCity`. Give it all its real stops within reach in `src/content/bus.ts`; a test compares them with OpenStreetMap. Regions must not overlap. Never move `ANCHOR`. The reasons are in [ADR 0007](adr/0007-districts.md).
- **A new postcard.** Add it to `src/content/postcards.ts` and draw it under the same id in `postcards.ts`, with its fact in [facts](facts.md).

## Landmarks and their photographs

The drawings follow these photographs from Wikimedia Commons. The photographs themselves are not in the repository.

| Landmark                          | Photograph                                                                                                                                                                               | Not certain                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Town hall                         | [1](https://commons.wikimedia.org/wiki/File:Ratusz_w_Zielonej_G%C3%B3rze.jpg), [2](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra_-_Ratusz.jpg)                               | Which side has the three round windows; here it is the southern one, towards the viewer   |
| Baths Tower ("Hunger Tower")      | [1](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra_wie%C5%BCa_G%C5%82odowa.jpg)                                                                                               | Nothing known                                                                             |
| Church of Our Lady of Częstochowa | [1](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra,_Ko%C5%9Bci%C3%B3%C5%82_Matki_Boskiej_Cz%C4%99stochowskiej.jpg)                                                            | Tower on the southern arm, inferred from two photographs                                  |
| Cathedral of St Hedwig            | [1](<https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra,_konkatedra_%C5%9Bw._Jadwigi_(6).jpg>)                                                                                    | Porches and chapels are simplified                                                        |
| Lubuski Theatre                   | [1](https://commons.wikimedia.org/wiki/File:Al._Niepodleg%C5%82o%C5%9Bci,_budynek_nr_3.jpg)                                                                                              | The entrance faces the street; here it faces the viewer                                   |
| Philharmonic                      | [1](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra_-_Filharmonia_Zielonog%C3%B3rska_1.jpg)                                                                                    | Exact places of the gables                                                                |
| Palm house                        | [1](<https://commons.wikimedia.org/wiki/File:2023-08_Zielona_G%C3%B3ra_Palmiarnia_(3).jpg>), [2](<https://commons.wikimedia.org/wiki/File:2023-08_Zielona_G%C3%B3ra_Palmiarnia_(1).jpg>) | The cottage faces south-west; here it faces the viewer. The tall glass part is simplified |
| Bacchus monument                  | None                                                                                                                                                                                     | Our own design; only the place is real                                                    |

The towers of the two buildings below stand where measured plans show them:

- Town hall: Kowalski, Lasota and Legendziewicz, [Architectus 1(29), 2011](https://dbc.wroc.pl/Content/112202/download/), figure 5.
- Cathedral: Legendziewicz, [Architectus 4(60), 2019](https://yadda.icm.edu.pl/baztech/element/bwmeta1.element.baztech-941c966e-d637-43db-b734-6ee2161150c2/c/1_Legendziewicz_Sredniowieczna_Architectus_2019_4.pdf), figure 8.

The town hall stands four degrees off the grid. Its two southern fronts are squared to the grid in `town-hall.ts`, which moves them by about a metre, because walls drawn along the real line broke into steps. The tower is drawn much lower than its 54 metres, or it would cover the whole building. Its clock shows three, the answer to a puzzle of the first quest.

The plans were matched to the OpenStreetMap outlines by eye, so expect an error of two or three metres.

Tenements in the centre have at most three storeys, whatever OpenStreetMap says, because the project's owner checked them. The area is `THREE_STOREY_CENTRE` in `landmarks.ts`.

**Never take anything from Google Maps or Street View.** [Their terms](https://cloud.google.com/maps-platform/terms) (3.2.3) forbid creating content from them, including tracing building outlines.

The name and age of the brick tower are discussed in [Historical facts](facts.md).
