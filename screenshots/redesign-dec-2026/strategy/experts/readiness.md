# Expert bank readiness

**Ready for isolated playtesting only.** The [offline bank](../../../../scripts/strategy-expert-bank.ts) retains all eight Rainbow Bridge and 17 Coral Pop Expert deals in production order. It appends four and five deals respectively. It checks seed identities, uniqueness and counts, and rejects both 10008 and 10158. All 34 proof runs scored **200** with matching final states and no server flags.

[Individual deal sheets](README.md) · [Rainbow Bridge data](inkbridge-variation.csv) · [Coral Pop data](bubble-variation.csv)

## Decision

### Rainbow Bridge

Every deal scored 200 in all 128 timing-only runs, including first catches on all ten boards. The table counts runs scoring 200 after retries under the same timing model plus stroke error. The final column shows where a player may need those retries.

| Index | Shift ±2 | Drift ±2 | Drift ±4 | Fewest first catches with ±2 drift |
|---|---:|---:|---:|---|
| Existing eight, min / median / max | 93 / 127.5 / 128 | 96 / 126 / 128 | 34 / 102.5 / 118 | 47 / 69 / 118 |
| [10001](10001.jpg) | 126 | 122 | 101 | 54 on board 4 |
| [10003](10003.jpg) | 126 | 117 | 87 | 51 on board 3 |
| [10006](10006.jpg) | 128 | 128 | 102 | 100 on board 2 |
| [10011](10011.jpg) | 125 | 116 | 94 | 52 on board 3 |

* **10001 merits a targeted comparison with current seed 1058943544.** Its board 7 release radius of ±150 ms is one tick tighter on each side than the narrowest shipped route. At ±100 ms with two-unit drift, board 7 still caught 113/128 first attempts. Board 4 caught only 54/128, against 47/128 on the control's board 4. In one shifted run, 16 retries on board 4 led to a timeout at 93 points. The worst shipped run needed 18 retries on one board. Watch placement and recovery as well as timing.
* **10003 and 10011** are at the harder end for early stroke placement. Also watch the opening of 10011 (60/128 first catches). **10006** was the most forgiving addition at two units, but four-unit drift put it near the shipped median. None falls outside the existing full-run ranges.

### Coral Pop

All 22 scored 200 in all 24 pace runs with exact aim and at a fixed 400 ms wait. Each power, fine and mixed column uses 16 runs. Shipped figures give the range for fixed waits and minimum / median / maximum otherwise.

| Index | Shots | Critical shots | Score at 500 / 600 ms | Perfect with power variation | Perfect at ±0.25° | Median at ±0.25° | Median at ±1° |
|---|---:|---:|---:|---:|---:|---:|---:|
| Existing | 62 / 82 / 92 | 1 / 4 / 8 | 198–200 / 195–200 | 10 / 16 / 16 | 0 / 3 / 13 | 111 / 171.5 / 200 | 13 / 58 / 165.5 |
| 10028 | 70 | 8 | 200 / 200 | 16 | 2 | 175.0 | 38.0 |
| 10044 | 90 | 7 | 199 / 196 | 16 | 1 | 78.5 | 41.0 |
| 10121 | 76 | 1 | 200 / 199 | 16 | 13 | 200.0 | 47.0 |
| 10150 | 80 | 6 | 200 / 197 | 15 | 0 | 180.0 | 65.5 |
| 10172 | 85 | 2 | 200 / 197 | 16 | 3 | 180.0 | 96.0 |

* **Hold [10044](10044.jpg) for recovery testing before promotion.** The 90-shot route sits near the shipped maximum of 92. Both 1° offsets changed the intended result on shots 15, 47, 49, 57, 73, 84 and 88. Its overall 70% single-shot agreement at ±1° is close to the shipped median of 70.1%. The unusual result is how badly this player recovers after small errors. Its best ±1° run was 85, one below the lowest shipped best. A separate 16-run repeat of the fine condition (trial indices 16–31) produced a median of 77 and one perfect run, against 109 and 175 for the first sample's lowest and median existing seeds (476257430 and 1190827156). Try an alternative route and observe recovery after a misplaced bubble before deciding. The timing and power results alone would miss this risk.
* **[10121](10121.jpg)** matches the most forgiving shipped result at fine aim. It has one critical shot, also the shipped minimum. Use it as the easier comparison. **[10028](10028.jpg)** still earns 200 at 600 ms but ties the most critical shots. **[10150](10150.jpg)** had no perfect fine runs and one perfect mixed run. That reversal illustrates why a changed landing can open another route. **[10172](10172.jpg)** looks typical at fine aim and more forgiving than the median at ±1°.
* **Precision is a bank-wide concern.** At ±1° the adaptive player scored 200 only twice across 272 existing runs and twice across 80 additions. Those sparse outcomes cannot reliably rank deals. Review perfect play and ordinary recovery separately.

## Test protocol

These are deterministic stress tests of known routes. They measure how well a particular strategy survives input error. They cannot estimate a player's chance of finding the route or winning. The same trial and step numbers use the same random draws across deals. All full runs use local server encode and replay at Expert inkRev 18 or bubbleRev 15. A score mismatch, flag or different final state fails the run. Local single-shot probes measure sensitivity only.

### Rainbow Bridge

* Replay the intact proof through one production input queue for the entire run, including all release and lift counts. Use the previously tested [release ticks](../../../../scripts/fixtures/strategy-expert-releases.json) for the varied runs. These are absolute ticks for each deal's ten boards.
* On each attempt, allow 500–800 ms before drawing. Send one sample per tick, add a tick on roughly one in seven intermediate pre-release samples and eight ticks between pre-release strokes. Leave at least 250 ms before release. Target within ±100 ms of the chosen phase. If too late, wait whole motion cycles until ready. Begin live drawing 17–23 ticks after release. Retry after misses with fresh errors while the clock runs. Phase knowledge and a fast live stroke favour this player.
* Use 128 runs per condition. Timing keeps exact points. Shift translates each stroke up to two world units per axis. Drift interpolates between two independent endpoint errors of up to two units per axis. Wide doubles the drift limit to four. The CSV counts first-attempt catches out of all 128, so an unreached board contributes zero. Timeout counts incomplete runs. Perfect counts require 200 even on a ten-catch finish.

### Coral Pop

* For the exact proof, reconstruct each shot from a 220-unit drag. Perturb each shot separately by ±0.5°, ±1° and ±2° from its original state. Measure the fraction of the two directions per shot that reproduce the settled grid, bank, chest and combo counts. Critical means both 1° offsets change the result. Fragile banks count scoring banks where at least one 1° offset changes the result. A changed grid may still have a winning continuation.
* Replace the proof gaps with fixed waits of 24, 30 or 36 idle ticks (400, 500 or 600 ms) before the first shot and after every landing. This differs from the [earlier added-delay test](README.md#how-to-reproduce-the-evidence). Pace uses 24 runs of 12–30 idle ticks (200–500 ms) with exact aim. Power uses 16 with the same cadence and adaptive re-aiming at the chosen angle with 180–220 unit drags crossing the 190-unit Fast threshold.
* Fine and mixed each use 16 runs with that cadence, 210–230 unit drags at full power and aim error up to ±0.25° or ±1° respectively. At 220 units this is roughly one or four units of lateral error. Recalculate the aim on the actual reef after every shot, using the generator's Expert one-shot heuristic over 77 angles before applying the next error. This player can predict a landing but cannot plan a multi-shot recovery. Low scores can reflect that limitation.

## Integration gates

1. Playtest the flagged boards against shipped controls and decide which additions to promote. The expanded set is available only by importing `expertBank.inkbridge` or `expertBank.bubble` from the offline script. Use the real game with the row's seed and Expert difficulty. Keep proof events out of client builds.
2. Before activation, agree the new deal version and pin the old mapping in `DEAL_PINS`. Simply increasing a bank's length can remap old room seeds. Pack and verify the four new public bridge layouts against the generator. The offline runner pays the generation cost. Recheck every deal through actual room selection and server replay, preserving historical fixtures, proofs and era pins.
3. Keep [the 13 existing check proposals](../check-proposals.md) under separate review. Those failures were previously recorded and were not rerun here. Leave live intro eligibility strict and historical replay independently pinned. Recheck compatibility before any future revision rollout. The small-screen camera decision remains with the shared arcade layout review.

## Reproduction

Run from the repo root. The two stress scripts emit one JSON line per deal. The reef runner optionally accepts a zero-based worker index and worker count. The new compressed fixture stores only the nine additional event logs and identifiers. See the [search instructions](README.md#how-to-reproduce-the-evidence) for regeneration.

```sh
bun scripts/strategy-expert-bridge.ts
bun scripts/strategy-expert-reef.ts
```

| Verification | Result |
|---|---|
| `strategy-expert-bridge.ts` | Pass · 12 perfect proofs plus 6,144 varied replays |
| `strategy-expert-reef.ts` | Pass · 22 perfect proofs plus 1,650 varied replays plus 48 fine-aim repeats. Sharded by deal, with the final power condition run separately and 10044 repeated end to end. |
| `strategy-visual-check` | Pass · 49 legacy scores and state hashes, 239 previous and 175 current perfect proofs |
| `strategy-historical-demos-check` | Pass · original Coral Pop 12 and Rainbow Bridge 16 recordings score 186 and 193 |
| `strategy-intro-replay-check` | Pass · compatible Normal 15 and 18 recordings each score 190 unflagged |
| `tsc --noEmit -p tsconfig.json` | Pass · project configuration excludes scripts |
| Supplemental strict TypeScript check of the new scripts | Fails in the existing `scripts/arcade-skill-bands/games.ts` dependency. Checking that module alone produces identical diagnostics. Duplicate `puzzleLevel` at 8 and 11, optional `next` at 224. No new script diagnostics. |
| Prettier check of the new scripts and release table, `git diff --cached --check` | Pass |
