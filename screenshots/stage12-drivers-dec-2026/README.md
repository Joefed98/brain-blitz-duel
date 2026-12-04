# Stage 12: every puzzle reaches a real solve (capture drivers, 4 Dec 2026)

Item 1 of Joe's go on the puzzle-finish audit (#601): the capture tool (`scripts/shots/capture.ts`) now plays every one of
the 51 puzzle-category games to a real, server-graded finish and a time-out, so the family PRs can show each finish as it
plays. Practice mode, the fixed intro example, on main.

- **Sheets**: `<family>-<size>-<theme>.jpg`, one row a game: the finish (150 ms after the solving move, then the
  driver's last shot), the solved reveal and, dark only, the time-out reveal. Families F1 Word and Number (17), F2 Speed
  and Attention (12), F3 Pattern and Logic (22); 375×667 and 390×844, dark and light. Game screens and reveals stay dark
  in the light theme by design; the light sheets prove the drivers there.
- **Clips** are not kept in the repo (8 MB): `--video=<dir>` records every run as WebM, and the last 8 s of each solve
  run (the finishing moves into the solved reveal) make the clip. Every one ends on its solved reveal.

Reproduce: `bun scripts/shots/capture.ts --category=<id> --sizes=375x667,390x844 --phases=solve,timeout,reveal
[--theme=light] [--video=<dir>]` (the tool starts its own dev server unless `--url` is given).

## Scores the server stored for the driver's run

Bonk and Tenfall are whole runs played by the fairness kit's near-perfect player through the dev audit hook (their best
is not a fixed 200); every other game is the solution entered on the board.

### F1 Word and Number

| Game | id | Dark 375×667 | Dark 390×844 | Light 375×667 | Light 390×844 |
|---|---|---|---|---|---|
| Nucleus | `wordsmith` | 200 | 200 | 200 | 200 |
| Interlock | `tilegrid` | 200 | 200 | 200 | 200 |
| Slider | `wordslide` | 200 | 200 | 200 | 200 |
| Forage | `wordhunt` | 200 | 200 | 200 | 200 |
| Lookout | `wordsearch` | 200 | 200 | 200 | 200 |
| Roundabout | `letterwheel` | 200 | 200 | 200 | 200 |
| Strikeout | `strikeout` | 200 | 200 | 200 | 200 |
| Cryptogrid | `codeword` | 200 | 200 | 200 | 200 |
| Swapword | `swapword` | 200 | 200 | 200 | 200 |
| Counterweight | `balance` | 200 | 200 | 200 | 200 |
| Exact | `target` | 200 | 200 | 200 | 200 |
| Operator | `equation` | 200 | 200 | 200 | 200 |
| Integer Pyramid | `numpyramid` | 200 | 200 | 200 | 200 |
| Brimful | `measure` | 200 | 200 | 200 | 200 |
| Checkout | `checkout` | 200 | 200 | 200 | 200 |
| Ballpark | `numline` | 200 | 200 | 200 | 200 |
| Kakuro | `kakuro` | 200 | 200 | 200 | 200 |

### F2 Speed and Attention

| Game | id | Dark 375×667 | Dark 390×844 | Light 375×667 | Light 390×844 |
|---|---|---|---|---|---|
| Flash | `reaction` | 200 | 200 | 200 | 200 |
| Ascend | `numhunt` | 200 | 200 | 200 | 200 |
| Don’t Break the Chain | `chain` | 200 | 200 | 200 | 200 |
| Bonk | `whack` | 197 | 197 | 197 | 197 |
| Tenfall | `tendrop` | 186 | 186 | 186 | 186 |
| Pull! | `clayshoot` | 200 | 200 | 200 | 200 |
| Eagle Eye | `symscan` | 200 | 200 | 200 | 200 |
| Double Take | `spotdiff` | 200 | 200 | 200 | 200 |
| Tally | `countup` | 200 | 200 | 200 | 200 |
| Labyrinth | `maze` | 200 | 200 | 200 | 200 |
| Bomb Defusal | `bomb` | 200 | 200 | 200 | 200 |
| Matchmaker | `pairmatch` | 200 | 200 | 200 | 200 |

### F3 Pattern and Logic

| Game | id | Dark 375×667 | Dark 390×844 | Light 375×667 | Light 390×844 |
|---|---|---|---|---|---|
| Gridlock | `unblock` | 200 | 200 | 200 | 200 |
| Tessellate | `blockparty` | 200 | 200 | 200 | 200 |
| Pipeline | `pipes` | 200 | 200 | 200 | 200 |
| Chroma Lines | `flow` | 200 | 200 | 200 | 200 |
| Skid | `iceslide` | 200 | 200 | 200 | 200 |
| Heave | `push` | 200 | 200 | 200 | 200 |
| Lightbender | `laser` | 200 | 200 | 200 | 200 |
| Topsy-Turvy | `gravity` | 200 | 200 | 200 | 200 |
| Box Six | `sudoku` | 200 | 200 | 200 | 200 |
| Hanoi | `tower` | 200 | 200 | 200 | 200 |
| Polypotions | `tubes` | 200 | 200 | 200 | 200 |
| Safe Cracker | `safe` | 200 | 200 | 200 | 200 |
| Mosaic | `nonogram` | 200 | 200 | 200 | 200 |
| Colour Flood | `flood` | 200 | 200 | 200 | 200 |
| Minefield | `minesweeper` | 200 | 200 | 200 | 200 |
| Tents and Trees | `tents` | 200 | 200 | 200 | 200 |
| Shikaku | `shikaku` | 200 | 200 | 200 | 200 |
| Lamplighter | `lightup` | 200 | 200 | 200 | 200 |
| Trail | `trail` | 200 | 200 | 200 | 200 |
| Loopline | `fences` | 200 | 200 | 200 | 200 |
| Regions | `fillomino` | 200 | 200 | 200 | 200 |
| Island Link | `bridges` | 200 | 200 | 200 | 200 |
