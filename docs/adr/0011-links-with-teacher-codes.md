# 0011: Links to adventures need the code of a teacher

Status: accepted, 2027-01-01

## Context

A link is much easier for a class than a file. It also shows its text under the address of the game, so a stranger must not be able to make one. There is no server, no database and no accounts, and there should be none.

## Decision

- The whole adventure is in the link, packed, after the `#`, which browsers never send to the server. It is signed with ECDSA on the curve P-256, which every browser that runs the game has built in. Ed25519 would be shorter, but older school computers lack it.
- The code of a teacher is the private key. The game has only the public keys, in `public/teacher-keys.json`. Nobody can work a code out from that list.
- The game checks the signature before it unpacks anything, and then checks the adventure like any file.
- Codes are made in the browser with `tools/teacher-code.html`, which is not a part of the website. It holds no secret: a code does nothing until its key is on the list.
- The game never remembers a code, because teachers use shared computers.

## Giving out a code

1. Open `tools/teacher-code.html` from a disk and create a code. Send the code to the teacher in private and never put it in this repository.
2. Add the key, 128 digits, to `keys` in `public/teacher-keys.json`. Names of teachers do not belong there.
3. After the release the code works. Note outside this repository who has the code with that number, the first 8 digits of the key.

To switch a code off, remove its key. After the release its links no longer open.

## Consequences

- Switching off a code stops all its links, also the good ones. The teacher makes them again with a new code. An adventure already begun on a device goes on, because it is saved there.
- The list is asked for every time, so opening a link needs a connection, and a code switched off stops working also in a game opened long ago.
- A signature proves which code made the link, not that the adventure is good. The label "spoza RPGóry" stays.
- A link may have up to 8000 characters. Longer adventures go as files.
- A lost code cannot be recovered. The teacher gets a new one.
