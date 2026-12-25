# Checkout · Shared dartboard

**Verdict: strong.** A checkout that is perfectly good on its own can leave a later target with no finish. That is the Nucleus kind of twist: the player has to plan the five targets as one board.

![Today beside the upgrade, 375 × 667](sheet-375x667.png)

[Tall phone sheet (390 × 844)](sheet-390x844.png)

## Today and the upgrade

**Today** (`checkoutRev 4`):
- Five boards, one target at a time.
- Each board allows three darts and finishes on a double.
- A treble or the bull also checks out, as a "big finish" worth up to 10 points.

**The upgrade:**
- One board for the whole round, with all five targets visible in a row above it.
- The board itself is unchanged: the same SVG dartboard, cream, black, red and green rings, gold darts, and the cyan aim preview ("T12 = 36").
- The finishing ring keeps its green glow.

## The rule

- Five targets are dealt from the room seed and played in order. Each shows its dart limit (1, 2 or 3) as pips.
- **The double that checks out a target closes its whole wedge for the rest of the round.** It is drawn hatched and its number is struck through.
  - A dart in a closed wedge scores 0. It counts as a dart, not a bust.
  - Setup darts never close anything.
  - The bull checks out like a double and then closes.
- Busts work as today: going below zero, or reaching 1, clears the current target's darts.
- Undo dart works inside the current target only.
- **Reset round** reopens every wedge and goes back to target 1. The darts already thrown still count.

**Cut:** big finishes (10 points). They only paid for a style of finish, and a double was always just as good, so they changed no decision.

**Kept:** the bull as a finish, because it closes too and so becomes part of the plan. Treble finishes are dropped on Normal (decision 1 in the [index](../README.md#decisions-for-joe)).

## Frames

<!-- frames:start -->
| # | Frame | Small phone | Tall phone |
| --- | --- | --- | --- |
| 0 | Today, captured from the live app | [375x667 (intro)](375x667/0-today-intro.png) | [390x844 (intro)](390x844/0-today-intro.png) |
| 1 | The twist: one board for all five targets. The double that finishes a target closes its whole wedge (20 is gone after the 40). | [375×667](375x667/1-twist.png) | [390×844](390x844/1-twist.png) |
| 2 | Great move: 56 as T12, D10. The 8 still has D4, its only one-dart finish. In a room the race strip shows each rival’s targets. | [375×667](375x667/2-great.png) | [390×844](390x844/2-great.png) |
| 3 | Average move: 56 as T16, D4. A perfectly good checkout, but it closes D4, so the 8 can’t be finished in one dart. | [375×667](375x667/3-average.png) | [390×844](390x844/3-average.png) |
| 4 | Win: five checkouts on five different doubles in 7 darts, the fewest possible. The board’s edge lights gold. | [375×667](375x667/4-win.png) | [390×844](390x844/4-win.png) |
| 5 | Loss: the average line left the 8 with no finish. Reset costs the darts already thrown; the clock ran out first. | [375×667](375x667/5-loss.png) | [390×844](390x844/5-loss.png) |
| 6 | Answer reveal (#745 B): score on top; the board shows which double closed for which target. | [375×667](375x667/6-reveal.png) | [390×844](390x844/6-reveal.png) |
<!-- frames:end -->

The example deal:

| Target | Darts allowed | Note |
| --- | --- | --- |
| 40 | 1 | needs D20 |
| 56 | 2 | |
| 8 | 1 | needs D4, its only one-dart finish |
| 81 | 3 | |
| 36 | 1 | needs D18 |

- **The trap:** the chart finish for 56 is T16, D4. It closes D4, so the 8 can no longer be finished.
- **The fewest route** takes 7 darts: D20 · T12 D10 · D4 · T19 D12 · D18.

## Levels

| Level | What the player has to handle |
| --- | --- |
| Easy | 3 targets, 3 darts each, any ring finishes (as Easy today). The finishing wedge still closes, so the idea is learned, but no deal is a trap. |
| Normal | 5 targets with dart limits of 1 to 3, double out. At least one trap: the standard chart finish for one target closes the only finish of a later target. |
| Hard | Today's Hard boards (uneven wedges, shuffled numbers). **New:** a treble that scores also closes its treble ring, so setup darts spend the board too. At least two traps. |
| Expert | Today's Expert minus wedges and exact dart counts. **New:** every wedge you score in closes, so the whole round's darts must use different wedges. |

## Scoring (new stamp `checkoutRev 5`, puzzle standard)

- **Finish:** 150 + speed up to 30 (full by 60 s) + bonus up to 20.
- **Bonus:** the server counts it from the dart log.
  - **Fewest darts, 15:** full at the solver's minimum for the round under the closing rule, 0 at one and a half times it.
  - **No bust, 5:** −2.5 per bust.
- **Unfinished:** 24 per target checked out + up to 2 each for how early. Five targets would reach 130, but the round is only unfinished if a target is left, so the most it can reach is 104.
- **Older stamps:** `checkoutRev` 3 and 4 replay and score exactly as today, big finishes included.

## Solver and proof

`searchCheckout` grows into a round search:
- It works through the targets in order. The state is (target, closed wedges).
- For each target it lists every dart sequence within the limit that avoids closed wedges and ends on a legal finish, then branches on the finishing wedge.
- Memoising the state keeps it small: at most 21 wedges and at most five closed at a time.

It returns the round's minimum darts (the par) and the number of finishing routes. A deal is kept only if:
- some route finishes all five;
- a bust-free order exists (today's `checkoutBustFreeOrder`);
- on Normal and above, the person-like solver's usual chart finish (`checkoutPersonFinds`) walks into at least one trap. This proves the closing rule changes a decision;
- a route reaches 200 (`checkoutBonusRoute`, now with no big finish).

Any legal dart log that finishes counts, as today; only the par needs proving.

## Multiplayer

- **Seed and moves only:** the seed deals the targets, limits and board, and the answer is today's dart log. The server replays it, applies the closing rule and grades.
- **Rival progress at a glance:** targets checked out (0 to 5) in the header's race strip, as frame 2 shows.
- **The first 20 seconds:** target 1 is a one-dart finish on Normal, usually checked out within 5 to 10 s, so the strip moves from the start.
