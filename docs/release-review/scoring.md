# Shared scoring reconciliation

> [Current approval register and rehearsal results](checkpoint.md) · This page records the earlier baseline.

The unchanged `bun scripts/arcade-standard-check.ts` reproduced **97 failures in 6,328 assertions**. The [individual failures](standard-failures.txt) match the previous run line for line. A revision conflict can trigger several assertions. This count does not measure how many stored rounds score incorrectly.

I loaded the entries in `scripts/arcade-standard/`, generated current deals and checked the revision against `src/lib/arcade/liveBands.ts`. All 15 dealt the live stamp. The table gives component ceilings on Normal in scoring order. The order and individual values must remain independently asserted, even when both totals are 200. For games with a custom adapter, matching constants alone do not certify that its old input still works.

| Game and adapter | Failures | Prior → live | Components and action needed |
|---|---:|---|---|
| Summit · tripeaks | 40 | 5 → 7 | 5 has core 105, peaks 30, run 10, clear 10, par 20, speed 25. Both 6 and 7 have core 120, run 30, par 25, speed 25. Five old perfect runs are compared with the new parts. Core samples use revision 4. Preserve 4’s line, replay 5 and 6 independently and add 7. |
| Free Cell · freecell | 25 | 6 → 7 | Core/par/speed change from 105/50/45 to 120/50/30. Five revision 6 perfect lines and an old core are compared with revision 7. Keep both distributions. |
| Spacewalk · cross | 5 | 15 → 17 | Two stamp and three help failures. Core/streak/close 150/40/10 becomes core/streak/fast 150/30/20. Keep close calls on 15. Check the revision 16 and 17 traffic and fast routes separately. |
| Mahjong · mahjong | 4 | 4 → 5 | Two stamp and two spec identity checks. Pairs/clean/speed stay 150/20/30. Keep the old layout oracle and supply a Turtle-specific deal and replay against the Turtle spec. |
| Blockzone · blockfall | 3 | 4 → 5 | Two stamps and a sim spec mismatch. Lines/pieces/multi/low 95/65/24/16. Keep revision 4 logs and prove chain inputs on 5. |
| Moon Climb · ricochet | 3 | 6 → 8 | Two stamps and a sim spec mismatch. Height/flow/rides/scrolls 125/30/30/15. Preserve 6 and 7 controls separately. The current gesture submission achieved all four maxima. |
| Wavefront · wavefront | 3 | 17 → 18 | Two stamps and stale help on core. Core/boss/speed/saucers/weak changes from 150/10/10/20/10 to 130/20/10/30/10. Check every component, including the other changes missed by this failure list. |
| Breaker · breaker | 2 | 14 → 15 | Deal and band. Core/clear/speed/gold 140/10/20/30. Use a Smooth course and its own checkpoints. Keep the earlier flawless run. |
| Fission · burst | 2 | 15 → 17 | Deal and band. Core/clear/gold 140/35/25. Retain the old log, verify 16 and feed the revision 17 directional input encoder. |
| Roofbound · flip | 2 | 13 → 15 | Deal and band. Core/sweets/doubles/flow 100/60/20/20 on Normal. The corridor pays perfect landings in the sweets slot. Test wall movement and the earlier flip route independently. |
| Hover · hover | 2 | 13 → 14 | Deal and band. Core/chains/gold/tight/centre 120/30/20/20/10. Re-prove at zoom radius. No revision 15. |
| Ink Bridge · inkbridge | 2 | 16 → 18 | Deal and band. Core/par/tricks/clovers/speed 120/30/20/10/20. Preserve 16’s solver and 17’s replay. Require a Ribbon route on 18. |
| Grappler · swing | 2 | 19 → 20 | Deal and band. Core/par/gates/streak 110/40/10/40. Hold and release through the light course. Keep 19's dark course. |
| High Rise · skyline | 1 | roster 13 → 14 | Entry, deal and live spec already agree. Floors/perfects/streak/gold 140/30/10/20. Retain the older tower and use the new gold playback. |
| Bubble · bubble | 1 | roster 13 → 15 | Entry, deal and live spec already agree. Core/clear/speed/chests/banks/combos 120/10/10/30/15/15. Keep the earlier proofs. |

## What the replays prove

- For Free Cell 6/7 and Summit 5/6/7, all 25 server replays on seeds 0, 1, 2, 150 and 299 scored 200 unflagged. The ordered keys, points and declared maxima matched independent numeric expectations. All 198 core samples matched their revision’s straight line across 0–40 or 0–28, including Summit 4. A played zero-progress state scored 1 and idle scored 0 on each of the six revisions.
- Each of the four new Action browser submissions reached every component maximum listed above. All six archived Action examples matched pinned digests and original unflagged grades. These examples supplement the [prior multi-level evidence](../consolidated-investigations.md). They cannot replace the full lower-bound, intermediate, help, idle or historical checks.
- No production grading discrepancy was demonstrated by these 97 failures. Remaining risk is greatest where a replacement adapter has no independent current perfect run in the shared check yet. Do not infer live proof from a passing historical 200, derive expected maxima from the function under test or drop a component.

## Joe’s review

[Complete roster proposal](roster.diff) supersedes 1.01. It is one side of the update. Applying it alone would move failures to the adapter comparisons. [Card adapters and independent historical checks](cards.diff) cover the 65 card failures. Keep the distinct Summit challenge decisions in the prior register. Both diffs are proposals only. The other current adapters still need a coordinated review with their archived checks. There is no approval request to accept a blanket stamp substitution or to alter any score.
