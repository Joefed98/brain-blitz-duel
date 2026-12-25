# Build notes: rooms, TV, no clock and welcome

What Joe has decided, as of 25 December 2026. The pictures named here are the reference for a build. Nothing is built, and passing a picture isn't a go-ahead to build it.

| Screen | Decision | Status |
|---|---|---|
| Kind of room | A, three pictures | **Passed** as drawn |
| Connect a TV | Mix 1, the Captain turns round | **Lead, not final.** Codex is giving a second opinion |
| Practice with no clock | One version: B's page, C's lights and pale look | **Passed** as drawn |
| First-time welcome | Choice 1 (two big cards), tutorial 2 (your go), name after the result | **Passed** |
| Welcome: What next? | Three versions drawn. Recommended: 1, three big cards | **Waiting for Joe** |

## Kind of room (passed)

Pictures: `rooms-a-*`.

- The host picks Classic, Party or Mixed from three pictures when making the room. The lobby keeps that picture at the top, so every guest can see which kind they're in.
- Today's lobby says "Mixed" for a room using all categories. That clashes with a Mixed room, so it reads "All categories".
- The party characters in the pictures are stand-ins. The arenas are passed, the characters aren't.

## Connect a TV (lead, not final)

Pictures: `r2-tv-1-*`. Don't start on this until Codex's opinion is in and Joe has confirmed it.

- The TV shows its own code on the six stacks, with a QR. The host scans it or types it on the phone.
- The Captain waits with his back turned, and turns round when the TV connects.
- Typing the phone's code on the TV, as the app does today, stays one press of OK away.
- If the TV drops, a Party round pauses and can finish on phones. A Classic round carries on. The TV shows its code again, ready to rejoin.
- **New server work:** the TV making its own code, and a phone claiming it.

## Practice with no clock (passed)

Pictures: `r2-nc-*`. The rules are the 16 decisions in PR 933, with four changed:

| Decision | Agreed in PR 933 | Now |
|---|---|---|
| 4 | A Timed or No clock switch under the levels | No switch. Two buttons: gold plays timed, silver plays with no clock |
| 5 | Starts on Timed and remembers the last choice for each game | Nothing to default to or remember. Both buttons are always there |
| 6 | A still grey ring where the clock was | No ring at all. The header says "No clock, no score" |
| 10 | Show answer inside the ⋮ menu, asked once | A button in the header, still asked once |

The other twelve stand: 1 to 3, 7 to 9 and 11 to 16.

- Pressing No clock is the moment the lights come up: pale light spreads from the silver button in about half a second. With reduced motion on, the screen just changes.
- The header, frame, sheets and buttons stay pale through play, Show answer and the end. Boards keep their own colours.
- The end has "Another one", and a gold "Play it timed" that starts a fresh puzzle.

## First-time welcome (passed, up to What next?)

The whole run on one sheet: `r3-we-5-sheet-puzzle-*` and `r3-we-5-sheet-arcade-*`.

1. **Puzzle or arcade?** Two big cards (`r2-we-1-choice-a`). Sign in is there for people who already have an account.
2. **Your go.** The real board, dimmed except for the one thing to do (`r2-we-2-tut-b1-*`). Ascend: tap 1. Blockzone: drag the block over the gap. No clock runs, nothing counts, and it waits for the player.
3. **That's it.** Go starts the clock (`r2-we-2-tut-b2-*`).
4. **The game**, on Easy: Ascend for puzzle, Blockzone for arcade (`r2-we-3-play-*`).
5. **The result.** The game's own box, as it is today (`r2-we-4-result-*`).
6. **The name**, on Continue (`r2-we-5-name-*`, and `r2-we-6-typing` for typing one). A made-up name is ready to keep.
7. **What next?** Shown once, after Save. Not picked yet (below).
8. **Home**, as the app draws it.

To know when building:

- Blockzone's tutorial needs its own set-up board, four rows each one block short. It must never be a dealt or scored round. The real game then starts empty, as Easy does today.
- If the player closes the app before the name, they keep the made-up one and can change it in their profile.

### What next? (waiting for Joe)

- **1, three big cards** (`r3-we-1-cards`), recommended. Ranked, Friends and Daily, in the family of the choice screen. Each goes straight there, and Go to Home is at the foot.
- **2, one thing now** (`r3-we-2-one-*`). The Captain offers the Daily that matches the first game, with Ranked and Friends smaller below.
- **3, on Home itself** (`r3-we-3-home`). Home with the three places lit. "Got it" lifts the dim.

To know when building:

- **Ranked isn't open to new players yet.** `RATED_PLAY_FOR_EVERYONE` in `src/config/ratedConfig.ts` is false, so only testers can play it. Until it is on, the Ranked card must not show. Version 1 then has two cards (`r3-we-1-cards-no-ranked`).
- Home follows the same switch. With Ranked open its top card offers the five placement matches, as drawn. Until then it is "First game complete", with Play again.
- A room and the Daily show the 18+ beta terms first, as today.

## Checked, and not checked

Every picture was measured in Chromium for text size, tap targets, cut text and anything off screen, with 16-character names. No repo checks were run. Nothing has been seen on a phone or a TV.
