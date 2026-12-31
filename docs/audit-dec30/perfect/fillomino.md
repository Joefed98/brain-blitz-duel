# Regions · seventh in the fixed ten

## Reset and Undo · scoring follow-up

### Before the repair

The [original reproduction](#a-restored-mistake-can-cost-twice) below scored the same five-point mistake twice. A stroke in row 1, column 5 of Normal seed 41 puts a 1 beside another 1. Reset clears the board. An immediate Undo puts the original 1 back. A fast finish should still earn 195. Painting a second 1 by hand after Reset should still give 190.

Revision 4 infers Undo whenever the new board is identical to the one before the latest change. When only one entry has been painted, Reset itself looks like Undo. The server pops the only saved board and charges for restoring it. A string of boards alone cannot distinguish this from deliberately repeating the error.

I will put a record of Undo in the draft on `fillominoRev=5` and make the server check it against the immediately preceding position. No points are refunded. Plain strokes, including a deliberate repeat, stay chargeable. Deal the same boards and keep the clocks, bonuses, controls, layout and art. Revision 4 and earlier will keep their exact replay paths.

Before editing, I saved an independent comparison outside the repository. It covers 352 deals across four levels, 32 each of revisions 1, 2 and 3 and 256 of revision 4. For each deal there are ten answers with both room and Practice results. I will compare all 7,040 complete grades, plus the private and public deals. This includes uncompleted boards, a finish without a timeline, single and repeated errors, a draft with a trailing marker, timed solves and a late finish.

### Stamp lines

Only the live revision and Practice signature change. The earlier recorded grades and the clock, size and level assertions stay in place.

`scripts/regions-agreed-check.ts`

```diff
-    ok(p.fillominoRev === 4 && p.size === L.size && p.timeLimitMs === L.timeLimitMs && L.timeLimitMs <= 120_000 && p.levelFullByS === L.fullByS, `${at}: stamp, size and clock`);
+    ok(p.fillominoRev === 5 && p.size === L.size && p.timeLimitMs === L.timeLimitMs && L.timeLimitMs <= 120_000 && p.levelFullByS === L.fullByS, `${at}: stamp, size and clock`);
```

`scripts/logic-agreed-b-legacy-check.ts`

The check's introduction now counts both games that moved up twice. The 16 Regions records use revision 3 and the 16 Hanoi records use revision 2. None of those records changed.

```diff
- *   3. A game with an agreed stamp deals it now, one above the recorded one (two for Hanoi), and nothing stays pinned.
+ *   3. A game with an agreed stamp deals it now, one above the recorded one (two for Hanoi and Regions), and nothing stays pinned.
```

```diff
-const LIVE_STAMP: Partial<Record<LegacyType, number>> = { tower: 4 };
+const LIVE_STAMP: Partial<Record<LegacyType, number>> = { tower: 4, fillomino: 5 };
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "fillomino": "fillominoRev=4 puzzleScoreRev=3 speedPar=1",
+  "fillomino": "fillominoRev=5 puzzleScoreRev=3 speedPar=1",
```

The prior demo is `fillominoRev=4 puzzleScoreRev=3 speedPar=1` · digest `d6a037bc7f75ab4e` · 4 clips. Keep the file byte for byte in the demo history and use the same lesson for the new stamp. The lesson already shows Undo. No stored play changes.

### Explicit Undo on revision 5

A new Undo draft is the grid with one trailing `u`. Reset, erasing and painting still send the grid. The server keeps positions in order. To undo a change it requires the exact canonical grid that stood immediately before that change, including all the givens, and the marker. A stray marker cannot hide a new error or jump to an older position. When time runs out after Undo the stored answer is still the plain grid. The recorded timeline carries the action. No score travels with it.

The same small history helper still infers Undo from the previous grid for older Regions, Crowns and Loopline. The new test for an explicit Undo is enabled only by the stored Regions revision. The existing deal-era switch keeps old generators on revision 4 or earlier. The grade never checks that switch.

### Playing through the controls

**Pass** · On Normal seed 41 I completed seven paths in Chromium at 390 × 844 with touch emulation and 1440 × 900 with a mouse. I ran each on both stamps, 28 finishes in total. I checked the number restored on the board, the actions recorded and the scores returned by both graders. The harness used a controlled clock to hold speed points constant.

Each row starts by putting a 1 next to the given 1. After the listed actions, I cleared the error if still present and finished the same solution.

| Next actions | Revision 4 | Revision 5 | Undo markers on revision 5 |
|---|---:|---:|---:|
| Clear | 195 | 195 | 0 |
| Reset, Undo | 190 | 195 | 1 |
| Reset, paint the mistake again | 190 | 190 | 0 |
| Clear, Undo | 190 | 195 | 1 |
| Reset, Undo, Reset, Undo, Undo | 185 | 195 | 3 |
| Undo, paint the mistake again | 190 | 190 | 1 |
| Reset, Undo, clear, paint the mistake again, Reset, Undo | 180 | 190 | 2 |

### Deal and score checks

- **Pass** · [Every board through both graders](../../../scripts/audit-dec30/fillomino.ts), `bun scripts/audit-dec30/fillomino.ts --all`. I found all eight orientations of each of the 210 bank entries in live room deals. All 480 Easy, 480 Normal, 480 Hard and 240 Expert boards reached 200 for a fast solution entered one cell at a time. Repeating a seed dealt the identical board. Public halves held no solution. Revision 4 and 5 deals differed only in the stamp.
- **Pass** · The same 1,680 comparisons gave 195 for a single mistake, 195 after Reset and Undo, and 190 for deliberately making it again. The corresponding unmarked revision 4 replay gave 190. Seed 41 at every level also covered a second Reset, a malformed Undo attempt, a skipped position and time expiring immediately after Undo.
- **Pass** · On 100 seeds at each level both graders still charged 5, 10 and 15 points for deliberately painting the same error once, twice and three times.
- **Pass** · A byte comparison with `e94f3dd17` matched all 352 old public and private deals and all 7,040 complete grades described above. `logic-agreed-b-legacy-check` passed all ten runs through `repeat-check`.
- **Pass** · `staged-demos-check fillomino` (165). The revision 4 file is unchanged in [the archive](../../../scripts/fixtures/staged-demos-history/fillomino.fillominoRev-4.json). The new [recording](../../../scripts/fixtures/staged-demos/fillomino.json) has the same public example apart from the stamp and the same four clips. Digest `647ab13a1f8b5fee`, 17.3 s. `staged-demos-watch` passed at both sizes. The 375 × 667 sheet flagged a difference in the outer tray compared with the 390-wide reference. I could see the full grid, tools and buttons on the sheet. The 390 × 844 run reported no difference.
- **Pass** · I also used 32 deals per level where a move broke a link without making any region too large. I checked the reset, a genuine restoration, a second Undo, repainting and the malformed suffixes `uu` and `x`. All 1,536 grades across room and Practice agreed. Only an exact restoration with the single `u` can use the Undo path.
- **Pass** · Eight more solves through the stage controls, one with a mouse and one with emulated touch per level, reached 200. Comparing 375 × 667, 390 × 844, 1280 × 800 and 1440 × 900 on all four levels matched all 852 cell and 144 tool rectangles. The smallest measured cell number was 22.04 CSS px. `desktop-layout-check` passed the Regions screen. `countdown-frames-check` passed 18 checks and `countdown-preview-check` passed 15.

### Further checks for this revision

- **Pass** · `regions-agreed-check` ran ten times in each of its four parts through `repeat-check`. All 40 passed. `logic-agreed-b-legacy-check` passed ten of ten after the live revision change and a further ten of ten after updating the count in the comment. No timeouts.
- **Pass** · `fillomino-check`, `regions-rev3-check` (248), `logic-overhaul-2-check` (168), `logic-levels-check` (843 at full depth), `standard-timeline-check`, `logic-demos-check` (112) and `logic2-demos-check` (30). For the other two users of the shared history function, `queens-agreed-check` (2,708) and `loopline-agreed-check` (13,567) passed.
- **Pass** · `practice-bests-check`, `game-guide-check`, `game-catalogue-check`, `game-controls-check`, `desktop-buttons-check`, `puzzle-surface-check` and `design-lint-check`. The surface check looks at source and markup. The size comparisons above checked the rendered boards.
- **Pass** · `practice-stamps.ts --check`, `game-guide.ts --check`, `game-catalogue.ts --check` and TypeScript diagnostics for the nine changed source and audit files. The guide, demo, gameplay page and brief use the same rule. The controls and tile depict the same board as before.

### History check at handoff

**Pass** · I tested all sequences of one to six actions on a two-cell model at each level. On seed 41 I picked two blanks next to given ones that do not themselves touch. Each can be painted with a 1 or cleared. A new placement always breaks a rule. The expected charge count is just the number of new placements. I offered Reset when there was something to erase, and Undo whenever the history was nonempty. The test finished each sequence by clearing any entries and playing the correct solution.

Both room and Practice replay agreed with that count and the expected score in all 6,432 histories, or 12,864 grades. This includes 1,184 histories with Reset immediately followed by Undo, 232 ending on that pair before cleanup and 1,896 with more than one Undo. This covers every path in that small model. The separate bank test covers all boards.

The rest of this note records the earlier performance work on revision 4. Its comparison of Reset with a new stroke explains why the revision changed.

## Before the performance changes

The first sweep took 4,698 ms to reach play at 390 × 844 and 4,622 ms at 1440 × 900. Shared launch work reduced those to 3,562 and 4,387 ms. The longest desktop start frame rose from 698 to 879 ms in those runs. Mean live frames went from 21.8 to 26.8 ms at 390 and from 35.3 to 22.6 ms on desktop. Input was 39 → 35 and 33 → 25 ms. These are quick Chromium observations on the same Normal board. They cannot distinguish an expensive region update from unrelated work.

I put counters in a separate copy of the shared browser build. They count executions of the cell renderer and of the function that finds connected groups. DOM changes alone miss work React throws away. The count did not affect the timing runs.

- Six clock updates with the Normal board at rest built 294 cell descriptions and found the groups 30 times. Changing tools four times did the same work. No number or region changed in either test.
- On desktop, six cursor moves built another 392 cells and ran the grouping function 40 times. At most the old and new cursor squares need different art on each press.
- Painting one cell built 98 cells and ran the grouping function 15 times. An erase built 147 and ran it 18 times. An ordinary two-cell drag built 245 and ran it 35 times. Each 7 × 7 measurement matched on the desktop and touch paths.
- The visible controls, text and numbered cells fit the 375 × 667 and 390 × 844 Normal captures. The cells already stretch to fill the space below the HUD. Preserve the board, pad, placement, numbers, links and border paths.

Before changing the board I saved its full geometry at 375 × 667, 390 × 844, 1280 × 720 and 1440 × 900 on all four levels. This covers 852 tiles and 144 buttons. The Normal board measured 365 × 451, 380 × 628, 486 × 514 and 560 × 687 px, respectively. The smallest measured number on the grid was 22 px. No measured tile or button extended outside its area.

### An intermittent Reset problem

The stage specifies Reset as one undoable step. On the reference Normal deal, drag 4 across squares 3 and 4 (zero-based indices), Undo, then paint and clear square 3 twice, once with 4 and once with the eraser. Paint 4 there again. Reset shows six moves. Undo returns the counter to five but can leave the square blank. I reproduced this with the controlled clock using a mouse and emulated touch. Two runs per input failed. Twelve isolated resets on the normal browser clock passed, as did 36 more with zero to 90 ms of added delay. Speed alone does not predict this.

Reset queues a history update whose callback reads the mutable board. Immediately afterwards the stage clears that same reference. An update that React runs later can therefore save the cleared board as the undo target.

On the normal clock the complete sequence then succeeded twice with the mouse and twice with emulated touch. To find the difference I logged the value as the update was queued, the moment the board was cleared, and the value read inside the queued update. With the controlled clock, the update entered with 4 on square 3, Reset cleared the board, then the updater read only zeros. Undo accepted the input and took a move off the counter, but had no entry to restore.

## Plan

- Save a copy of the entries before queuing the existing Reset history update. Leave normal strokes, the Undo stack order, the number of moves, the error charge and the grade alone. This repairs delivery of the existing undoable reset.
- Keep a single view of the connected groups per board for the edge paths, fills, links, spoken status and effects. Separate it from the moving cursor and the number pad. Retain the existing immediate per-stroke calculations where events can arrive between renders.
- Update only the cells whose visible state changed. Preserve every number, link, completion colour, edge, sound and dropped tile. Compare rendered results for a partial board, filled board, oversized group, keyboard cursor, win and loss against the previous version.

## What changed

Reset now copies the entries before queuing a history update, just as a stroke does. The copy stays in history even if React runs the updater after the clear. Undo can then restore the board that was on screen. This implements the existing one-step Reset. There is no change to the controls, the drafts a move emits, the clock or any grading code.

The stage groups the visible numbers once per board for the tile colours, gold borders, link badges, spoken status and effects. It keeps the pointer handlers current while reusing tiles whose contents and appearance stayed the same. A cell still changes when the cursor reaches it, a link breaks or a neighbour completes the group. The sound check still compares the live board before and after each change, including when a drag crosses several cells between renders.

### A restored mistake can cost twice

On Normal seed 41 the first row is blank, 2, 5, blank, blank, 1, 3. Paint 1 in the blank just before the 1. This makes an oversized region. Clear it and solve quickly. The expected five-point charge gives 195. Now try the same move followed by Reset, Undo, clear and the same fast solution. The 1 returns when Reset is undone. Nobody painted the error a second time.

The revision 4 timeline records successive boards without the action that produced each one. Clearing the only entry is indistinguishable from an Undo of that first entry. Restoring it looks like painting it again. The same sequence occurs if someone deliberately repeats the error. The current check for that repeated stroke expects two charges.

I used the room and Practice graders on seeds 0 through 99 at every level, always next to a given 1. All 400 deals returned 195 for one appearance of the error, 190 for two and 185 for three, with a correct fast finish. The first such pair of blank and given squares on the reference board is row 1, columns 5 and 6. This was the result on revision 4 with the original grader. The [revision 5 repair](#explicit-undo-on-revision-5) above records which action produced the board.

I also played three versions through the visible controls at 390 and 1440, finishing the same Normal deal quickly each time. Both graders agreed with each other on all six runs.

| Actions before solving | Visible sequence in the square | Mistakes | Score |
|---|---|---:|---:|
| Paint, clear | blank → 1 → blank | 1 | 195 |
| Paint, Reset, Undo, clear | blank → 1 → blank → 1 → blank | 2 | 190 |
| Paint, Reset, deliberately paint again, clear | blank → 1 → blank → 1 → blank | 2 | 190 |

I repeated the middle sequence on the original build with an ordinary browser clock. Both 1440 and 390 restored the 1 and both graders returned 190 with two mistakes. The first 390 attempt timed out finding a later number button during concurrent browser work. The same run finished on retry with its 2,200 ms lookup timeout unchanged. The scoring ambiguity predates the display repair.

## Rendering work

Same event sequence, counters in a separate browser build. The touch and mouse results agreed on all shared actions. The cursor row uses the keyboard. Both levels had the same search counts. These are counts of function calls, not durations.

| Action | Normal tiles rendered | Expert tiles rendered | Searches for connected groups |
|---|---:|---:|---:|
| Six clock updates | 294 → 0 | 384 → 0 | 30 → 0 |
| Four tool changes | 294 → 0 | 384 → 0 | 30 → 0 |
| Paint one square | 98 → 1 | 128 → 1 | 15 → 3 |
| Erase one square | 147 → 1 | 192 → 1 | 18 → 1 |
| Drag through two squares | 245 → 2 | 320 → 2 | 35 → 6 |
| Undo the drag | 49 → 2 | 64 → 2 | 8 → 1 |
| Six cursor keys | 392 → 11 | 512 → 11 | 40 → 0 |

The first arrow places the cursor. Each subsequent step redraws just the previous and new squares. Painting still runs two live checks for the appropriate sound, plus the new display. Erasing only needs the display.

## Checks

- **Pass** · Local type check of all three changed source files.
- **Pass** · Compared 798 static board drawings covering 44,024 cells with the previous renderer. Partial boards, solved boards, errors, the cursor, ghosts and both finishes matched. On 606 board states the shades, completed and oversized groups and spoken link text also matched. The comparison included both the precomputed live display and the standalone boards used outside play.
- **Pass** · The 16 size comparisons matched the original board, tiles, tool and action buttons, and measured numbers exactly. No measured overlap or overflow. The art, demo actions and guide still fit the same controls. The brief and game page now mention that Reset takes one undo step.
- **Pass** · `fillomino-check` on 140 generated boards, 40 solver comparisons and 1,000 shade tests with 22,608 adjacent pairs checked.
- **Pass** · Eight controlled-clock UI solves on the four levels with the mouse and keyboard or emulated touch. All eight submitted answers scored 200 in room and Practice grading. Every solve checked the previously failing Reset then Undo, an earlier whole stroke, tap to clear, the eraser, fixed givens and intermediate boards, including link text, broken badges, shades and borders. The desktop runs used arrows, S, number keys, Enter, Delete and Space. A separate four-run replay on the ordinary browser clock matched all ten intermediate boards each time.
- **Pass on recheck** · The general geometry comparison reported four extra measured rectangles because the earliest Normal reference file lacked extent data. The comparison with the complete earlier captures matched all 32 board and edge rectangles, 16 arenas and 16 stages.
- **Pass** · `regions-agreed-check` at full depth (6,623 checks) including 60 Easy, 60 Normal, 60 Hard and 30 Expert boards reaching 200. `regions-rev3-check` (248), `logic-agreed-b-legacy-check`, `logic-overhaul-2-check`, `logic2-demos-check` (30) and `design-lint-check` passed too.
- **Pass** · `desktop-buttons-check`, `game-controls-check`, `puzzle-surface-check` and the Regions part of `desktop-layout-check`. The four-size browser check matched the eight board and border rectangles and all 36 buttons on Normal.
- **Pass** · `countdown-frames-check --only=fillomino` (18 checks, 243 frames, preview in both sizes) and `countdown-preview-check --only=fillomino` (15 checks).

## Intermediate results before changing shared effects

<details>
<summary>Regions board changes alone, including the slower runs that prompted the style trace</summary>

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 4698 → 3562 → 3501 | 638 → 271 → 261 | 21.8 → 26.8 → 25.4 | 39 → 35 → 34 |
| 1440 × 900 | 4622 → 4387 → 4421 | 698 → 879 → 979 | 35.3 → 22.6 → 21.7 | 33 → 25 → 12 |

### Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3782→4301 | 361→841 | 18.8→21.8 | 35→32 | 6235→7440 | 1855→2490 |
| 1440 × 900 | 3505→3571 | 364→242 | 39.4→23.5 | 91→17 | 6545→8020 | 4220→2820 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 30.0→23.6 | 75.0→58.3 | 76.0→82.0 | 4445→3308 | 2029→1164 | 1611→1400 |
| 1440 × 900 | 22.8→22.4 | 58.4→49.9 | 52.8→78.4 | 3472→3489 | 1515→1273 | 1248→1445 |

In all eight action runs the chosen tool, every painted number and the count of completed outlines agreed at all eight checkpoints. These covered a drag, Undo, three taps, erasing one, Undo, Reset, restoring all three numbers and entering a new number with a different tool. The eight runs used 52 touch presses, 44 mouse presses and eight keyboard selections. No sampled gap showed a blank stage.

The single quick pass got to play faster than the original at both sizes but had slower narrow frames and a worse desktop startup gap. Comparing two pairs against shared launch work alone also showed slower starts, especially at 390. During the actual edits, script time and P95 frame intervals fell at both sizes. Desktop layout time grew by 197 ms across the sample. Median input was worse by 6 ms at 390 and 25.6 ms on desktop. The cheaper render counts do not by themselves demonstrate a faster response to every action.

#### Additional comparisons with the original sweep

I ran 4 alternating pairs per size against the first 39-game build. Each cell is the median in milliseconds. CPU counts Chromium process time across cores, so it can exceed wall time.

| Viewport | Play | Start max | Frame | Input | CPU to first move | CPU in play |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3946→3681 | 366→326 | 21.3→19.0 | 35→34 | 7185→6500 | 2525→2035 |
| 1440 × 900 | 3928→3751 | 274→336 | 24.4→21.3 | 29→23 | 7980→7830 | 3010→2630 |

The four paired medians against the original favour the current build for Play, frame interval, input and CPU time at both sizes. The exception is the longest desktop start frame. It grew by 62 ms in the paired test.


#### Editing instead of waiting on the board

For actual moves I also compared 4 pairs at each size with the original build. Medians in milliseconds.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 4089→3851 | 21.3→22.0 | 41.7→50.0 | 72.7→76.0 | 3421→3325 | 1409→1007 | 1248→1531 |
| 1440 × 900 | 3772→3624 | 30.4→25.8 | 91.6→66.7 | 78.2→75.4 | 4351→3686 | 1963→1368 | 1508→1548 |

</details>

Each of the 16 runs completed the same eight actions, including drags, changes of tool, Reset and Undo. At 390, scripting fell by 402 ms but style and layout rose by 283 ms. The slower mean and 95th percentile there warranted a trace.

I recorded five seconds of editing with Chromium's style invalidation tracker on. This is a diagnostic run with extra overhead. In 37 updates Chromium reconsidered the style of over 200 elements, spending 1,424 ms across those updates. A typical trigger was the insertion of an effect spark. Changing two background selectors in an isolated build still produced 36 or 39 large updates. I discarded those changes.

Two causes remained outside the grid. I tested the [shared effects changes](practice-start.md#shared-effects-during-play--follow-up-found-in-regions). In a separate trace with only the background and celebration rules changed, the large updates fell to 32. Several still started when a particle joined or left the play area.

### What the trace changed

The shared work now reuses particles after their full lifetime. Visibility of the celebration layer and the colours of the page edge still follow the same screen markers. Large style updates in the five-second trace dropped from 37 to 14, taking 474 ms instead of 1,424 ms. The next build recorded 13. The [effects comparison](practice-start.md#what-changed-and-what-stayed-the-same) covers the particles, score text, overlap, reduced motion and share sheet. A further experiment with an empty element in every blank square reached 10 large updates but added 32 elements to this board and did not lower total style time. I left it out.

## Play measurements with the first particle reuse build

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after the first launch changes and after the Regions and shared effects repairs. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 4698 → 3562 → 4714 | 638 → 271 → 1091 | 21.8 → 26.8 → 31.0 | 39 → 35 → 42 |
| 1440 × 900 | 4622 → 4387 → 3586 | 698 → 879 → 378 | 35.3 → 22.6 → 42.4 | 33 → 25 → 35 |

## Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared launch work → finished Regions. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3879→3545 | 577→312 | 21.2→19.7 | 41→41 | 6270→6330 | 2545→2155 |
| 1440 × 900 | 4031→3846 | 548→517 | 42.9→38.1 | 37→56 | 8565→10380 | 4990→3910 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 25.6→20.7 | 66.7→41.7 | 71.5→69.8 | 3739→2944 | 1544→1318 | 1331→721 |
| 1440 × 900 | 31.1→28.9 | 91.7→75.1 | 94.8→70.1 | 4347→3552 | 1857→1652 | 1706→1009 |

### Additional comparisons with the original sweep

I ran 4 alternating pairs per size against the first 39-game build. Each cell is the median in milliseconds. CPU counts Chromium process time across cores, so it can exceed wall time.

| Viewport | Play | Start max | Frame | Input | CPU to first move | CPU in play |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3913→3796 | 320→534 | 22.5→18.7 | 31→24 | 7590→7180 | 2980→1810 |
| 1440 × 900 | 4133→3749 | 457→310 | 26.6→28.1 | 30→23 | 9915→8110 | 3350→3245 |

For actual moves I also compared 4 pairs at each size with the original build. Medians in milliseconds.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 4411→3916 | 30.2→24.8 | 91.6→75.0 | 81.9→96.7 | 4239→3679 | 1736→1611 | 1553→1056 |
| 1440 × 900 | 5098→3678 | 36.1→25.5 | 125.0→75.0 | 85.8→67.7 | 4718→3775 | 2123→1775 | 1670→992 |

### Checking the slow presses

In the quick run above, the third press at 390 took 1,084 ms to reach a frame. It waited 1,083 ms just to enter the listener. On desktop the third press only reached the page 1,988 ms after play began. The median of three event delays misses both problems. None of the six inputs was lost.

I ran four more alternating pairs against the original at each size, with Chromium reporting long animation frames as well. These are medians in ms. The third and fourth columns describe the start and live frames separately.

| Viewport | Play | Start max | Frame | Input | CPU to first move | CPU in play |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3675→3391 | 294→262 | 20.1→19.3 | 35→32 | 5170→4565 | 2415→1900 |
| 1440 × 900 | 3910→3352 | 370→170 | 25.3→19.2 | 26→21 | 7170→4995 | 3080→2295 |

I also repeated the eight-action editing test four more times per build at 390. The first set had shown 15 ms more input delay. On the repeat the 52 presses per build took a median 15.4→16.9 ms to enter the listener, then 61.0→40.7 ms to reach a frame. The extra time waiting before the event was still present. The board work that followed was cheaper. The same eight actions registered in every run.

Across both sets of editing tests at 390, the median of the eight runs per build was 27.1→21.9 ms for frames and 75.4→62.8 ms from input to frame. The next frame after that came at 106.9→69.8 ms. Script time fell from 1,586 to 1,437 ms and style plus layout from 1,504 to 852 ms. This and the matching board states are why I kept the change. The results do not rule out stalls on individual presses.

The final Regions browser checks also passed. `desktop-layout-check` covered the game, `countdown-frames-check` passed 18 checks across 275 frames and `countdown-preview-check` passed 15. The cutoffs, checks and recorded runs are unchanged.

## Final check after limiting particle reuse to play

The change to [limit reuse to play](practice-start.md#restricting-reuse-to-play) kept expired particles off other screens. Here is the same quick test again with the final change, in ms. Six of six presses reached the stage.

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 4698→3835 | 638→453 | 21.8→25.2 | 39→26 |
| 1440 × 900 | 4622→3296 | 698→206 | 35.3→23.4 | 33→9 |

The narrow frame time was 3.4 ms slower in that single pass. I alternated the final and original builds six times at that size. Play was faster in five pairs, frames in four. Across the six pairs the medians were 3,709→3,488 ms to first move, 308→299 ms for the longest start frame and 18.6→18.0 ms per live frame. P95 was 16.8 ms on both. All 36 presses reached the stage. The wait to enter the listener was 18.8→17.5 ms and input to frame was essentially flat at 32.6→33.2 ms. Browser CPU time went from 5,730 to 5,430 ms during startup and from 1,805 to 1,975 ms over the next two seconds. The clearer gains came while editing the board.
