# 0003: One automatic save in the browser, with a copy in a file

Status: accepted, 2026-12-24

## Context

Players are children, there are no accounts, and nothing about them may leave their device. Closing the browser must not lose progress. The game will keep changing while saves from older versions are still in use.

## Decision

- The game keeps one save in `localStorage` and writes it by itself. It is a few hundred bytes, so slower storage made for large data would add work without a benefit.
- The same text can be downloaded as a file and opened on the title screen, here or on another device.
- A save is JSON with a version number. `src/core/save.ts` checks every field, because a file can be damaged or edited. A wrong detail falls back to a default; only a missing hero or a newer version makes the save unreadable.
- An unreadable save is set aside under a second key before a new game can overwrite it.
- A new game or an opened file replaces the current save only after a warning.

## Consequences

- Clearing the browser's data deletes the save. Safari also deletes it after seven days of browser use without a visit to the game. The file is the only protection, which is why the menu offers it.
- Two open tabs share one save, and the last one to write wins.
- Choices of look are stored as ids, so an id can never be renamed or removed.
- A change that older saves cannot express raises `SAVE_VERSION` and adds an upgrade step with a test that reads a real old save.
- The save is not protected against cheating. In a single-player game that harms nobody.
