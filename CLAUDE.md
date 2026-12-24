# Working on RPGóra

Read `CONTRIBUTING.md` for the process and conventions, and `docs/architecture.md` for the layers. Both are binding.

- `npm run check` runs the fast checks. `npm run test:e2e` runs the browser tests; set `CHROMIUM_PATH` to use an installed Chromium.
- Never weaken a test, a lint rule or a coverage threshold to make a change pass.
- Import Phaser only in `src/game`.
- Add dependencies only when they replace a substantial amount of code. Pin exact versions.
