# 0003: GitHub Actions deploys the game

Status: accepted, 2026-12-24

## Context

Deploying from the maintainer's computer ties releases to one machine that is shared with other projects and is not always on.

## Decision

A push to `main` that passes every check is uploaded to rpgora.cowzg.pl with rsync over SSH. The files are the ones the browser tests ran against, and the job then compares the live site with them.

The key is stored in the `production` environment, which accepts only `main`. The server limits it to writing in the game's own directory.

## Consequences

- Merging to `main` publishes the game. There is no separate release step.
- Every test and deployment is public.
- A rollback is a revert merged to `main`.
- `.htaccess` and `cgi-bin` belong to the hosting and are never overwritten.
