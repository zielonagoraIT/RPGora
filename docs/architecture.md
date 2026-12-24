# Architecture

RPGóra is a static website. There is no server code, database or account system, so there is little to break and nothing that collects children's data.

## Layers

```mermaid
flowchart TD
  main[src/main.ts<br>starts everything] --> game[src/game<br>Phaser scenes]
  main --> ui[src/ui<br>HTML panels]
  game --> core[src/core<br>game rules]
  game --> content[src/content<br>Polish texts]
  ui --> core
  ui --> content
  content --> core
```

| Layer         | Responsibility                                     | Must not use                      |
| ------------- | -------------------------------------------------- | --------------------------------- |
| `src/core`    | Rules and calculations as plain functions and data | Phaser, the browser, other layers |
| `src/content` | Texts, and later quests and dialogues              | Phaser, `game`, `ui`              |
| `src/ui`      | Text panels and menus in HTML                      | Phaser, `game`                    |
| `src/game`    | Drawing the city, input, sound                     | `ui`                              |

`eslint.config.js` enforces the last column, so a forbidden import fails the build.

The split keeps combat, puzzles and saving testable in milliseconds without opening a browser. It also means a new quest is new content, not new engine code.

## Screen

The canvas fills the window. `src/core/viewport.ts` picks a whole-number zoom, so pixel art stays sharp and always shows at least 11 tiles on the shorter side and 28 on the longer one. Text panels are HTML above the canvas ([ADR 0002](adr/0002-html-for-text.md)).

## City

The city is a file of tiles built ahead of time from OpenStreetMap by `tools/city`, not computed in the browser. [The city map](city-map.md) describes it. `src/core` reads the file and decides where one can walk, and `src/game/city-scene.ts` draws the result.

`createGame` returns `startWalk`, which takes an optional start position and a callback for every tile the player enters. The game layer therefore never knows about saving.

## Tests

| Level   | Tool       | Covers                                                       |
| ------- | ---------- | ------------------------------------------------------------ |
| Unit    | Vitest     | `src/core` with a coverage threshold, and the city builder   |
| Browser | Playwright | The production build at desktop and phone sizes, in Chromium |

Safari and Firefox are not covered automatically yet.
