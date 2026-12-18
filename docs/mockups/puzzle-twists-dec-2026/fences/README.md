# Loopline · Twin fences

**Verdict: OK.** A side that fits every number can now be plainly wrong, because its twin is across the board beside a 0. On the pictured board, the side the twin rules out is on 28 of the 29 loops the numbers alone allow. Twins also stand in for numbers (12 here, not 15). The risk: twins next to a 0 are easy, so Hard and Expert need twins that no number touches.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`fencesRev 1`, `notesRev 1`):
- A 6 × 6 navy board with steel studs, numbers in cream (gold when met), a glowing mint wire for the loop.
- Tap a side to draw a line, again to cross it out; "Numbers met n/15" above the board; Undo and Reset.
- The loop lights gold on a win.

**The upgrade** keeps the board, studs, wire and counter.
- **New:** two pairs of sides carry matching tags at their midpoints: brass **A** and teal **B**.
- **New:** a tag is ringed gold when its pair is settled right and red when the pair is broken.
- Three numbers come off (12 shown), because the twins carry that information.

## The rule

- Each pair of tagged sides is **on the loop together, or not at all**.
- Drawing one side of a pair says the other must be drawn too; crossing one out says the other is empty.
- Everything else is today's: one closed loop, each number counts the lines round its square.

**Why it isn't Trail's crossing counts:** Trail asks the player to keep a running tally (how many times the path has crossed each region's line). Twins need no counting at all. They are a yes-or-no link between two particular sides far apart: the moment one side is settled, the other is too, often in a part of the board with no number near it. The decision is "which side do I trust first", not "how many have I used".

**Cut:** nothing. Loopline's extra today is the clean bonus, which counts lines drawn off the loop (a planning measure).

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: twin fences. Each pair of tagged sides is on the loop together or not at all (A with A, B with B). The twins carry what three numbers did: 12 numbers, not 15. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the 2 under the top-left 0 must take its bottom side, twin A. So the other A, in the middle of the board with no number near it, goes in too. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: the top side of row 3, column 4. 28 of the 29 loops that fit the twelve numbers use it, but it is twin B, and the other B lies under the 0: both must stay empty. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: one loop, every number met, A on twice and B on neither side. The loop lights as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The loop closed round that B side and meets all twelve numbers, but each twin is on one side only, so it is not the answer, and the clock ran out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the loop, with twin A ringed on both sides and twin B empty on both. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The pictured board is today's intro example** (6 × 6, 15 numbers), played with real taps. The picture hides three numbers (the 0 in row 2, the right-hand 2 in row 3, the 0 in row 6); the twins carry that information instead. Proved by a full search over every inside/outside colouring of the 36 squares (the counter agrees with today's solver: exactly one loop for the 15 numbers):
- with the **12 numbers** left and no twins: **29 loops**;
- twin B alone, twin A alone, or both: **exactly one** loop, today's answer;
- the B side in frame 3 is on **28 of the 29** loops that fit the twelve numbers;
- the loss frame's loop is the closest of those 28 (8 sides from the answer): it meets all twelve numbers but breaks both twins.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 5 × 5, one twin pair, both sides on the loop, one number fewer: learn that a settled side settles its twin. |
| Normal | 6 × 6, two pairs, one on and one off (pictured): twins replace three numbers. |
| Hard | 7 × 7, three pairs; at least one pair has no number touching either side, so it can only be settled through the rest of the loop. |
| Expert | 8 × 8. **New:** an "odd twin" pair (tags A and Ā): exactly one of its two sides is on the loop. |

## Scoring (new stamp `fencesRev 2`, puzzle standard)

- **Today** (`fencesRev 1`): 150 + speed 40 (full by 45 s) + clean loop 10, −2.5 per line ever drawn off the loop.
- **Proposed:** 150 + speed up to **30** (full by 45 s) + **clean loop 20**, −5 per line ever drawn off the loop. A twin broken on the final board is simply not a finish.
- **Unfinished:** today's share (up to 120 by loop sides drawn − sides off the loop) + up to 10 early, at most 130.
- **Older stamps:** `fencesRev 1` replays as today.

## Solver and proof

- `countFencesSolutions` / `solveFences` (`src/lib/duel/fences.server.ts`) gain one propagation step: when either side of a pair is set, set the other the same way (Expert's odd twin: the opposite way).
- The generator (`generateFences`) draws the loop, picks twin pairs from its sides, then removes numbers in seeded order while the count stays exactly 1 with the twins. A board is kept only if it is not unique without the twins (so they are needed).
- `fencesDeductions` (the person-style model, `logicHuman.server.ts`) gets the same twin step, so the grade still measures a person's work. On the pictured board, propagation plus twins settles 51 of 84 sides before any trial (33 left; today's board also needs trials).

## Multiplayer

- **Seed and moves only:** the seed deals the loop, the numbers and the twin pairs; the answer is today's edge string, and the server's grade checks the twins.
- **Rival progress at a glance:** "Numbers met n of 12" as today, plus a twin pip per pair, lit when both sides agree.
- **The first 20 seconds:** the 0s and the 3 settle their sides as today, and the twins that touch them pass that on at once.

## Decisions for Joe

1. **Both-or-neither on Normal, and "exactly one" only on Expert?** Recommend **yes**: one meaning per tag until the player knows the game.
2. **Do twins replace numbers (12 shown here, not 15)?** Recommend **yes**. On a board already unique, twins would add nothing to work out.
3. **Show a broken twin live?** Recommend **only when the other side is crossed out or beside a 0** (red ring), like today's over-ring on a number; never reveal the answer.
