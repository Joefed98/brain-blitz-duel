# Round 2: the mix of A and C

Joe's pick after round 1. The game's world fills the window (A), a frame from that world holds the board, and two framed boards carry the figures and the standings (C). Pictures only.

| Sheet | What it shows |
| --- | --- |
| [The mix](sheets/1-the-mix.webp) | Six games, 1920×1080 and 1440×900 |
| [A, C and the mix](sheets/2-three-way.webp) | Nucleus and Moon Climb, three ways |
| [One frame, two games](sheets/3-one-frame-two-games.webp) | Nucleus and Polypotions on the same model |
| [Standings](sheets/4-standings.webp) | The one app screen the mix changes |

Every frame at full size is in `game-screens/`, with 1280×720 as well. `kit/` holds the frame pieces.

## The board: 96% of the window's height

A is 100%, C was 86%. The frame is slim above and below the board (2% each) and keeps its character for the sides, where there is room to spare. The board's shape and what a player sees of the game are unchanged, and nothing overlaps it.

## Reading the side boards

Every line is at least as large as the same line in A: 432 lines compared, none smaller. The smallest text is 18 px at 1920×1080 and 20 px at 1440×900.

| Line | 1920×1080 | 1440×900 |
| --- | --- | --- |
| Score | 128 px | 107 px |
| Player's total | 29 px | 24 px |
| Player's name | 26 px | 22 px |
| Key labels, round, stat names | 18 to 19 px | 20 px |

At arm's length (a 24-inch monitor at 65 cm, a 14-inch laptop at 55 cm) the smallest capitals measure 18 minutes of arc. The usual floor for reading is 16, and 20 or more is comfortable, so the names, totals and score are comfortable and the smallest labels are clear but not large. This is worked out, not tried on a real monitor.

## Never mistaken for play

- A dark gap and a groove always separate the board from the frame.
- The frame never uses the game's own pieces, and it never moves. The only things that change are the timer in the left groove and the race in the right one.
- Cue Ball's frame is near-black wood with brass, not the table's mahogany. In C it was the same wood as the rails.
- For puzzles the right groove fills one step for each player who has finished.

## What it costs

C's cost was an object modelled for every game and rendered for every window shape. Both parts of that are gone.

**A family of three frames, plus heroes**

| Frame | Categories | Games |
| --- | --- | --- |
| Study | Word, Number, Pattern, Logic | 45 |
| Cabinet | Retro, Action, Speed, Attention | 40 |
| Club | Sports, Cards & Board, Strategy | 23 |

- A game dresses its family's frame with three materials, a backing colour and one small ornament from a shared box. That is a few lines and one render of a minute or two, with no modelling.
- A hero gets its own model. Moon Climb and Crazy Golf are drawn that way here. Six to ten in all would be plenty, chosen by what people play most.
- Each frame is cut into four small pieces: an upright, a top rail, a bottom rail and a side board, mirrored for the other side. The same pieces fit every window and every board shape, so nothing is rendered twice. Every picture in this round was built that way.

**What is still dear: the worlds.** Each game needs one wide picture, as in A. A game without one yet can use a shared picture for its category.

**The layout** is one build for all games: the frame, the two side boards and the two grooves, in place of today's rail and room panel. Crazy Golf and Cue Ball still need their drawing cut back to the board's shape.

**On a slow laptop:** the frame adds 17 to 44 KB per game and about 2 MB once unpacked, against about 8 MB for C's full-window object. The world is the same single still picture as in A. Nothing is blurred live, and the shadows would be baked into the pictures. Worked out from the files, not timed.

**Window shapes:** it fits all six games from 1280×720 up, at 16:10 or wider. In a squarer window such as 1024×768 the side boards don't fit beside a full-height board, so that needs its own answer when it is built.

## App screens

Only Standings changes. With no top bar in a round, one that came back after each round would make the page jump, so the room code and buttons stay at the bottom right from the first round to the last. Its text is raised to the side boards' sizes. Home, Games, Compete, Shop, You, the lobby and the winner stand as drawn in round 1.

## For the puzzle play-through session: Nucleus letters overlap on a computer

An app fault, not touched here. At 1920×1080 the wheel is wider than it is tall, the letter tiles cover each other, and the T can't be read. At 1440×900 and 1280×720 neighbouring tiles overlap by a little, with every letter still readable.

From reading `src/polish-word/looks/nucleus.css`: `.nu-place` lets the wheel be up to 1.12 times as wide as its space is tall, and caps its height at 560 px without capping its width, so a big window makes it wider still. The tiles (`--disc`, set in `src/puzzles/looks/nucleus.tsx`) are sized from the width alone, so they grow while the space between them doesn't. Sizing the tiles from the smaller side should settle all three sizes; capping the width alone would leave the small overlap. Neither has been tried.

## How it was made

`tools/kit.py` models and cuts the frames, `tools/mix.ts` composes the screens and measures the text, `tools/text-check.ts` compares it with A, and `tools/sheets.ts` lays out the sheets. Boards and worlds are round 1's, except Cue Ball's room, which is drawn again without its hanging lamps because the side boards now have their own.
