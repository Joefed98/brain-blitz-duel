# Counterweight · One tray for the scales in view

**Verdict: strong.** A weight that balances Scale A neatly may be the one weight Scale B can't do without. The pictured example was found by search: 3 and 5 balance A perfectly, and leave B impossible.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`balanceRev 5`):
- Four scales, one at a time, each with its own tray.
- The par-hangs bonus (15) only rewards not putting weights back, because moving a hung weight is free. It is close to points only.

**The upgrade** shows two scales at once, sharing one tray. It keeps:
- the wooden beam on its post;
- the distance numbers;
- green bells for tray weights and grey-green for fixed ones;
- the turning-force bars;
- the gold pivot when balanced.

## The rule

- Scales come in pairs (Normal: two pairs, four scales), and both scales of a pair are in view. One tray serves the pair.
- **Every tray weight must hang** before the pair is done; then Next pair.
- Moving a weight between notches of the same scale is free, as today.
- **Moving it to the other scale counts as a hang.** So does taking it back to the tray and hanging it again.
- Hang limit per pair: tray size + 8.

**Cut:** nothing. Par hangs becomes a real decision (which scale gets which weight), so it stays as the whole bonus.

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667 (intro)](375x667/0-today-intro.png) | [390x844 (intro)](390x844/0-today-intro.png) |
| 1 | The twist: two scales in view share one tray. Every tray weight must hang somewhere, so a weight spent on Scale A is gone for Scale B. | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: A takes 2, 3 and 4, leaving 5 and 7, the only pair that can lift Scale B’s heavy right side. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: 3 and 5 also balance Scale A. But then 2, 4 and 7 can’t balance B anywhere, and moving one across costs a hang. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: both scales of the second pair balanced with five hangs, par. The board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average split, then weights moved back and forth until the clock ran out. Scale A is balanced, B never is. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): the only arrangement, with each tray weight tagged by the scale it went to. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

**The pictured pair:**
- Scale A has fixed weights 6 at right 4 and 3 at left 1.
- Scale B has 9 at right 1, 9 at right 3 and 1 at left 3.
- The tray holds 2, 3, 4, 5 and 7.

**Search result:** an exhaustive search over every split and every notch found exactly one full answer:
- A takes 2 at right 2, 3 at left 3 and 4 at left 4.
- B takes 5 at left 1 and 7 at left 4.

**The trap:** A balanced with 3 at left 2 and 5 at left 3. That leaves 2, 4 and 7, which can't balance B.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | One pair of 6-notch scales and a tray of 4, with the readout shown. |
| Normal | Two pairs of 8-notch scales, a tray of 5 per pair. The split is unique and at least one tempting split is a dead end. |
| Hard | Three 10-notch scales in view sharing a tray of 7: a three-way split. |
| Expert | Three scales with the readout hidden (today's Expert). **New:** the tray holds one weight too many; the pair is done when all scales balance with exactly one weight left, and which one is forced. |

## Scoring (new stamp `balanceRev 6`, puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 60 s; Expert by 86 s) + **par hangs 20**: full when every tray weight was committed once, 0 at twice.
- **Unfinished:** 30 per balanced scale + up to 2.5 each early (at most 130).
- **Older stamps:** `balanceRev` 2 to 5 replay and score as today.

## Solver and proof

`balancedArrangements` (today's exhaustive search) runs per split.
- For each way to share the tray between the scales in view, it counts the balanced arrangements of each scale. Multiplied and summed over the splits, the total must be **exactly 1**.
- A deal also needs at least one balanced arrangement of one scale that leaves the other unsolvable. This proves the shared tray changes a decision.
- `personSolveScale` must still finish.

**Cost:** for the pictured size (5 weights, 2 scales, 16 notches) a plain JavaScript search ran in well under a second. Hard's three-way split is the costly case and should be built into a bank offline.

## Multiplayer

- **Seed and moves only:** scales are dealt from the seed; the answer is today's hang log with a scale index added. The server replays it.
- **Rival progress at a glance:** scales balanced (0 to 4).
- **The first 20 seconds:** the first hang lands in seconds, and a scale often balances inside 20 s. The strip can also show weights hung of the pair's tray so it moves sooner.
