# Summit (`tripeaks`)

Cards & Board · 60 s clock on Normal · Easy, Normal, Hard, Expert · written for `tripeaksRev` 8 and the signed December look

## 1. How to play

**Goal:** Clear the three peaks in long runs, with few stock cards.

**Intro line:** Tap a card one higher or lower than the discard.

**Controls**
- Tap an uncovered card one higher or lower than the discard. An ace goes with a king and a two.
- Tap the stock when you are stuck.
- Once a game, tap the empty slot, then any uncovered card to park it. Or drag it there. Tap it to play it.

**Score well**
- Go up and down as you like. The longer the run, the more it scores, up to ten cards.
- Taking a stock card ends your run. The next one is face up, so plan for it.
- Park a card that blocks a good run. Your run carries on.
- Play the parked card before the end, or it isn't cleared.

**Scoring:** Cards 140, 5 for each. Longest run up to 30, 3 for each card. Few stock cards 30 if you clear the peaks, less 3 for each one over the target. Not finished: cards and longest run only.

**Levels**
- Easy: 90 s and 23 stock cards. Cards you can play glow.
- Normal: 60 s and 23 stock cards. Cards you can play glow.
- Hard: 45 s and 18 stock cards. No glow.
- Expert: 32 s and 14 stock cards. No glow, and few ways through.

**On a computer:** Space or S takes a stock card. P parks the next card you click, or plays the parked one.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 3. The Park a card button is gone; the empty slot does its job.
   - Old: "Park one card a game: press Park a card, then tap any uncovered card (or drag it to the park). Your run carries on, no longer and no shorter."
   - New: "Park one card a game: tap the empty slot, then any uncovered card (or drag it to the slot). Your run carries on, no longer and no shorter."
2. Out of date: help line "Stock par". The count is now under the stock.
   - Old: "Stock par at the top is the fewest stock cards this deal can be cleared with. Clear it within par for the full bonus; each card over costs 3 points."
   - New: "The count under the stock is cards taken and the target: the fewest this deal can be cleared with. Clear it within the target for the full bonus; each card over costs 3 points."

**Checked against:** `src/lib/arcade/cards/tripeaks.ts` (the `tripeaksRev` 8 part: park, run, stock, score, levels); the look branch's `src/puzzles/tripeaks.tsx`, `tripeaksSignedInput.ts` and `tripeaksSigned.renderer.ts`.

## 2. Intro demo

Normal deal, about 19 s, then loops. It uses the deal in the intro's still picture, with the 7 of clubs on the discard. Every move below was played through in the game's own code.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Run | A thumb taps 6, 7, 8, 9, 10. Each card flies to the discard, the count reads Run 5 and covered cards open | One higher or lower | 5 |
| 2. Park | Nothing follows the 10. A thumb taps the empty slot, then the ace of clubs. The jack of hearts opens and is played, then the 10 of spades: Run 7 | Park one card, keep the run | 5 |
| 3. Stock | A thumb taps the stock three times to reach the queen of spades. The run goes back to nothing and the count under the stock reads 3 | A stock card ends the run | 4 |
| 4. Play it back | The king of hearts goes on the queen, then a thumb taps the parked ace, which goes on the king | Ace joins king and two | 5 |

**Needs:** one new recording on `tripeaksRev` 8, one take. The saved demo (`scripts/fixtures/cards-demos.json`) is on `tripeaksRev` 8 but is a whole game on another deal. Hard and Expert add: no glow on playable cards, which needs no stage of its own.

## 3. Rules page lines (`docs/gameplay/games/tripeaks.md`)

None.

## For Joe

Nothing.
