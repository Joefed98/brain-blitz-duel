# Playthrough of the 60 puzzles

24 December 2026. Branch `claude/playthrough-puzzles-dec24`, played on commit `8bfc4c21d` of `claude/gameplay-batch-dec22`.

**15 puzzles pass and 45 had at least one fault.** No puzzle crashed, logged an error or stored 150 or more for an unfinished round. Most faults were in the answer reveal or the intro.

**All are now fixed on this branch.** Only Forage’s speed score needed a new stamp, and you approved it on 25 December. No other rule, deal, score or stamp changed.

## How it was played

Every puzzle ran in the real app (Practice) in Chromium at 375 × 667 and 390 × 844, on Easy and Expert, three ways: finished well, finished slowly, and timed out. That is 720 runs. Each run kept a picture of the start, mid-play, three moments of the finish, the performance box and the answer reveal, and compared the box and the reveal with the stored score.

The tool is `scripts/shots/playthrough/run.ts`. It plays with the repo’s own solvers and bots.

- **Slow runs that ran out of time.** On Expert, the slow player did not finish Tessellate, Pipeline, Heave, Hanoi or Codebreaker (nor Chroma Lines at 375 px, and Ascend once at each size, when a tap landed as the board shuffled). That is the tool’s pace. The same boards were finished in the quick runs, and Ascend’s in two more slow ones.
- **Games with no finish line.** Bonk, Pull! and Landing Lights run to the buzzer or a crash. 150 or more counts as a win there, by the existing rule.
- **Labyrinth Expert** was not finished in the first pass because of a mistake in the tool. It was played again after the tool was put right.
- **Found later.** The faults in Shikaku, Matchmaker, Trio’s intro, Slider’s Reset button, Tessellate’s last gems and Bonk’s rounds with several kinds of mistake were seen while the fixes were being replayed, and added to the table then.
- Nothing here was tried on a phone.

## Forage’s speed score

**The fault.** A round that reached its target and then ran on to the buzzer scored Speed 0, and its reveal said the target came at the last second. The server looks for the moment the target was reached in the round’s timed words, and the play screen never sent the times for Forage.

**The fix (`wordHuntRev 8`, your yes of 25 December).** The play screen sends them, so Speed counts from the moment the target was reached, whatever happens after. The boards, targets, rules and grader are the same as on 7. Rounds on 7 and older score exactly as before.

Three sample rounds, each played on to the buzzer (the same words at the same times, graded by the server on each stamp):

| Round | Target reached | Before (7) | After (8) |
|---|---|---|---|
| Easy, 12 words, 29 of 36 tiles lit | 88 s of 120 | 170 = 150 + 20 coverage + 0 speed | 184 = 150 + 20 + 14 |
| Normal, 8 words, 24 of 36 tiles lit | 63 s of 100 | 168 = 150 + 18 + 0 | 188 = 150 + 18 + 20 |
| Hard, 5 words, 24 of 36 tiles lit | 36 s of 80 | 169 = 150 + 19 + 0 | 199 = 150 + 19 + 30 |

In the real app, the audit’s own Easy round went from 169 to 199 and its Expert round from 162 to 192, and the box and the reveal agree with the stored score.

`forage-clock-check` proves it: 700 grades recorded on 7 before the change come out the same, stamp 8 deals the same boards, and all 808 boards reach 200 through the server’s grade.

## Shared faults

| | Fault | Seen in |
|---|---|---|
| S1 | In Practice, a piece or line still in the hand at the buzzer changes the board after the round is graded. Rooms already stop this. | Tessellate, Chroma Lines |
| S2 | A timed-out round shows one second too few in the box (“59 s of 60”) and 1 on the ring. | Double Take, Gridlock, Tessellate, Topsy-Turvy |
| S3 | A win reveal is measured while its card is still growing, so the board ends up too big and its edges are cut. | Skid, Lightbender, Pipeline |
| S4 | A reveal shrinks its board with no lower limit, so letters fall under 10 px. | Nucleus, Interlock, Slider, Forage, Codebreaker, Tents and Trees |

## Every puzzle

Seriousness: **1** the score or the result is wrong or looks wrong, **2** something cannot be read or says something untrue, **3** a small layout or wording fault.

| Puzzle | Result | Faults found | Fixed in |
|---|---|---|---|
| [Nucleus](#wordsmith) | 3 | The reveal shrinks the ring until its letters are about 5 px. The intro’s word list touches its frame and is cut at the edge. | `6d4b2de2b` |
| [Interlock](#tilegrid) | 3 | At 375 px on Expert the reveal’s tile letters are 9 px. | `e5df853e4` |
| [Slider](#wordslide) | 3 | At 375 px on Expert the reveal’s tile letters are 9 px. The word just made is printed over the Reset button for a moment. | `e5df853e4` `c64c3fdf3` |
| [Forage](#wordhunt) | 1 | **Scoring (fixed on a new stamp, see “Forage’s speed score”).** A round that reaches the target scores Speed 0 and says “Target reached 120.0s” whenever it runs on to the buzzer, however fast the target came. Easy: 263 of 75 points, 169. Also: the help names a Submit button that is not there, the reveal’s small figures are 6 px, and the intro text touches its frame. | `719f8bbad` `815c279d7` |
| Lookout | Pass |  | |
| [Roundabout](#letterwheel) | 2 | On Easy the reveal draws the crossword on its side: a different shape from the board just played. The help describes a control that is not there. One intro word is 9.8 px. | `6119fd8da` |
| Strikeout | Pass |  | |
| [Swapword](#swapword) | 3 | The intro’s line crosses its frame. | `c4ea9c9cd` |
| [Word Thief](#wordthief) | 2 | The intro’s example has collapsed to a thin strip that cannot be read. “21 of 15” and long words run out of their tiles in the reveal. Letters go on arriving while the win plays. | `8fb29776f` `f9696086c` |
| [Counterweight](#balance) | 3 | Timed out, “120 s of 120” spills out of its disc in the box. | `a791f2980` |
| [Exact](#target) | 3 | The help names buttons that are not on the screen. | the batch itself (`70772f0c6`) |
| Integer Pyramid | Pass |  | |
| [Checkout](#checkout) | 3 | The board’s numbers are under 10 px in the intro and the reveal. | `324765d50` `ec379f4cb` |
| Ballpark | Pass |  | |
| Kakuro | Pass |  | |
| [Ascend](#numhunt) | 2 | The Expert board shuffles and its dial keeps counting while the finish plays over it. The Expert intro text sits on the frame. The help points at a dial in the wrong place. | `6ba67ff71` |
| Don’t Break the Chain | Pass | *Note: The reveal’s fifth tile stands alone on a second row.* | |
| [Snap](#snap) | 2 | The reveal’s bars are cut off at both sides, “14 of 14” runs into “935 ms”, and on Expert the “Mistakes by rule” labels are printed over each other. | `8f689952e` |
| [Hundred Metres](#sprint) | 2 | The reveal’s race picture is drawn over its own key. In the intro “30 m” is cut and the marks are under 10 px. *Note: The box’s race time (10.98 s) and the header’s “Solved in 14.0 s” are two different clocks.* | `86e323e41` |
| [True Colours](#truecolours) | 3 | In the Expert reveal, words overlap the pictures in the small cards (LAMP, FLASK, SHELL). | `fb2b95033` `17a3bc07c` |
| [Double Take](#spotdiff) | 3 | Timed out, the box says “59 s of 60” and the ring shows 1, not 0 (shared, S2). *Note: The Expert reveal’s picture is small (160 px wide).* | `2d42906e2` |
| [Labyrinth](#maze) | 3 | With no keys taken, the line says “99% of the way” beside a score of 0. | `cfdc7d49e` |
| Bomb Defusal | Pass |  | |
| [Matchmaker](#pairmatch) | 2 | If the food pictures arrive too late the round is played with coloured shapes, but its reveal shows the food pictures: it looks like a different board. On Expert, “14 of 28” runs out of its reveal tile. | `e3be2f135` `4f2b0692e` |
| Common Ground | Pass |  | |
| Three Cups | Pass |  | |
| [Gridlock](#unblock) | 3 | Timed out, the box says “59 s of 60” and the ring shows 1, not 0 (shared, S2). After the last merge, every lot with a lorry logged a console error: the new look gave two of a lorry’s parts the same key. | `2d42906e2` `b5b54e227` |
| [Tessellate](#blockparty) | 1 | A piece in the hand at the buzzer lands after the round is graded: the board shows 9 of 11, the score is for 8 (shared, S1). On Expert the last gems of the finish ran off the right edge. | `d142424e6` `2d42906e2` `dda2504a7` |
| [Pipeline](#pipes) | 2 | The win reveal is not fitted and its caption is cut (shared, S3). The intro says “Hold to reverse”; the board turns a pipe back with a tap on its left half. *Note: A loss can read “88 of 88 tiles joined”: the water had not arrived. That is the rule.* | `6bb02cd65` |
| [Chroma Lines](#flow) | 1 | A line being drawn at the buzzer completes after the round is graded: the board shows 11 of 14, the score is for 10 (shared, S1). | `d142424e6` |
| [Skid](#iceslide) | 2 | The win reveal’s board is wider than its panel and the par route’s arrows are cut (shared, S3). | `e5df853e4` |
| Heave | Pass |  | |
| [Lightbender](#laser) | 2 | The same as Skid (shared, S3). | `e5df853e4` |
| [Topsy-Turvy](#gravity) | 3 | Timed out, the ring shows 1, not 0 (shared, S2). | `2d42906e2` |
| [Turntable](#rings) | 3 | The reveal’s seconds (“3 s”) disagree with the breakdown and the header (3.8 s). | `1025e41a6` |
| [Trio](#trio) | 3 | “Not reached” is cut in its reveal tile. At 390 px the intro’s line runs edge to edge of its frame. | `8f689952e` `5d958e68f` |
| [Blueprint](#blueprint) | 3 | On a loss “1 · 1 missed” runs out of its reveal tile and the card. | `8f689952e` |
| [Untangle](#untangle) | 3 | Timed out on Expert, “120 s of 120” takes two lines and spills out of its pill. | `2cb2a9034` |
| [Box Six](#sudoku) | 3 | In the reveal’s two small boards the cage sums touch the digits. | `e3b576b4b` |
| Hanoi | Pass |  | |
| [Polypotions](#tubes) | 3 | The reveal’s lower shelf is drawn over the figures below it. | `ebf11bebc` |
| [Safe Cracker](#safe) | 2 | On Easy the reveal’s clue card is drawn over its own figures and note, and the dials’ numbers are cut at the top. | `1eb2ccbfd` |
| [Mosaic](#nonogram) | 2 | The picture’s name (“Leaning tower”) runs out of its reveal tile and is cut. | `2d193f90d` |
| [Colour Flood](#flood) | 2 | On Easy the reveal cuts the board’s first and last rows. On Expert the reveal’s board is a strip 108 px wide with 3 px letters. | `9d71a4f88` |
| [Tents and Trees](#tents) | 3 | At 375 px on Expert the reveal’s numbers are 9 px (shared, S4), and a timed-out round’s board is drawn over its progress bar. | `7adc88637` `6967a245f` |
| [Shikaku](#shikaku) | 2 | On Easy the reveal draws the board on its side: 10 wide by 7 tall, where the board just played was 7 wide by 10 tall. | `c3f93e8d8` |
| [Lamplighter](#lightup) | 3 | The intro’s example touches its frame, top and bottom. On Expert a timed-out reveal’s board is drawn over its progress bar. | `d611e393d` `6967a245f` |
| Ball Tracker | Pass |  | |
| [Trail](#trail) | 3 | The intro and help say “1 to 36”. Easy goes to 25 and Expert to 49. | `0d5ff5fb9` |
| Loopline | Pass |  | |
| Regions | Pass |  | |
| [Island Link](#bridges) | 3 | On Expert a buoy is drawn through a reef’s count (“5/7”). | `331ccc5db` |
| [Crowns](#queens) | 2 | Expert’s intro says one crown in every row. The board needs two. | `4f0523a40` |
| Round Trip | Pass |  | |
| [Codebreaker](#codebreaker) | 3 | Timed out on Expert, “Time” and “120 s of 120” overlap in the box. The reveal’s row numbers are 9 to 9.8 px at 375 px, and its shelf names “Code” and “Free” 7.8 px. | `7e6e33b90` |
| [Minefield](#minesweeper) | 2 | The box says “87 safe squares”, the reveal and breakdown say 49 of 49. *Note: The first timed-out runs showed no finish or box. That was the tool jumping the clock, which Minefield’s own clock does not follow. Played again in real time.* | `c155bd449` |
| [Bonk](#whack) | 1 | The box’s parts do not add up to the score when there is a penalty: 180 + 20 beside 195, 153 + 12 beside 130. The reveal draws every lawn four holes wide (Easy is 3 by 3, Expert 5 by 6), and Expert’s figures are too small to read. The help puts the countdown above the banner; it is on it. | `cc071e1a6` `8105e79e8` |
| [Tenfall](#tendrop) | 3 | Expert’s intro says its targets start from 150. The first one dealt is 106. | `89b210806` |
| [Pull!](#clayshoot) | 3 | The help says to read a sign beside the shells. There is no sign: the next clays wait beside the two houses. | `28f3979e7` |
| [Landing Lights](#landing) | 2 | The live score in the header stays on the landings alone: 120 beside a box of 200, 53 beside 99. The reveal’s runway labels are about 8 px at 375 px. *Note: The breakdown can read “47 of 38”, because a low-fuel landing counts as two.* | `217c47a89` |

## After the fixes

The changed puzzles were played again after their fixes. Then all 60 were played again at both sizes, on Easy and Expert, quick and timed out, on the branch with the batch merged in. No crash, no console error, no unfinished round at 150 or more, and none of the faults above is left. Forage’s speed score was fixed afterwards, on its new stamp, and Forage was played again at both sizes, all three ways. After the last merge of the batch (its Practice and countdown fixes) all 60 were played once more at 375 × 667, quick, with the same result. The changed puzzles were also played the slow way once more at 375 × 667.

On 25 December the batch brought new looks for about 25 puzzles. After that merge all 60 were played once more at 375 × 667, quick. That found one new fault, a console error in Gridlock, now fixed and replayed. Four look files had clashed with fixes here; the new artwork is kept with the fixes on top, and Tessellate, Counterweight and Minefield were played again, timed out as well.

That second pass found faults in Shikaku, Matchmaker, Trio, Slider, Tessellate and Bonk that the first pass had missed. They are in the table and are fixed. My own reveal change made Bomb Defusal’s reveal resize again and again; that is fixed too (`00d63c4f7`).

### Seen, not counted as faults

- **Don’t Break the Chain** puts the reveal’s fifth tile alone on a second row.
- **Minefield, Matchmaker and Hundred Metres** show two times: the round’s clock in the header, and the game’s own in the box or reveal.
- **Pull!, Tenfall, Bonk and Landing Lights** head a lost round’s reveal with “Finished”.
- **Slider, Swapword, Forage, Checkout, Exact and Bomb Defusal** have an Expert reveal taller than the screen. It scrolls.
- **The help** quotes Normal’s numbers on some other levels.
- **Double Take’s** Expert reveal picture is small.
- **Landing Lights** can read “No close calls” above “8 near misses”. Both are right: a near miss is a red ring that lasts under a second and costs nothing.

## Checks

Run here one at a time or a few together, not as the full suite. “Fails on the batch too” means the same check was run on the untouched batch branch and gave the same failing lines.

**Asked for by name**

| Check | Result |
|---|---|
| puzzle-frame-check | **Fails on the batch too**: the same 29 lines. They are in Tents and Trees, Kakuro, Number Pyramid, Exact, Strikeout and Ascend. |
| bottom-clearance-check | 42 of the 45 changed puzzles pass. Swapword, Ascend and Crowns **fail on the batch too**, on the same background-seam lines. The first game in any run times out here while the server warms up, so Nucleus was measured again in second place, and passes. |
| theme-check | **Pass**: 593 draws of the reveals and the changed puzzles’ screens. Its rule on old colour names failed on the batch because of a name in Word Thief’s styles; that is renamed here. |
| no-wrap-check | **Pass**: 344 draws of the reveals and the word, Speed and Attention screens. |

After the merges of 25 December: puzzle-frame-check has 28 problems, the same 28 on the untouched batch. theme-check, no-wrap-check and bottom-clearance-check were run again on the puzzles touched since (Gridlock, Tessellate, Counterweight and Forage) and pass.

**answer-board-size-check, your yes of 25 December**

You approved 17 recorded sizes on two conditions.

1. *No play board is smaller anywhere.* Measured: the boards of all five games in play, on all four levels at both sizes (40 screens), are the same on this branch as on the batch, to the hundredth of a pixel.
2. *Each new reveal board is as large as its panel allows.* True for 13 of the 17, which are changed. Skid and Lightbender fill the panel’s width (319 px and 334 px). Bonk fills the width at 390, and at 375 it and Roundabout reach the bottom of their panel.

| Entry | Was | Is now |
|---|---|---|
| `iceslide 375x667 low` | `"w": 345.92, "h": 345.92` | `"w": 319, "h": 319` |
| `iceslide 390x844` | `"w": 371.57, "h": 371.57` | `"w": 334, "h": 334` |
| `iceslide 390x844 low` | `"w": 371.57, "h": 371.57` | `"w": 334, "h": 334` |
| `laser 375x667` | `"w": 348.91, "h": 348.91` | `"w": 319.89, "h": 319.89` |
| `laser 375x667 low` | `"w": 354.89, "h": 354.89` | `"w": 319.89, "h": 319.89` |
| `laser 390x844` | `"w": 371.57, "h": 371.57` | `"w": 334.81, "h": 334.81` |
| `laser 390x844 low` | `"w": 371.57, "h": 371.57` | `"w": 334.81, "h": 334.81` |
| `whack 375x667` | `"w": 249.02, "h": 249.02` | `"w": 243.05, "h": 325.97` |
| `whack 375x667 low` | `"w": 319.41, "h": 319.41` | `"w": 243.05, "h": 325.97` |
| `whack 390x844` | `"w": 340, "h": 340` | `"w": 334.69, "h": 448.88` |
| `whack 390x844 low` | `"w": 340, "h": 340` | `"w": 334.69, "h": 448.88` |
| `letterwheel 375x667` | `"w": 319, "h": 261` | `"w": 305.23, "h": 373.06` |
| `letterwheel 375x667 low` | `"w": 319, "h": 261` | `"w": 305.23, "h": 373.06` |

**Pipeline’s four lines are left as they were.** Its board is drawn in whole-pixel squares, so it stops 4 or 5 px short of the panel (315 of 319, 329 of 334): one more pixel a square would make it 322 and 336. The panel itself is filled.

| Entry | Recorded, unchanged | Drawn now |
|---|---|---|
| `pipes 375x667` | `"w": 348.91, "h": 348.91` | `"w": 315, "h": 315` |
| `pipes 375x667 low` | `"w": 354.89, "h": 354.89` | `"w": 315, "h": 315` |
| `pipes 390x844` | `"w": 371.57, "h": 371.57` | `"w": 329, "h": 329` |
| `pipes 390x844 low` | `"w": 371.57, "h": 371.57` | `"w": 329, "h": 329` |

The check was run 10 times on these five games, on the final tree. Each run drew the same sizes, none of the 13 changed lines failed, and only Pipeline did. The whole check was then run 10 times as well: the same 86 lines every time, none on the 13. It still **fails**, on Pipeline and on other games whose failures are on the batch too.

**Two recorded values follow from Forage’s new stamp, changed with your yes of 25 December**

| Check | Was | Is now |
|---|---|---|
| `scripts/forage-play-check.ts:81` | ``ok(d.wordHuntRev === 7 && …, `${level} seed ${seed}: wordHuntRev 7, the same for everyone`) `` | ``ok(d.wordHuntRev === 8 && …, `${level} seed ${seed}: wordHuntRev 8, the same for everyone`) `` |
| word-demos-check, Forage’s entry in `scripts/fixtures/word-demos.json` | `"exampleDigest":3919115177,"publicDigest":469237193`, `"wordHuntRev":7` | `"exampleDigest":3981399394,"publicDigest":2865995522`, `"wordHuntRev":8` |

Both checks pass, 10 of 10 runs each. The demo’s moves and its score (186) did not change. A Forage intro demo already saved on stamp 7 shows its still picture until it is recorded again on 8.

**Fail on the batch too, with the same lines**

attention-levels, attention-overhaul, balance-nudge, celebrations, deal-identity (whole rooms), depth-topup, depth-wordhunt, desktop-buttons, killer-sudoku-stage, logic-1-levels, logic-1-steps, logic-levels, logic-overhaul-1, logic-overhaul-2, minefield-logic, moments-decisions, moments-intro, number-depth, pattern-attention-speed-review-fixes, pattern-overhaul-demos, pattern-overhaul-flow, pattern-overhaul-iceslide, pattern-overhaul-unblock, pattern-overhaul-unblock-levels, pattern-redesign-unblock, practice-challenges, presentation-geometry, puzzle-input-tuning, reveal-beat, reveal-marker, reveal-views, room-practice-parity, score-row-other, scoring-audit-arcade, scoring-bands, scoring-rev3, scoring-targets, small-text, speed-tuning, stage-state-reload, standard-logic, standard-number, standard-pattern, strikeout-levels, word-levels-proof, word-star, wordhunt-levels.

Many of these still expect an older stamp or an older look.

**Pass**

arcade-fx, arcade-play (Landing Lights only), arcade-self-replay, ascend-agreed, ascend-discs, attention-box-lines, attention-play, blueprint, blueprint-checked, bomb-v3, brand-copy, bridges, chroma-lanes, ci-shards, clay, clayshoot-agreed, clayshoot-body, codebreaker, codebreaker-agreed, depth-ascend, depth-bonk, depth-labyrinth, depth-letterwheel, depth-matchmaker, depth-pull, depth-swapword, depth-wordslide, depth-wordsmith, design-lint, fences, fillomino, flood-agreed, flood-cycle, flood-wide, forage-clock (new, 10 of 10 runs), forage-play, forage-verdict, game-catalogue, game-guide, game-motifs, gravity-maze, gridlock-joint, haptics, help-scroll, intro-category-line, intro-score-text, killer-sudoku, landing, landing-200, laser-tower-maze, letterwheel, letterwheel-levels, logic-agreed-b-legacy, logic-current, logic-deadline, logic-dec22, logic-grid, logic-polish, logic-review-fixes, loopline-agreed, moments-group4, no-overcharge, no-side-effect-imports, no-wrap, nonogram-pair-flood, nucleus-play, number-batch, number-completion, number-gameplay, number-input, number-levels-balance-target, number-levels-checkout-kakuro, number-overhaul-checkout-kakuro, number-redesign, number-word-review-fixes, pattern-overhaul-blockparty, pattern-overhaul-blockparty-levels, pattern-overhaul-gravity, pattern-overhaul-laser, pattern-overhaul-pipes, pattern-redesign-blockparty, pattern-redesign-flow, pattern-redesign-gravity, pattern-redesign-iceslide, pattern-redesign-laser, pattern-redesign-push, play-control-clearance, polish-a, practice-bests, practice-goals, practice-progress, practice-receipt, puzzle-batch-nov, puzzle-finish, puzzle-notes, puzzle-polish-nov, puzzle-surface, queens, queens-agreed, race-lanes, removed-games, results-meter, reveal-fold, reveal-palette, reveal-reduced-fit, reveal-score, reveal-window, rings5, round-end, round-max, roundabout-play, score-bug, security-fixes, shared-box, shikaku-lightup, signature-beat, slider-play, snap, snap-agreed, sound-controls, sound-review-fixes, speed-demos, speed-levels, speed-overhaul, speed-redesign, sprint, sprint-agreed, standard-attention, standard-word, swapword, swapword-levels, swapword-play, tap-log, tap-mapping, tendrop, tendrop-agreed, tendrop-depth, tessellate-joins, theme, thief-play, tiles-rings, trail, trio, trio-short, truecolours, truecolours-200, truecolours-agreed, tubes-agreed, tubes-safe-bomb, turntable-gears, turntable-turns, untangle, untangle-legal, voice-lines, whack, whack-agreed, word-demos, word-nov7, word-overhaul, word-play-legacy, word-polish, word-redesign, wordslide-levels, wordsmith-levels, wordsmith-variable, wordthief. `tsc --noEmit` passes.


## Pictures

All at 375 × 667, as they were before any fix.

<a id="wordhunt"></a>

### Forage

![Forage](playthrough-puzzles/wordhunt.jpg)

<a id="blockparty"></a>

### Tessellate

![Tessellate](playthrough-puzzles/blockparty.jpg)

<a id="flow"></a>

### Chroma Lines

![Chroma Lines](playthrough-puzzles/flow.jpg)

<a id="whack"></a>

### Bonk

![Bonk](playthrough-puzzles/whack.jpg)

<a id="letterwheel"></a>

### Roundabout

![Roundabout](playthrough-puzzles/letterwheel.jpg)

<a id="wordthief"></a>

### Word Thief

![Word Thief](playthrough-puzzles/wordthief.jpg)

<a id="numhunt"></a>

### Ascend

![Ascend](playthrough-puzzles/numhunt.jpg)

<a id="snap"></a>

### Snap

![Snap](playthrough-puzzles/snap.jpg)

<a id="sprint"></a>

### Hundred Metres

![Hundred Metres](playthrough-puzzles/sprint.jpg)

<a id="pairmatch"></a>

### Matchmaker

![Matchmaker](playthrough-puzzles/pairmatch.jpg)

<a id="pipes"></a>

### Pipeline

![Pipeline](playthrough-puzzles/pipes.jpg)

<a id="iceslide"></a>

### Skid

![Skid](playthrough-puzzles/iceslide.jpg)

<a id="laser"></a>

### Lightbender

![Lightbender](playthrough-puzzles/laser.jpg)

<a id="safe"></a>

### Safe Cracker

![Safe Cracker](playthrough-puzzles/safe.jpg)

<a id="nonogram"></a>

### Mosaic

![Mosaic](playthrough-puzzles/nonogram.jpg)

<a id="flood"></a>

### Colour Flood

![Colour Flood](playthrough-puzzles/flood.jpg)

<a id="shikaku"></a>

### Shikaku

![Shikaku](playthrough-puzzles/shikaku.jpg)

<a id="queens"></a>

### Crowns

![Crowns](playthrough-puzzles/queens.jpg)

<a id="minesweeper"></a>

### Minefield

![Minefield](playthrough-puzzles/minesweeper.jpg)

<a id="landing"></a>

### Landing Lights

![Landing Lights](playthrough-puzzles/landing.jpg)

<a id="wordsmith"></a>

### Nucleus

![Nucleus](playthrough-puzzles/wordsmith.jpg)

<a id="tilegrid"></a>

### Interlock

![Interlock](playthrough-puzzles/tilegrid.jpg)

<a id="wordslide"></a>

### Slider

![Slider](playthrough-puzzles/wordslide.jpg)

<a id="swapword"></a>

### Swapword

![Swapword](playthrough-puzzles/swapword.jpg)

<a id="balance"></a>

### Counterweight

![Counterweight](playthrough-puzzles/balance.jpg)

<a id="target"></a>

### Exact

![Exact](playthrough-puzzles/target.jpg)

<a id="checkout"></a>

### Checkout

![Checkout](playthrough-puzzles/checkout.jpg)

<a id="truecolours"></a>

### True Colours

![True Colours](playthrough-puzzles/truecolours.jpg)

<a id="spotdiff"></a>

### Double Take

![Double Take](playthrough-puzzles/spotdiff.jpg)

<a id="maze"></a>

### Labyrinth

![Labyrinth](playthrough-puzzles/maze.jpg)

<a id="unblock"></a>

### Gridlock

![Gridlock](playthrough-puzzles/unblock.jpg)

<a id="gravity"></a>

### Topsy-Turvy

![Topsy-Turvy](playthrough-puzzles/gravity.jpg)

<a id="rings"></a>

### Turntable

![Turntable](playthrough-puzzles/rings.jpg)

<a id="trio"></a>

### Trio

![Trio](playthrough-puzzles/trio.jpg)

<a id="blueprint"></a>

### Blueprint

![Blueprint](playthrough-puzzles/blueprint.jpg)

<a id="untangle"></a>

### Untangle

![Untangle](playthrough-puzzles/untangle.jpg)

<a id="sudoku"></a>

### Box Six

![Box Six](playthrough-puzzles/sudoku.jpg)

<a id="tubes"></a>

### Polypotions

![Polypotions](playthrough-puzzles/tubes.jpg)

<a id="tents"></a>

### Tents and Trees

![Tents and Trees](playthrough-puzzles/tents.jpg)

<a id="lightup"></a>

### Lamplighter

![Lamplighter](playthrough-puzzles/lightup.jpg)

<a id="trail"></a>

### Trail

![Trail](playthrough-puzzles/trail.jpg)

<a id="bridges"></a>

### Island Link

![Island Link](playthrough-puzzles/bridges.jpg)

<a id="codebreaker"></a>

### Codebreaker

![Codebreaker](playthrough-puzzles/codebreaker.jpg)

<a id="tendrop"></a>

### Tenfall

![Tenfall](playthrough-puzzles/tendrop.jpg)

<a id="clayshoot"></a>

### Pull!

![Pull!](playthrough-puzzles/clayshoot.jpg)
