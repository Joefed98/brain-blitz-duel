# 22 · Slipstream

## Before changing it

I checked [Joe’s direction](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md), [the agreed race](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/slipstream.md) and the [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md). No card. The signed page says the [lower camera](https://github.com/Joefed98/brain-blitz-duel/tree/5d40a252/docs/design/mockups-dec-2026/claude/sports/direction-fix/slipstream) was still to be built. The live day projection already specifies the lower chase view, 4.2 m behind the rider and 3.6 m above the boards. I compared it with the two sizes, the [bell judge](https://github.com/Joefed98/brain-blitz-duel/tree/5d40a252/docs/design/mockups-dec-2026/claude/sports/review-fix/slipstream) and [finishes and boxes](https://github.com/Joefed98/brain-blitz-duel/tree/e253aa90/docs/design/mockups-dec-2026/finishes/sports/slipstream/final-look). Keep the view, real tow bounds and the energy notch. My [brief](../../design/game-briefs-dec30/slipstream.md) would show the gap by the rider and change the fastest rival target. The first adds a readout to a deliberately spare picture. The second changes the scoring rule. Leave both for a card.

### Where the gap goes

I ran `slipstream-bands --rev=2 --seeds=12 --limits --skills=good,great,elite` and separate server replays of the first 12 witnesses per level. The band tool reports the upper middle of the sorted 12. On Normal, good and great medians were 199 and 200. On Hard they were 189 and 196. Elite beat all five on 1/12 Hard and 0/12 Expert with human limits. That still matches the warning in the design record.

On Normal 715830898, the 200 plan finished at tick 2,965 against 2,972. Holding sprint alone finished at 3,238 for 172. With no input the rider rolled over at 3,246 for zero. In the first 12 Normal witnesses a single 100 ms sprint then coasting scored 161–176, mean 169.83. It took the same 54.79 s on average as no input. Holding sprint throughout scored 170.17 on average. All 12 witnesses won at 200 by 2–15 ticks. A race needs room between those lines. A time schedule tied to a proved best time and a meaningful coast result both belong on the card. No changes to energy, gestures, lane commitment, time, scoring or deal here.

### What needs work now

- In local Practice at 390 × 844 the 3D stage mounted at 4,698 ms with 649 ms of unchanged waiting, two DOM targets and one word. The short sample on software graphics averaged 1,841.6 ms between frames. A separate flat run with input reached the first tick at 6,262 ms, with 473 ms of unchanged waiting and a 105.2 ms mean frame gap.
- I drew 21 fixed views of the same 200 replay at 390 × 776. The first 3D picture sent 114,556 triangles in 122 calls. The roof hoops and ribs alone sent 23,460. The camera cannot see the entire velodrome at once. I’ll trim the static meshes against the camera and try a smaller reflection map on the software tier. Compare against the signed geometry, including the rails, crowd, draughts, bell and rider. Keep shadow casters on the full tier.
- The last picture of all three rides differs from the held finish. A saved picture starts another finish clock or inherits whichever Slipstream result is up. Show the settled finish without touching live play. Clock expiry has its own art but none of these runs expired. Test a clock state separately.
- The separate overhead analysis is useful. It paints only on first mount. A diagram opened at 274 px then widened to 720 stretches 272 pixels across 718, and the 40% height cap distorts the old oval. Repaint the day oval at its measured size without rerunning the simulation. Keep older night runs and their rendering available.

## After · race 2

[Finish sheet](sheets/slipstream-finish.webp) with the old answer above the corrected one. Left to right, the breakaway, coasting, holding sprint and a clock state at 60% built separately like the v2 check. The first three use actual replay logs. The saved answer and the test with another answer already on screen both match the settled race in 4/4 cases, up from 0/4. Drawing left each state untouched. The analysis chart now follows a 274 → 424 → 720 → 310 px container with backing widths 272 → 422 → 718 → 308 at 1×. It keeps the right proportions at the height limit.

Same 21 replay positions at 390 × 776 in each view, 42/42 exact pixel comparisons. Clip unseen runs of the indexed stadium mesh as the camera moves, preserve draw order, leave the shadow casters intact, use a smaller software reflection map and dispose the post instances. Mean triangles fell from 92,295 to 60,333 (34.6%), median 86,082 → 54,040 and first frame 114,556 → 85,122. This saves geometry work. It does **not** establish faster 3D on a device. In the loaded software GPU run, median synchronous readback went the wrong way, 793 → 2,694.8 ms. Cold first picture 31,940 → 46,503 ms, flat readback 38.3 → 124.5 ms. Repeat with less contention on lap two.

### Flat view, with steering and sprint
Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 6343 → 5302 | 5248 → 5055 | 396 → 217 | 2 → 2 | 1/1 → 1/1 | 1.38 → 1.17 | 75.68 → 25.22 | 200.1 → 33.4 |
| 390 × 844 | 6262 → 9908 | 5104 → 9250 | 473 → 4233 | 2 → 2 | 1/1 → 1/1 | 1.05 → 1.05 | 105.2 → 43.48 | 350 → 150 |
| 1440 × 900 | 6296 → 5254 | 5700 → 4938 | 546 → 575 | 2 → 2 | 52/1 → 52/1 | 6.16 → 5.46 | 87.71 → 23.6 | 249.9 → 33.5 |


The 390 run spent 4,233 ms waiting before mount. Small and desktop opened sooner. This needs an app-level look at the Practice route with a trace and a less loaded runner. The 12-seed runs and the independent replay samples repeated exactly. Good / great by level remained 200 / 200, 199 / 200, 189 / 196 and 188 / 189. The 100 ms sprint still earns almost as much as holding it for a whole ride.

Sound files cover the draught, empty tank, swoop, climb, recharge, wind, bell, win and fail. Dedicated `slipstream.signature`, `.finish.win`, `.finish.loss` and `.box` slots are empty. Leave the demo, guide, tile and controls as built. This changes neither what the rider can do nor the look of the race.

### Checks

- PASS `slipstream-v2-check` (480/480), `slipstream-check`, `three-slipstream-check` (9,249 wedges, 0.879 px maximum), `slipstream-looks-check`, `arcade-self-replay-check 40` (4 keys), `staged-demos-check slipstream`, `arcade-standard-check slipstream`, `arcade-fx-check` parts 91 and 92 of 130.
- PASS `three-switch-check slipstream` including context loss, `arcade-device-bottom-check`, `bottom-clearance-check`, `arcade-play-check slipstream` (32.5 ms), scoped TypeScript (5 files), `reveal-score-check` (2,202 stored rows) and `design-lint-check`.
- FAIL `arcade-play-check slipstream --desktop` (80.8 ms, limit 18.3). Check unchanged. Local Chromium only.
