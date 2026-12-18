# Island Link · The reef (shared bridge capacity)

**Verdict: strong.** A bridge can be perfectly legal for both its islands and still be wrong, because it spends planks the reef needs for another crossing. In the pictured board, a double down the middle fills the reef and strands the 1 on the left.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`bridgesRev 1`):
- Brass island discs on blue water, wooden bridges dragged island to island, a double for a second drag.
- The island's number counts down and turns to a tick when it's full; "Islands n/10" above the board.
- Cars drive the bridges on a win. Clean build 10.

**The upgrade** keeps all of that.
- **New:** a reef: a line of red and white buoys across the water, with a brass chip "⚓ Reef 1/4".
- Each crossing is ringed on the buoy line (gold when built, dashed while still needed).

## The rule

- A reef is a straight buoy line between two rows (or two columns). Its badge gives the **exact** number of planks that cross it; a double counts 2.
- The chip counts up as bridges cross it and turns red when the reef is full while a crossing is still needed, or over.
- A bridge that would take the reef past its number is refused with today's soft shake, so overfilling can't happen. Filling it with the wrong bridges can.
- Every other rule is today's: numbers, no crossing bridges, at most two between a pair, all islands linked.

**Cut:** nothing is points-only today; the clean-build bonus counts wrong bridges. It grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: a reef of buoys crosses the water. Its badge says how many bridge planks cross it in all (a double counts 2): here exactly 4. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the lone bridge from the 1 on the left goes across first. Three crossings must share the reef’s 4: 1 here, 2 on the right, 1 in the middle. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: a double down from the 2 in the middle. Legal today, but with the right side’s double the reef is full (4/4), and the 1 on the left can never cross. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every island full and the reef carries exactly 4. The cars drive the bridges as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The reef filled with the 1 still stranded; time ran out with two islands short. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution with the reef and its three crossings marked. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The pictured board** is today's live intro example (7 × 7, 10 islands), played with real drags. The reef's 4 is worked out from its solution (crossings 1 + 2 + 1). The example already has one answer without the reef, so here the reef only shows the idea; the generator below is what makes it needed.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 6 × 6, no reef (today's Easy). |
| Normal | 7 × 7 with one reef across the whole board. |
| Hard | 7 × 7 with two reefs, one across and one down, so a bridge near the middle can spend both. |
| Expert | 8 × 8 with two reefs and **a short reef** that covers only part of a row, so the player must see which bridges cross it at all. |

## Scoring (new stamp `bridgesRev 2`, puzzle standard)

- **Today:** 150 + speed up to 40 (full by 45 s) + clean build 10 (−2.5 per wrong bridge).
- **Proposed:** 150 + speed up to 30 + **clean build 20**, −5 per wrong bridge ever built (a refused reef bridge is not built, so it costs nothing but time).
- **Unfinished:** today's share of the solution's bridges, right − wrong, up to 120, + up to 10 early (at most 130).
- **Older stamps:** `bridgesRev 1` replays and scores as today.

## Solver and proof

`solveBridges` / `countBridgesSolutions` (`bridges.server.ts`) take the reefs as constraints: a running plank count per reef, with the branch cut when a reef goes over or can no longer reach its number.

A board is kept only if:
- it has **one answer with the reefs**;
- it has **two or more without them**, so the reefs are needed;
- `bridgesDeductions`, given a reef step ("the reef has 1 plank left, so this pair can't be doubled"), finishes it.

The guess-share guards (`bridgesGuessShare`, `bridgesRandomShare`) stay as they are.

## Multiplayer

- **Seed and moves only:** the seed deals islands and reefs; the answer is today's bridge timeline.
- **Rival progress at a glance:** islands full (n of 10), as the label shows today.
- **The first 20 seconds:** the forced bridges (a 1 with one neighbour, a full corner) go down at once, as today; the reef starts to matter by the middle of the board.

## Decisions for Joe

1. **Refuse or allow an overfull reef?** Recommended: refuse with today's shake, so the reef is a planning rule, not a trap.
2. **Stamp key.** Bump `bridgesRev` to 2 (recommended), rather than a new key.
