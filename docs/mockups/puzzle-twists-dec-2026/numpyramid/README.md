# Integer Pyramid · Linked pyramids

**Verdict: OK.** A stone can make every sum in one pyramid and still be wrong, because the chained brick is the same stone in the twin. It costs a compact twin and a swap on small phones.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`depthRev 3`, no game stamp of its own):
- Four sandstone pyramids in turn, each with its tray of stones (two of them decoys).
- Each brick is the sum of the two below. A right sum shows a gold seam, a wrong one a red crack.
- Clean 10: 2.5 for each pyramid where no wrong stone was ever entered.

**The upgrade** keeps all of that: the same stones, sockets, seams, cracks, tray and gold finish.
- **New:** the round's four pyramids come as **two linked pairs**. The second of each pair, the twin, sits compact in the board's empty top corner, in the same stone, on a dark quarry plate. Tap it to swap which pyramid is big.
- **New:** a brass chain tag and a gold ring mark the linked bricks, one in each pyramid.

## The rule

- A chained brick in one pyramid and its chained twin brick are **one stone**: whatever goes in one shows in both.
- Each pyramid's sums must hold as today, so the chained stone has to work for both.
- The twin has fewer givens than today. On its own it has several answers; the chain leaves one.
- Every other rule is today's.

**Cut:** nothing is points-only today; clean counts wrong stones. It grows to fill the new split.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667](375x667/0-today.png) | [390x844](390x844/0-today.png) |
| 1 | The twist: pyramids come in linked pairs. The chained brick at A’s bottom right and the one at the twin’s bottom left are one stone: the same number fills both. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: the 3 at A’s bottom right first (4 + 3 makes the 7). The chain carries it into the twin, whose sums had five answers; now they have one. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: starting in the open twin, 6 and 4 make every twin sum, a legal fill today. But the chained stone is A’s corner too, and 4 + 6 cracks A’s 7. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: A and its twin both complete with the chained 3 in each. The stones turn gold as today, and the board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line. The twin was filled with 6 and 4 first, A’s 7 stayed cracked, and the clock ran out on the pair. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the solution, with the chained pair ringed in both pyramids. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**How the example was made:**
- Pyramid A is today's live intro example, played with real taps (`source/live/games/numpyramid.ts`). Its bottom-right brick is forced: 4 + 3 = 7.
- The twin was worked out by hand from that 3: 32 / 17 15 / 8 9 6 / 3 5 4 2, with 32, 4 and 2 given. On its own its bottom row is (x, y, 4, 2) with x + 3y = 18, which has **five** whole-number answers; the chain's 3 leaves one. The tempting one is 6 and 4: every twin sum holds.
- Checked by hand, not by search. On the live example A is forced by its own givens (it is the intro's easiest pyramid), so here only the twin needs the chain; on Hard and up both do (see Levels).

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 4-row pairs, one chain. One pyramid is forced on its own and the chain only carries its stone across. |
| Normal | A 5-row pyramid with a 4-row twin, one chain. The twin has several answers until the chain is placed (as pictured). |
| Hard | Two chains per pair, and **neither pyramid is forced alone**: the player has to find which chain one side settles first. |
| Expert | Two chains, and **one tray for the pair**: a decoy in one pyramid is a real stone for the other, so spending a stone in the wrong pyramid strands it. |

## Scoring (new stamp `pyramidRev 1`, puzzle standard)

- **Today:** finish 150 + speed up to 40 (full by 75 s) + clean 10 (2.5 a pyramid).
- **Proposed:** finish 150 + speed up to 30 (full by 75 s) + **clean 20**: 10 for each linked pair where no wrong stone was ever entered. A wrong stone is one that cracks a sum in either pyramid of the pair; a chained stone counts once.
- **Unfinished:** up to 120 × (pairs done + the share of stones right in the current pair) ÷ 2, + up to 10 early (at most 130).
- **Older stamps:** rounds without `pyramidRev` replay and score as today.

## Solver and proof

`npCountSolutions` and `npCountSolutionsFast` (`numberPyramidLevels.ts`) count a pyramid's answers over its tray. A pair adds one shared unknown per chain: count the pair as one system, the chain cells tied to one value.

A pair is kept only if:
- the pair has **one answer**;
- the twin (Normal) or each pyramid (Hard and Expert) has **two or more answers alone**, so the chain is needed;
- `npPersonSolve`, given a chain step ("this stone is the twin's too, so the rest follows"), finishes it.

The tray deals one stone per chain, not two. Pairs are still generated live from the seed.

## Multiplayer

- **Seed and moves only:** the seed deals both pyramids, the chains and the tray; the answer is today's stone timeline, with a chained stone written once.
- **Rival progress at a glance:** pairs done and stones placed (for example, "Pair 1 · 7 of 13").
- **The first 20 seconds:** the forced side's stones fill as today, and the first chained stone lands within them.

## Decisions for Joe

1. **Round shape.** Two linked pairs (four pyramids, as today's count) or three smaller pairs? **Recommend two pairs**: the same length and tray rhythm as today.
2. **One stone or two.** Does a chained stone fill both pyramids at once (pictured) or must it be placed in each? **Recommend one stone**: it is what makes a twin-only fit break the other side at once.
3. **Small phones.** Compact twin with tap to swap (pictured), or both pyramids side by side at smaller stones on tall phones only? **Recommend the compact twin everywhere**, so every phone plays the same board.
4. **Clean.** Does a stone that cracks only the twin count against clean? **Recommend yes**: the pair is one puzzle.
