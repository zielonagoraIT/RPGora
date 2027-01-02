# Contributing

1. Branch from `main` and keep the change small enough to review in one sitting.
2. Write the test with the change. Rules go in `src/core` with unit tests; what the player sees gets a browser test.
3. Run `npm run check` and `npm run test:e2e`. The first also runs by itself before every push.
4. Update `CHANGELOG.md` when players or developers would notice the change. Only something big and new to play also gets a line in `news` in `src/content/site.ts`, where it replaces the oldest one.
5. Open a pull request that says what changed and why. It merges when CI is green.
6. A merge to `main` publishes the game by itself. Wait for the deploy job and look at [the live game](https://rpgora.cowzg.pl). To take a release back, merge a revert.

The server has refused browsers that call themselves `HeadlessChrome`, so look at the live game with Playwright's `devices['Desktop Chrome']`. It also drops some connections from cloud machines: try again before you look for a mistake. If only the deploy job fails for that reason, run that job again.

## Conventions

- All rights to the game are [reserved](LICENSE). By opening a pull request you allow the copyright holder, ruxgame.com, to use, change and publish your contribution as part of the game under any terms.
- Code, comments and documentation are in English. Text the player reads is in Polish and lives in `src/content`.
- Comments explain why, not what.
- A choice that is expensive to reverse gets a record in `docs/adr`.
- The hero's look says nothing about gender, so Polish texts about the hero avoid gendered forms: „Udało się!”, not „Zrobiłeś to!”.
- A historical fact enters the game only with its source. A fact with one source is marked as unconfirmed until a second one supports it.
- The audience includes eight-year-olds: no blood, no death, no graphic descriptions, no tracking and no personal data sent anywhere.
