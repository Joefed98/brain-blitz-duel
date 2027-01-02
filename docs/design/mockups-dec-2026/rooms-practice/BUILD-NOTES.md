# Build notes: rooms, TV, no clock and welcome

What Joe has decided, as of 25 December 2026. The pictures named here are the reference for a build. Nothing is built, and passing a picture isn't a go-ahead to build it.

| Screen | Decision | Status |
|---|---|---|
| Kind of room | A, three pictures, with a lighter guest lobby | **Final** |
| Connect a TV | Mix 1, the Captain turns round, sharpened after Codex's second opinion | **Final** |
| Practice with no clock | One version: B's page, C's lights and pale look | **Passed** as drawn |
| First-time welcome | Choice 1 (two big cards), tutorial 2 (your go), name after the result, then What next? 1 (three big cards) | **Passed** |

## Kind of room (final)

Pictures: `r4-rooms-*`. Before and now: `r4-sheet-rooms-*`. The earlier `rooms-a-*` are replaced.

- The host picks Classic, Party or Mixed from three pictures when making the room. The lobby keeps that picture at the top, so every guest can see which kind they're in.
- The top of the lobby is a small picture tile, the room's name and one line, straight on the page. No coloured band. The freed height goes to the seat ring (346 px at 390 × 844, 242 px at 375 × 667), or to the seats once there are more than eight players.
- Mixed says "Switch screens between rounds" on the choice, and "Screens switch between rounds" in the lobby. "A bit of both" is gone.
- Today's lobby says "Mixed" for a room using all categories. That clashes with a Mixed room, so it reads "All categories".
- The party characters in the pictures are stand-ins. The arenas are passed, the characters aren't.

## Connect a TV (final)

Pictures: `r4-tv-*`, and `r2-tv-1-5-phone-code`, which is unchanged. Before and now: `r4-sheet-tv-*`. The other `r2-tv-1-*` are replaced.

- The TV shows its own code on the six stacks, with a QR. The host scans it or types it on the phone.
- The Captain waits with his back turned, and turns round when the TV connects.
- Typing the phone's code on the TV, as the app does today, stays one press of OK away.
- The six stacks are the same height on one baseline, so the code reads as one line. Height never carries meaning here.
- Two codes, two names. The six-character **TV code** connects a TV. The four-character room code is only for joining, and shows on the TV only once it's connected, as "Join at joulz.uk".
- If the TV drops, both screens say the same words, and the TV shows its code again, ready to rejoin:

| Room | Heading | Line under it |
|---|---|---|
| Party | Party paused | The TV lost the room. Every score is safe. Round 3 carries on when the TV is back. |
| Classic | Classic continues | The TV lost the room. Every score is safe. Keep playing on your phone. |

- Mid-game, a Classic phone has room only for "Classic continues. The TV lost the room." in its header. A Party round can also finish on phones.
- Assumed, not drawn: in a Mixed room a TV round uses the Party words, and a phone round says "Mixed continues".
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

## First-time welcome (passed)

The whole run on one sheet: `r3-we-5-sheet-puzzle-*` and `r3-we-5-sheet-arcade-*`.

1. **Puzzle or arcade?** Two big cards (`r2-we-1-choice-a`). Sign in is there for people who already have an account.
2. **Your go.** The real board, dimmed except for the one thing to do (`r2-we-2-tut-b1-*`). Ascend: tap 1. Blockzone: drag the block over the gap. No clock runs, nothing counts, and it waits for the player.
3. **That's it.** Go starts the clock (`r2-we-2-tut-b2-*`).
4. **The game**, on Easy: Ascend for puzzle, Blockzone for arcade (`r2-we-3-play-*`).
5. **The result.** The game's own box, as it is today (`r2-we-4-result-*`).
6. **The name**, on Continue (`r4-we-1-name-*`, and `r4-we-2-typing` for typing one). A made-up name is ready to keep. The button says "Keep this name", not "Save". Before and now: `r4-sheet-name-*`.
7. **What next?** Three big cards: Ranked, Friends and Daily (`r3-we-1-cards`). Shown once, after "Keep this name". Each card goes straight there, and Go to Home is at the foot.
8. **Home**, as the app draws it.

To know when building:

- Blockzone's tutorial needs its own set-up board, four rows each one block short. It must never be a dealt or scored round. The real game then starts empty, as Easy does today.
- If the player closes the app before the name, they keep the made-up one and can change it in their profile.

- The Daily card opens the Daily Puzzle after Ascend and the Daily Arcade after Blockzone.
- **Ranked isn't open to new players yet.** `RATED_PLAY_FOR_EVERYONE` in `src/config/ratedConfig.ts` is false, so only testers can play it. Until it is on, the Ranked card must not show. The screen then has two cards, Friends and Daily (`r3-we-1-cards-no-ranked`).
- Home follows the same switch. With Ranked open its top card offers the five placement matches, as drawn. Until then it is "First game complete", with Play again.
- A room and the Daily show the 18+ beta terms first, as today.

What next? versions 2 (`r3-we-2-one-*`) and 3 (`r3-we-3-home`) were not picked.

## From Codex's second opinion

Branch `codex/second-opinion-dec25`. Joe took only the changes above: the lighter lobby top, the Mixed wording, the level stacks, the two code names, the lost-TV words and "Keep this name". Nothing else in it is decided.

## Checked, and not checked

Every picture was measured in Chromium for text size, tap targets, cut text and anything off screen, with 16-character names. No repo checks were run. Nothing has been seen on a phone or a TV.
