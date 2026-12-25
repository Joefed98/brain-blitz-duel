# Puzzle twists · round 2 (18 Dec 2026)

Round 2 proposes one planning twist each for the rest of the list: 17 Number, Pattern, Logic and Attention puzzles plus Slider. It cuts each game's points-only extra, and keeps five games as they are today. **It is pictures and words only: nothing is built.** There are no changes under `src/` or `supabase/`, and `bun.lock` is unchanged. Word and Speed games are round 3, after Joe signs this round. Flash retires once Hundred Metres and True Colours land. Overcharge and any "finish target" changes wait for the scoring pass.

**Joe's test, as in round 1:** every extra must change what the player does or decides; a good twist makes a perfectly valid move possibly the wrong move.

## Drawn on today's look

Round 1 was drawn in a flat new style, and Joe did not sign that look. **Round 2 draws every frame on today's live board:**
- the real practice screen from the dev server, on each game's fixed intro example (the deal practice shows first), played with real taps and drags;
- the twist added as an overlay layer in the board's own materials (brass, wood, glass, stone);
- the #739 option B header laid over today's header (both are 52 px tall), and the #745 option B reveal with the live board as its board;
- the gold edge for a win and the red edge for a loss (Joe's decision 9).

So each frame is today's game, upgraded, not replaced. The twist's numbers on each board are worked out from that example's real solution.

## The eighteen

| Game | Twist | Verdict | Cut (points only) | New stamp | Page |
| --- | --- | --- | --- | --- | --- |
| Island Link | The reef: a buoy line whose badge says how many planks cross it | **Strong** | None | `bridgesRev 2` | [bridges](bridges/README.md) |
| Box Six | Linked cage totals: two cages, totals hidden, equal | **Strong** | None (fix the ladder first) | `sudokuRev 3` ladder, `sudokuRev 4` twist | [sudoku](sudoku/README.md) |
| Safe Cracker | Choose your clues: sealed slips, three keys | **Strong** | Spare-try points (speed scaled by try; clean crack 10) | `safeRev 1` (new key) | [safe](safe/README.md) |
| Tessellate | Connecting pieces: studs meet sockets | **Strong** | First-placement bonus (right first time 10 / clean drops 10) | `blockRev 5` | [blockparty](blockparty/README.md) |
| Polypotions | The one-pour vial: the spare flask takes one pour all round | **Strong** | Hidden layers (Expert) | `tubesRev 4` | [tubes](tubes/README.md) |
| Slider | Limited row locks (Easy unlimited, Normal 2, Hard 1, Expert 1 + linked columns); the final-row swap kept | OK | None | `wordSlideRev 8` | [wordslide](wordslide/README.md) |
| Shikaku | Chained pairs: two rectangles must touch | OK | None | `shikakuRev 1` (new key) | [shikaku](shikaku/README.md) |
| Regions | Linked region sizes: chained regions are the same size (no sums) | OK | None | `fillominoRev 4` | [fillomino](fillomino/README.md) |
| Mosaic | Linked lines: a row copies or mirrors its partner, clue hidden | OK | None | `nonogramRev 1` (new key) | [nonogram](nonogram/README.md) |
| Minefield | Scanners: two 3 × 3 mine counts to place | OK | No mines hit (20), a double of the −5 a mine | `minesRev 8` | [minesweeper](minesweeper/README.md) |
| Pipeline | Controlled release: you open the valve; wet pipes lock | OK | None | `pipesRev 6` | [pipes](pipes/README.md) |
| Gridlock | Two cars to release: a second car with its own gate | OK | None | `unblockRev 6` | [unblock](unblock/README.md) |
| Loopline | Twin fences: two sides on the loop together or not at all | OK | None | `fencesRev 2` | [fences](fences/README.md) |
| Integer Pyramid | Linked pyramids: a chained stone is in both | OK | None | `pyramidRev 1` (new key) | [numpyramid](numpyramid/README.md) |
| Ballpark | Reference pins: three exact marks to place on the round's lines | OK | Bullseyes (up to 30) | `ballparkRev 2` (new key) | [numline](numline/README.md) |
| Matchmaker | Earned peeks on top of today's 3 s preview | OK | Gold pair (15) and streak (5) | `pairRev 6` | [pairmatch](pairmatch/README.md) |
| Bomb Defusal | Changing panel states: a cut moves the switch under a later step | OK | None (no bonus today) | `bombVersion 4` | [bomb](bomb/README.md) |
| Lightbender | Glass splitter: straight on, plus a copy turned one way | OK (or keep today's) | First-shot bonus (5) | `laserRev 5` | [laser](laser/README.md) |

**Where no twist clearly beats today's game:** Lightbender is close. Today's game already has a splitter you turn, and the glass one overlaps Lamplighter's corner lamps in its gesture (see [Against Lamplighter](laser/README.md#against-lamplighter)). If Joe wants no overlap, **keep today's Lightbender** and cut only the first-shot bonus. Every other game's twist beats today's.

**Contact sheets:** each game folder has `sheet-375x667.png` and `sheet-390x844.png` (today, then the six frames, with captions). The single frames are in `<game>/375x667/` and `<game>/390x844/`.

## Kept as today: only the points-only extra goes

| Game | Kept | Today's finish | Points-only extra | Change |
| --- | --- | --- | --- | --- |
| Exact | The fewest-steps par | 150 + speed 30 + par 20 (`exactParRev 1`) | None left (elegance went at `exactParRev 1`) | None; already 30 + 20 |
| Hanoi | Scattered starts (4 posts, gold post empty) | 150 + speed 40 + par moves 10 (`towerRev 2`) | None | 30 + par 20 on `towerRev 3` |
| Skid | Breaking ice and portals | 150 + speed 30 + par slides 20 (`slideRev 5`) | **Redundant hazards:** holes, arrows, spare portals and thin ice the generator scatters where no good route touches them (`slide.server.ts`) | Drop every hazard whose removal leaves the fewest slides and the route unchanged, on `slideRev 6` |
| Labyrinth | Rhythm gates (and Hard and Expert's gold keys) | 150 + speed 30 + par steps 20 (`mazeRev 7`) | None (stars went at `mazeRev 4`) | None; already 30 + 20 |
| Chroma Lines | Bridges and one-way squares | 150 + speed 40 + clean 10 (`flowRev 4`) | None | 30 + clean 20 (−5 a redraw) on `flowRev 5` |

`docs/scoring-standard.md` (lines 77 to 119) still shows these games' older rows (Exact's elegance 15, Labyrinth's stars, Skid's gems, Hanoi on `depthRev 2`, Chroma Lines on `flowRev 2`). It needs updating when any of them is built.

## Box Six: fix the ladder first

The known red guard is `logic-1-steps` in the release review (`docs/consolidated-investigations.md`). Killer Sudoku's great-bot means rise from Normal to Expert (177.6 / 180.5 / 182.7) instead of stepping down five points a level, and near-perfect Easy and Normal (197.6 / 198.7) break the permitted increase. The Box Six page finds two causes:
- the bots time Killer boards with the classic solver, which sees no cage steps;
- the full-speed clocks grow faster than the bots slow down.

The proposed fix is its own stamp, `sudokuRev 3`: bots timed by `killerPersonSolve`, and `fullByS` 70 / 65 / 75 / 80. A scratch estimate passes every rule; the real check re-measures it before it lands. The twist follows on `sudokuRev 4`. Separately, `scripts/logic-1-levels-check.tsx` still drives the classic board and crashes on main (a pre-existing red, not touched here). `logic-levels-check` also fails one Trail line on main.

## Scoring

Every game uses the puzzle standard with Joe's signed 30 + 20 split: a finish is 150 + speed up to 30 + a bonus up to 20 that the server counts from the moves (par, mistakes or a target met); unfinished is at most 130. Each page gives today's split beside the proposed one. Older stamps replay and score exactly as today (rule 2), and each build proves 200 on every dealt deal through the server replay (Joe's standing rule). No proof has been run here: nothing is built.

## How the examples were made

| Proved on the pictured board (scratch search, not the app's solver) | Worked out from the solution, not proved |
| --- | --- |
| Box Six (13 answers without the link, 1 with it); Safe Cracker (only one set of three slips pins the code); Tessellate (8 fillings today, 1 with studs); Polypotions (only one first pour into the vial keeps the rack sortable; par 24); Loopline (29 loops without twins, 1 with); Gridlock (joint minimum 21 by full search); Mosaic (4 pictures without the links, 1 with); Bomb Defusal (3 orders today, 1 with the state card); Lightbender (two glass layouts light all six) | Island Link, Shikaku, Regions (these examples already have one answer, so the twist only shows the idea); Slider (no finish within 6 slides after the trap, 7 not searched); Minefield (the pocket is illustrative); Integer Pyramid's twin (by hand); Ballpark; Matchmaker; Pipeline |

Each page says which applies and what the generator must prove for real deals.

**Today's frames** come from `scripts/shots/capture.ts` (practice, the fixed intro example). Box Six and Ballpark would not reach their play screen in that tool, so their "today" is the round's intro. Gridlock's practice deal needs the database, which this container can't reach, so its today and its frames answer that one call with the built-in bank's board.

**To redraw** (needs the dev server):

```bash
bun x vite dev --port 5190 --host 127.0.0.1
```

```bash
bun docs/mockups/puzzle-twists-dec-2026/source/live/run.ts <game ids>
```

`source/live/lib.ts` opens the game and holds the overlay kit; `source/live/run.ts` draws, checks and builds the sheets; each game's frames are in `source/live/games/<id>.ts`. Checks on every frame: no overlay text under 10 px, no "…", no tap target under 44 × 44 px, nothing off the screen. **All 18 games pass at both sizes.**

## Decisions for Joe

The cross-game ones first, then each game's, with the recommendation. Each page explains its own.

1. **New stamp keys** `safeRev`, `shikakuRev`, `nonogramRev`, `pyramidRev` and `ballparkRev`, as for `tentsRev`, `lampRev` and `trailRev`. Recommended: yes.
2. **Lightbender:** the glass splitter (recommended), or keep today's T and cut only the first-shot bonus to stay clear of Lamplighter.
3. **Box Six's ladder fix first** (`sudokuRev 3`): approve the bots' clock change and `fullByS` 70 / 65 / 75 / 80, and fix `logic-1-levels-check` in the same PR. Recommended: yes. Equal totals up to Hard, a difference link on Expert.
4. **Skid's hazard cut** on `slideRev 6`, and Hanoi and Chroma Lines moving to 30 + 20 (`towerRev 3`, `flowRev 5`). Recommended: yes.
5. **Slider:** a padlock is spent for good once it shuts; the final-row swap opens when every row but one reads a word (it opened on four locked rows, impossible with two padlocks). Recommended: yes to both.
6. **Island Link:** refuse a bridge that would overfill the reef. Recommended: yes.
7. **Shikaku and Regions:** show a broken chain red at once; Expert's apart chain and chain of three; Regions uses equal sizes, not one apart. Recommended: yes.
8. **Mosaic:** copy and mirror links on Normal; row-to-column links on Expert only. Recommended: yes.
9. **Minefield:** deal pockets that only a scan can settle (without them the scanner changes nothing); 2 scanners on Normal and Hard, 3 on Expert. Recommended: yes.
10. **Safe Cracker:** opening a slip is a server call (so the clue can't be read from the page); five slips on Normal; "sharp picks" pays 10 at two codes left. Recommended: yes.
11. **Pipeline:** water at 1 s a step on Normal; a spill drains and retries (ends the board on Expert only). Recommended: yes.
12. **Tessellate:** a loose stud is allowed while working (red ring, scored lower); one stud pair on Easy; clean joins is the only bonus. Recommended: yes.
13. **Gridlock:** both cars wait at their gates (letting one drive out makes boards easier); deal only boards whose joint par is at least 3 above the gold car's alone; a third car on Expert. Recommended: yes.
14. **Polypotions:** Undo gives the vial its pour back; Expert's hidden layers go, replaced by a second spare sealed to one colour. Recommended: yes.
15. **Loopline:** twins replace numbers; both-or-neither on Normal, "exactly one" on Expert; show a broken twin only when its other side is settled. Recommended: yes.
16. **Integer Pyramid:** two linked pairs a round; one stone fills both pyramids; the compact twin with tap to swap on every phone; a crack in the twin counts against clean. Recommended: yes.
17. **Ballpark:** three pins for the round; exact values on Easy and Normal, rounded on Hard; the bonus counts numbers within the 3 % band. Recommended: yes.
18. **Matchmaker:** a peek shows a row on Normal, a column on Hard; hold two on Normal, one on Hard and Expert; on Expert only a memory match earns a peek. Recommended: yes.
19. **Bomb Defusal:** the switch (not the light) changes state; the bonus is "no reset 20", with resets logged in the answer; Hard's switch that moves back. Recommended: yes.
