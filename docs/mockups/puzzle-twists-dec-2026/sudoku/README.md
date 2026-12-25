# Box Six · Linked cage totals

**Verdict: strong.** A pair of digits can fit every row, column and box and still be wrong, because its cage's total has to equal a linked cage's total that isn't shown either. In the pictured grid, 1 and 2 in the top cage are allowed by everything on the board, but three different digits can never make 3.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Fix first: the level ladder

**The red guard:** `logic-1-steps` (release review, [consolidated-investigations.md](../../../consolidated-investigations.md) "Confirmed red checks", and [consolidated-decision-summary.md](../../../consolidated-decision-summary.md) row 2). On Killer Sudoku (`sudokuRev 2`), the great bot's Normal / Hard / Expert averages are 177.6 / 180.5 / 182.7. They go up instead of stepping down at least 5 points a level. The near-perfect bot's Easy / Normal are 197.6 / 198.7, above the permitted 0.5 increase. I re-ran `bun scripts/logic-1-tune.ts sudoku` here and got the same figures (Easy great 180.4).

**Why it happens (two causes):**
1. **The bots don't see the cages.** The tune's Box Six kit (`scripts/puzzle-fairness/kits-logic.ts`, `sudokuKit.play`) times a board as 3.5 s a blank plus 9 s for each advanced step, counted by the classic solver `sudokuLogicSolve(givens)`. On a Killer board the givens are 8 / 3 / 1 / 0, and that solver counts no advanced steps on any level (it reads 0.7 / 0 / 0 / 0). So to the bots, Hard and Expert are Normal with two or three more blanks. The Killer generator's own person solver, `killerPersonSolve`, counts 0 / 0.2 / 5.2 / 8.1 advanced steps on the same 20 deals.
2. **The clocks grow faster than the bots slow down.** `KILLER_LEVELS` (`src/lib/duel/killerSudokuLevels.ts`) sets `fullByS` to 60 / 70 / 80 / 90. Each level gives 10 s more of full speed, while the bots take only about 7 s longer. So the harder levels score higher.

**Settings alone can't fix it.** A scratch trial graded the same 20 deals a level with the stamped `killerFullByS` overridden. Today's bots on 65 / 70 / 75 / 80 give great 182.8 / 177.6 / 177.8 / 176.2, still flat. Even 70 / 55 / 40 / 25 only reaches 185.4 / 172.4 / 168.2 / 164.2: Normal to Hard is 4.2, short of 5, and Expert becomes unscoreable.

**Proposed fix (lands before the twist, on its own stamp `sudokuRev 3`):**
1. **The bots' clock (a tool change; Joe sees the before and after first, per the standing rule).** For a Killer board, `sudokuKit.play` takes its advanced steps from `killerPersonSolve(givens, cages, { trials: true })`. It uses the person model's weights, which `killerPersonSeconds` already uses: 4 s an advanced step and 8 s a trial. Today's sudokuRev 1 boards keep `sudokuLogicSolve` exactly as now.
   - Before: `SUDOKU_BASE + (sudokuLogicSolve(givens).advanced * SUDOKU_ADVANCED) / blanks`
   - After (Killer only): `SUDOKU_BASE + (person.advanced * 4 + person.trials * 8) / blanks`
2. **The ladder:**

| Level | givens | cages | person band (advanced, trials) | clock | `fullByS` today | `fullByS` proposed |
| --- | --- | --- | --- | --- | --- | --- |
| Easy | 8 | 2–3 | 0, 0 | 120 s | 60 | **70** |
| Normal | 3 | 2–4 | 0–2, 0 | 120 s | 70 | **65** |
| Hard | 1 | 2–4 | 3–9, 0 | 120 s | 80 | **75** |
| Expert | 0 | 2–5 | 7–99, 0–4 | 120 s | 90 | **80** |

**Estimate (scratch trial, 20 deals a level, not the check):**
- **Method:** the bots' step times were stretched by the new model's ratio, then graded by the server's grader with the proposed `fullByS`.
- **Great bot:** 189.2 / 174.9 / 158.8 / 126.3. That is Easy 14.3 above Normal (at least 1 needed), then steps of 16.1 and 32.5 (at least 5 each).
- **Near-perfect bot:** 198.1 / 198.4 / 196.7 / 192.9. Every level is within 0.5 of the one before or lower, so it passes.
- **Expert:** the near-perfect bot finishes 100 % of boards, and its best tenth averages 200 (at least 75 % and 185 needed).
- **Today's settings with only the clock fix:** they still fail, because near-perfect Easy / Normal reads 198.0 / 198.7. The ladder change is needed as well.
- **This is an estimate.** Stretching step times is not the same as re-timing the kit. The build makes the kit change and runs `logic-1-steps-check` for the real figures. Hard's great bot drops a long way (to about 159), which may mean Hard's clock wants loosening once measured properly.

**A second, older red for Joe (not fixed here):** `scripts/logic-1-levels-check.tsx` crashes on `main` (`.logic-sudoku-key` not found). It still drives the old classic Box Six board, and the Killer pad's keys are `.killer-key`, labelled "1, 5 left". It needs its Box Six driver moved to the Killer board, in the same fix.

## Today and the upgrade

**Today** (`sudokuRev 2`, Killer, `depthRev 3`):
- The cream 6 × 6 grid in its teal frame, with dashed cages and their total tabs (gold with a tick when right).
- Given digits, the "This cage n of m" line, the pad with digits-left counters, and Pencil and Clear.
- Clean grid 10.

**The upgrade** keeps all of that.
- **New:** a brass chain joins two cages, and both of their tabs read **"?"**.
- An "=" medallion on the chain says their totals are equal.
- When both cages are full and equal, the tabs show the shared total in gold. If they can't match, the medallion turns red "≠".

## The rule

- One pair of cages per grid (two on Expert) is linked: the totals are equal, and neither is shown.
- Every other cage, row, column and box rule is today's.
- The "This cage" line reads "Linked cage · total not given" for a linked cage (it would otherwise give the total away).

**Cut:** nothing is points-only today. Clean grid counts wrong digits; it grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app (the round’s intro: the play screen could not be captured) | [375x667](375x667/0-today-intro.png) | [390x844](390x844/0-today-intro.png) |
| 1 | The twist: a brass chain links two cages. Both tabs show “?”: their totals are equal, but neither is given, so the sums can’t be read one cage at a time. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: read the link first. The row cage has three different digits, so it makes at least 6, and so must the top pair: not the 1 and 2 the rows and boxes allow, but 1 and 5. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: 1 and 2 in the top pair. Every row, column and box allows it, but the pair then totals 3, and three different digits can never make 3: the link is already broken. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every row, column, box and cage right, and both linked cages total 6. The tabs turn gold as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The top pair stayed 1 and 2, the row cage could not match it, and the clock ran out with the row cage still empty. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, with the linked pair’s shared total shown on both tabs. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on today's live board: the fixed intro example (Normal, 6 × 6, 3 givens, 14 cages), played with real taps.
- The linked pair is the example's own: the column-4 cage over rows 1 and 2 (total 6), and the three-square cage in row 4, columns 4 to 6 (total 6).
- **Searched:** a backtracking count in the gallery session tried every pair of cages with both totals hidden.
  - This pair gives **13 answers** with both totals hidden. Twelve of them have the top pair 1 + 2 and the row cage 9.
  - With "equal totals" there is **exactly 1**, today's answer.
- Not yet proved by the game's own `countKillerSolutions`.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | Today's Easy, with one linked pair whose cages differ in size (2 and 3 squares), so the size alone limits the total. |
| Normal | One linked pair, as pictured: the link is needed for the one answer. |
| Hard | One linked pair of same-size cages, so size gives nothing away and the link is read through the 21 rule (each row, column and box adds to 21). |
| Expert | Two linked pairs, no givens. **New:** one pair is linked by a difference ("this cage is 4 more than that one") instead of equal totals. |

## Scoring (new stamp `sudokuRev 4`, puzzle standard; the ladder fix is `sudokuRev 3`)

- **Today:** 150 + speed up to 40 (full by the level's `fullByS`: Normal 70 s) + clean grid 10, −2.5 per wrong digit.
- **Proposed:** 150 + speed up to 30 (full by the fixed ladder's `fullByS`) + **clean grid 20**, −5 per wrong digit ever entered (a server count from the digit timeline). A digit that breaks a link once its cages are full counts as wrong.
- **Unfinished:** up to 120 by the share of squares right, + up to 10 early (at most 130), as today.
- **Older stamps** (`sudokuRev` 1 and 2) replay and score exactly as today.

## Solver and proof

- `countKillerSolutions` and `solveKiller` take a link as a constraint: the two cages' running sums must stay able to meet, and they must be equal (or differ by the stated amount) when both are full.
- A grid is kept only if:
  - it has **one answer with the link**;
  - it has **two or more** with both linked totals hidden and no link, so the link is needed;
  - `killerPersonSolve`, given a link step ("the totals are equal, so the rest follows"), finishes it within the level's band of advanced steps and trials.
- The link step counts as an advanced step in the band. The bots' clock (above) reads the same count.

## Multiplayer

- **Seed and moves only:** the seed deals the grid, the cages and the link; the answer is today's digit timeline.
- **Rival progress at a glance:** squares filled (n of 36), as today.
- **The first 20 seconds:** the small known cages (3 = 1 + 2, 11 = 5 + 6) fill at once, as today.

## Decisions for Joe

1. **Approve the bots' clock change** (`sudokuKit` times Killer boards with `killerPersonSolve`, at 4 s an advanced step and 8 s a trial)? Recommend yes: without it no settings can turn the guard green.
2. **The ladder `fullByS` 70 / 65 / 75 / 80** on `sudokuRev 3`, re-measured by the real check before it lands? Recommend yes. It lowers Normal's full-speed time by 5 s.
3. **Fix `logic-1-levels-check` (still driving the classic board) in the same PR?** Recommend yes.
4. **Equal totals only up to Hard, with a difference link on Expert?** Recommend yes.
