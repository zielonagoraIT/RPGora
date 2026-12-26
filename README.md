# RPGóra

[![CI](https://github.com/zielonagoraIT/RPGora/actions/workflows/ci.yml/badge.svg)](https://github.com/zielonagoraIT/RPGora/actions/workflows/ci.yml)

RPGóra is a tile-based browser RPG for children aged 8 to 14, set on the real map of Zielona Góra in Poland. Players will walk the old town at a scale of one tile per metre, solve puzzles and uncover the city's history. The game is in Polish, runs without accounts or installation, and keeps progress in the player's own browser.

## Status

You can walk through 400 by 540 metres of the old town, from the market square along the promenade to the museum, with a keyboard, a mouse or a joystick on a touch screen. You create your own hero, and the game remembers you and your place in the city. Cheeky pigeons and pushy messages get in the way, and soap bubbles, a boomerang and foam darts make them give up. The first quest, about a clock that lost an hour, leads from the market square to an old tower and can be played to the end. Two residents at the market square teach chess with short tasks and play whole games on two levels.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```sh
npm ci
npm run dev
```

| Command              | What it does                                                  |
| -------------------- | ------------------------------------------------------------- |
| `npm run check`      | Formatting, lint, types and unit tests; runs before each push |
| `npm run test:e2e`   | Builds the game and tests it in a real browser                |
| `npm run build`      | Writes the static site to `dist/`                             |
| `npm run city:build` | Rebuilds the map and artwork from `data/osm` and `art`        |
| `npm run city:fetch` | Downloads fresh map data from OpenStreetMap                   |

The first browser test run needs Chromium: `npx playwright install --with-deps chromium`.

## How it is built

The game is written by [Claude Code](https://claude.com/claude-code), an AI coding tool, directed by a person who does not write code. That person decides what the game is, sets the rules and tests the result. The repository is public so that anyone can judge the outcome: read the code, the tests and the reasons behind each choice.

- [Architecture](docs/architecture.md): the layers and how the rules between them are enforced
- [The city map](docs/city-map.md): how OpenStreetMap becomes tiles, and how to add a district
- [The website](docs/website.md): the home page, the page for parents, and how they stay true
- [Historical facts](docs/facts.md): what the game says about the real city, and the sources
- [Decisions](docs/adr): what was chosen, why, and what it costs
- [Contributing](CONTRIBUTING.md): how a change gets in
- [Changelog](CHANGELOG.md)

## Licence

© 2026 [ruxgame.com](https://www.ruxgame.com). [All rights reserved](LICENSE).

You may play the game for free at [rpgora.cowzg.pl](https://rpgora.cowzg.pl) and read the source here. To copy, change or publish any part of the code, drawings, story or texts, ask for consent first by opening an issue.

- **Map data and Kenney's artwork** keep their own licences. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) is under the ODbL. Every asset is listed in [ASSETS.md](ASSETS.md).
- **Earlier versions** keep the licences they were published under: MIT until 24 December 2026, then noncommercial licences until 25 December 2026. [The decision record](docs/adr/0008-all-rights-reserved.md) gives the reasons.
