# Word, Number and Speed · December play audit

The 24 games are the playable Word, Number and Speed entries shared by the catalogue, display-name map and registry. Practice-only games count. The seven retired entries have no playable surface in this release. The [ranked briefs](../../design/game-briefs-dec30/README.md) informed the first pass.

**Stopped at Joe’s request.** The 24-game screen, shared work and Combo king correction are pushed. Roundabout is incomplete. Games 2–10 have no individual pass in the new plan. Bonk’s earlier work and approved challenge correction are separate.

## Performance comparison across all 24

Start with the [before and after table](quick-shared.md), [original measurements](quick.md) and [shared loading changes](shared.md). We took the ten longest two-size Play waits from the first shared build, excluding True Colours, Don’t Break the Chain and Hundred Metres, which Joe kept for review. Their order stays fixed through the follow-up checks.

1. [Roundabout](letterwheel.md) · unfinished, do not merge
2. Kakuro
3. Integer Pyramid
4. Tenfall
5. Snap
6. Who Blows First
7. Word Thief
8. Pull!
9. Checkout
10. Bonk

For these ten, each game's local comparison starts from the same build with the shared work in place. Each candidate includes the preceding games' changes. The two production servers use ports 5379 and 5378 respectively. Keep the same browser settings and record game-specific work with a seeded harness separately from the real Play waits. The details below also cover Fragile and Bonk's earlier comparisons.

## Performance pass from Fragile revision 2

The later direction leaves gameplay and stamps alone. The reference for this pass is [ee040152a](https://github.com/Joefed98/brain-blitz-duel/commit/ee040152a), with the incoming games from #1050, the three candidates kept for review and the first Fragile experiment withdrawn. Findings affecting play go to Joe. All measurements below use local software. None came from a physical phone.

Run the reference and candidate with separate disposable servers using `bun scripts/room-playthrough/stage.ts --build --app=5379 --gate=54379` in one checkout and ports 5378 and 54378 in the other. Set different `--state` files. Run `bun scripts/audit/perfect/performance.ts fragile --ports=5379,5378 --widths=390,1440,375 --runs=3` in the candidate. The script alternates the build order. It starts a fresh Chromium context each time with service workers blocked, DPR 1 and either touch emulation or mouse input. It lets the game page settle for 450 ms after fonts load. The Practice server deals normally. Use the separate seeded harness below for identical inputs and levels.

* **Play** starts when the Play click arrives. It ends on the first animation callback with the game stage mounted and the start hold gone. Any additional game-specific lock is listed separately. **Blank** is the longest observed stretch without a known screen, text, image, canvas or SVG. A visible loader counts as waiting. A frozen callback can hide a transition, so the notes also measure the longest interval between startup frames.
* **Frames** use elapsed time between animation callbacks during play, including stalls. **Input** measures the delay from the browser event timestamp to pointerdown capture and to the next callback. These figures cannot establish when pixels reached a display. The fixed spread of contacts tests routing to the stage. Only the separate legal moves test acceptance by the game. Tables use medians across trials for each statistic unless specified.
* Where the game already publishes a cumulative counter, `--counter=taps` records the first frame reporting each contact through the existing arcade probe. The clock starts at the browser event timestamp. An empty tap counts if the simulation processed it. If the counts disagree, the run contributes to the total and has no latency estimate because the events can no longer be paired reliably.
* The optional `--work` flag reads Chromium’s `threadTicks` counters around the opening and separately around the contacts. This records CPU time spent by the browser’s main thread. It excludes other processes and cannot measure the GPU. `--warm=4000` delays these contacts by four seconds. The frame trace still starts on Play.
* Times in the table are milliseconds. CPU contention can change an individual start or frame. A separate canvas test with forced readback isolates drawing, and a stepped clock can expose lost events. Neither substitutes for the live trace.

## Measuring play on the first pass

* **Before** is the tree after the two groundwork merges, before any puzzle edits. The **after** for each game is its own revision. Use the same profiling script on both trees. The scripts in [scripts/audit/perfect](../../../scripts/audit/perfect) only use local deals and the browser harness.
* **First move** is a median of three real Play clicks (or a larger sample stated in the note) to the Practice start call, plus any compulsory delay before the first legal action. The Play measurement includes loading the stage and the shared countdown in local Chromium. It uses an in-memory deal. Scheduling, CPU load and cold starts matter. A few hundred milliseconds either way tells little about the game itself. Notes separate that noise from the game clock. **Idle** is the longest unavoidable wait during play, including a game-specific opening lock. Time spent choosing an answer and the round-end animation are outside that measure.
* **Targets and text** use the [December definitions](../measurements.md) on the first live screen. The sample counts visible enabled HTML targets hit at their centre, including Menu. A canvas counts as a surface, with its simultaneous in-game options described separately. Text counts visible DOM and SVG words, numbers and their union of clipped screen rectangles. A painted numeral or a drawn button may still matter to a player. Where it matters the note calls it out. Numbers in the PR are for Normal at 390 × 844.
* **Fit** uses the same seed, 41030, in Chromium at 390 × 844, then 375 × 667, with a separate desktop load at 1280 × 800. A live frame, the measured play area and the actual controls inform the judgement. All sizes are CSS pixels. These are browser simulations. No physical device results are implied.
* **Good and great** are fixed performance profiles, detailed in each note. Compare them within the same puzzle and seed. Use the actual `gradeAnswer` result, including receipt time where it applies. They are a repeatable test of the scoring curve. They do not estimate a population percentile. A perfect run also has to pass through that same server path.
* **Earlier rounds** are covered by existing replay checks and by synthetic measurements. For scripts using `replayAudit`, give the before tree a fresh scratch path with `--save`, then pass that path with `--compare` on the new tree. This regrades the original puzzles and inputs and compares the full serialised verdicts. For arcade runs the comparison leaves out only the new measurement of server CPU time (`extra.diag.replayMs`). It never updates a stored run.

## Reproduce a measurement

Run the following in a checkout containing the diagnostic scripts. To measure the original build, copy just this audit script directory into a second checkout of `6f473c338`. Choose separate output directories for each build. Set `PLAYWRIGHT_CHROMIUM` to the installed Chromium executable.

```sh
bun scripts/harness-bundle.ts --build=.shots/perfect/bundle
bun scripts/audit/perfect/opening.ts truecolours --bundle=.shots/perfect/bundle --runs=3
bun scripts/audit/perfect/opening.ts truecolours --bundle=.shots/perfect/bundle --desktop
bun scripts/audit/perfect/truecolours.ts
bun scripts/audit/perfect/truecolours-play.ts --bundle=.shots/perfect/bundle
```

For a repeat with both builds under the same load, run `bun scripts/audit/perfect/pair.ts truecolours --deal=/tmp/truecolours-original.json` in the earlier checkout. In the later one supply the same command with `--before=<original bundle> --after=<current bundle>`. It interleaves the two builds in fresh browser contexts. Add `--reverse` to invert the order and `--steps` to time the deal request, intro header, stage and start call. `bun scripts/audit/perfect/generation.ts chain 500` measures generation on identical local seeds independently of that opening test. Keep the opening observations separate from input runs made with `--stepped`, which advance Chromium's clock between actions.

The opening harness measures presentation and input affordances only. The play scripts additionally grade what the UI submits and feed that grade back into the puzzle. Where a check needed a stamp update the exact changed lines are in the corresponding game note. Exceptions are itemised there too.

## Shared results

* **PASS** `sound-review-fixes-check` after True Colours.
* **TIMEOUT** `deal-identity-check` at the runner's 300 s limit. Its unchanged parts 1/4, 2/4 and 3/4 each **PASS** with 47 checks. **FAIL** for 4/4. On the initial rerun 22 of 23 checks passed. Only the room comparison failed. The experimental Fragile input stamp has since been withdrawn.
* All 16 whole-room fixture comparisons differ at `6f473c338`, before the puzzle edits. Repeating the same `roomDigests(SEEDS.roomSeeds)` at the Fragile pass returns exactly the same 16 hashes as that untouched checkout. This is a shared failure. Neither the check nor its stored data has been changed.
* `bun scripts/audit/perfect/history.ts truecolours fragile` **PASS** on revision 1. On revision 2 the 116 Fragile comparisons **fail** both at `ee040152a` and with the rendering changes. This compares the two games directly against stored deal digests, including seven earlier variants on True Colours. All 144 True Colours keys and all 116 revision 1 Fragile keys matched. The revision 2 change in the deal stamp accounts for the new digests, as detailed in [Fragile](fragile.md).
* **PASS** `arcade-fx-check`, 317,698 assertions across its 65 registered games. **PASS** `tsc --noEmit` on the first pass before the switch to Fragile revision 2.
* **FAIL** `depth-topup-check` on Sudoku's fresh-seed near-perfect median, 148 against a required 150 to 165. Its part 15/26 also fails on that same result at `6f473c338`. No edits to Sudoku or to the threshold.

## Decimal challenge text

The wording audit treated the approved 10.4 seconds as two numbers. The same three assertions failed in ten runs. This also made an incorrect 10.5 hard to distinguish from separate numbers in a goal. Read a fractional part with the preceding number. Keep every assertion, challenge and threshold as written. The draft carried the same change on one line. The split below follows the formatter.

```diff
-/** Every number a goal's text states (digits and number words; "1.4" style decimals are not used). */
+/** Every number a goal's text states, including decimals and number words. */
-  for (const m of text.matchAll(/\d+(?:,\d{3})*/g)) out.push(Number(m[0].replace(/,/g, "")));
+  for (const m of text.matchAll(/\d+(?:,\d{3})*(?:\.\d+)?/g))
+    out.push(Number(m[0].replace(/,/g, "")));
```

**Pass** · `practice-goals-check` now reads 10.4 as a single number. Ten runs passed before formatting, followed by ten passes on the final layout. The run with the approved Bonk change had 9,298 passing assertions. A comparison of all 377 goal texts found a single difference in the numbers read, Photo finish. Six direct probes included 10.4, 10.5, separate integers, numbers with commas and number words. No assertion or limit changed. **Fail** · ESLint reported 75 existing formatting or style errors in the numbers file before and after. None on the changed lines after formatting.
