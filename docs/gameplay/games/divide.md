# The Divide

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `divide` | Arcade · Joulz | `divideRev=1` `puzzleScoreRev=3` `speedPar=1` |

> **Agreed, 31 December 2026, built 1 January 2027 as `divideRev` 3:** sparks, fire and cages replace the deep loops and chains
> below. The agreed design is the Divide section of [races-final-dec31.md](../../build-dec-2026/races-final-dec31.md); the rules
> as built are in [the arcade standard's page](../../arcade-standard/divide.md). What follows describes `divideRev` 2, which
> stored rounds keep.

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Joulz**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Place The Divide in Joulz. Read the sparks, choose how far to venture and get the wire home. Keep the 60-second round, three lives, three gold beacons, level targets and five scoring components. Add a depth requirement to the chain. Small captures remain a useful way to build land and approach a beacon.

## Keep

**Agreed** · 22 December 2026 · **Field** — Start in the middle of the bottom edge. Your starting land is a thin rail round the edge of the play area, no more than about 8 px a side as drawn, in place of the two rings of border cells. Travel along it and return to it to close a capture. The open field fills the space inside: 20 × 34 square cells, 680 in all, up from 480. All percentages use the 680 open cells. Place one gold beacon in each third of the field. Claim each once when its cell becomes yours.

**Agreed** · **Capture** — Leaving your land exposes the wire. Return to owned land at a cell centre to claim the wire and all pockets containing no live hazard. If every pocket is empty of hazards, leave the largest open. A shallow loop can still claim a large pocket and any beacon inside.

## Cut

**Agreed** · Exclude shallow out-and-back captures from chain credit. Their land still counts.

## Change

**Agreed** · Previously a capture of 24 cells alone could qualify. Now the player must venture at least three cells from existing territory during that excursion **and** claim at least 34 new cells on closing, equal to 5% of the 680-cell field (24 of the earlier 480). Count the new wire and captured pockets towards area. Depth comes from the route travelled. A large pocket alone cannot meet both requirements.

## Add

**Agreed** · **Timing** — The first deep capture starts the chain. Close the next deep capture within six seconds to reach ×2 and earn 5 points. A third within six seconds of the second reaches ×3 and earns 10. Further timely deep captures earn 10 each up to the overall 20-point cap. A cut or an expired window resets the chain. Shallow captures award no chain points and never refresh the timer.

**Agreed** · **Example** — A two-cell-deep sweep claiming 40 cells earns land only, plus any beacon. A three-cell-deep loop claiming 34 qualifies. Four qualifying captures five seconds apart with no cuts earn 0, 5, 10 and the final 5 points. With eight seconds left and a 15-point deficit, a player can risk crossing between sparks for a beacon and the next chain award.

## Controls

**Agreed** · Swipe anywhere on the play area, or use desktop arrow keys. Travel at ten cells per second and turn at cell centres. Tap to stop on owned land, or press Space on desktop. The outer edge stops movement. Out in the field you cannot park, reverse straight back or turn into your own wire.

## Levels

| Status | Difficulty | Hazards | Land target | Par |
|---|---|---|---:|---:|
| **Agreed** | Easy | One slow spark on a loop | 55% | 40 s |
| **Agreed** | Normal | Two sparks on loops | 65% | 40 s |
| **Agreed** | Hard | Three sparks bouncing off walls | 72% | 42 s |
| **Agreed** | Expert | Two fast loops and two fast bouncers. Keep the edge patrol on the rail for the final 15 seconds. | 78% | 45 s |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Territory | 100 | Scale linearly to the level’s land target. |
| **Agreed** | Gold beacons | 40 | Share across the three beacons, full for all three. |
| **Agreed** | Clean captures | 25 | Reach the land target, then deduct 10 per cut, with a floor of zero. |
| **Agreed** | Deep capture chains | 20 | Earn successive deep capture awards as above. |
| **Agreed** | Speed | 15 | Reach the land target by par for full points. Reduce to zero at 60 seconds. |
| **Agreed** | **Total** | **200** | Reach the target by par without a cut, secure all three beacons and earn all 20 chain points before the run ends. |

**Agreed** · The first time the land target is reached determines the speed award. A player can complete the chain and beacons afterwards. Preserve the existing zero for no input and one-point minimum for a played run.

## At time or failure

**Agreed** · If a spark touches the exposed wire, lose one life, wipe the open wire and restart where you left your territory. Keep prior land, beacons and earned chain points. Reset the live chain. A cut takes priority over closing on the same tick.

**Agreed** · **End** — Stop on the last life lost, at 60 seconds or when the land target, three beacons and full chain points are secured. Resolve the final tick before expiry. An open wire earns nothing at the buzzer. A player finishing early leaves everyone else free to finish.

## Open details

**Agreed** · **Depth as built** — Depth is measured from the nearest land owned at launch, corners included, so running alongside the rail cannot fake it. A shallow capture leaves the chain and its timer as they were. The wire turns gold when depth is reached, and the ring round the spark shows how long remains to close the next loop.

**Trial** · **Reason for changing the chain** — In the development report’s first 12 Hard deals, a bot repeating 24–32-cell captures earned the full chain on 12 of 12 and a median score of 180. Another bot staying within two cells of any owned land filled the chain on 11 of 12. Tiny captures still reached the land target on all 12. The depth rule tackles the chain advantage. The wider value of safe play still needs testing.

**Agreed** · **Validation** — Repeat those tests, including a bot that briefly darts three cells out before returning to the edge. Compare with skilled routes, measure late recovery, ties and touch control, and check that beginners can tell why a capture qualified. The original 120 deals per level were proved under the earlier rule. Use a new gameplay stamp and prove 200 again on every deal, including enough space for deep loops after taking land. Verify human feasibility and preserve historical replays.

## Mode fit

**Trial** · **Ranked tiebreak** · Exceptional potential  /  **Best fit** · Room finale  /  Identical hazards, independent territory.

**Agreed** · **Fairness** — Parallel play on identical fields with identical beacon positions, hazard paths and timings. Sparks follow the deal independently of player movement. Each player shapes their own territory. Keep rival milestones compact and avoid revealing routes.

**Trial** · **Fit** — Exceptional potential for Room finales and Ranked tiebreaks. Excellent for Score Attack, Knockout and Weekend Cup. Competitive selection awaits evidence. No shared arena agreed.
