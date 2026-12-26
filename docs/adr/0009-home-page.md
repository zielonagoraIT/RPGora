# 0009: The home page and the game have separate addresses

Status: accepted, 2026-12-26

## Context

The address of the game opened its title screen at once. Nothing told players what awaits them, or parents what the game does with their child's data. A home page has to open quickly and be readable by search engines, while the game brings 1.7 MB of scripts.

## Decision

- `/` is the home page and always opens first. The game moves to `/graj.html`, and `/rodzice.html` is for parents and `/szkoly.html` for schools.
- All of them are built from this repository in one release, with texts from `src/content`.
- The home page speaks to players. Parents get one short section there and a page of their own.
- Visits are counted from the log of the server, without scripts.

## Consequences

- Saves are safe, because browsers keep them for the whole domain, not for one page.
- A bookmark of the old address opens the home page, one click away from the saved game.
- Addresses end with `.html`, so they need no settings on the server and work in any folder.
- The pages have no framework. If their number grows a lot, this should be looked at again.
