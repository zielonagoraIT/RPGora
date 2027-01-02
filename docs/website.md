# The website

`index.html` is the home page, `rodzice.html` is for parents, `szkoly.html` for schools, and `graj.html` is the game. The reasons for this split are in [ADR 0009](adr/0009-home-page.md).

## One source of truth

The website is the one place that describes the game to players and parents, so it must never disagree with the game. Three things keep it that way:

- **Counted, not written.** Names of quests, residents, facts on postcards, tasks shown to teachers, statistics and all numbers come from `src/content` when the site is built.
- **Missing texts stop the build.** `questTeasers` in `src/content/site.ts` needs a line for every quest, so a new quest cannot be forgotten.
- **One file for the rest.** `src/content/site.ts` holds news, plans and the pages for parents and schools, and `src/content/site-texts.ts` the other texts of the home page.

| What                         | When it changes                                                          | Who decides        |
| ---------------------------- | ------------------------------------------------------------------------ | ------------------ |
| `news`                       | When there is something big and new to play; it replaces the oldest line | Whoever changes it |
| Texts about facts            | In the pull request that changes the fact                                | Whoever changes it |
| `plans`                      | When the owner changes a promise                                         | The owner          |
| `parentsPage`, `schoolsPage` | Together with the thing it describes                                     | The owner approves |

Never show plans as finished. Pages elsewhere, such as the one on ruxgame.com, should link here instead of describing the game again.

## How it is built

`src/site/pages.ts` turns the texts into HTML, and a small plugin in `vite.config.ts` puts it into the files during the build. The pages can therefore be read without scripts, also by search engines.

`src/site/home.ts` adds what needs a browser: portraits, the light in the cellar, and the button that goes on with a saved game. The pigeons follow `src/core/market.ts`, and `src/site/market-scene.ts` draws them over `public/city/market.png`, which `npm run city:build` draws from the map. `src/site/adults.ts` draws portraits and prepares the contact links on the pages for parents and schools. The home page does not load Phaser or the map of the city.

The address `graj.html#start` skips the title screen. It opens the saved game, or the hero creator when there is none.

The pictures of the game on the pages for parents and schools come from the game too: `npm run site:pictures` plays it, with the example from `schoolsPage.pair`, and saves them in `public/site`. Run it when that example or the look of the game around the town hall changes. `src/site/sections.ts` holds the parts that both pages share.

## The address to write to us

Links such as "Napisz do nas" show an e-mail address only after somebody uses them, here and in the game. Until then it is neither in the HTML nor in this repository as plain text, so simple programs that collect addresses for spam do not find it. `src/content/contact.ts` keeps it masked; never write it out anywhere else. This does not stop a program that runs scripts and presses links, or a person. Without scripts the links lead to the contact page of ruxgame.com.

## Visits

There are no counting scripts and no cookies. The game has its own address, so the ordinary log of the server is enough to count how often each page was opened.
