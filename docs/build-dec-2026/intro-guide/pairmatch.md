# Matchmaker (`pairmatch`)

Attention · 90 s of play after the look · Easy, Normal, Hard, Expert · written for `pairRev` 6 and the signed December look

## 1. How to play

**Goal:** Find all fifteen pairs.

**Intro line:** Learn the cards, then turn over two that match.

**Controls**
- Every card is face up at the start. Look until the countdown in the middle ends.
- Tap two cards to turn them over. Two the same stay up.
- Two that differ turn back. Tap another card to skip the wait.

**Score well**
- In the look, learn a few pairs well rather than glancing at them all.
- Seen both cards of a pair? Take that pair next, before you forget it.
- Turn a new card first. If you know where its partner is, go straight there.
- Missing a pair costs 2 only when you had already turned its partner over in play.

**Scoring:** Finish 150 with every pair matched. Speed up to 30, all of it within 50 s of the cards turning over. Memory 20, less 2 for each memory mistake. Not finished: up to 130 for the share of pairs matched.

**Levels**
- Easy: 8 pairs, 4 s to look.
- Normal: 15 pairs, 6 s to look.
- Hard: 21 pairs, 8 s to look.
- Expert: 28 pairs, 10 s to look.

**Lines that change in the app** (`src/lib/duel/attentionPlay/`)

None: today's lines are right.

**Checked against:** the Matchmaker rules and scorer in `src/lib/duel/attentionPlay/`; the look branch's play sheets.

## 2. Intro demo

Normal deal, about 15 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Look | All 30 cards are face up. The countdown runs from 3 to 0 and the cards turn over | Learn where the pairs are | 4 |
| 2. A pair | Two cards with the same picture are tapped. They stay up with a gold glow | Tap two that match | 4 |
| 3. A miss | Two different cards are tapped. They stay up for a moment, then turn back | Two that differ turn back | 4 |
| 4. Remember | A new card is turned. Its partner was one of the two just seen, and it is tapped at once | Remember what you have seen | 3 |

Hard and Expert add: more cards and a longer look. They need no stage of their own.

**Needs:** a new recording on `pairRev` 6, in clips: stage 1 joins the look for its last 3 s. No overlay but the tap mark.

## 3. Rules page lines (`docs/gameplay/games/pairmatch.md`)

1. Controls: every card now has its own painted picture, so matching goes by the picture.
   - Old: "**Agreed** · **Turns** — Tap or click two cards. Matching cards share the same colour and shape and stay face up. A mismatch turns back over. Keep the option to tap another card to skip the wait. Finish when all pairs are matched."
   - New: "**Agreed** · **Turns** — Tap or click two cards. Matching cards show the same picture and stay face up. A mismatch turns back over. Keep the option to tap another card to skip the wait. Finish when all pairs are matched."
2. Add: the same change.
   - Old: "**Agreed** · Expand the range of recognisable card illustrations while keeping colour and shape differences readable at the smallest Expert card size."
   - New: "**Agreed** · Give each pair its own painted picture, 32 in all, each easy to tell from the others at the smallest Expert card size."

## For Joe

Nothing.
