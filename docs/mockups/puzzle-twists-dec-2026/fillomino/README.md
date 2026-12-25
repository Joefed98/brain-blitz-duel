# Regions · Linked region sizes

**Verdict: OK.** A chain carries a size across the board, so a number that closes a neat region can still be wrong. In the pictured grid a 2 on top of the given 2 makes a tidy pair today; chained to the finished top 4, that square must sit in a 4. Nothing is ever added, which keeps it clear of Kakuro.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`fillominoRev 3`):
- A 7 × 7 grid of candy-coloured number squares on cream. Each region of touching equal numbers must have exactly that many squares.
- Gold outlines go round finished regions. "Filled n/31" sits above the board.
- A pad below holds only the sizes the deal uses (here 1, 2, 3, 4, 5, 7) and an eraser, then Undo and Reset.
- Clean fill 10: −2.5 per wrong number ever entered.

**The upgrade** keeps all of that.
- **New:** a brass chain between two squares, with a brass frame round each, and a brass chip at one end: "=" while open, "4 = 4" when both regions match, "4 ≠ 2" in red when they can't.

## The rule

- Two or three chains per grid. Each joins two squares in **different regions**, and **those two regions must be the same size** (so the same number).
- Every other rule is today's.
- **Why this is not Kakuro:** Kakuro's runs ask "which digits add to this total?". A chain asks no sum. It says "this region is as big as that one", so finishing one region tells you the shape of another, far off. The thinking is about growing shapes, not arithmetic.
- **Equal, not "one apart":** a chain whose sizes differ by exactly one was tried on paper. It needs a subtraction per chain and gives two answers to check (3 or 5 beside a 4), so it feels like a sum after all. Equal sizes change the decision just as much and read at a glance.

**Cut:** nothing. Clean fill counts real wrong numbers; it grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: a brass chain joins two squares in different regions, and those two regions must be the same size. Nothing adds up: the chain only carries a size across the board. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the top 4 is finished, so its chain says the square two rows down sits in a 4 too. A 4 goes in, and the 2 beside it must pair sideways. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: a 2 on top of the given 2 closes a tidy pair, legal today. But the chain ties that square to the top 4, so its region must be 4, not 2. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every region the size of its number and both chains matched, 4 to 4 and 3 to 3. The board turns gold as today, and its edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. With the 2 pair closed, the bottom 4 had no room to grow; the clock ran out with squares still bare. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, with both chains joining regions of the same size. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Drawn on the live intro example (7 × 7, 18 givens, grade 25), filled with real pad and square taps.
- Both chains were taken from its solution: the last square of the top 4 and a square of the bottom 4; a square of the top-left 3 and one of the bottom-left 3.
- The example already has one answer with today's rules, so the chains help rather than decide here. **Not proved:** that a chained deal needs its chains.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 6 × 6, one chain, with one end in a region that is already given in full. |
| Normal | 7 × 7, two chains, each needed to pick between two sizes. |
| Hard | 8 × 8, three chains, one of them joining two regions that are both still open, so the player must reason about both together. |
| Expert | 8 × 8 with fewer givens and three chains, one a **chain of three squares**: three regions of one size. |

## Scoring (new stamp `fillominoRev 4`, puzzle standard)

- **Today:** 150 + speed up to 40 (full by 45 s) + clean fill 10, −2.5 per wrong number ever entered.
- **Proposed:** 150 + speed up to 30 + **clean fill 20**, −5 per wrong number ever entered. A number that breaks a chain counts as wrong.
- **Unfinished:** up to 120 × (blanks right − wrong) ÷ blanks, + up to 10 early (at most 130), as today.
- **Older stamps:** `fillominoRev` 1 to 3 replay as today.

## Solver and proof

- `solveFillomino` and `countFillominoSolutions` (`src/lib/duel/fillominoSolve.ts`) take the chains as a constraint: when a region holding a chain end closes, the other end's square takes that number, and a branch where it can't is cut.
- `gradeFillomino` counts a chain step ("this region is 4, so that one is 4") like a branch point.
- A grid is kept only if it has **one answer with the chains** and, from Normal up, **two or more without them**. The chain ends are picked from the solution in different regions of one size (`fillominoGroups` gives the regions).

## Multiplayer

- **Seed and moves only:** the seed deals the givens and chains; the answer is today's number list.
- **Rival progress at a glance:** squares filled (n of 31) and chains matched (n of 2).
- **The first 20 seconds:** the 1s, 2s and the small regions next to givens fill at once, as today.

## Decisions for Joe

1. **Equal sizes, or sizes one apart?** Recommended: equal, for the reason above (one apart is arithmetic and starts to feel like Kakuro).
2. **Show a chain red as soon as it can't match, or only at the end?** Recommended: at once, as drawn, the same as a region that grows past its number today.
3. **Expert's chain of three.** Recommended: yes, as Expert's one new thing; it stays a size rule, not a sum.
