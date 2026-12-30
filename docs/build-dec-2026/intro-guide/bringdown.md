# Bring It Down (`bringdown`)

Strategy · 75 s clock · Easy, Normal, Hard, Expert · written for `bringdownRev` 2 (30 Dec 2026)

## 1. How to play

**Goal:** Bring down every tower in five blocks.

**Intro line:** Swipe a tower to topple it into the next.

The rules lines are the game's own in `src/lib/duel/instructions.ts`; none changes here.

## 2. Intro demo

Normal, the intro's own city, 16.2 s, then loops. The thumb goes down at a tower's foot, on the side it falls away from.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. The charge | A thumb swipes the first tower: it falls onto the next, which rocks | Swipe a tower to knock it over | 2.6 |
| 2. The chain | Each rocking tower is swiped into the next until the block is flat | Swipe each one as it rocks | 6.5 |
| 3. The gap | In the second block the thumb waits for the arrow to come round, then swipes with it across the gap | Swipe with the arrow to reach far | 3.9 |
| 4. Too late | On purpose, a rocking tower is left: its ring runs out and the chain is over | Too slow, and the chain dies | 3.3 |

**How it is recorded:** `scripts/staged-demos/games/bringdown.ts` follows the line each block was laid out on (`path`), closed loop on the sim's state.

## 3. Rules page lines

None.
