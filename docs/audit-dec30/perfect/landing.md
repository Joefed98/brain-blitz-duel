# Landing Lights · choose who lands first

## Before editing

The best moment here is when two aircraft want the same approach and the second has less fuel. The player should keep a corridor free for it. A pair of crossing lines tells me almost nothing about that decision. The existing warning comes when the aircraft are already within 84 px. By then a jet and a propeller plane closing head-on can be half a second from contact.

### Where the skill goes

I flew the planner through the server on 12 room seeds per level, starting with 41 and then using `0x4c11 + 7919 × i` for i from 0 through 10. Every run scored 200. Every run also ended with aircraft still airborne. In `holdsClear`, reaching the last tick is enough for a candidate even if the aircraft never lands. The clock keeps bringing in those planes after landing points have filled.

| Level | Mean landing units / target | Full landing points at | Still airborne at 75 s | Still scored 200 with final drag omitted |
|---|---:|---:|---:|---:|
| Easy | 19.50 / 18 | 68.2 s | 2–4 | 10 of 12 |
| Normal | 33.17 / 26 | 61.7 s | 2–5 | 7 of 12 |
| Hard | 40.17 / 32 | 61.9 s | 2–6 | 10 of 12 |
| Expert | 46.42 / 38 | 63.5 s | 4–7 | 7 of 12 |

Normal gives a 1.92 point mean gap for handling all but the final arrival versus all of them. In a second comparison omitting the final *landed* plane, 3 of 12 still get 200. The mean gap there is 5.5 and includes four collisions. Once Landings is full a player can earn exactly as much for avoiding an aircraft as for landing it.

### Controls, display and round

A press clears the existing route before I have drawn anything. The release point is ignored. A flick can lose its only movement. The line runs 42 px above my finger, including with a mouse. A finger precisely on the orange threshold can leave the line 20 px outside its acceptance strip. Long routes stop taking points at 64. The desktop scheme has no keyboard mapping. A plane can be led in from the tail of the runway despite the arrow at its head. On the answer map, simultaneous prolonged encounters can be attributed to the wrong pair because the first counted warning wins.

The finish compares a count of actual aircraft with a goal in weighted units. The performance line then calls weighted units aircraft. A clean player can finish with two inconsistent accounts of the same flight. The replay cache keys on the number of arrivals, leaving two schedules of equal length on the same seed indistinguishable.

The controlled Normal capture opens the stage at 3.234 s. At one second of play there are no visible plane centres. The first enters at tick 87 on seed 41. The board reads well at both widths, with two hit surfaces including the menu, two words, one DOM numeral and a separate canvas count. Keep the existing field size, runway lights, count, fuel arc, contact-first rule and continuous survival. The intro repeats the goal and gives no hint that a path can be redrawn.

## Plan

Rebuild how a manifest is scheduled. Keep each level's landing total, score split, 75 s, plane types and limits. Require every arrival to have enough time and a proved clean route. Put a genuine choice of landing order early, before the rush. Keep Expert's two measured peaks. Show a predicted conflict at the time and place the two aircraft will meet, including during a drag. Let a player commit a fast approach or draw a slower one around it. Give the pointer, its offset line and a keyboard pilot the same rules. Check old rounds, all four server grades, the timing of the forecast, gentle and hurried gestures, the intro, last landing, finish, performance box and answer at both widths.

## What changed

**Rebuilt on `landingRev` 3.** The old planner could certify safe survival with an unfinished queue. The new one constructs a finite arrival list. Every arrival has a feasible approach, enough time for a player to draw it and a place in the landing points. The planner makes a second pass over the whole input log using the real flight rules. The deal carries the same aircraft for everyone. It never supplies the routes. There is no unique flight plan.

- A first clearance gives a newcomer a success before traffic builds. On Normal and above, the next two planes want the same strip. Both straight approaches together will cause a collision. One solution is to give the first a wide turn and clear the low tank first. The holding turn costs space and time, leaving less room for the next arrival. Easy teaches direct clearances on two strips. Hard adds jets. Expert has a helipad and two rushes.
- A tap previews a direct approach, a second accepts it. A drag can replace the route. The red cross locates a future collision, the amber mark a future five-point close call. They compare the planes on the same tick, up to eight seconds ahead, including the tick on which a plane would land. They cannot predict future arrivals or decisions. A player can cross an earlier path safely.
- Pressing leaves the current route intact. Moving more than six world pixels starts a new one. Fast clicks retain both endpoints and a release can finish the line. Either the drawn tip or the finger can meet the strip. Automatic alignment joins at the arrow and then follows the runway in the right direction. Full paths drop a shallow bend to accept the next turn. Arrows select, Enter or Space accepts, Esc cancels. A quiet tick confirms clearance. Landing, low fuel, warning, diversion and contact use their existing cues.
- The example shows the conflict, then uses the real drag and flight steps to let the low tank land first. Reduced motion holds the warning frame. An older staged example stops on its stamp. The tile uses an actual Normal flight with a low tank by the green strip. The how-to card, desktop keys, level descriptions, short rules, score line, [brief](../../design/game-briefs-dec30/landing.md) and [rules page](../../arcade-standard/landing.md) follow the same play.
- The field shows progress in landing units. The performance line keeps the signed wording “26 landed, low fuel counts 2”. The deal now stores that weight, which the server also uses. The finish achievement and answer give actual aircraft against aircraft, with low tanks called out. The traffic map traces each countable warning to its own pair. The replay cache compares the stored schedule and weight. No change to the shared frame.
- The runway sweep and searchlights still grow out of the airfield. The signed 3.9 s win and 3.4 s loss holds follow the last actionable tick, 0.9 s with reduced motion. No in-play effect waits for a tap or locks the field.

## Measured after

Reproduce both versions with `bun scripts/audit-dec30/landing.ts`. Each row uses 12 room seeds. The strong run omits just the last drag of the clean route. The perfect run sends them all. Both go through `gradeAnswer` and use the same schedule within each comparison.

| Level | Flights, including low fuel | Mean peak visible, before → after | Last landing points earned, seconds | Strong score | Perfect score | Mean gap |
|---|---|---:|---:|---:|---:|---:|
| Easy | 18, none low | 4 → 4 | 68.23 → 73.85 | 198.67 → 193 | 200 → 200 | 1.33 → 7 |
| Normal | 21, 5 low | 6 → 4.33 | 61.70 → 73.88 | 198.08 → 195 | 200 → 200 | 1.92 → 5 |
| Hard | 26, 6 low | 7 → 5 | 61.94 → 73.87 | 199.42 → 196 | 200 → 200 | 0.58 → 4 |
| Expert | 31, 7 low | 9 → 8.5 | 63.53 → 73.78 | 198.08 → 195.08 | 200 → 200 | 1.92 → 4.92 |

All 48 clean runs brought every plane home. None of the 48 omissions scored 200, down from 34. Normal now has fewer aircraft crossing at once. The early choice of approach and the need to finish every clearance do the work previously left to sheer density. The Expert check measured peaks of seven to ten with at least two distinct rushes. The clock stays at 75 s for every level. Survival, safe separation and landings retain their 50, 30 and 120 points. Faster clearances free up airspace. Cutting the corner at the cost of prolonged proximity loses five.

| Screen | First live frame (s) | Targets | DOM words | Numerals | Text area | Arena (px) | Clipped |
|---|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 3.234 → 3.231 | 2 | 2 | 1 | 1.5% | 375 × 599 | 0 |
| 390 × 844 | 3.234 → 3.231 | 2 | 2 | 1 | 1.14% | 390 × 776 | 0 |
| 1280 × 800 | 3.230 → 3.236 | 2 | 45 | 5 | 7% → 7.38% | 432 × 768 | 0 |
| 1440 × 900 | 3.230 → 3.236 | 2 | 45 | 5 | 5.53% → 5.84% | 486 × 864 | 0 |

On Normal 41 the first plane centre crosses the edge at tick 87 → 20. From Play that is **4.684 → 3.564 s** on the two narrow screens. A plane can be grabbed as it emerges, before its centre is in. The longest span without a visible centre falls from 86 to 80 ticks, **1.433 → 1.333 s**, including the final rollout when the last plane is still visible. Mean longest span on the twelve Normal deals fell from 1.435 to 1.140 s. A second after control opens, the single gesture surface has zero → one plane centre on it. The other target is the menu. Canvas progress now reads 0 / 26 instead of 0. The table counts DOM text separately. See the [method](README.md).

### Observed differences from the December sheets

Compared the [375](../../design/build-sheets-dec-2026/landing/375x667.jpg) and [390](../../design/build-sheets-dec-2026/landing/390x844.jpg) sheets with Chromium captures at both widths, including live routes, win and collision, boxes and answers. The [existing differences](../../build-dec-2026/differences/landing.md) remain the reference. The stage size, apron, runway lights, beam geometry, pointer offset, radar glass and Continue position are unchanged. The field fraction, selection, direct approach, conflict marks and timing of arrivals differ. The live score in the header is still the earned Landings part. The new Normal win has 21 actual aircraft and 26 weighted landings. A 23 s collision scored 34, so the searchlight centre, last plane positions, radar bars and result lines differ from the posed loss. The answer shows per-strip counts and the location of contact.

### Checks and evidence

- **Pass** `landing-check` (75), `landing-200-check` (1,085), full `landing-200-check` (7,205 including 200/200 room seeds at each of four levels), `attention-play-check landing` (96 current deals, 12 earlier deals and 180 earlier grades). Invalid-input and false-score probes in the 200 check were refused as intended.
- **Pass** `arcade-standard-check landing` ten consecutive times (857 per run) and `arcade-self-replay-check 40 landing/v1,landing/v2` (80 old runs). A separate comparison against the unmodified revision 2 matched score, verdict, landings, points, close calls and diversions in all 96 runs. One new revision 3 run for 200 was appended. All previous run and puzzle bytes remain intact.
- **Pass** local sequence tests. The first schedule trial missed two Expert seeds out of 250. Backtracking two assignments cleared both and all 1,000 deals across the four levels. Repeated after tuning the first three flights, 480 of 480 planned. Forecast versus actual timing agreed on 288 simulated encounters. A crossing at different times gave no warning. All 72 contested openings tested landed the low tank first on the proof route and predicted the exact contact tick on a pair of direct routes.
- **Pass** `attention-box-lines-check` (31) after an initial failure on two low-fuel examples. The stored-figure check had previously found the digit 2 in the revision. Now the actual weight is stored. The wording, validation and expected lines are unchanged.
- **Pass** `design-lint-check`, `game-controls-check`, `desktop-buttons-check`, `game-guide-check`, `game-catalogue-check`, `practice-bests-check`, `intro-score-text-check`. Regenerated the guide, catalogue and practice stamps.
- **Pass** Chromium input probes with eight touch and eleven mouse or keyboard states. Checked the direct preview, cancellation, a fast second tap, selecting the newer plane, an indirect clearance and lifting the finger on the strip. Finish probes covered 200 and a collision at both widths. Only local browser and code results are reported here.
- **Pass** `tile-scenes-check` (1,860), `game-page-poster-check` (11), `reveal-palette-check` (1,168). Recut the game photo through the tile tool, regenerated its two tile sizes and poster and ran the palette generator. The existing palette still applies.
- **Pass** `demo-intro-check landing` before and after adding the simulated detour, zero layout shift. Enacting the eight drag points in the simulation lands the low tank at tick 590 and the other plane at 935, with no contact or chargeable close call. Direct paths meet at tick 445.
- **Pass** targeted TypeScript, all 22 selected source and measurement files. The initial run omitted the Node declarations from the selected roots and found a real optional-prop error. Included the project ambient types and omitted the cancel handler on old stages. The final paired measurements match the earlier run after the signed-weight correction.
- **Pass** final win and answer screenshots on both small viewports with the signed line and the actual 21-aircraft count. Local forecast microbenchmark on seed 41 compared the entire state before and after each forecast. There were no mutations in 959 Normal and 928 Expert samples. Median calculation times were 0.061 and 0.107 ms, 95th percentiles 0.484 and 1.402 ms, longest elapsed 66 and 89 ms on a shared runner. These are individual forecast calls in Bun, not browser frame costs. The renderer caches the forecast for up to eight ticks on steady routes and two while drawing.

### Follow-up during the result review

On Normal seeds 41, 7,960 and 15,879, omitting the final low-fuel command left one low tank airborne when the round ended. All three runs scored 190 and still passed “Running on fumes” for landing every low tank. The old rule checked for at least one landing and no diversion, even though an aircraft can outlast the clock. Compare the actual count with the number dealt on revision 3. Earlier results keep their original rule.

**Fixed and verified.** The server replay counts low tanks in the stored schedule. The challenge reads that total only on revision 3 and later. All three five-of-five replays now pass the challenge and all three four-of-five replays fail it. Their 200 and 190 scores are unchanged. The [challenge catalogue](../../challenges/catalogue.md) records both rules.

- **Pass** `challenge-catalogue-doc --check`, `practice-goals-check` (9,291), and the paired replay probes for Running on fumes.
- **Fail** `practice-challenges-check` with local PostgreSQL 17. All 3,006 other assertions passed. On both the unchanged app and this branch, `sudoku.speed` and `target.countdown` fail the same two time assertions. Neither is a Landing Lights assertion. Sudoku is later in this review. Countdown is outside it. Both original lines are recorded in [shared results](README.md#practice-challenges).
- **Pass** `replay-check` (19,695 checks, 756 stored runs), `reveal-score-check` (2,202 stored rows). The long shared `arcade-fx-check` is tracked in [shared results](README.md#shared-results).
- **Pass** `arcade-device-bottom-check landing` (six configurations) and `bottom-clearance-check landing`. Both timed out on the first attempt before measuring. The development server ran out of heap. Restarted with 8 GiB and reran separately with the same limits.
- **Pass** `arcade-play-check landing` in the narrow browser layout (977 ticks, 20.3 ms mean frame gap). **Fail** `arcade-play-check landing --desktop` (1,004 ticks, 27.5 ms mean frame gap, 18.3 ms limit). No layout, input or runtime error was reported on either run. Desktop frame cost remains open for a second pass.
- **Pass** `practice-challenge-fit-check` (3,023). The practice text did not change. `attention-play-check landing` still passes after adding the low-fuel count to the result.

## Approved stamp lines

`scripts/arcade-standard-check.ts`

```diff
-  { type: "landing", field: "landingRev", rev: 2, batch: "Attention" },
+  { type: "landing", field: "landingRev", rev: 3, batch: "Attention" },
```

`scripts/arcade-standard/landing.ts`

```diff
-  ...landingInit("normal", NORMAL.arrivals, 2),
+  ...landingInit("normal", NORMAL.arrivals, 3),
-  rev: 2,
+  rev: 3,
-        const r = replayLandingRun(p, landingPhoneRun(p, dealLanding(p.seed, level, 2).events).answer);
+        const r = replayLandingRun(p, landingPhoneRun(p, dealLanding(p.seed, level, 3).events).answer);
-    const some = replayLandingRun(NORMAL, landingPhoneRun(NORMAL, dealLanding(NORMAL.seed, "normal", 2).events, { stopAt: 600 }).answer);
+    const some = replayLandingRun(NORMAL, landingPhoneRun(NORMAL, dealLanding(NORMAL.seed, "normal", 3).events, { stopAt: 600 }).answer);
-      ok((p.level ?? "normal") === level && p.landingRev === 2, `landing: ${level} deals landingRev 2 at its level`);
+      ok((p.level ?? "normal") === level && p.landingRev === 3, `landing: ${level} deals landingRev 3 at its level`);
-    const s = { ...landingInit("normal", [], 2), acted: 1, tick: LL_RUN_TICKS, landings: [{ id: 0, c: 0, kind: 0, tick: 1, fuel: 0 }], pts: 1 };
+    const s = { ...landingInit("normal", [], 3), acted: 1, tick: LL_RUN_TICKS, landings: [{ id: 0, c: 0, kind: 0, tick: 1, fuel: 0 }], pts: 1 };
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "landing": "landingRev=2 puzzleScoreRev=3 speedPar=1",
+  "landing": "landingRev=3 puzzleScoreRev=3 speedPar=1",
```

`src/lib/duel/introDemo.functions.ts` had no separate guard for an older Landing Lights recording. Added this line after the common staged-demo guard.

```diff
+  if (type === "landing" && demo && (demo.puzzle.type !== "landing" || demo.puzzle.landingRev !== LANDING_REV)) return null;
```

No changed check limits, looser assertions, exemptions or replacement fixtures. The [shared room digest discrepancy](README.md#whole-rooms) is reproducible on the unchanged baseline and also after this game. The room digest check and its data are untouched.

## Second look at the intro

The staged recording was still the revision 2 schedule. The old file failed `staged-demos-check landing` on the stamp, digest and playback gate. Keep it intact for the old deal. Record the new schedule with the same real pointer events as play. Show a direct route, the timed conflict and a detour that lets the plane with less fuel land first.

In the first version of the detour, flight 1 passed flight 5 too closely for 79 ticks. The final recording shortens the turn. It shows flights 0, 2, 1 and 3 landing in order, no crash and zero charged close calls. Flights 1 and 2 cross the warning distance for 41 ticks, closest separation 58 field units. The warning and recovery are real. No change to play or scoring.

#### Staged lesson

Previous recording preserved byte for byte in `scripts/fixtures/staged-demos-history/landing.landingRev-2.json` · `landingRev=2 puzzleScoreRev=3 speedPar=1` · `96e9892ee0bed516` · 4 clips · 18.65 s.

New recording in `scripts/fixtures/staged-demos/landing.json` · `landingRev=3 puzzleScoreRev=3 speedPar=1` · `96d401289eceb4c7` · 6 clips · 17.20 s.

“Tap a plane to preview its route” · “Tap again to send it in” · “Watch for crossing paths” · “Drag a detour to avoid a crash” · “Let the low-fuel plane land first” · “Match each plane to its strip”

**Pass** `staged-demos-check landing` (66 assertions) and type check of the recorder. A local round trip through the save function and a scratch database played every clip at both 375 × 667 and 390 × 844 in Chromium. No missed presses or page errors reported. I inspected the captions and boards at both sizes. No save to a live project.
