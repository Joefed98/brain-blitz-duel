# Topsy-Turvy · Switch holes

**Verdict: strong.** Filling the switch hole is always a good tilt, and the order decides whether another ball can still get home. Every tilt in a level was already a plan; now the order of homecomings is part of it too.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`gravityRev 9`):
- Three 10 × 10 boards with six glass marbles and their cups.
- Stone blocks, tilts against a par, and no stars (dropped on `gravityRev 6`).

**The upgrade** keeps the tray, the stones, the marbles with their marks, the cups, the arrow pad, and Undo and Reset.
- **New:** one cup per board is a switch, drawn with a dashed white ring and a turn arrow.
- **New:** one striped steel wall of three squares, with a gold pin in its middle.
- A dashed outline shows where the wall will go.

## The rule

- At the end of the tilt in which the switch hole fills, the wall turns a quarter turn about its pin.
- A filled hole stays filled, so on Normal the wall turns once per board.
- **If a ball stands where the wall would swing,** the turn waits and happens at the end of the first tilt that leaves the space clear. The waiting wall pulses.
- Everything else is as today:
  - balls roll until they hit something;
  - a ball drops into its own hole, and a filled hole blocks;
  - no ball drops on the first tilt;
  - the tilt limit is the fewest + 8;
  - Undo and Reset give tilts back.

**Cut:** nothing. The stars, the only points-only part, already went in `gravityRev 6`.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: the blue hole is a switch (dashed ring). The tilt that fills it turns the striped wall a quarter turn round its gold pin; the dashed outline shows where it goes. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: send purple home down column 7 while the wall still stands upright (no ball drops on the first tilt, as today); only then fill the switch. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: tilt right first. Blue fills the switch, a fine move on its own, but the wall turns across column 7 and purple now stops on it. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: three boards at par, 13 tilts. Undo and Reset give tilts back, as today. The board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: after the average line the wall is stuck turned, because a filled hole stays filled. Purple can’t reach home and the tilts run out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the shortest routes with the switch tilt marked, as today’s “Shortest routes”. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

The positions are drawn by hand, with each ball's roll traced against the blocks. They are not a generated board.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 2 boards. The switch is on board 2 only, and its turn only opens a way (fill it early). |
| Normal | 3 boards, one switch each. The turn opens one way and closes another, so the order matters. |
| Hard | The switch ball's own route passes through the wall's swing. Clear the swing first, or the turn waits. |
| Expert | **New:** two switches per board turn the same wall, so the second filling turns it back. Person-solvable as today. |

## Scoring (new stamp `gravityRev 10`, puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 40 s) + **par tilts 20**: full at the summed fewest, 0 at 1.5 × (as `gravityRev 9`).
- **Unfinished:** (120 × share of balls home + up to 10 early) × the waste factor (at most 130).
- **Older stamps:** `gravityRev` 9 and older replay exactly as today.

## Solver and proof

`topsySearch` (BFS) already keeps which holes are filled. The wall's direction follows from that, plus whether a turn is waiting, so the state grows by at most one bit.

A board is kept only if:
- its fewest tilts are found with the wall rule;
- the board with the wall frozen in either position needs **more** tilts or is unsolvable, so the switch matters;
- some order of homecomings that fills the switch first is at least 2 tilts over the fewest, so the order is a real decision.

The level bank (`scripts/topsy-levels-bank.ts`) is rebuilt with these filters.

## Multiplayer

- **Seed and moves only:** the seed deals the boards; the answer is today's tilt log, which the server replays.
- **Rival progress at a glance:** balls home (n of 18). A rival's wall turning can flash their dot once.
- **The first 20 seconds:** board 1's first balls drop within a few tilts, as today.
