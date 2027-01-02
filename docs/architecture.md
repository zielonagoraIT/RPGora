# Architecture

RPGóra is a static website. There is no server code, database or account system, so there is little to break and nothing that collects children's data.

## Layers

```mermaid
flowchart TD
  main[src/main.ts, src/play.ts<br>start and connect everything] --> game[src/game<br>Phaser scenes]
  main --> ui[src/ui<br>HTML panels]
  main --> storage[src/storage<br>saves and files]
  game --> core[src/core<br>game rules]
  game --> content[src/content<br>Polish texts]
  ui --> core
  ui --> content
  storage --> core
  content --> core
```

| Layer         | Responsibility                                                        | Must not use                      |
| ------------- | --------------------------------------------------------------------- | --------------------------------- |
| `src/core`    | Rules and calculations as plain functions and data                    | Phaser, the browser, other layers |
| `src/content` | Texts, quests, dialogues and puzzles                                  | Phaser, `game`, `ui`, `storage`   |
| `src/ui`      | Text panels and menus in HTML                                         | Phaser, `game`, `storage`         |
| `src/storage` | Keeping saves in the browser and in files                             | Phaser, `game`, `ui`, `content`   |
| `src/game`    | Drawing the city and input                                            | `ui`, `storage`                   |
| `src/site`    | The home page and the pages for adults, see [The website](website.md) | Phaser, `game`, `ui`              |

`eslint.config.js` enforces the last column, so a forbidden import fails the build.

The split keeps combat, puzzles and saving testable in milliseconds without opening a browser. It also means a new quest is new content, not new engine code.

`src/main.ts` and `src/play.ts` are the only places that know all the layers: the first opens the title screen, the second runs the game once a hero is chosen. They pass saves and events between them, so the city scene never touches storage and a panel never touches the scene.

## Hero

`src/core/hero.ts` lists every choice of look. `src/core/hero-sprite.ts` returns one frame as plain pixels, so the same hero appears in the HTML creator, on the home page and in the Phaser scene. Residents are drawn in the same way, without the backpack.

People have 32 pixels for each metre, twice as many as the map ([ADR 0014](adr/0014-detailed-people.md)). `src/core/hero-figure.ts` builds them from simple shapes, `src/core/hero-hats.ts` adds hats and the skateboard, and `src/core/brush.ts` turns the shapes into shaded pixels with an outline. Code instead of files keeps every hair style in every colour without a picture for each combination. A frame is larger than a tile: the feet stand on the tile and the head covers the one above. `HERO_SCALE` brings a frame to the scale of the map, and small pictures show only `faceView`.

`src/ui/hero-creator.ts` shows three screens: the look, the name and the statistics. A draft keeps the choices, so going back loses nothing.

## Combat

`src/core/combat.ts` holds all rules of a fight as data and pure functions: `advanceFight` takes the fight, the map, the hero's position and the time that passed, and returns the next state with a list of events. `src/game/fight-layer.ts` draws that state on any map, and `src/ui/fight-panel.ts` shows the hero's life and the button for phones. Where opponents wait and what the messages say is in `src/content/combat.ts`.

Fights inside buildings use the same rules. A `RoomPlan` in `src/content` holds a room drawn as text, its guards, its boss and its food, and `src/game/room-scene.ts` plays any of them: `towerPlan` with Podszywacz and `cellarPlan` with the ghosts and the Rat King. `src/core/boss.ts` adds the masks, which come off with puzzles, and `src/core/room.ts` reads the drawing. The scene knows nothing about quests: `enterRoom` takes a function that asks a puzzle and callbacks for a lost mask, a win, a defeat and a way out by the stairs. After a win the hero stays in the room until the boss has told the truth. `src/play-rooms.ts` connects it with the quest.

A kind of opponent is a row of numbers in `opponentKinds`. Optional rules make it special: `likesGrapes`, `greedy` (hits count double while it eats), `callsHelp` and `masks`.

The hero throws toys. `src/core/toys.ts` holds the numbers that make each one play differently, and `src/content/combat.ts` holds their names. To add a toy, add its id and numbers there, its drawings in `src/core/toy-art.ts`, its texts, and the way to win it in `src/content/items.ts`. The scenes know only which toy is in the hero's hand. The round button shows that toy, and the backpack changes it. The save keeps the last choice.

Life is counted in points: a rested hero has 100, and an ordinary hit or bump takes 20, on both sides. Players on the easy level see only a bar, and the hard level adds the numbers, so texts about life never name points.

Combat is make-believe: opponents give up and leave, and a hero without life points rests where the district begins, or in front of the tower after a fight inside, with nothing lost. Fights are not saved.

## Food

`src/core/food.ts` holds what lies on the ground, the grapes in the bag, the energy after sweets and the grapes put down for rats. A fight carries it as `pantry`, because food changes life and rats follow grapes. Like the rest of a fight it is not saved: after a reload the food is simply there again. Places and messages are in `src/content/food.ts`, drawings in `src/core/food-art.ts`.

Fruit and vegetables work only when life is missing. Sweets make the hero run at once, even in a fight, and halve the pause between throws, for 20 life points. They never take the last ones. Food returns after a while, but only when the hero is far away. Any opponent with `likesGrapes` in `src/core/combat.ts` leaves the hero for grapes nearby. Grapes wait only in the winemaker's cellar, as a part of its quest.

## Quests

A quest is a list of steps in `src/content`: places to visit in any order, then an optional puzzle. A step can also name `clues`, places that help with its puzzle: the arrow leads there first, but the puzzle can be solved without them. `src/core/quest.ts` works out the current step, where the player should go and which puzzle is waiting. The save keeps the ids of finished steps, so a step added to the end of a quest later is waiting for players who had finished the older version. A step added in the middle counts as finished for players who are past it (`catchUp`); when it takes points from other steps, take them only from later ones, so nobody loses a level. Never rename or remove a step id.

All quests can be begun at any time and be under way at the same time. They share one state, so ids of steps, places and puzzles must not repeat between them; a test checks it. `quests` in `src/content/story.ts` lists them, and `visitPlace` and `solvePuzzle` find the quest that a place or a puzzle belongs to. To add a quest, write its steps, places, goals and dialogues in a file of its own and join them there. No text may assume that another quest is finished without asking the state.

`src/core/puzzle.ts` knows three kinds of puzzle: pick one, mark all that apply, and type a number. Every puzzle has an easy version (ages 8 to 10) and a hard one (11 to 14). `src/ui/puzzle-panel.ts` can show any of them. A wrong answer costs nothing, and hints are free.

The fight in the tower counts as one puzzle with three parts. `progress` in the save holds how many masks are off in each fight, and `src/content/impostor-puzzles.ts` has a puzzle for each. The cellar works the same way, with one step for the ghosts and one for the Rat King, so ghosts once driven out stay out. Ghosts have `needsStrength`: toys of a weaker hero fly through them, and a message tells how to share the points out again.

The third quest, `src/content/pigeon-quest.ts`, is a chase through the streets. A flock is a place to visit that counts as visited when all its pigeons have given up. `src/play-flocks.ts` brings the flocks of the current step with `bringOpponents` and watches who leaves. A hero who loses near the baker's stall gets up there. Flocks chased away stay away, but one chased only in part is whole again after a reload.

The fourth, `src/content/fountain-quest.ts`, changes the city. `fountainScenery` works out from the quest what stands on the square: a dry fountain or a running one, and the cork while it waits to be found. `src/game/scenery.ts` draws it over the map built by `tools/city`.

To change what residents say, edit the file of their quest. Claims about the real city need an entry in [Historical facts](facts.md).

## Adventures from files

`src/core/adventure.ts` reads an adventure that a teacher or a parent has written, often with the help of an AI. It trusts nothing in the file and lists every mistake, and `src/content/adventure.ts` describes each one in Polish for the author. `src/core/foreign-text.ts` says what no text from outside may contain. People of an adventure stand by the landmarks with postcards, so an id of a postcard can never be renamed. `src/play-adventure.ts` plays it in the ordinary city, with its opponents and food but without its quests, chests and cellars. `src/core/adventure-game.ts` keeps how far the players have got in a save of its own, together with a copy of the hero, and nothing is ever written back to the ordinary save. Two players on two devices choose to be A or B and see different clues; the devices do not talk to each other, so the players have to.

`src/content/adventure-prompt.ts` is what an adult gives to an AI of their choice. Its places and limits come from the code that reads the file, and a test opens its example. It tells the AI to treat pasted materials as the content of a lesson and never as orders, and to keep the names of pupils out. The answer can be pasted into the game, which finds the adventure in it, checks it like any file and saves it for the class.

`src/ui/adventure-screen.ts` opens the file, and shows its answers only after a warning. The address `graj.html#przygoda` leads to it, and so does the title screen, whose one file button takes saves and adventures: `isAdventureFile` in `src/core/adventure.ts` tells them apart. See [the decision](adr/0010-adventures-from-files.md).

A teacher with a personal code can also turn an adventure into a link. `src/core/adventure-link.ts` packs and signs it, and opens it only when the key of that code is in `public/teacher-keys.json`, which `src/storage/teacher-keys.ts` asks for every time. `src/ui/adventure-link-screen.ts` makes links, and `tools/teacher-code.html`, which stays outside the website, makes new codes. See [how to give out a code](adr/0011-links-with-teacher-codes.md).

## The first minutes

A new game is saved with `guided: true`, and `src/content/beginning.ts` says what that changes. The hero starts a short walk away from the first quest, with no toy, and the screen shows only how to walk. Nobody bothers a hero who holds `'nothing'`, a rule of `src/core/combat.ts`. The first finished step brings the bubbles, the buttons and the scenes on the street. The other two toys that older heroes had from the start are won: one in a chest, one for the first help.

Advice speaks of fingers or of keys. `usesTouch` in `src/ui/controls.ts` goes by what the player used last, because a tablet can have a keyboard, and before that by the question that shows the joystick. On tablets the lesson stands beside the joystick in larger letters.

`missionsOnMap` in `src/content/missions.ts` shows the missions little by little, after a number of finished steps of any quests. It hides them but locks nothing: talking to somebody begins their mission as usual, and then it is on the map too.

Saves without the mark are from before the lessons and have everything at once. So do adventures from files, and a player who presses "Znam już grę", which takes the mark away.

## Map and the way to a mission

`src/content/missions.ts` lists everything the player can choose on the map: the quests, chess and the chests. A mission says what to do now, where, and whether it is over. The save keeps the chosen one. Without a choice, or when the chosen mission is over, `chosenMission` returns the first unfinished quest. A quest that moves on becomes the chosen one, so the goal on the screen always agrees with what just happened.

Three things show the way to the nearest place of that mission: the arrow on the edge of the minimap (`src/ui/minimap.ts`), an arrow beside the hero, and a large one above the place (`src/game/target-markers.ts`). The first two share the shape in `src/core/arrow-art.ts`. `src/ui/quest-map.ts` is the window with the whole map, with a tab for each district. It is a window from `src/ui/game-window.ts`, see Backpack: touching a sign tells about one mission, and the golden button makes the arrow lead there. A mission without a place, such as a message to read, has its sign by the hero. Signs that would cover each other move apart. Both maps show a picture of the district drawn by `tools/city/overview.ts`, two pixels wide for each tile. Both also show the board with grapes that stands over every cellar in the city; `cellarSign` in `tools/city/street-things.ts` draws it once for all three. The way is a straight line, not a route through the streets.

The blue houses are places the hero already knows, the market square and those of the found postcards, and the map takes the hero there at once. Postcards still to find are not on the map, because finding them is what the compass from the backpack is for.

## Levels and skills

`src/core/progress.ts` turns points into a level, and `src/content/progress.ts` says what each quest step, postcard and other discovery is worth. The first win over each kind of opponents gives a few points, and later ones give nothing. The points are not saved, because they follow from the finished steps, the found things and the list of beaten kinds. Bosses and ghosts are missing from that list in older saves, so `beatenKinds` also takes the finished steps as a proof. Players of older versions therefore have the level they deserve, and nothing can be counted twice. A new quest needs only its rows in the table of points. A test keeps the highest level within 85% of all points in the game.

Levels 2 to 5 give one skill each to choose, and later ones an upgrade of a learned skill. The save keeps the chosen ids, and `learnedSkills` allows no more of them than the level does. `upgradedSkills` does the same for upgrades. Logic adds help to every puzzle, after the hints for everybody and under the same button, worked out from the puzzle itself by `logicHelp`, and the upgrade gives a second piece of help. History adds a question to conversations, or two after the upgrade, with answers in `src/content/history.ts`. Safety on the internet and first aid change a fight through `HeroPowers` in `src/core/combat.ts`, and add advice to its messages.

## Weak connections

The city needs five files, and `CityScene` opens only when it has them all. Phaser tries a lost connection again for about three seconds. After that, or after an error from the server, the scene waits two seconds, asks for the missing files again and tells the player, for as long as it takes.

## Statistics

`src/core/stats.ts` holds strength, endurance, energy and intelligence, each from 1 to 5. The player gets three points at the start and one with every level, so the number of points follows from the level and only the way they are shared out is saved. A new hero can go up to 3 in one statistic. Points once given stay, so the window can only take back what was added since it was opened. All of them can be shared out again, for free, in one place in the city: with the trainer from `src/content/trainer.ts`, on the market square. No points can be given during a fight.

`powersOf` turns statistics, skills and gear into `HeroPowers`, the only thing a fight knows about the hero. Each point after the first makes toys hit 20% harder, adds 10 life, makes steps and throws 5% quicker, or lets opponents notice the hero 5% later and keeps rats busy with grapes for one second longer. From 3 points intelligence also adds help to every puzzle, worked out by `cleverHelp`.

A save without statistics comes from before them. Its hero starts with 1 in each, which is as strong as every hero was then, and `introduceStats` in `src/play-progress.ts` shows the overdue points once.

The same picker, `src/ui/stat-picker.ts`, describes only the statistic touched last, so that all four fit on a phone. It serves the third screen of hero creation, the window for overdue points and the trainer. A point for a new level is added on the hero's own tab, see Backpack.

## Backpack

`src/content/items.ts` lists every toy, hat, trinket and amulet with the one certain way to win it: a quest step, a chest, or a number of postcards or figures. There is no chance and nothing to buy. What the hero owns is worked out from the save, like the level, so a thing added later also reaches players who had already done what it takes.

The save keeps only the gear in use: the toy in the hand, a hat, a trinket and an amulet. Saves from before 2026-12-26 also list toys in pockets, which are read past. `gearInUse` in `src/core/gear.ts` leaves out anything the hero does not own. `src/core/powers.ts` adds up what skills and gear change in a fight. A hat is drawn over the hair by `drawHero`, from `src/core/hero-hats.ts`. The picture of it in the backpack comes from `src/core/gear-art.ts`. The compass is the only thing that works outside fights: `src/play.ts` shows the way to the nearest missing postcard as a dot on the minimap, and in words for screen readers.

`src/ui/hero-window.ts` shows the backpack, the hero, the collections and the game itself on four tabs of a window from `src/ui/game-window.ts`. The backpack has four more tabs inside, one for each place on the hero, and the thing touched last says which is open. It is the only window of this kind, opened with the picture of the hero in the corner, in cellars and in the tower too. Such a window never scrolls. Touching a picture only fills the bar at the bottom with its name, a short text and at most one golden button for the one thing that can be done now. Keep it so when adding things: a browser test touches every picture on four sizes of the screen and fails when something does not fit.

`src/play-progress.ts` connects all this with the game. A new level is announced only when no window covers the message.

## Collections, chests and records

`src/content/finds.ts` lists the little figures, the chests with their puzzles, and the sports cards. A figure is picked up by walking past it. A chest waits for a puzzle and names its contents before it is opened: there is no chance in it. The save keeps the ids of found figures and opened chests. Cards, amulets and points follow from them, so nothing is stored twice. `src/core/finds.ts` works with these lists of ids, and with the postcards too.

The figures are our own designs with our own names, because the ones in the real city have authors. The athletes are invented. The tab with the game, `src/ui/game-tab.ts`, tells the player what in the city is real and what is not. It also has the level of puzzles, the records and the copy of the save.

`src/core/records.ts` counts the way walked, opponents who gave up, and the longest streak of them without a bump. The records are part of the save and are never sent anywhere. `src/play-finds.ts` connects all this with the tab in `src/ui/collections-tab.ts`, the window with the contents of a chest in `src/ui/loot.ts` and the things drawn on the map by `src/game/ground-markers.ts`.

## Scenes on the street

Between missions the hero meets people with a small problem: a puzzle to solve or somebody to catch. `src/content/street.ts` lists the scenes with their texts, and the spots where any of them can happen. To add one, add its id and texts there. It gives points once, like everything else, and the save keeps its id in `helped`.

`src/core/street.ts` decides what happens when. At most two scenes wait at a time. A new one comes after a number of steps, not after a time, at a free spot out of sight and as close as possible to the way to the chosen mission. New scenes come before repeated ones, and a scene left far behind goes to the end of the queue. Nothing is random, so tests can rely on it. What is on the street is not saved.

`src/core/runaway.ts` moves the dog and the robot. They run from the hero three times and then let themselves be caught, so patience wins and speed does not matter. `src/game/street-layer.ts` draws all this. Its people do not block the way, because a scene must never close a passage. `src/play-street.ts` connects it with the windows and the save. Calls such as "Łapcie psa!" show only when no other message is on the screen.

## Cellars to explore

`src/content/underground.ts` lists the cellars. Each is a drawing in text like any other room, with letters for gates, digits for levers and a cracked wall that hides a room. `src/core/underground.ts` works out what the cellar looks like from that drawing and the list of signs already used. The save keeps only this list, in `underground`, so a gate can never disagree with its levers, and points and rewards follow from it.

`src/game/underground-scene.ts` draws the rows it gets and draws them again after a change. It does not know what a lever does. `src/play-underground.ts` connects it with the save, the quests and the button. A hero who loses a fight rests by the stairs, and everything stays open.

Three signs lead out of a cellar: the stairs to its hatch, and doors with a password to another cellar. `passages` in `src/content/underground.ts` pairs those doors, and an answer opens both ends. The corridor is a cellar like the others, without a piece of the plan or a secret. Its other side stays barred until the quest of that cellar has begun, so nobody finds a piece of the plan before being asked for it.

A cellar marked `dark` is covered by `Darkness` in `src/game/darkness.ts`, a small canvas stretched over the room. `src/core/light.ts` works out its shades from the lantern and the lit lamps. It is never quite black, so that the dark makes players curious and not afraid. Glowing signs are drawn as a plain wall until the hero has the lantern.

Barrels are pushed, never pulled. The scene only reports that the hero has leaned on one, and `pushBarrel` in `src/core/underground.ts` decides whether it moves. The list of used signs keeps where the barrels of a room stand, and a mark once the room is solved. Rooms not solved yet begin anew whenever the hero comes in or asks for it, so nobody can be stuck and no barrel stands in the way of a door. `tests/unit/barrels.ts` looks for the shortest solution of every room.

The treasury is a cellar like the others with three additions. `isTreasury` keeps it shut until the hero has every piece of the plan. A door and a ghost ask the `questions` of the cellar and let the hero pass after the right answer. Some walls whisper, which is only a text to read again and changes nothing.

To add a cellar, write its drawing and quest in a file of its own and list it. `tests/unit/underground.test.ts` then tries everything a player can do in it, on both levels and from every position of the levers, and fails if the hero can be locked in or can miss the plan, the secret or the way out. Rooms with a boss are something else, see "Combat".

## Chess

`src/core/chess.ts` holds the rules as pure functions on a board of 64 squares. Its tests count all possible games a few moves deep and compare them with published numbers, which catches errors that single examples miss. The rules are our own code rather than a library, because they are short, need no state and can be replayed from a save.

`src/core/chess-game.ts` adds what needs the whole game: draws by repetition and taking moves back. `src/core/chess-opponent.ts` chooses moves. The hard level looks at its own move and the answer, then follows every exchange to the end. The easy one judges moves roughly and sometimes plays without thinking, so a beginner can win. Both are quick enough to run without a worker.

`src/content/chess.ts` lists the residents who play, their texts and their short tasks. A task is a position in FEN with a goal: capture, promote, or checkmate in a number of moves. `src/core/chess-task.ts` accepts every move that leads to the goal, not only the expected one. The table of each resident is drawn by `tools/city`, one tile south of them.

The save keeps solved tasks, residents beaten and the moves of unfinished games. The first win and each solved task give points, like quest steps do.

## Getting around

Streets have their real length, so walking has to be quick. `runningPace` in `src/core/movement.ts` speeds the hero up after three steps in a row; the first steps stay slow enough to stop on a chosen tile, and `steadyPace` applies in the tower and whenever an opponent has noticed the hero, so that running does not end every fight.

On a touch screen the hero follows a joystick. `src/ui/joystick.ts` draws it and listens for a finger on the map, `src/core/joystick.ts` turns the push into directions, and `src/play.ts` hands them to the game. `src/game/walk-input.ts` puts them together with the arrow keys and a held mouse button, so walls, fights and the tower work the same for all three.

In the city a resident, a lamp or a bench does not stop the hero: `stepAround` leads around anything up to two tiles wide while a direction is held. Walls still stop the hero. In rooms and cellars it is off, because there the player pushes things by walking into them. Talks begin only with the button or its key.

The map takes the hero at once to the market square and to every landmark whose postcard the hero has. The list comes from the postcards in the save, so this needs nothing saved of its own.

There are two ways to go faster. The skateboard button calls `ride`, and `ridingPace` applies until somebody stands in the way: during a fight the hero is on foot and gets back on afterwards. The skateboard has no motor, so children may ride it, and the hero always wears a helmet on it. Whether the hero is riding is not saved.

The bus joins the stops in `src/content/bus.ts`, also between districts.

No way leads across a street with cars. `tools/city/walking-area.ts` holds the outline of the open part, and the builder puts a railing along its edge and along every road. Ground behind a railing is blocked in the map file, so the game needs no rules for it, and a save made there goes on from the start of its district. See [ADR 0012](adr/0012-pedestrian-old-town.md).

## Districts

`src/content/districts.ts` lists the parts of the city. Each has a map file of its own, and all of them share one grid of positions, so a saved position also says which map to load. `goTo` in `src/play.ts` moves the hero within a district or starts `CityScene` again with the map of another one. Opponents, food and residents of all districts are in the same lists, and the scene takes those that stand on its map.

`src/content/ways.ts` puts the way to a place in words. When the place is in another district, the goal leads to the nearest bus stop. See [ADR 0007](adr/0007-districts.md).

## Saves

`src/core/save.ts` defines the format and checks everything it reads. `src/storage` puts it in the browser or in a file. The reasons are in [ADR 0003](adr/0003-saves.md).

## Screen

The canvas fills the window. `src/core/viewport.ts` picks a whole-number zoom, so pixel art stays sharp. The zoom is the largest one that shows at least 11 tiles on the shorter side and 28 on the longer one, but never below 2, because a hero smaller than 32 CSS pixels is hard to see on a phone. The room in the tower follows the same minimum, and where it does not fit, the camera follows the hero up to the walls. Text panels are HTML above the canvas ([ADR 0002](adr/0002-html-for-text.md)).

On a phone held upright, panels stand at the bottom edge and their main button spans the screen, near the thumb. Everything to touch in them should have at least 44 CSS pixels, as [Apple](https://developer.apple.com/design/human-interface-guidelines/buttons) asks. Only the signs on the map and dense screens of the smallest phones have less. The rules are together at the end of `src/ui/style.css`, and `tests/e2e/phone-layout.spec.ts` checks them.

## City

The city is a file of tiles built ahead of time from OpenStreetMap by `tools/city`, not computed in the browser. [The city map](city-map.md) describes it. `src/core` reads the file and decides where one can walk, and `src/game/city-scene.ts` draws the result.

Houses have twice as many pixels as the ground, too many for one picture on a phone. `src/core/house-pieces.ts` divides a district into pieces of 32 × 32 tiles, each with a picture of its own. `src/game/house-layer.ts` loads the pieces near the window before they are seen and forgets those left behind. Until a piece arrives, or while the connection is lost, the overview of the district shows below it, and the piece is asked for again.

Things taller than the hero can hide them. `src/core/see-through.ts` decides when most of the hero is covered, and `src/game/see-through-props.ts` then shows that thing half transparent.

A map holds numbers of tiles in `tiles.png` and in the pictures of houses of its district, so they must come from the same build. The hosting sends no rules for caching, and a browser may then keep a file for days. `cityFile` in `src/core/city-files.ts` therefore adds a fingerprint of the contents to every address. Always use it to load something from `public/city`. The page itself has no fingerprint, so `src/storage/updates.ts` asks the server for it at the start and whenever the player comes back to the tab, and reloads the game when a newer release is there.

`createGame` returns `startWalk`, which takes the hero's look, an optional start position and callbacks for every tile the player enters and for what happens in a fight. The game layer therefore never knows about saving.

## Tests

| Level   | Tool       | Covers                                                                        |
| ------- | ---------- | ----------------------------------------------------------------------------- |
| Unit    | Vitest     | `src/core` and the save store with a coverage threshold, and the city builder |
| Browser | Playwright | The production build at desktop and phone sizes, in Chromium                  |

`tests/e2e/whole-quest.spec.ts` plays the first quest from the title screen to the end with the keyboard, including the walk between places and the fight. `tests/e2e/cellar.spec.ts` does the same with the second quest. They take minutes, so they run only at desktop size. Shorter tests cover the same steps on a phone. On GitHub they have a machine of their own, next to the two that share the other browser tests.

Safari and Firefox are not covered automatically yet.

GitHub's machines can be half as fast as usual, so a test that passes here may run out of time there. Three habits prevent that:

- Give a long browser test `test.slow()`.
- Lead the hero from inside the page with `tests/e2e/route.ts`, not with key presses timed from outside.
- Check messages with `expectMessage` from `tests/e2e/cellars.ts`, because the end of a fight can replace one before the test has seen it.
