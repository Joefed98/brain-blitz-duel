# Kakuro · Limited digits

**Verdict: strong.** A digit can be legal in its run and still be wrong, because the grid needs it somewhere else. In the pictured grid, 6 and 1 make the bottom-right 7 perfectly well, but that spends the only 6.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`kakuroRev 3`):
- A green clue grid with cream squares.
- A pad laid out as 1 to 5 and Notes, then 6 to 9 and Clear.
- Tapping a clue shows its digit sets.
- Clean grid 10.

**The upgrade** keeps all of that.
- **New:** a restricted digit's key gets a green ring and a counter: "1 left", "0 left", or "none" for a digit the grid never uses.
- Only restricted digits show counters.

## The rule

- One or two digits per grid come in an exact supply for the whole grid, and the answer uses exactly that many.
- At 0 the key greys out. A restricted digit can't be placed beyond its supply, so the pad itself prevents that mistake.
- Clearing a square gives its digit back to the supply.
- Every other rule is today's.

**Cut:** nothing is points-only today; clean grid counts rule-breaking digits. It grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: a few digits come in a limited supply for the whole grid, shown on their keys (here: no 2s, one 6). Every other digit is free as today. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the one 6 goes where the 33 column and the 25 row cross, the only square that can’t do without it. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: 6 and 1 make the 7 at the bottom right. Both digits are legal there, but it spends the only 6 and the grid can no longer be finished. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: every run adds up, the 6 used once and no 2 anywhere. The grid turns gold as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The 6 stayed in the corner, the 33 column could not add up without it, and the clock ran out. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, with the limited digits ringed so the player sees where the supply went. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The pictured grid was found by search:**
- It is 6 × 6 with 21 white squares (Hard's count; Normal's 16 to 19 behaves the same).
- With today's rules it has **12 answers**. With "no 2s, one 6" it has **exactly one**.
- The search script is described in the [index](../README.md#how-the-examples-were-made).

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 5 × 5 with one restricted digit, a "none": a digit that never appears. |
| Normal | 6 × 6 with two restricted digits (one "none", one "1 left"), needed for the one answer. |
| Hard | 7 × 6 with two restricted digits at 1 or 2 left, and fewer forced runs, so the supply carries more of the logic. |
| Expert | 7 × 7 with three restricted digits. **New:** the tap-a-clue digit sets ignore the supply, so the player must strike out what the supply rules out. |

## Scoring (new stamp `kakuroRev 4`, puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 60 s; Expert by 77 s) + **clean grid 20**, −5 per rule-breaking digit ever entered. A legal digit that later proves wrong costs only time, as today.
- **Unfinished:** up to 120 × (right − wrong) ÷ white squares, + up to 10 early (at most 130).
- **Older stamps:** `kakuroRev` 1 to 3 replay as today.

## Solver and proof

`countKakuroSolutions` takes the supply as a constraint: a running count per restricted digit, with the branch cut when the count goes over.

A grid is kept only if:
- it has **one answer with the supply**;
- it has **two or more without it**, so the supply is needed;
- `kakuroPersonSolve`, given a supply step ("this digit is used up, so the rest follows"), finishes it.

The grade counts supply deductions like branch points. Grids are still generated live from the seed.

## Multiplayer

- **Seed and moves only:** the seed deals the grid and supply; the answer is today's digit timeline.
- **Rival progress at a glance:** squares filled (n of 21).
- **The first 20 seconds:** the short runs (4 = 1 + 3, 5 = 1 + 4) fill at once, as today.
