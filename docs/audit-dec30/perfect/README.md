# Word, Number and Speed · December play audit

Use the [ranked briefs](../../design/game-briefs-dec30/README.md) to read the game notes in order. This pass covers the 24 playable entries shared by the catalogue, display-name map and registry. Practice-only games count. The seven retired entries have no playable surface in this release.

## Measuring play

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

* **PASS** `sound-review-fixes-check` after True Colours. The renderer and sampler changes in Fragile use its original launch, catch, impact, snowflake and bank cues.
* **TIMEOUT** `deal-identity-check` at the runner's 300 s limit. Its unchanged parts 1/4, 2/4 and 3/4 each **PASS** with 47 checks. **FAIL** for 4/4. The first run also caught a Fragile input stamp reaching earlier deals. Restoring the unstamped input for that era fixes the mismatch in the generator. On the rerun, 22 of 23 checks passed. Only the room comparison failed.
* All 16 whole-room fixture comparisons differ at `6f473c338`, before the puzzle edits. Repeating the same `roomDigests(SEEDS.roomSeeds)` at the Fragile pass returns exactly the same 16 hashes as that untouched checkout. This is a shared failure. Neither the check nor its stored data has been changed.
* `bun scripts/audit/perfect/history.ts truecolours fragile` **PASS**. This compares the two games directly against the stored deal digests, including seven earlier variants on True Colours which are now in the common pins. All 144 True Colours and 116 Fragile keys match, with banked and live seeds.
* **PASS** `arcade-fx-check`, 317,698 assertions across its 65 registered games. **PASS** `tsc --noEmit` including Fragile’s answer panel and cached scenery.
* **FAIL** `depth-topup-check` on Sudoku's fresh-seed near-perfect median, 148 against a required 150 to 165. Its part 15/26 also fails on that same result at `6f473c338`. No edits to Sudoku or to the threshold.
