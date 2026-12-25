# Desktop design mockups (24 Dec 2026)

Pictures only: no app code is changed.

**To build it, start with the [build notes](BUILD-NOTES.md).**

1. Round 1, below: how the app looks today, and three directions.
2. [Round 2](round-2/README.md): Joe picked a mix of A and C, and passed it.
3. [Round 3](round-3/README.md): that design finished for all 108 games.

What follows is round 1.

| Sheet | What it shows |
| --- | --- |
| [Today](sheets/1-today.webp) | 15 screens as they are, at 1280×720, 1440×900 and 1920×1080 |
| [A. Open world](sheets/2-direction-a.webp) | Six games, 1920×1080 and 1440×900 |
| [B. Broadcast](sheets/3-direction-b.webp) | The same six |
| [C. The set piece](sheets/4-direction-c.webp) | The same six |
| [Side by side](sheets/5-side-by-side.webp) | A, B and C together, to pick from |
| [App screens](sheets/6-app-screens.webp) | Home, Games, Compete, Shop, You, lobby, standings and winner, in direction A |

Every frame at full size is in `game-screens/` and `app-screens/`. `worlds/` and `set-pieces/` hold the art behind them.

## Recommendation: A

- **It gives the board the most room**: the window's full height, against 88% in B and 86% in C.
- **It makes the game feel made for the screen**, because the window becomes the place the game is set in. B is tidy but looks alike from game to game. C has the most character, but the frame competes with the board for attention.
- **Its cost is one picture per game**, so it can ship with a few games and grow. C needs a modelled object for each of the 108 games.
- **It puts the timer and the race on the board's own edges**, where they are read without looking away.

C's set pieces would still make a good occasional treat, for example a rated final.

## What each costs

**A. Open world**
- *To build:* one new game layout (the stage, two side columns, the timer and race edges) to replace the side rail and room panel during a round. One wide picture per game; a game without one yet falls back to its family's picture. Crazy Golf and Cue Ball need their drawing cut back to the board's shape.
- *Slow laptop:* one still picture, 42 to 142 KB for these six, about 9 MB once unpacked. Nothing is blurred live and nothing outside the board moves except the two edges. Crazy Golf should run lighter than today: its canvas goes from the whole stage to the board alone, under half the pixels at 1440×900 and a little over a third at 1920×1080.

**B. Broadcast**
- *To build:* the cheapest. The same layout work as A, and the blurred light can be made from art each game already has.
- *Slow laptop:* the lightest. The blur is baked into a picture of 2 to 5 KB, never done live.

**C. The set piece**
- *To build:* the dearest. Everything in A, plus an object modelled for each game and rendered at several window shapes, because a frame can't stretch. The text has to be fitted to each object.
- *Slow laptop:* two window-sized pictures, about 17 MB unpacked, 90 to 230 KB to download. It is still once loaded, but it is the slowest to appear.

These are worked out from file sizes and canvas areas. **None of it has been timed on a slow laptop**; that is the first thing to do when one is built.

## How big the board may grow, and why it is fair

Rules already in force (`src/lib/duel/desktopModes.ts`, `desktop-fairness-check`, `desktop-geometry-check`): the sim, the world and the inputs are the same everywhere, and a board is only ever scaled evenly, never stretched. The mockups keep to that.

- **Up to the window's full height, at the board's own shape.** Scaling evenly makes a target bigger and further away by the same amount, so size alone gives a mouse no easier shot.
- **Scenery may carry on past the board's edge. Anything in play may not.** The board always has a visible edge with a dark band beside it.
- **Apex keeps its own size cap** for frame rate.
- **The room list shows totals up to the last finished round**, as now. A rival's progress in a puzzle shows only as playing or finished. The race edge would use the arcade race feed the app already has, and its rated-game hiding would stay.

## Faults found in the app today

1. **Nucleus at 1920×1080:** the wheel is squashed, the letter tiles cover each other, and one letter can't be read.
2. **Crazy Golf and Cue Ball show desktop players more than phone players.** Golf draws its course to the edges of the stage. How much of the Cue Ball table is seen changes with the window: both side rails at 1280×720, less at 1920×1080.
3. **Compete at 1280×720:** the badge covers the rating, and the arcade figure is cut off.
4. **During a round,** "Hide panels" sits on top of the room code.
5. **Standings:** the player cards in the side panel overlap.

## In the pictures, but not in the app

The bar across the top in place of the side rail, the round-by-round table in Standings, the QR code and "Ready" marks in the lobby, the UK place on Compete, and trying a shop set on your own card beside it. Each is a suggestion. Players, scores and prices are made up.

## How they were made

The boards are photographs of each game's real stage, played by a small script, at the phone's shape. The worlds were painted or rendered in Blender for these sheets; Crazy Golf's is the game's own pier with the course hidden. Commands are at the top of each file in `tools/`.
