# RPGóra

[![CI](https://github.com/zielonagoraIT/RPGora/actions/workflows/ci.yml/badge.svg)](https://github.com/zielonagoraIT/RPGora/actions/workflows/ci.yml)

RPGóra is a tile-based browser RPG for children aged 8 to 14, set on the real map of Zielona Góra in Poland. Players will walk the old town at a scale of one tile per metre, solve puzzles and uncover the city's history. The game is in Polish, runs without accounts or installation, and keeps progress in the player's own browser.

## Status

The foundations are in place: the game opens to a title screen on computers and phones. There is no gameplay yet. Next comes a walkable market square and promenade.

## Run it

You need [Node.js](https://nodejs.org) 22.13 or newer.

```sh
npm ci
npm run dev
```

| Command            | What it does                                                  |
| ------------------ | ------------------------------------------------------------- |
| `npm run check`    | Formatting, lint, types and unit tests; runs before each push |
| `npm run test:e2e` | Builds the game and tests it in a real browser                |
| `npm run build`    | Writes the static site to `dist/`                             |

The first browser test run needs Chromium: `npx playwright install --with-deps chromium`.

## How it is built

The game is written by [Claude Code](https://claude.com/claude-code), an AI coding tool, directed by a person who does not write code. That person decides what the game is, sets the rules and tests the result. The repository is public so that anyone can judge the outcome: read the code, the tests and the reasons behind each choice.

- [Architecture](docs/architecture.md): the layers and how the rules between them are enforced
- [Decisions](docs/adr): what was chosen, why, and what it costs
- [Contributing](CONTRIBUTING.md): how a change gets in
- [Changelog](CHANGELOG.md)

## Licence

The code is under the [MIT licence](LICENSE). Map data and artwork will carry their own licences, listed in [ASSETS.md](ASSETS.md).
