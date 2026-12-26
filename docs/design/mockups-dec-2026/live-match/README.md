# Live match screens: mockups (26 Dec 2026)

Pictures only. Nothing in the app or its checks changed, and this branch is never merged. Open `index.html` for the gallery (it needs `img/` beside it).

A live match from found to settled, on Rally (shared field), Blockzone versus (separate boards) and Cue Ball (turns). Phones at 390 by 844, the TV at 1920 by 1080. 89 pictures.

## Choices waiting for Joe

| Choice | Recommended | Other direction |
|---|---|---|
| Waiting for a rival | A, the game half lit (`1A-*`) | B, the two cards joined by a line (`1B-*`) |
| Your rival while you play | A, a scoreboard in the header (`2A-*`) | B, the signed header and a name plate on the field (`2B-*`) |
| Shot clock | B, light round the table (`3B-*`) | A, the header ring alone (`3A-*`) |
| A point won or lost | A, in the game (`4A-*`) | B, a band across the screen (`4B-*`) |
| A rival who goes quiet | A, their end goes grey and play goes on (`5A-*`) | B, the match dims (`5B-*`) |
| The result | A, the score, the reason and the match as one line (`7A-*`) | B, the winning point (`7B-*`) |
| The TV | A, the field on its side (`9A-*`) | B, the upright field (`9B-*`) |

## Reused as signed

| Moment | What is reused |
|---|---|
| Match found | `VsScreen`, unchanged (`0-*`) |
| The 3-2-1 | `CountdownCharge`, unchanged (`1A-3`) |
| Your own connection drops | The `ConnectionLost` panel, with the seconds left added (`5-6`) |
| The last point | The "Round over" blackout (`7-1`) |
| The rating change | `MatchResult`, unchanged (`7-9`) |
| Friendly rooms | The round leaderboard still follows each result. Not redrawn |
| The TV | Round 3 of the TV show, passed 25 December: set, header, stacks, visor, Captain. Only the middle is new |
| The fields | Each game's own renderer. Rally drops its solo targets and gains a halfway line |

The signed TV, watching and room pictures are on `claude/tv-show-mockups-dec24`, `claude/competitive-mockups-dec25` and `claude/room-moments-mockups-dec24`, not on the batch branch.

## Rules every screen keeps

- You are cyan and at the bottom; the rival is orange. On the TV each player keeps their own colour.
- One line under the header says what is happening, always in the same place. It is empty when there is nothing to say.
- Nobody is called the winner until the server has stored the result.
- Times are the server's: 15 s to connect, 10 s to get back, 3 s for rows on their way, 12 s a shot. The 3 s before a wait starts counting and the 2 s before a quiet rival shows are choices made here.

## Before it is built

- A Blockzone game can end 200–200 with a winner. The signed rated result (`GameRow`) shows "Won" on level points only when it is given `game.winner`; without it the row says "Level".
- The server gives no ticket to a screen that only watches, so the TV pictures need that first.
- The sideways Rally court and pool table are new drawings.
- Puck Rush, Curl Champ and 375 by 667 are not drawn.

## What is real and what is not

Every board, ball and score comes from full test matches played by scripted players on the live server's rules (`source/runs.json`). Names, ratings and art are samples. In `3A-5`, `3B-5`, `3B-6` and `3B-7` the shot clock is set by hand. The quiet, returned and dropped pictures are ordinary moments of those matches with the state drawn on.

## Drawing them again

The live rules are on `claude/live-consolidation-dec26` (drawn at `832248738`), so work in a checkout of that branch with its dependencies installed and copy this folder into it.

1. `bun source/gen.ts` (Rally's court, taken from the app's renderer).
2. `bun source/serve.ts <file>` and keep it running; it writes its address to that file.
3. `bun source/shots.ts <address> <out folder> [--part=1/4] [id prefix…]`. It reports small, cut and off-screen text. Two notes are expected: `7-9-rating` runs below the screen (that page scrolls) and `2A-6-long-name` takes two lines.
