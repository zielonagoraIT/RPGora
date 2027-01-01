# 0010: Adventures of teachers and parents are files with plain text

Status: accepted, 2027-01-01

## Context

Teachers and parents should be able to turn a lesson into an adventure in the game. Its texts are written by somebody we do not know, often with the help of an AI, and read by children. There is no server that could check them, and the game cannot tell who the author is.

## Decision

- An adventure is a JSON file that the player opens. A link that anybody could make would let a stranger show any text to a child under the address of the game, so links need the code of a teacher. See [0011](0011-links-with-teacher-codes.md).
- A file holds only text. `src/core/adventure.ts` checks every field, refuses unknown ones, and builds the adventure anew from checked values.
- Unlike a save, a file with any mistake is refused as a whole. A save belongs to a child who should not lose it, while an adventure has an author who can correct it. All mistakes are listed in Polish, in words that an AI understands too.
- Addresses of websites, e-mails, phone numbers and invisible characters are refused by `src/core/foreign-text.ts`.
- A number to type has to be a whole one without a sign, because `isRightAnswer` compares digits alone.

## Consequences

- Without a code, class materials travel as files, the way teachers already send them.
- The rules for texts stop accidents and simple abuse. They cannot judge whether a text is good for a child, so an adult still has to read the adventure.
- Some innocent texts are refused, such as a nine-digit number written in groups of three. The message says how to write them instead.
- Landmark ids in files are public. They can be added to, but never renamed.
