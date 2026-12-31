# One Match · performance and display

## Scope after the change of direction

Use [PR #1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050) for the puzzle, controls, deal, scoring and lesson. The earlier gameplay proposal on this branch was withdrawn. [Historic investigation and local checks](https://github.com/Joefed98/brain-blitz-duel/blob/c63bc9e141ee4304bbcada3efa58c5989945a7f6/docs/audit-dec30/perfect/onematch.md) refer to that discarded implementation.

**Performance finding before further work.** The withdrawn implementation averaged 23.8 ms in the desktop development check and 20.0 ms on a local production build. The limit is 18.3 ms. Both failed. Compare the original release, the incoming renderer and the final renderer with the same Chromium. Isolate drawing and compositing, check motion and input, then run the unmodified game checks. Keep the release input logs intact.

## Withdrawn example

The merged replay check failed twice on a single example. Replay and `gradeAnswer` both returned 0 against its stored 200. Two different sets of boards had used the same revision during development. The example added here by `d0df668cd` used the withdrawn boards and was never dealt to players. The owner's instruction is to remove that one entry only.

Locate it by comparing the exact bytes before and after that commit. It is run 445 of 454, labelled “Every board cleared, oneMatchRev 2 (30 Dec 2026)”. The other revision 2 example from #1050 stays. Verify that the other 453 runs and both puzzles are byte-for-byte unchanged in their original order, then grade the retained One Match runs and run the repository replay check again.

### Stored example verification

- **Pass** · Deleted exactly 2,480 bytes, including the comma, from `scripts/fixtures/replay-runs.json`. Inserting that single slice back at its old offset reconstructs the entire file from `edfffe264` byte for byte. All 442 runs from the original base survive, along with the 11 other additions and both stored puzzles.
- **Pass** · Direct `gradeAnswer` replay of the seven entries for One Match, Tight Fit and Landing Lights. Both retained One Match entries scored their stored 200, including #1050's example.
- **Fail, then pass** · `replay-check` originally failed both grades for the withdrawn example. With only that example removed, all 20,057 assertions passed over 765 runs, including 453 from this file. No assertion or threshold changed.
- **Pass** · `reveal-score-check` matched the stored score across 2,202 rows.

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

## Original release observations

These observations describe the release before either draft changed this game.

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
