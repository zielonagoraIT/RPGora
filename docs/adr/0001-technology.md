# 0001: Phaser, TypeScript and Vite, shipped as static files

Status: accepted, 2026-12-24

## Context

The game must run in a browser on computers and phones without installation. It is single-player, has a budget of zero, and is hosted on a small shared server. It is maintained by one person working with an AI tool.

## Decision

- **Phaser 4** draws the game. It covers tile maps, sprites, sound and touch, and is under the MIT licence.
- **TypeScript** in strict mode catches a class of mistakes before the game runs.
- **Vite** builds static files. **Vitest** and **Playwright** test them.
- Progress will be stored in the player's browser. There is no backend.

## Consequences

- Hosting means copying files, and a rollback means copying the previous ones.
- Players cannot move progress between devices by themselves; an export to a file is planned.
- Phaser makes up most of the download, which is a fair price for not writing an engine.
- TypeScript stays on version 6 until `typescript-eslint` supports version 7.
