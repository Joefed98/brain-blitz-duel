# Meteor

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `snake` | Arcade · Retro | `puzzleScoreRev=3` `snakeRev=17` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Retro**  
**Agreed** · 20–21 December 2026 · Arcade record

## Objective

**Agreed** · Grow a trail and close loops around stars without colliding.

## Keep

**Agreed** · 60 seconds. Continuous four-way travel, swipe or arrows/WASD, buffered turns, no reversal. Wrap all edges. Grow through stars. Individual stars and stationary gold-centred groups. **Trial** five singles and one group of 3–6 standards around gold, replenished on a seeded sequence.

## Cut

**Agreed** · No lane, streak, warp or survival points.

## Change

Agreed 22 December 2026.

**Agreed** · **Bright tail.** Only the marked recent section of the tail may be crossed. Contact with any older section causes a crash, subject to the existing recovery protection. Keep the transition between the eligible and dangerous sections clearly visible throughout play.

**Trial** · The bright section extends up to 30 cells behind the head on every difficulty. It cannot extend beyond the player's current tail or the most recent eligibility reset.

**Agreed** · **Eligibility resets.** Wrapping across any board edge, travelling through a wormhole, completing a successful loop or crossing an empty loop resets the bright section. Existing tail remains dangerous wherever it survives. Begin building a new bright section from the arrival or crossing cell.

**Agreed** · **Closing a loop.** When the head enters an eligible tail cell, the continuous trail from that cell to the head forms the loop. The loop must be entirely on the visible board and contain no edge wrap or wormhole transition.

**Agreed** · **Inside the loop.** Use only the completed loop as the boundary. Treat its cells as walls and identify the outside through horizontal and vertical connections from beyond the board. Every remaining enclosed non-boundary cell is inside. Ignore older tail sections, rocks and wormhole connections when determining the interior. Board edges cannot substitute for missing sections of the loop.

**Agreed** · **Successful capture.** If the loop encloses at least one star, collect every enclosed standard and gold star once. Award its ordinary collection value and apply its normal growth effect. Award 1 additional point per enclosed star, with a combined enclosure maximum of 20 points per round. Remove the completed loop from the tail, retain the surviving older tail and continue forward from the crossing cell.

**Agreed** · **Empty loop.** Crossing the bright section without enclosing a star is safe. Award no points, remove no tail and reset crossing eligibility. The previous tail immediately becomes dangerous again. Continue forward without pausing or reversing.

**Trial** · After an empty crossing, give the same brief protection from tail contact that a recovery gives, only long enough to get clear, so the next step can never be a forced crash into the tail that has just turned dangerous. Use the shortest value that makes this true on every shape.

**Agreed** · **Gold-centred groups.** Apply the ordinary star values and enclosure bonus. No separate award for enclosing a complete group.

**Agreed** · **Rocks.** Enclosing a rock has no effect on it. Loops cannot destroy, move or disable rocks. Preserve head-only rock collisions.

**Agreed** · **Wormholes.** Entering a wormhole transports the head to its paired exit while preserving direction. Reset crossing eligibility on arrival. The transported movement cannot close a loop. Wrapping and wormhole travel provide no immunity from collisions at the destination.

**Agreed** · **Difficulty progression.** Easy has no wormholes. Normal introduces 1 clearly identifiable pair in a predictable position with generous approaches. Hard and Expert introduce additional pairs and more demanding routing decisions.

## Add

**Agreed** · **Hazards.** Warn of rocks and showers. Head-only rock collision. Recovery shortens tail and grants brief protection, keeping score. Paired wormholes retain direction. Introduce a simple example on Normal under the later difficulty agreement.

## Controls

**Agreed** · Swipe or use arrows or WASD. Buffer turns without reversing.

## Levels

**Trial** · Trial 2/1/1/0 recoveries. Vary speed, rock density, forecast time and cluster access. Teach wormholes on Normal.

## Scoring

**Agreed** · Standard stars 140, gold 40 and one extra per enclosed star capped at 20. No expiry, decay, lanes, streaks, warp bonuses or survival points. Vary speed, rock density, forecasts and cluster access. End on 200, fatal crash or timeout.

## At time or failure

**Agreed** · Keep score on recovery. End at the cap, a fatal crash or time.

## Open details

**Trial** · Compare bright-tail lengths of 24, 30 and 36 cells. Start with 30. Measure successful captures, accidental crashes, empty-loop escapes, oversized loops and whether the dangerous tail remains a meaningful constraint.

**Trial** · Start with 2 wormhole pairs on Hard and 3 on Expert. Adjust to preserve readable routes and adequate reaction time.

**Trial** · Establish starting tail length, movement speed, growth per star, recovery shortening, protection duration and the standard and gold star collection targets.

**Agreed** · Verify that the enclosed-star growth and loop removal resolve consistently, including when the completed loop consumes nearly the entire tail. Confirm crossing-cell ownership, tail movement order, edge arrivals, wormhole exits, simultaneous star collection and collisions, and the final movement at expiry.

**Agreed** · Test thin loops, irregular loops, adjacent tail sections, empty crossings, edge-adjacent loops and loops enclosing wormhole entrances. Confirm that only the completed loop determines captured cells.

**Agreed** · Demonstrate a human-feasible, server-verifiable route on every deal and difficulty earning all 140 standard-star points, 40 gold-star points and 20 enclosure points together within 60 seconds. Confirm sufficient opportunities to rebuild the tail between captures.

**Agreed** · Compare deliberate cluster capture against direct collection, repeated small loops, repeated empty crossings and frequent wrapping. Confirm that thoughtful route planning consistently improves performance.

**Agreed** · Test phone readability at full movement speed.

**Agreed** · Confirm that Normal teaches wormhole entry, preserved direction and the bright-tail reset before harder layouts combine these mechanics with substantial rock pressure.

What was measured and the trial values built: [arcade standard page](../../arcade-standard/snake.md), "snakeRev 18".

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Daily  /  Parallel loops, possible shared arena.

## 30 December · display only

Revision 18's saved board holds the end of the same run, including the shield, star positions and the reason the run ended. The board extends to the foot as in live play. The earlier rules, controls and points stay in place. [Measurements and pictures](../../audit-dec30/perfect/snake.md).
