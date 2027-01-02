# Minefield (minesweeper) on the arcade scoring standard

## minesRev 12–15: a mine locks the board (2 Jan 2027, `docs/ranked-review-jan2` 1)

Tapping every square as fast as possible, mines and all, used to score 180. Rooms now deal Easy `minesRev` 12, Normal 13,
Hard 14 and Expert 15, on the same boards:

- a mine locks the whole board for 3 seconds (`MINES_LOCK_TICKS`): taps in that time do nothing, and the board says so;
- each mine costs 15 points (`MINES_BLAST_COST`) with no floor, cleared or not: the Accuracy part first, then the rest.

The clocks are the levels' own. Every dealt board still reaches 200 by logic from its opening, and the tap-everything player
scores far below a beginner who reads the numbers (`minefield-blast-check`). Rounds on minesRev 1–11 replay as they did.

## minesRev 8–11: the accuracy score (22 Dec 2026)

The agreed gameplay page (`docs/gameplay/games/minesweeper.md`). Boards, openings, clocks and "full by" times are the
levels' own as before; only the score changed. Easy is `minesRev` 8, Normal 9, Hard 10, Expert 11 (dealt by
`src/lib/duel/logicDec22/deal.server.ts`; pinned to `preLogicDec22` the older 4, 3, 6 and 7 are dealt).

| | Max | How it pays |
| --- | ---: | --- |
| Safe squares (core) | 150 | every safe square open inside the clock |
| Accuracy | 20 | 5 less for each mine hit, down to 0; a hit costs nothing else on a cleared board |
| Speed | 30 | full by 22 / 37 / 49 / 69 s, a straight line to 0 at the buzzer |

**Not cleared (trial):** `MINES_SHARE_MAX` 120 × the share of safe squares beyond the opening, plus up to
`MINES_EARLY_MAX` 10 for opening them early (each square counts for the share of the clock left when it opened), less 5 a
mine hit, never over `MINES_UNCLEARED_MAX` 130. No accuracy or speed part is paid.

Proved by `logic-dec22-check minesweeper` (250 seeds a level: the solver clears each from its exact opening, a clean run
scores 200 through the server replay; hits, chords with a wrong flag, the uncleared sum) and `arcade-standard-check`.

## The Logic redesign (14 Dec 2026, Joe's round 3; display and input mapping only, no stamp)

The live board fills its space: no HUD row in the world (the stage's goal row, laid over a band across the top of the board's
frame (`minesGoalBand`, 34 px), carries "Clear the field" and the counters: safe squares beyond the opening, mines left
less flags, mines hit; on a computer's arena the panel lists them through the HUD painters' value channel), a 6-unit frame, and squares up to 1.25× taller than wide where that reaches
the Reveal / Flag row (`minesweeperView.ts`: `minesFitCellH` from the arena slot's box, `minesViewGeo`; a tap is mapped
back through the same geometry, `minesViewCellAt`, so what is drawn is what is tapped). The world's size therefore follows the screen; the stage publishes it as
`data-mf-world` (arcade-play-check still reads the fixed 380 × 644 spec: a change to read it is waiting for Joe). Today's cream tiles, lit and
raised on a ledge; opened squares dug into navy; a hit leaves a scorched crater (a hit still costs 5 and play goes on).
Each change is a short moment on the wall clock (a square's cover lifting, a cascade ring by ring from the tapped square,
a pennant dropping in or lifted, a mine's blast with a small shake of the board through the effects kit's `wrong`), a
fade under reduced motion. The finish is drawn on the board from the sim's state (Minefield is an arcade-stage game, so
the puzzle frame's `useBoardFinish` does not reach it): the clear turns every mine's flag gold out from the last square
dug, with sparkles, the kit's `win` particles and a "Field cleared" banner; at the buzzer every mine is shown, out from
the middle, then the flags are judged (ringed gold on a mine, struck through on a safe square) under a "Buzzer" banner.
The stage holds the finished run 1.8 s (win) or 1.5 s (buzzer) before sending it (`endHoldMs`, 0.6 s under reduced
motion); the round's clock runs on. Sounds: `docs/sound-cues/logic-redesign-minesweeper.md`. Replays, reveals and intro
stills keep the square board, with the new tiles. The sim, its deal, inputs and scores are unchanged.

## Levels from D4 (22 Nov 2026; docs/polish-plan-final/difficulty-spec.md, Joe's answer of 20 Nov)

The ladder is the **mine count on Normal's own 10 × 16 board**, the free opening shrinking as it climbs: Easy 9 (minesRev
4, 8 × 12, unchanged), Normal 16 (minesRev 3, unchanged), **Hard 26: minesRev 6** (opening 12–24, 90 s, Speed full by
**49 s**) and **Expert 40: minesRev 7** (opening 6–12, **105 s**, Speed full by **69 s**: on 120 s the great player scored Expert
within 2 of Hard; back on 10 × 16, so the squares
stay 36 px; minesRev 5's 12 × 18 drew them at about 31 px). Each is its own revision (`minesGeoFor`), so stored minesRev 2
(the old Hard) and minesRev 5 (the old Expert) rounds replay and score exactly as dealt. The deal draws a fresh seed until
its board exists (15 % of 40-mine seeds have none in 600 tries), and on every dealt seed the logic oracle tapping at the
human limits (0.25 s to react, 0.15 s a tap) reaches 200. Speed lines set from the elite bot under the human limits
(`bun scripts/pattern-logic-human-tune.ts minesweeper`): Hard reaches 200 on about half its boards, Expert on about a
third.

## Levels (15 Nov 2026, the Logic overhaul; Joe: "too-hard games: today's becomes Hard")

Normal now deals **minesRev 3**: 10 × 16, **16 mines**, opening 20–60, 90 s, Speed full by **37 s** (as Hard; Joe, 16
Nov 2026, so Normal stays a clear step below Hard). Today's minesRev 2 (20 mines, full by 37 s) is the **Hard** level,
dealt with `level: "hard"` and played exactly as before. Easy is **minesRev 4** (8 × 12, 9 mines, opening 25–40, 90 s,
full by 22 s) and Expert **minesRev 5** (12 × 18, **34 mines**, opening **8–16**, **120 s**, full by **50 s**; twelve
columns rather than 10 × 22, since the board is height-bound on a phone). Each revision's board, clock and speed line come
from `minesGeoFor(rev)`; the parts and their 200 are rev 1's; every board is dealt by the same rule (the logic solver
clears it from the opening, never a guess). Rev 1 and 2 rounds replay and score exactly as before (minefield-logic-check,
cards-board-check); logic-1-levels-check proves every level's boards and logic-1-steps-check the steps. Under human
limits (`bun scripts/logic-1-tune.ts minesweeper`, 20 deals): great 199.1 / 194.6 / 188.9 / 174.2, near-perfect
200 / 200 / 196.4 / 191.0 (Easy / Normal / Hard / Expert).

Live before the levels: **minesRev 2**, a **Logic** game with **20 mines** (13 Nov 2026, the next section). Everything from "Arcade, Cards &
Board group" down describes **minesRev 1** (30 Oct 2026, 25 mines, an Arcade game), which older rounds still replay and
score as; its parts and inputs are rev 2's unless the next section says otherwise.

**Phone fixes (15 Nov 2026, Logic game reviews; display and input only, no stamp):** the HUD's Safe chip counts the safe
squares beyond the free opening, as the reveal does ("33/87", `minesHudFigures` in `minesweeper.renderer.ts`), and its
Mines chip is the mines less the flags placed (a mine hit no longer lowers it). Flag mode and a long press only flag:
the phone sends no flag tap on a square that isn't hidden or flagged (`minesSendsTap` in `src/puzzles/minesweeper.tsx`),
so a flag tap on a number no longer chords. The sim still chords a tap on an open number in either mode (stored runs
replay unchanged); a reveal tap on a number chords as before.

## minesRev 2: Minefield in Logic with 20 mines (13 Nov 2026, Joe's decision)

Minefield moved from Arcade (Cards & Board) to **Logic** (`category: "logic"`, `arcadeRun: true`: the arcade engine,
clock and play screen, the puzzle reveal with its stored breakdown, Logic's colours; its world and effects in
`ENGINE_GAME_WORLDS`, no arcade group). Rooms, the Daily and Practice deal **minesRev 2** (`MINES_REV_LOGIC`):

- **20 mines** (12.5 % of the 10 × 16 board, 140 safe squares; rev 1's 25 were 15.6 %), the same seeded start, opening
  rule (20–60 squares) and logic-only proof (`minesBoard(seed, 2)`, `minesSolve(…, 20)`). At 20 the deal stays easy
  (2.4 tries on average, 17 at most over 300 seeds) and a board keeps about 42 deduction steps (rev 1: 52); below 18 the
  opening rule rejects most boards (the cascades run past 60) with no gain.
- The same parts: safe squares 150, no mines hit 20, speed 30, −5 a mine hit. Speed is full by **37 s**
  (`MINES_SPEED_FULL_S_V2`, the near-perfect level's median clear on rev 2's tuning seeds; rev 1's 50 s).
- Medians weak → flawless on room seeds 0–59 (`bun scripts/cards-board-bands.ts minesweeper`): 142 / 170.5 / 185.5 /
  194 / 199 / 200 / 200 (rev 1: 115 / 140.5 / 173.5 / 190.5 / 200 / 200 / 200); fresh seeds 10000–10199: 138 / 167 /
  184 / 192 / 199 / 200 / 200.
- The challenge "Sweep" reads "Clear the board within 37 s." (was 50 s).
- Rev-1 rounds replay and score exactly as before (`minesweeperGameFor(1)`; the rev-1 board of a seed is unchanged).
  Account bests and stars are kept across the stamp (practice_progress is per game).

minefield-logic-check proves the 30 rev-1 runs recorded on main (`scripts/fixtures/minefield-logic-legacy.json`) and
main's rev-1 boards, the rev-2 deal (20 mines on 1,760 seeds, the digest in `minefield-logic-deal.json`), the oracle at
200 on every tuning and fresh seed through the server replay, and the move. `pinMinesPreLogic(true)` deals rev 1 for the
checks written for it.

Shown as **Minefield** since 31 Oct 2026 (`gameNames.ts`; the id `minesweeper` and every stamp unchanged).

### minesRev 1 (30 Oct 2026, the original)

Arcade, **Cards & Board** group until 13 Nov 2026 (`src/lib/duel/arcadeGroups.ts`; its tiles took the group's `--group-cards` border). Dealt in rooms from the start. A 90 s run on a
93 s clock.

## The game

- A 10 × 16 board with 25 mines (135 safe squares; rev 2: 20 mines, 140 safe squares). The board is dealt **in the sim** from the room seed
  (`minesBoard` in `src/lib/arcade/minesweeper.ts`): a seeded start square in the middle six rows and columns, no mine
  on it or its eight neighbours (so the opening is a cascade, revealed for you), and 25 mines placed from the seed, try
  after try, until the logic solver (`minesSolve`) clears every safe square from the opening. The solver never guesses:
  a single number (all its mines found → the rest are safe; as many hidden as mines left → all mines), two overlapping
  numbers (the difference of their mines left equals the hidden squares only one sees → those are mines, the other's
  own squares safe), and the mine total. So every board is solvable by logic alone (no 50/50s). A deal is also
  dealt again unless its opening reveals 20–60 squares (left free, openings ran from 9 to 96 squares, so rooms would
  have felt very different); the median opening is 42. A board takes about 1 ms to deal; the most tries any of the
  1,760 checked seeds needed is 17 of 600.
- Everyone in a room plays the identical board; nothing random happens after the deal.
- Input (one event a tick, kind 1): `a` the square, `b` 0 reveal or 1 flag. On the phone: tap reveals (or flags, with
  the switch on Flag); the **Reveal / Flag switch** sits at the bottom within thumb reach; a **long press** (380 ms)
  flags whatever the switch says. Tapping a revealed number whose flags (and mines already hit) are all placed reveals
  its other hidden neighbours (a chord, in either mode). A flag protects its square from a reveal tap. Desktop: click,
  and F toggles the switch.
- A mine hit costs 5, the mine is marked (red square) and play goes on. The run ends when every safe square is open or
  the 90 s are up; at the buzzer the hidden mines show faintly.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Safe squares (core) | 150 | `stdLine(150, revealed beyond the opening, safe squares beyond the opening)`: a straight line, full at all of them |
| No mines hit | 20 | the same share of 20, only while no mine has been hit |
| Speed | 30 | board cleared only: `stdSpeed(30, clear tick, 50 s, 90 s)`, full by 50 s, 0 at the buzzer |

A mine hit costs 5 (`MINES_HIT_COST`). Score = `stdFinal(core + clean + speed − 5 × hits, acted)`: 0 with no input,
else held to 1…200. The help (`liveStdHelp`) lists every part with its maximum and ends "Together 200 points.".

### Assumptions (decisions for Joe)

- **The opening doesn't count.** "Share of safe squares revealed" is read as the squares *you* reveal: the opening is
  free (20–60 of the 135, median 42), so it would otherwise give every player who taps once a third of the core.
- **No mines hit pays on the core's line** (20 × the same share), not a flat 20, so one tap and quitting can't take it.
  It is a fixed share of a cap, like High Rise's perfect drops.
- **Full by 50 s**, not "about 45 s": the near-perfect skill-band median clear time on the tuning seeds is 49.7 s
  (fresh seeds 49.5 s).
- **The opening is held to 20–60 squares** (a deal outside is dealt again): not in the brief; it keeps rooms alike.

## Proof that every dealt seed reaches 200

The deal is its own proof: the solver's order (each step's first square, one tap a tick: `minesOracle` in
`scripts/cards-board-oracles.ts`) clears the board with no hit in well under 50 s. The room generator
(`generateMinesweeper`) deals only seeds whose own tries found a board (a seed whose 600 tries all failed would fall
back to `MINES_FALLBACK_SEED`'s board; it is dropped instead, and none of the checked seeds needed it).
cards-board-check replays the oracle through the server (`replayMinesweeperRun`) to exactly 200 on the 60 tuning and
200 fresh seeds and proves solvability on 1,500 more (3,000 with `--full`); arcade-standard-check replays it on 40.

## Skill bands (`bun scripts/cards-board-bands.ts`, the bots in `scripts/arcade-skill-bands/bots/minesweeper.ts`)

The bots read only what the screen shows (numbers, their flags, mines hit), find single-number deductions after a short
scan and pair deductions after a longer one (weaker players often miss them and guess after a few fruitless looks),
chord by skill, and slip onto a neighbouring square now and then. Every run goes through the server's replay.

Tuning seeds 0–59 (median, p10–p90; cleared runs; their median clear time):

| Level | Score | Cleared | Clear time | Core / clean / speed / cost |
| --- | --- | ---: | --- | --- |
| Weak | 115 (73–150) | 0/60 | — | 111 / 12 / 0 / 0 |
| Average | 140.5 (111–166) | 3/60 | 86.3 s | 136 / 16 / 0 / 0 |
| Good | 173.5 (138–185) | 41/60 | 78.5 s | 150 / 20 / 4 / 0 |
| Great | 190.5 (182–197) | 58/60 | 61.5 s | 150 / 20 / 20.5 / 0 |
| Near-perfect | 200 (195–200) | 59/60 | **49.7 s** | 150 / 20 / 30 / 0 |
| Elite | 200 (200–200) | 59/60 | 43.2 s | 150 / 20 / 30 / 0 |
| Flawless | 200 (200–200) | 60/60 | 28.3 s | 150 / 20 / 30 / 0 |

Fresh seeds 10000–10099: weak 104 (74–144), average 135.5, good 171, great 189, near-perfect 200 (clear 49.5 s),
elite 200, flawless 200. Medians rise level by level; the top three meet at 200 because the full-by time is the
near-perfect median clear time (the p10s still separate them: 195 / 200 / 200).

## Look

A slate board in a dark metal frame with four corner screws over a faint hexagon background; covered squares bevelled
(light top and left, shadow bottom and right), revealed squares recessed; numbers 1–8 in distinct colours with a soft
glow; red pennant flags; a gold ripple on the last square revealed (a wide one when the board clears); a hit flashes
white. HUD chips across the top (MINES left, SAFE n/135, HITS); no instruction text at the bottom. The board is painted
into a device layer keyed on the squares (`deviceLayer`), so a frame is one blit plus the effects. Tile icon:
`public/tiles/minesweeper.webp` (bevelled squares, a flag and a mine on the hex background).

## Checks

cards-board-check (the deal, solvability, the oracle's 200s, the rules, the deal digest), arcade-standard-check (entry
`scripts/arcade-standard/minesweeper.ts`), arcade-room-identity-check (`scripts/room-identity/minesweeper.ts`: the deal
is the same whatever is tapped), arcade-self-replay-check (entry `minesweeper`), replay-check (a great-bot run in
`replay-runs.json`), arcade-fx-check, tile-scenes-check, round-max-check, category-pool-check. The intro shows a still
(no demo recorded).
