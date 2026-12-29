# Don’t Break the Chain (`chain`)

Speed · 45 s clock (Easy and Hard 60 s, Expert 70 s) · Easy, Normal, Hard, Expert · written for `chainDepthRev` 5 and the signed December look

## 1. How to play

**Goal:** Tap 40 charms in the order shown at the top.

**Intro line:** Match shape and colour before the ring empties.

**Controls**
- The ringed charm at the top is the one you need. Tap its match: same shape, same colour.
- Tap the next one before the ring empties.
- When the arrow turns round, follow the row backwards.

**Score well**
- Look ahead: the whole row is on show, so find the next charm early.
- Watch for charms with the right shape in the wrong colour.
- A wrong charm or an empty ring sends you back to the start of this board. Finished boards are safe.
- The first tap after a break has no ring, so take a moment to look.

**Scoring:** Finish 150. Speed up to 30, all of it within 33 s on Normal. Accuracy 20, less 5 for each break. Not finished: up to 130 for the links you hold.

**Levels**
- Easy: 24 links, rows of 4, never backwards.
- Normal: 40 links, rows of 5, one row backwards.
- Hard: 48 links, rows of 6, two rows backwards.
- Expert: 56 links, rows of 7, three rows backwards.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line on reversing. The banner is off the screen; the arrow shows it.
   - Old: "Reverse: a banner warns from link 17; links 21–25 run last to first (the arrows point back)."
   - New: "Reverse: the arrow at the top pulses before the turn, then points back. Links 21 to 25 run last to first."
2. Out of date: the same line on Hard and Expert.
   - Old: "Reverse: a banner warns before each reversed board; it runs last to first."
   - New: "Reverse: the arrow at the top pulses before each turn, then points back. That row runs last to first."
3. Out of date: the score line shows Normal's 40 links and 33 s at every level. Each level needs its own figures: Easy 24 and 30 s, Hard 48 and 40 s, Expert 56 and 50 s.
   - Old: "Finish: make all 40 links, 150. Speed: finish within 33 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Finish: make all 56 links, 150. Speed: finish within 50 s for all of it, falling to 0 at the buzzer, up to 30."
4. How line 3: names what the player sees.
   - Old: "After link 20, go backwards for 5 links."
   - New: "When the arrow turns round, follow the row backwards."
5. Goal: says where the order is.
   - Old: "Tap 40 charms, following the cycle."
   - New: "Tap 40 charms in the order shown at the top."

**Checked against:** `src/lib/duel/chain.ts` (`replayChainRecovering`), `standard/attention.ts` (`CHAIN_AGREED`), `CHAIN_LEVELS` in `src/lib/levels/speedLevels.ts`; the look branch's `ChainCharms.tsx` (ring and arrow).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Follow | The first charm at the top is ringed. Its match is tapped, a gold link is added, the ring moves on. Two more follow | Tap the ringed charm's match | 5 |
| 2. New board | The last two charms of the row are tapped and a new row and new charms drop in | Finish the row, get a new one | 3 |
| 3. Break | The right shape in the wrong colour is tapped. Links fall, the ring goes back to the row's first charm | A miss restarts this row | 4 |
| 4. Backwards | The arrow pulses and turns round. Three charms are tapped from right to left | Arrow turned? Go backwards | 6 |

**Needs:** a new recording on `chainDepthRev` 5, in clips (the reversed row is links 21 to 25). No overlay.

## 3. Rules page lines (`docs/gameplay/games/chain.md`)

1. Keep: the warning is the arrow, with no banner.
   - Old: "**Agreed** · Deal a fresh board and sequence after each completed cycle. Warn players before a reversed board and show the direction clearly while they play it."
   - New: "**Agreed** · Deal a fresh board and sequence after each completed cycle. The arrow under the sequence pulses before a reversed board and points back while it is played."

## For Joe

Nothing.
