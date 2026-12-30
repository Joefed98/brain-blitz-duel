# Hundred Metres · #40 · Speed

## Before editing

Keep the race. Matching the beat to each bar is a better test than raw thumb speed. The player needs to see the next beat as clearly as the bar. Right now the game can tell them they tripped, then take that step back.

* Play to the outer start took 4,851 / 4,325 / 4,881 ms on the same local Normal deal in Chromium. Then a separate starter holds the runner for another **3,000 ms**. That's 7,851 ms to a legal step at the median. Two full-height halves and Menu take input. The opening has six words and two numbers at 390 × 844 (4.61% text). At 375 × 667 the sample caught Set with four words and two numbers (3.21%). Desktop has 16 words plus three numbers (3.89%). Canvas sizes are 390 × 792, 375 × 615 and 554 × 760. Keep every pixel of the stadium.
* On seed 41030 the first hurdle is at 12.75 m. The first take-off ends at 12.15 m. With steps 170 ms apart the last legal jump is at 4,889 ms. Both 60 and 120 Hz input schedules give a last frame at 4,883 ms. In two local browser runs a vertical swipe started on this exact frame at 600 px/s. Both **knocked the hurdle** even though the runner's foot was on gold. At those rates the first move of at least 24 px takes 50 or 42 ms. A tap is sent on press, then retracted on that move but only if it is still last. A second finger in the meantime leaves an extra step in the log. A mouse release with no final move is never checked. There is no pointer capture.
* The old step can play a stumble sound even if it becomes a jump. The goal says to alternate, but the engine resets the sequence after a jump, stumble or knock and actually accepts either foot. There is no cue to restart. The 320 ms flight and 350 ms stumble are the longest enforced pauses after the starter. Neither should be filled with more steps.
* The alternating desktop keys and arrows cleared ten bars and earned 200. The clock showed 10.24 s after a dip. The shared header counts the starter too, so preserve a separate race time in the answer. The box's combined 20 is the part the server stores. The split strip is useful, but the review has no way to tell an early swipe from a late one. A successful dip can hide the number of stumbles.
* `scripts/audit/perfect/sprint.ts 80` plays 80 room seeds per level, with nine hands on each, through `gradeAnswer`. The good and great hands are the repository's `sprint-kits.ts` runners (175 / 160 ms steps with 24 / 15 ms jitter and 70 / 50 ms jump scatter). The separate steady hand starts 200 ms after the gun, steps every 170 ms and aims for the middle of the strip. It dips 0.5 m, 2.25 m or never. Normal, Hard and Expert had 80 different courses each. **All Easy deals had the same five positions.**

| Level | Good → great | Mean gap | Average hand finished | Steady with best dip / early legal dip / no dip |
|---|---|---:|---:|---|
| Easy | 192.99 → 198.31 | 5.33 | 100% | 200 / 200 / 200 |
| Normal | 186.01 → 197.19 | 11.18 | 99% | 200 / 200 / 200 |
| Hard | 169.84 → 189.98 | 20.14 | 68% | 200 / 200 / 200 |
| Expert | 157.29 → 172.61 | 15.33 | 19% | 200 / 200 / 199 |

The only level where an upright finish costs a point still pays 200 on every early legal dip. The existing time targets leave 1.79 / 0.76 / 0.55 / 0.46 s in hand. These figures are synthetic. Direct races already place by verified race time. Cumulative games need this difference to count too.

## Plan

Stamp the new rules. Retain the 25 s round, the 10 ms physics, the line and the rule that you can land on either foot. Cut the second start to one short Set. Vary Easy's five hurdles slightly. Tune the harder widths and rhythm bands against completion and the best clean time against the score cap. Keep 150 + 30 + 10 + 10. Let 0.15 s of pace matter near the front. Keep sprint revisions 1 and 2 intact, including stored settings. Verify the room simulator and server on the exact same presses.

Make a short swipe count from contact. Leave the player another skill to master, planting a step and then swiping the held thumb as the strip reaches the runner. Give clear foot and take-off cues without narrowing the track. Teach both paths, including keyboard. Add useful timing feedback to the race review. Check the same edge cases again in the browser, with generated course timings on both input grids.

## What changed

The new deal uses `sprintRev=3`. A steady last metre now decides points as well as place. Press either side to start a step, then choose between three actions.

* Tap. The footfall belongs to first contact. Holding for 80 ms commits it even without a lift.
* Flick at least 14 px, at least as far vertically as horizontally, before 80 ms. The jump or dip replaces the step from the first contact. The player sees the touch immediately. The footfall waits until the intent is known, so the replay never produces a stumble that has to be taken back.
* Plant a step and keep the thumb down. Swipe as the strip arrives to jump or to dip, with both the original step and the later swipe in the log. This saves a lift. Each action is still an ordinary server-judged move, with no client bonus.

Capture follows either hand across the seam, checks the final lift and orders the two hands by contact time. A cancelled touch is discarded unless already committed. The runner waits for the decision on a swipe that began just before the line. Key repeats and keys behind a dialog do nothing. Accepted inputs survive a room reload. The beat restarts on either foot after a jump, knock or stumble.

The position shown to the player now uses the same 10 ms grid as the input test. The gold soles show the next foot. The arc drains for a landing or a stumble. A jump remains legal during recovery. The arrow under the runner first warns, then marks a legal jump or dip. A gold downward arrow is the half-second saving. The footprints pulse if the runner comes to a stop, except with reduced motion. No prompt covers the lane. The signals clear at the tape. The existing fall, line, stadium lights, half-second saving, loss and split-flap results stay in the world.

The review retains the recorded strip, splits, adjusted time, top speed and dip. It starts at the first knocked hurdle. Previous and next work through the bars, marking each on the strip. The server stores the actual take-off positions. Each miss can explain at most one bar, within 2.5 m of its window. A clearance shows the gap to the hurdle. An early or late jump shows how far it missed the legal strip. Without a matching replay, the stored clearance or knock is shown alone.

The 25 s room clock, lanes, start and verified finish are shared. A live spectator joining late still faces the original absolute 8 s lane-entry cutoff. The same deal carries Go, hurdle positions, rhythm, widths and time caps to everyone. The grader and live race both use those stored numbers. Revision 1, revision 2 and the pinned deal remain on their original rules.

## Measured after

| Level | Gold width | Rhythm tolerance | Full speed | Good → great | Mean gap | Average finishes | Steady best / wide / upright |
|---|---:|---:|---:|---:|---:|---:|---:|
| Easy | 2.6 m | 50% | 10.5 s | 185.51 → 196.35 | 10.84 | 100% | 200 / 199 / 199 |
| Normal | 1.8 m | 40% | 10.4 s | 180.59 → 194.05 | 13.46 | 100% | 200 / 199 / 198 |
| Hard | 1.4 m | 34% | 10.35 s | 170.70 → 188.00 | 17.30 | 98% | 200 / 198.30 / 197 |
| Expert | 1.1 m | 29% | 10.3 s | 159.90 → 179.06 | 19.16 | 79% | 200 / 198 / 197 |

All 80 courses per level differ, including Easy's five bars that move by up to 24 cm. All 320 steady runs made 200 through `gradeAnswer`. The slowest steady times were 10.215, 10.257, 10.262 and 10.278 s. Great hands reached 200 on 56%, 35%, 9% and 0% of those samples, respectively. A clean steady line is still possible on Expert. Hard gives up some gap as more of the good runs reach the tape. The levels now rise in order by the separation of the two hands. Speed loses ten of thirty over 1.5 s just past each target, then the rest evenly down to zero at 22 / 20 / 18 / 16 s. A knock loses a share of the ten clearance points. A stumble costs three of the ten rhythm points.

At 375 × 667, 390 × 844 and 1280 × 800 the canvases stayed **375 × 615, 390 × 792 and 554 × 760**. The pads kept **375 × 599, 390 × 776 and 554 × 744**. All three still have two halves and Menu. At Set the small layout has four words plus two numbers. After Go there are three words and two numbers, plus the brief Go call. The desktop sample including Go had 15 words and three numbers. The loaded 390 sample was taken after Go with three words, two numbers and 1.90% text. Nothing in the opening samples clipped.

The first three outer starts after editing were 9,293 / 5,818 / 6,595 ms during parallel builds. Including Set that median was 7,445 ms. The fixed idle fell from 3,000 to **850 ms**. During play a landing still takes 320 ms and a stumble 350 ms. A pending flick takes at most 80 ms on the game clock. The hands can overlap during that time. These are programmed intervals. A stalled browser can dispatch later.

To separate the shorter start from build noise, I also alternated the two bundles on matching Normal seed 41030, then reversed the order. Outer starts in ms were 3934, 4328, 5608, 4978, 4352, 11216 before and 7558, 4805, 4041, 5576, 3692, 6613 after. Adding the required starter to each median gives **7,665 → 6,041 ms** to a legal step. The outer start in this sample actually took 526 ms longer at the median. The 2,150 ms reduction in starter time is independent of that variation.

## Rendering and sound

The previous picture moved its cached crowd and track texture by fractional backing pixels. That resampled most of the stadium on every frame. In a 390 × 792, 2× drawing experiment the same renderer took 8.71 and 9.01 ms with the original offsets, 4.46 ms with integer texture offsets and 5.27 ms with the moving track texture removed. I kept all the artwork and aligned the two scrolling textures. Only the background shifts by up to half a backing pixel. Every runner position, hurdle and scoring window stays precise.

`audit/perfect/sprint-paint.ts` draws 60 frames with the game’s great hand and forces a pixel readback on every one. It drops one warm-up batch, takes the median of five and repeats in before / after / after / before order. The values below are the two runs' means in ms per picture.

| Browser canvas | Replay plus draw before → after | New replay alone |
|---|---:|---:|
| 375 × 615 at 1× | 3.04 → 1.55 | 0.08 |
| 390 × 792 at 2× | 13.53 → 5.87 | 0.13 |
| 554 × 760 at 1× | 3.55 → 2.01 | 0.07 |

The first exploratory 2× run during compilation took 41.62 ms. The comparison above pauses the compiler. These are Chromium canvas timings with readback, excluding React and audio. The existing reduced-effects path caps the ratio at 1× then 0.75×. No phone test.

The 38 ms step cue has a 60 ms minimum gap. It can sound on every legal stride. The game consumes step, jump, stumble, clearance, knock and dip outcomes once, after the tick has actually judged them. Go and the two finishes keep their existing sounds. The motion setting leaves the timing markers visible without pulsing. I verified wiring and the manifest, without a listening or hardware test.

## Checks and observed limits

* **Pass** `sprint-check`, 11,464 assertions including the original controls. **Pass** `sprint-agreed-check`, 1,760 assertions. A steady 170 ms beat makes 200 on 400 courses per level. The fastest permitted steady band is enough. **Pass** `repeat-check sprint-agreed-check`, 10/10 on the corrected tree. An earlier build and three iterations of an overlapping repeat failed on an unclosed JSX conditional. I fixed the conditional and reran all ten.
* **Pass** `audit/perfect/sprint.ts 80`, including 2,880 byte-equivalent grade comparisons from revision 2 on the merged baseline and the 320 clean revision-3 replays above. **Pass** `audit/perfect/history.ts sprint`, all 144 historic deal entries identical. **Pass** `audit/perfect/sprint-boundary.ts 80` on 2,800 strips, 5,600 last legal frame schedules, 2,800 first illegal milliseconds and 320 dips begun 1 ms before the tape. Also covered crossing hands, a key between contacts, 79 vs 80 ms, lift-only swipes, reversed direction, cancellation, diagonal drift, a log with the timing suffix and no-answer reviews.
* **Pass** `audit/perfect/sprint-restore.ts` in Happy DOM. The persisted room clock and two confirmed steps survived a simulated reload. A cancelled step, a held key, a dialog and a locked stage added no inputs. One submission at the buzzer and an empty next round.
* **Pass** `audit/perfect/sprint-play.ts` in stepped local Chromium. On the same course, the last legal contact at 2,733 ms, 6 ms inside the window, now clears on both event schedules. Keyboard on Normal, 17 px mouse on Hard, 17 px emulated touch on Easy and a planted Expert jump at 375 × 667 all reached 200 from actual submitted logs. A deliberately late jump and a stop led to 14 m, 19 points and a 5 cm late readout. The review arrows moved both ways. The initial late-jump review **failed** to explain the timing, and Hard lacked distances. Practice appends a timing record that hid the last action from the display decoder. Capture in the grader and a clean answer for the local fallback fixed both. One later Expert action **timed out** clicking Continue during a build. The full rerun passed including Continue and navigation with the same timeout.
* **Pass** `staged-demos-check sprint`, 297 assertions. The new intro is for `puzzleScoreRev=3 speedPar=1 sprintRev=3`, digest `cf4aa9ad0d099d91`. It supersedes the revision-2 demo with digest `3636264758467d50`. It is one uninterrupted 16.8-second race. The recorder observed three planted jumps, one stumble, ten clearances and a 500 ms dip. The previous demo ran under the earlier stamp. No old run was re-recorded.
* **Pass** `bottom-clearance-check sprint` at four browser sizes. **Pass** `tile-scenes-check`, `game-page-poster-check` and `reveal-palette-check`. The signed hurdle shot still describes the event. Re-exported both tile sizes, the poster and the palette. The game page, guide, intro, level lines and brief now use the same rules.
* **Pass** `design-lint-check`, `difficulty-check`, `game-catalogue-check`, `game-guide-check`, `intro-score-text-check`, `practice-bests-check` and `speed-levels-check`. **Fail** `practice-goals-check`, 9,297 passed, two mismatches about the same paid challenge. See below.
* **Pass** `live-sprint-check`, 69 assertions including 16 runners. **Pass** `live-crowd-check`, `live-gate-check`, `live-legal-check`, `live-log-check`, `live-rules-check` and `live-wake-check`. **Fail** `live-crowd-settle-check`, 54/55. The current example's faster runner earns 195 ahead of 194, so no place adjustment is needed. The test expects the faster runner to earn fewer raw points. I kept that assertion.
* **Pass** `audit/perfect/sprint-lanes.ts`. Twelve four-runner simulations on the same 4101 race and connections verified all 48 times through the actual app grading of decoded live records. Five needed the place adjustment. For example a clean 10.838 s run earned 197 and a tripped 10.681 s run 195. The quicker runner received 197 and the slower runner 195. The proposed sample below exercises this case.
* **Pass** `live-attempt-check`, `live-show-app-check`, `live-crowd-worker-check` and `live-show-worker-check`. Both local worker checks **failed to start** with the missing default Wrangler config directory. Both passed with a writable `XDG_CONFIG_HOME` in the scratch workspace. The checks used only disposable local infrastructure.
* **Pass** `stage-state-reload-check`, `sound-manifest-check` and `reveal-score-check`. **Pass** `round-end-check` on the direct rerun, 119,421/119,421. Its earlier run under build load **failed** two timing assertions. At 1.6 s its shared sample box still showed 103 of 184 and the parts were still counting. The direct check used the same waits and assertions.
* **Pass** the game-file ESLint run after formatting and fixing dependency warnings. The first run **failed** with 107 formatting errors. The rerun had zero errors and three React Fast Refresh warnings on the existing mixed exports in `sprint.tsx`. ESLint also passed on the added live-room, storage and playback probes.
* **Pass** `audit/perfect/demo.ts sprint` on the disposable production build. All six captions played. The initial caption-only run passed. An added finish probe **failed** first on the wrong SVG, then found all ten hurdles with no dip feedback. The intro skipped the usual end state. I made the dip show on crossing too. The final playback read 100 metres, 10 of 10 and −0.50 s.
* **Pass** `tsc --noEmit` on the completed change. A prior run **failed** on two exact optional types. The Game state key and the take-off list can both be absent. I made their types match the data.

## Follow-up approved on 30 December

**Hundred Metres** · The 100-coin Photo finish challenge now uses the same 10.4 seconds as the Normal full-speed grade. These are the three approved edits.

`scripts/practice-challenge-numbers.ts:346`

```diff
-    "sprint.photo-finish": { say: [[11, liveFullS("sprint")]], th: [[11000, liveFullS("sprint") * 1000]] },
+    "sprint.photo-finish": { say: [[10.4, liveFullS("sprint")]], th: [[10400, liveFullS("sprint") * 1000]] },
```

`src/lib/duel/practiceChallenges.data.ts:277`

```diff
-  ch("sprint", "Photo finish", "Cross the line within 11 s.", "C", "speed", true, all(FIN, f("raceMs", "lte", 11000))),
+  ch("sprint", "Photo finish", "Cross the line within 10.4 s.", "C", "speed", true, all(FIN, f("raceMs", "lte", 10400))),
```

`docs/challenges/catalogue.md:284`

```diff
-| Photo finish | Cross the line within 11 s. | Classic | Speed | finish, `raceMs` ≤ 11000 | ● | `sprint.photo-finish` |
+| Photo finish | Cross the line within 10.4 s. | Classic | Speed | finish, `raceMs` ≤ 10400 | ● | `sprint.photo-finish` |
```

**Hundred Metres** · `scripts/live-crowd-settle-check.ts:211` now has a closer race to exercise the unchanged place adjustment. In an independent simulation the following setup puts a 195-point winner ahead of a 197-point runner-up. This changes one runner’s beat by 1 ms. The assertion stays intact.

```diff
-  const tripped = await winners([slow(1, 186), new SprintBot(2, { gap: 145, wobble: 4, aim: 60, trip: true }), slow(3, 191), slow(4, 196)]);
+  const tripped = await winners([slow(1, 185), new SprintBot(2, { gap: 145, wobble: 4, aim: 60, trip: true }), slow(3, 191), slow(4, 196)]);
```

**Pass** · `repeat-check live-crowd-settle-check` on all ten runs with the approved 185 ms runner. **Pass** · Photo finish through `evaluateChallenge` on the server verdicts for Normal seed 41030, a 170 ms beat and a centred dip. Finishes at 10,237 and 10,396 ms qualify. A finish at 10,996 ms misses. A direct boundary probe on standard finish records accepts 10,399 and 10,400 ms and rejects 10,401 ms. Unfinished records at all three times miss. The first manual probe omitted the standard finish part and, correctly, did not qualify.

### Decimal wording check awaiting Joe

`practice-goals-check` **fails** three assertions about Photo finish in each of 10 runs, with 9,293 passing. The number reader assumes whole numbers. It finds 10 and 4 in “10.4 s” and reports 10.4 missing. The live threshold and the three approved edits agree. The extra edit below is proposed only. It keeps the existing count, value and text assertions and reads the decimal as one number.

`scripts/practice-challenge-numbers.ts:98,101`

```diff
-/** Every number a goal's text states (digits and number words; "1.4" style decimals are not used). */
+/** Every number a goal's text states, including decimals and number words. */
-  for (const m of text.matchAll(/\d+(?:,\d{3})*/g)) out.push(Number(m[0].replace(/,/g, "")));
+  for (const m of text.matchAll(/\d+(?:,\d{3})*(?:\.\d+)?/g)) out.push(Number(m[0].replace(/,/g, "")));
```

## Authorised stamp and count lines

`scripts/sprint-agreed-check.ts`

```diff
-    ok(p.sprintRev === 2 && (p.level ?? "normal") === level, `${level}: a sprintRev 2 race at its level`);
+    ok(p.sprintRev === 3 && (p.level ?? "normal") === level, `${level}: a sprintRev 3 race at its level`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "sprint": "puzzleScoreRev=3 speedPar=1 sprintRev=2",
+  "sprint": "puzzleScoreRev=3 speedPar=1 sprintRev=3",
```
