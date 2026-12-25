# Trail · Crossing counts

**Verdict: OK.** A step to any free neighbour was always legal. Now it can spend a region's last crossing, and the path then has to leave by a line it may not cross again. The badges also let the board carry fewer fixed numbers. The risk is that counting crossings is fiddly on a small phone, so the live badges have to do the counting.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`depthRev 3`):
- A 6 × 6 board of basalt stones on teal ground.
- 10 fixed numbers on cream stones.
- A glowing mint path that ends in a ring and turns gold on a win.
- Undo costs 2.5.

**The upgrade** keeps the stones, the path and the gold win.
- **New:** the board is split into tinted regions by dashed white lines.
- **New:** a badge row above the board shows "⇄ used / needed" per region, turning green when exact and red when over.
- **New:** a white dot marks each crossing on the path.

## The rule

- The path must cross each region's line **exactly** its badge's number of times.
- A step from a square in one region to a square in another counts once for each of the two regions, diagonals included.
- Everything else is today's: king moves, every square once, and each fixed number at its own step.
- Normal shows 7 fixed numbers instead of 10.

**Cut:** nothing is points-only today. Clean path (undos) grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: the board is split into regions, each with a badge “⇄ used / needed”: how many times the path must cross that region’s line. A white dot marks each crossing. Fewer fixed numbers are needed (7, not 10). | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: 6 goes up-right and the path stays in the orange region. Blue has one crossing, so it must be entered once and finished in one go. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: 6 straight down. A legal step, but it spends blue’s only crossing; coming back out for the rest of the board would make two. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: one path through all 36, every badge exact. The path turns gold as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: after the average line the path left blue again (2 of 1), undid, and ran out of time. Today’s loss look: the break ringed red. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution path with its crossing dots and every badge met. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The pictured answer path:**
- It was built by hand, and the gallery's kit checks it: every step is a king move, and all 36 squares are visited once.
- The badges (orange 3, purple 4, blue 1) are worked out from that path.
- It is not proved to be the only answer.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 5 × 5 with two regions and 9 numbers. |
| Normal | 6 × 6 with three regions and 7 numbers. One region with a badge of 1 must be entered once and finished in one go. |
| Hard | 7 × 7 with four regions and about 12 numbers. |
| Expert | 7 × 7 with four regions, L-shaped. **New:** one badge shows "?", so its count must be deduced. |

## Scoring (new stamp `trailRev 1`, a new key; puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 60 s) + **clean path 20**, −5 per undo (today's charge, doubled with the bonus).
- **Unfinished:** 120 × progress (today's measure) + up to 10 early (at most 130).
- **Older stamps:** `depthRev` 3 and older replay as today.

## Solver and proof

`trCountSolutions` keeps a running crossing count per region.
- It cuts a branch when a count goes over its badge.
- It also cuts when a region's count is short and the squares left in it can't supply enough crossings.

A board is kept only if:
- it has **one answer with the badges**;
- it has **more than one without them**, so the badges carry logic.

Normal draws from a rebuilt bank of 300, as today.

## Multiplayer

- **Seed and moves only:** the seed picks the board; the answer is today's path and undo timeline.
- **Rival progress at a glance:** squares on the path (n of 36).
- **The first 20 seconds:** the opening run toward the first fixed numbers is quick, as today.
