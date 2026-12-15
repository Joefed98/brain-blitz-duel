# Expert deal review

[Test-only bank and readiness assessment](readiness.md)

**Recommendation** Keep the four proposed Rainbow Bridge additions and five Coral Pop additions together for player review. Set indices 10008 and 10158 aside. That gives 12 and 22 deals respectively, with the original 8 and 17 retained. No production bank, mapping or recording changed.

All 36 deals, including both exclusions, scored **200 unflagged** through the local server replay functions. The complete final states matched direct simulation. The additional deals came from consecutive seed searches and were regenerated individually. Their input events and public layouts matched the earlier search exactly. All opening reefs and all ten-level sequences are distinct within each game.

[Every deal, including the original 25, in CSV](distribution.csv) · [Check review](../check-proposals.md) · [Fitted camera measurements](../investigations.md#screen-fit)

Click any index for its individual sheet. Each sheet shows the opening and a later state at 390 × 844 and 375 × 667. The score belongs to the completed proof. The screenshots are intermediate game states.

## Rainbow Bridge · inkRev 18

![Expert live drops, with the excluded deal last](inkbridge.jpg)

Each route pots ten coins within ten ink pars, with four live stages, six moving pots and pot mouths 58 or 64 units wide. Birds count individual 52-unit bodies across all ten boards. A swaying block can carry several birds. “Hand” is the tested live-stroke offset relative to a fixed release. All five passed 10/10 trials combining independently varied releases and live strokes.

| Index | Seed | Birds / swaying blocks | Tricks / clovers | Proof time | Release | Hand | Replay |
|---|---:|---:|---:|---:|---:|---:|---:|
| [10001](10001.jpg) | 1510555770 | 71 / 6 | 3 / 1 | 26.87 s | ±150 ms | ±100 ms | 200 ✓ |
| [10003](10003.jpg) | 1132236143 | 67 / 6 | 4 / 2 | 34.82 s | ±267 ms | −100 to +83 ms | 200 ✓ |
| [10006](10006.jpg) | 510288425 | 70 / 6 | 3 / 2 | 27.60 s | ±183 ms | ±100 ms | 200 ✓ |
| [10011](10011.jpg) | 974707114 | 68 / 5 | 3 / 2 | 31.73 s | ±300 ms | ±100 ms | 200 ✓ |
| [10008](10008.jpg) · excluded | 1186997582 | 78 / 4 | 3 / 1 | 23.12 s | ±300 ms | ±100 ms | 200 ✓ |

* **[10001](10001.jpg)** Tightest timing in the proposed set. Level 7 has a ±150 ms window, one tick narrower on each side than the tightest shipped deal.
* **[10003](10003.jpg)** Four tricks and two clovers. The longest proof of the four additions still finishes inside the shipped range.
* **[10006](10006.jpg)** The ninth level is the constraint. Its ±183 ms window is close to the lower end of the shipped range.
* **[10011](10011.jpg)** All ten levels reach the ±300 ms test limit. Five swaying blocks and six moving pots keep the usual Expert movement.
* **[10008](10008.jpg)** Hold for review. The fastest proof beats the shipped minimum by 151 ticks despite having one more bird than the current maximum.

### Difficulty distribution

Each cell gives minimum / median / maximum. The combined column excludes the held deal.

| Measure | Shipped | Proposed additions | Combined |
|---|---:|---:|---:|
| Proof time (s) | 25.63 / 30.09 / 37.95 | 26.87 / 29.67 / 34.82 | 25.63 / 30.09 / 37.95 |
| Release radius (ticks) | 10 / 17.5 / 18 | 9 / 13.5 / 18 | 9 / 16.5 / 18 |
| Birds | 64 / 71 / 77 | 67 / 69 / 71 | 64 / 70 / 77 |
| Swaying blocks | 3 / 5.5 / 6 | 5 / 6 / 6 | 3 / 6 / 6 |
| Moving pots | 5 / 6 / 6 | 6 / 6 / 6 | 5 / 6 / 6 |
| Tricks | 3 / 3 / 4 | 3 / 3 / 4 | 3 / 3 / 4 |
| Clovers | 1 / 2 / 2 | 1 / 2 / 2 | 1 / 2 / 2 |

The added routes have less timing room overall. Two of four reach ±250 ms, against six of eight shipped. The combined median drops by one tick (17 ms). Prioritise level 7 of 10001 in playtesting. The excluded 10008 has more birds yet finishes sooner than any shipped route and reaches the timing test limit. Bird count alone would miss that difference.

## Coral Pop · bubbleRev 15

![Expert opening reefs, with the excluded deal last](bubble.jpg)

All six reefs start with 110 pieces and six colours. Every proof collects all six chests. The shot shown in each sheet is the first scoring bank in the second half of the route. The guide shows its actual launch direction and Fast ×3 power. “Extra” is the largest tested additional wait **before each shot**, including the first, that kept a perfect score.

| Index | Seed | Shots | Scoring banks | Combo shots | Descents | Proof time | Extra | Replay |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [10028](10028.jpg) | 1458520321 | 70 | 17 | 18 | 10 | 22.38 s | +533 ms | 200 ✓ |
| [10044](10044.jpg) | 1582098799 | 90 | 14 | 22 | 12 | 28.55 s | +333 ms | 200 ✓ |
| [10121](10121.jpg) | 1227011515 | 76 | 16 | 22 | 10 | 24.32 s | +467 ms | 200 ✓ |
| [10150](10150.jpg) | 104189428 | 80 | 14 | 24 | 11 | 25.47 s | +417 ms | 200 ✓ |
| [10172](10172.jpg) | 457160787 | 85 | 14 | 26 | 12 | 26.78 s | +383 ms | 200 ✓ |
| [10158](10158.jpg) · excluded | 764295118 | 77 | 12 | 17 | 11 | 24.33 s | +450 ms | 200 ✓ |

* **[10028](10028.jpg)** The shortest new route still uses 17 scoring banks. It allows the most extra time per shot among the proposed additions.
* **[10044](10044.jpg)** The longest addition uses 90 shots and 12 descents. Its aiming allowance matches the low end of the shipped set.
* **[10121](10121.jpg)** The proof matches the shipped medians for scoring banks and combos. It takes six fewer shots than the shipped median.
* **[10150](10150.jpg)** The proof combines 24 combo shots with 14 scoring banks. Its 11 roof descents match the shipped median.
* **[10172](10172.jpg)** The proof reaches the shipped high of 26 combo shots. It uses 12 descents and a late bank on shot 63.
* **[10158](10158.jpg)** Hold for review. The proof uses 12 scoring banks, one below the shipped range. Expert pays full bank points at ten.

### Difficulty distribution

Each cell gives minimum / median / maximum. The combined column excludes the held deal.

| Measure | Shipped | Proposed additions | Combined |
|---|---:|---:|---:|
| Proof time (s) | 19.58 / 25.88 / 29.03 | 22.38 / 25.47 / 28.55 | 19.58 / 25.85 / 29.03 |
| Extra wait per shot (ticks) | 20 / 24 / 39 | 20 / 25 / 32 | 20 / 24.5 / 39 |
| Shots | 62 / 82 / 92 | 70 / 80 / 90 | 62 / 82 / 92 |
| Scoring banks | 13 / 16 / 22 | 14 / 14 / 17 | 13 / 15.5 / 22 |
| Combo shots | 17 / 22 / 26 | 18 / 22 / 26 | 17 / 22 / 26 |
| Roof descents | 8 / 11 / 13 | 10 / 11 / 12 | 8 / 11 / 13 |

The combined median stays at 82 shots and 22 combo shots. The median number of scoring banks falls from 16 to 15.5. The excluded route uses fewer scoring banks than every shipped proof, though its timing falls within the shipped range. Twelve bank shots suffice for full credit because Expert caps this component at ten. These are properties of one solution per board. A player may find a different route.

## How to reproduce the evidence

* **Candidate search.** Use a fresh output file for each index. For example, run `bun scripts/strategy-redesign-deals.ts inkbridge /tmp/bridge-10001.jsonl 1 10001 expert` or `bun scripts/strategy-redesign-deals.ts bubble /tmp/reef-10028.jsonl 1 10028 expert`. Substitute an index from the same table. Verify the very first logged index and seed against the table because the solver advances past unsuccessful candidates. No deal files are installed.
* **Replay.** In a separate disposable copy of the game, load only the candidate layouts under their Expert keys in the offline copy of inkRibbon.json. No reference strokes are packed. Coral Pop regenerates directly from each seed. Simulate the recorded events at 60 Hz, checkpoint every 300 ticks, encode and replay through replayInkBridgeRun or replayBubbleRun with Expert and revision 18 or 15. Require score 200, no flag, full input consumption and exact final state equality. The same comparison covered the shipped proofs. These are local runs of the server code, with no production writes.
* **Timing.** Use the [same reaction study](../input-review.md#timing-tolerance) for Rainbow Bridge. Hold draw paths fixed, give 30 ticks before drawing and at least 15 after drawing, and retarget releases to moving objects. Test signed offsets up to ±18 ticks and hand offsets up to ±6 ticks. All five original fastest routes miss 200 under a flat 15-tick shift. Retiming is necessary. The release figures are tested lower bounds, capped at 300 ms. For Coral Pop, preserve the proof's existing gaps. At extra delay d, shot i (one-based) occurs at its recorded tick plus i × d. Replay every integer delay from zero through the first score below 200. One further tick per shot scored 199 on every candidate. This measures spare time on a successful line of shots, with no aim error.
* **Captures.** The Chromium harness places the current renderer and real HUD in the mounted practice game at DPR 1. It seeks the verified simulation to tick zero and the labelled later tick. For Rainbow Bridge that is 39 ticks after release on level 9. The real control dock is held in its corresponding ready or retry state. The 52 px shared header is omitted to avoid showing the harness clock or score. The play area retains its full dimensions. The two overview strips are thumbnails.
* **Limits.** This study measures scripted solutions and timing, without human completion data. The search sample was 12 new bridge indices and 192 reef indices. Absolute completion time is sensitive to strategy. Both excluded routes passed replay and remain available for review. Preserve the current seed mapping under its own era if an expanded bank is later approved.
