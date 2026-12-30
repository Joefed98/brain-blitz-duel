# One Match · see where the spark stops

## Before editing

I want to be able to say why my choice failed. I can see who survived but the bomb that blocked the important ray is now a black spot. If I turned the loose bomb the wrong way, the answer can even circle a starting point on a board set to my losing orientation. Five small pictures and a ring do not explain how to fix it. In the intro, three blue circles already have orange lines between them. None has the arms I have to read.

### What I could reproduce

- On Normal seed 41 I dragged from the match to the middle of the bottom-left bomb, cell 20 counting from zero. In a 375 × 667 touch viewport, from (188, 532) to (51, 411), the engine lit cell 15. In the 1280 × 800 desktop viewport the same drag from (640, 632) to (465, 477) also lit 15. The 62 px head start is nearly one row. There was no stationary tap action on that bomb. Arrow then Enter changed nothing. A short hold can also be lost if no move event arrived.
- The stage accepts a choice as soon as it appears. The bombs rise into place from up to 26 px away over 26 ticks and start transparent. The live stage gate is 3.174 s from Play on the two narrow viewports. The first Normal board has nine bombs. The DOM has a menu, one canvas gesture surface, two words and a numeral. The match label and five pips are drawn into the canvas.
- Once I light a bomb all input is ignored until the automatic chain and a further 45 ticks play out. Four clear boards on Normal 41 make me wait **8 s in total**, the longest stretch **2.25 s**. Twelve Expert runs include a four-second stretch. I cannot spend any of it deciding on the next board.
- The scoring bar gives full Match left for the first **8.5 of 17 seconds** on every board. A player taking twice as long to reason can tie on every seed.

### Measured baseline

I used 12 room seeds per level starting at 41 and adding 7,919 each time. The replay logs put the final release, including any turns, at exactly the indicated time on each board. The near miss is the next best distinct attempt on board four, with four perfect boards. The one-second hunch uses the first bomb in row order with the most arms among those with no incoming arm, falling back to most arms. Every score uses the server grader.

| Level | Clears at 4 s | Clears at 8 s | At 14 s | One near miss at 4 s | Hunch | Longest in-play wait across 12 deals | Mean wait between boards, summed |
|---|---:|---:|---:|---:|---:|---:|---:|
| Easy | 200 | 200 | 170 | 179 | 78.33 | 2.75 s | 8.02 s |
| Normal | 200 | 200 | 170 | 179 | 52.50 | 3.00 s | 9.04 s |
| Hard | 200 | 200 | 170 | 181.50 | 40.08 | 3.25 s | 10.06 s |
| Expert | 200 | 200 | 170 | 181.42 | 30.50 | 4.00 s | 12.08 s |

I checked all starting points and distinct rotations on 240 boards. All had one solution. The best of both hunches, including simply taking the most arms, was 122 on Easy and 72 on Normal. The generator already rewards reading event order. Keep its openings, gaps, rotation requirement, bank of slow fuses, five boards and the same 17 s throughout. Keep the game in Practice.

I also examined all 7,668 distinct losing matches and rotations on these boards. In 3,968 a blast hit a bomb still standing, leaving a survivor further along that same line. This happened on 65 of 93 closest misses on Normal. In the remaining runs a source had no arm facing a survivor. In 289 of those cases the source was the turnable bomb. “Blocked” would be a wrong explanation on about half of all attempts. The feedback has to follow what happened on that particular board.

## Plan

Use a new revision for the way the match is aimed, the scoring window and the option to move on. Let me inspect a first hit without finding the whole solution for me. Keep the drag for a quick decision. Make the path and the final release agree. Explain a real obstruction from my own sequence before the next board. Let me skip the wait and inspect the answer more closely after the run. Separate careful and very quick clears without letting a lucky first guess beat an accurate solve. Keep the art, check the fixed geometry at both widths and on desktop, and replay the old rounds unchanged.

## What changed

**Reworked on `oneMatchRev` 2.** A fixed bomb has two speeds of play. Tap once and it shows what each arm could hit first. Trace a different bomb to compare. Tap the current one again to light it. If you can already see the route, drag straight to the bomb. The turntable still rotates with a tap. Its first hits update as it turns. Drag to light it. No preview looks beyond the first hit. In 7,908 starts and distinct rotations the preview agreed with the actual first wave every time.

The whole square counts under the finger or mouse. A release in a gap can catch a nearby rim within 0.61 squares if a second candidate is more than two board units farther away. It cannot change a hit on a neighbouring bomb. A cancel drops the match, an empty tap gives a small fading ring, and the preview and ignition use the same inverse projection. The board is present from the first live tick. Arrows visit the bombs by row or column, R turns, Esc cancels, Enter or Space lights or moves on. Buffered keystrokes are resolved in order on the simulation clock. A release carried over from the previous board cannot light the next one.

There is a hint to trace after five seconds. The first tap has a quiet tick. The real chain keeps the rising crackle and clear chord. The shorter chain takes 11 ticks per beat. Clear for 28 ticks, or leave the actual missed link up for 76. An immediate tap can move on once the start and orientation are final. A cross marks a bomb that blocked a ray or a source with no arm. A dashed line goes to the survivor. All 7,668 misses had a real example. The answer view can switch between those runs and five intact winning layouts with the starting bomb ringed and turns counted from the original deal. The matchbox still shows the three graded parts. The last board burns down into the same 3.8 s win or 3.2 s loss finish, 0.9 s with reduced motion.

The example uses the board art and the real chain. It lights the middle bomb. Its neighbour sends a blast back through the space it left. Hard demonstrates one clockwise turn. Expert adds a branch that has to vanish before the slow blast passes through. Both examples have exactly one winning start and turn. Treating the Expert coils as ordinary leaves one bomb. Reduced motion holds the first trace. The tile uses the shorter beat. Settled bombs draw with the deck in one cached layer. The ring, flame, turn and blast stay responsive. The gap cue uses shape as well as colour.

## Measured after

`bun scripts/audit-dec30/onematch.ts` compares both stamps on the same public boards. The following are paired server grades. A clear by the new mark earns 8 time points. Later clears keep earning a fraction, summed before rounding. Time saved above a cap on an early board cannot buy time on another. The clean-board and bomb weights remain 40 and 120 respectively. At all 4,084 tick values across four levels the time part was monotonic, included all 41 integer values and first reached 40 exactly at the mark.

| Level | Mark | 4 s | 8 s | Gap before → after | 14 s | Near miss at 4 s | Longest auto wait | Mean auto wait between boards, summed |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Easy | 4 s | 200 | 187 | 0 → 13 | 169 | 179 | 1.93 s | 5.55 s |
| Normal | 5 s | 200 | 190 | 0 → 10 | 170 | 179 | 2.12 s | 6.30 s |
| Hard | 6 s | 200 | 192 | 0 → 8 | 170 | 181.50 | 2.30 s | 7.05 s |
| Expert | 7 s | 200 | 196 | 0 → 4 | 172 | 181.42 | 2.85 s | 8.53 s |

On Normal seed 41 the longest enforced wait between decisions fell from **2.25 s to one tick (16.7 ms)**. The four gaps sum to 8.00 → 0.067 s if advanced immediately, 5.53 s if watched. The first input after ignition can advance. Across all 48 deals each fast clear and each near miss had the same grade watched or advanced. Mean four-second runs with all chains watched took 27.07, 28.06, 29.04 and 30.77 seconds. All 240 boards still had one solution. The one-second hunch scores were unchanged. This is still a Practice game. The marks are design targets, with no claim of human completion rates.

| Screen | First live frame (s) | Targets | DOM words | Numerals | Text area | Arena (px) | Clipped |
|---|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 3.174 | 2 | 2 | 1 | 1.16% | 375 × 599 | 0 |
| 390 × 844 | 3.174 | 2 | 2 | 1 | 0.88% | 390 × 776 | 0 |
| 1280 × 800 | 3.237 → 3.236 | 2 | 45 → 42 | 4 | 6.32% → 6.46% | 468 × 768 | 0 |
| 1440 × 900 | 3.237 → 3.236 | 2 | 45 → 42 | 4 | 4.97% → 5.08% | 526 × 863 | 0 |

The first move is available on that frame in both versions. The 26-tick fade and rise are gone. The unchanged camera still gives nine lit or traceable positions on the first Normal board, 6 to 18 across the set. The game menu and single gesture canvas still take two DOM targets. The canvas adds “Match” in play, a two or three word tip on selection or after a pause, and a brief result and advance prompt after ignition. Desktop shows the match and board in the existing side panel. Its word count includes that panel, the key guide and challenges. The positions on the wood use the same `oneMatchView`, with no new layout band.

The paired 375 × 667 touch emulation and 1280 × 800 mouse runs now both light **20 → 20**, previously **20 → 15**. I also saw the expected turn at the turntable, empty-tap cue, cancelled drag, aim while held, preview, second tap, skip, arrow selection, Escape, R, Space and a quick arrow followed by Enter on the next board. Zooming in on the short-screen finish showed the flame touching “Cleared!” and the wooden stick crossing the meter. The result now goes above the board where there is at least 64 world pixels of space, or in the match's place on taller boards. A resting match keeps its whole stem above the meter. A first pass left only a flame on Expert. I adjusted the resting height and size, then checked the plate, match and meter on 22,784 layouts. All four levels have at least 30 world pixels for the stem and 13 between its end and the meter centre. The board never changes size for this. The first and last match and the winning board were rendered at all four sizes on all four levels with no change to simulation state.

The initial screenshot harness served a favicon 404. That request does not belong to the game.

## Replays and checks run here

- **Pass** `onematch-check` (795), `onematch-200-check` (ordinary and full, 10,070 full assertions). The full run reached 200 through the server on 250 room deals at each level and 400 more rounds covering every Expert bank board in all four forms.
- **Pass** `arcade-standard-check onematch` ten times, 860 checks each. All 40 live perfect runs scored 200 on each pass. The original synthetic half-match probe still covers revision 1. The paired live test and the per-tick sweep above cover revision 2.
- **Pass** `arcade-self-replay-check 40 onematch/easy,onematch/normal,onematch/hard,onematch/expert` on the original four registered entries. A separate current-stamp comparison of 160 mixed logs passed with no flags or desync. It included 6,004 events, 479 cancels, 261 turns, 400 advances and 80 timeouts. I also checked all four arrow sequences on all 240 boards, 11,328 visits, and replayed 48 keyboard-only clears through the grader for 200. No physical device testing.
- **Pass** archived comparison, 224 revision 1 runs made with the original code. The same score, correctness and component values came back from the new grader. `replay-check` passed 19,725 checks on 757 stored runs. Appended one successful revision 2 run after the 444 existing JSON entries, preserving all prior bytes. `reveal-score-check` passed 2,202 stored rows. `arcade-fx-check` passed on direct re-run, 317,698 assertions. See [scope and initial timeouts](README.md).
- **Pass** `game-controls-check`, `desktop-buttons-check`, `game-guide-check`, `game-catalogue-check`, `practice-bests-check`, `intro-score-text-check`, `practice-goals-check`, `practice-challenge-fit-check` and `challenge-catalogue-doc --check`. Rebuilt the guide, catalogue, practice stamps, challenge description, photo, tile, poster and reveal palette.
- **Fail** `practice-challenges-check`, 3,006 pass with the two failures reproduced on the branch before any puzzle work. No change to either check. The first is due for review under Sudoku. The second belongs to another category.

```text
  FAIL sudoku.speed: 2 s later it isn't (40)
  FAIL target.countdown: finished with 30 s used, its speed part is full (30 of 35)
```

- **Pass** `demo-intro-check onematch` with and without a saved demo, including a repeat after the separate Hard and Expert examples. The 375 × 667 Expert reduced-motion example stayed on the trace. `design-lint-check`, `tile-scenes-check`, `game-page-poster-check` and `reveal-palette-check` passed. The changed-file TypeScript pass found no errors in 20 files.
- **Pass** custom Chromium runs. Normal and Expert both accepted mouse, emulated touch and keyboard interactions. On 390 × 844 the performance box printed 120 + 40 + 40 on a clear and 91 + 0 + 0 on a loss. The Expert answer toggle was 44 px tall and hit its centre at both 375 × 667 and 390 × 844. It switched from five missed links to five winning boards and displayed the correct turns, 1, 1, 1, 3 and 3. An initial capture missed the bundle manifest during a concurrent rebuild. I repeated it on a complete snapshot.
- **Pass** `difficulty-check` (69 assertions), the repeated `onematch-check` and changed-file type check after the matchstick adjustment, and the 48 local canvas renders described above.
- **Pass** `arcade-device-bottom-check onematch` and `bottom-clearance-check onematch` on the local development server, with 16 px at the foot, no control in the home-bar area and no clipped item. Six browser configurations. An earlier development warm-up stalled after hot reload. Restarting the server and warming the Practice route cleared it. The cold development function took 201 s to compile and respond. A subsequent fresh page reached the stage in 15 s from navigation. These include development overhead. Neither is the controlled Play measurement above.
- **Pass** `arcade-play-check onematch` on the narrow layout. 952 ticks in the 15 s test, 20.8 ms mean frame gap, no reported error.
- **Fail** `arcade-play-check onematch --desktop` on the development server. 957 ticks, 23.8 ms mean frame gap against 18.3 ms. No other failure. I kept the limit unchanged.

On the local built app the **desktop check also failed**, 873 ticks at 20.0 ms against the same 18.3 ms. The difference does not settle how much is due to serving the app. The drawing code already copies a settled board while the player is thinking. I did not reduce the board, the effects resolution or the test's target to pass it.

#### Staged lesson

There was no staged recording for this game.

New recording in `scripts/fixtures/staged-demos/onematch.json` · `oneMatchRev=2 puzzleScoreRev=3 speedPar=1` · `eebfc6116d794f9f` · 5 clips · 17.48 s.

“Tap to see the first hit” · “Tap again to light the chain” · “Follow each arm to the next bomb” · “A bomb stops the blast” · “Or drag the match straight there”

**Pass** `staged-demos-check onematch`, 154 checks, and the recorder's type check. Its inputs played through the live stage to 9 of 9, 5 of 10 and 11 of 11. The 5 is intentional. It lets the player see a blast that cannot reach the next bomb. The watcher tool `staged-demos-watch` failed to freeze the local browser clock at both sizes, reporting “Cannot fast-forward to the past”. Separately saved into a throwaway local database and observed the real intro without stopping its clock at 375 × 667 and 390 × 844. All five captions and boards appeared at each size. Zero missed presses reported, no page errors. The other levels have the in-game example, including turning and slow fuses. No live save.

## Approved stamp lines

`scripts/arcade-standard-check.ts`

```diff
-  { type: "onematch", field: "oneMatchRev", rev: 1, batch: "Logic" },
+  { type: "onematch", field: "oneMatchRev", rev: 2, batch: "Logic" },
```

`scripts/arcade-standard/onematch.ts`

```diff
-  rev: 1,
+  rev: 2,
-      ok((p.level ?? "normal") === level && p.oneMatchRev === 1 && p.boards.length === OM_BOARDS, `onematch: ${level} deals oneMatchRev 1 at its level, five boards`);
+      ok((p.level ?? "normal") === level && p.oneMatchRev === 2 && p.boards.length === OM_BOARDS, `onematch: ${level} deals oneMatchRev 2 at its level, five boards`);
```

`scripts/onematch-run.ts`

```diff
- * One Match (oneMatchRev 1) for the checks: the log a thumb would send to clear every board (its winning bomb, the loose bomb
+ * One Match (oneMatchRev 1 and 2) for the checks: the log a thumb would send to clear every board (its winning bomb, the loose bomb
-type Dealt = Pick<OneMatchPuzzleData, "level" | "boards" | "seed">;
+type Dealt = Pick<OneMatchPuzzleData, "level" | "boards" | "seed"> & { oneMatchRev?: number };
-  const game = oneMatchGameFor(puzzle.level ?? "normal", puzzle.boards);
+  const game = oneMatchGameFor(puzzle.level ?? "normal", puzzle.boards, puzzle.oneMatchRev);
-  const game = oneMatchGameFor(puzzle.level ?? "normal", puzzle.boards);
+  const game = oneMatchGameFor(puzzle.level ?? "normal", puzzle.boards, puzzle.oneMatchRev);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "onematch": "oneMatchRev=1 puzzleScoreRev=3 speedPar=1",
+  "onematch": "oneMatchRev=2 puzzleScoreRev=3 speedPar=1",
```

`src/lib/duel/introDemo.functions.ts` had no specific acceptance guard. Added the following import and line. A staged demonstration already follows the generated practice stamp.

```diff
+import { ONE_MATCH_REV } from "@/lib/arcade/onematch";
+  if (type === "onematch" && demo && (demo.puzzle.type !== "onematch" || demo.puzzle.oneMatchRev !== ONE_MATCH_REV)) return null;
```

`onematch-run.ts` builds input logs. It now forwards the stored revision to both simulations. No test limit or threshold, old fixture, assertion or exemption changed.
