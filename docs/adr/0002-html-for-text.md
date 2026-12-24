# 0002: Text panels are HTML, not canvas

Status: accepted, 2026-12-24

## Context

The game teaches through dialogues, puzzles and quizzes, so players read a lot, often on phones. Text drawn inside the canvas blurs on high-density screens and is invisible to screen readers.

## Decision

Phaser draws the city and its characters. Titles, dialogues, puzzles and menus are HTML elements layered above the canvas.

## Consequences

- Text is sharp, wraps by itself, and can be reached by keyboard and screen reader.
- Browser tests find text the way a player does, by what it says.
- The two layers need an agreed way to talk. That will be designed with the first dialogue, when its needs are known.
