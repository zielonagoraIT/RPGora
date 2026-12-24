# The city map

```mermaid
flowchart LR
  osm[OpenStreetMap] -- city:fetch --> data[data/osm/old-town.json]
  data -- plan.ts --> plan[What stands on each metre]
  plan -- dress.ts --> map[public/city/map.json]
  kenney[art/kenney] --> art[tileset.ts, sprites.ts] --> png[public/city/*.png]
  art --> map
```

`npm run city:build` does everything after the download in under two seconds. Commit its output: the deployed game needs only `public/city`.

| File           | Decides                                                             |
| -------------- | ------------------------------------------------------------------- |
| `osm.ts`       | The fixed anchor, the covered region, degrees to metres             |
| `plan.ts`      | Which street, building, tree or bench is on each square metre       |
| `landmarks.ts` | The look of buildings people know, and the towers above their roofs |
| `dress.ts`     | Which tile shows it: roof, wall, window, door, shop, kerb           |
| `tileset.ts`   | How each tile is drawn                                              |
| `postcards.ts` | The pictures on the postcards, made from the same sprites           |
| `sprites.ts`   | How things taller than one tile are drawn                           |

## Common changes

- **A street or building is wrong.** Correct it in [OpenStreetMap](https://www.openstreetmap.org), then run `city:fetch` and `city:build`.
- **A building should look like the real one.** Add its OpenStreetMap id to `LANDMARK_LOOKS`.
- **A new district.** Enlarge `REGION` in `osm.ts`, then fetch and build. Never move `ANCHOR`.
- **A new postcard.** Add it to `src/content/postcards.ts` and draw it under the same id in `postcards.ts`, with its fact in [facts](facts.md).

## Landmarks and their photographs

The drawings follow these photographs from Wikimedia Commons. The photographs themselves are not in the repository.

| Landmark                          | Photograph                                                                                                                                                 | Not certain                                              |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Town hall                         | [1](https://commons.wikimedia.org/wiki/File:Ratusz_w_Zielonej_G%C3%B3rze.jpg), [2](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra_-_Ratusz.jpg) | Exact place of the tower on the north-eastern side       |
| Baths Tower ("Hunger Tower")      | [1](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra_wie%C5%BCa_G%C5%82odowa.jpg)                                                                 | Nothing known                                            |
| Church of Our Lady of Częstochowa | [1](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra,_Ko%C5%9Bci%C3%B3%C5%82_Matki_Boskiej_Cz%C4%99stochowskiej.jpg)                              | Tower on the southern arm, inferred from two photographs |
| Cathedral of St Hedwig            | [1](<https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra,_konkatedra_%C5%9Bw._Jadwigi_(6).jpg>)                                                      | Exact place of the tower                                 |
| Lubuski Theatre                   | [1](https://commons.wikimedia.org/wiki/File:Al._Niepodleg%C5%82o%C5%9Bci,_budynek_nr_3.jpg)                                                                | The entrance faces the street; here it faces the viewer  |
| Philharmonic                      | [1](https://commons.wikimedia.org/wiki/File:Zielona_G%C3%B3ra_-_Filharmonia_Zielonog%C3%B3rska_1.jpg)                                                      | Exact places of the gables                               |
| Bacchus monument                  | None                                                                                                                                                       | Our own design; only the place is real                   |

The name and age of the brick tower are discussed in [Historical facts](facts.md).
