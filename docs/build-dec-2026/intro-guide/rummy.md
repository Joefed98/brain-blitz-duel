# Rummy Rush (`rummy`)

Cards & Board · 90 s clock on Normal · Easy, Normal, Hard, Expert · written for `rummyRev` 2 and the signed December look

## 1. How to play

**Goal:** Arrange your seven cards into sets and runs, then go out.

**Intro line:** Draw a card, then throw one away.

**Controls**
- Tap the stock or the top of the discard pile to take a card.
- Tap a card in your hand to throw it away. That is one turn.

**Score well**
- A set is three or four of the same number. A run is three or more in a row in one suit.
- Groups glow gold by themselves, and each card counts in one group only.
- Get all seven cards into groups and you go out.
- The numbers by the stock are your turn and the target. Go out by the target for the full bonus.

**Scoring:** Cards in groups 140, 20 for each. Few turns 60 if you go out by the target, less 5 for each turn over. Not finished: 20 for each card in a group.

**Levels**
- Easy: 120 s, and you start with three cards already grouped.
- Normal: 90 s, starting with no groups.
- Hard: 75 s, and you will need to rebuild your hand more.
- Expert: 60 s, with the most rebuilding.

**On a computer:** S takes from the stock, D from the discard pile. Click a card to throw it away.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Turn par". The count now stands beside the stock, with your turn above it.
   - Old: "Turn par is shown at the top: careful play without seeing the stock has gone out in that many turns on this deal."
   - New: "The count by the stock is your turn and the target: careful play without seeing the stock has gone out in that many turns on this deal."
2. Help line, missing: a refused tap that is not explained.
   - Old: none
   - New: "A card you take from the discard pile can’t be thrown straight back on the same turn."

**Checked against:** `src/lib/arcade/cards/rummy.ts`, `rummyLevels.ts` (the `rummyRev` 2 parts: turns, groups, going out, score, levels); the look branch's `src/puzzles/rummy.tsx` and `rummySigned.renderer.ts` (taps, turn count, gold groups).

## 2. Intro demo

Normal deal, about 20 s, then loops. It uses the deal in the intro's still picture: 4 and jack of spades, 10 of hearts, 3 and 5 of diamonds, ace and 2 of clubs.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. A turn | A thumb taps the stock and the jack of hearts comes up. It taps the same jack and throws it on the discard pile | Take a card, throw a card | 4 |
| 2. Discard pile | The 10 of hearts is still in hand, so it taps the discard pile to take the jack back, then throws the 4 of spades | You can take the discard | 4 |
| 3. A run | Cut to the stock giving the 3 of clubs. Ace, 2 and 3 slide together and glow gold | Three in a row, one suit | 4 |
| 4. More cards | Cut to the 9 of hearts, which joins the 10 and jack in a second gold group. The 5 of diamonds is thrown | Each card in a group scores | 4 |
| 5. Go out | The 4 of clubs joins the first run. The jack of spades is thrown and the last seven cards all glow | All seven grouped: you're out | 4 |

**Needs:** one new recording on `rummyRev` 2, played in clips (cuts before stages 3 and 4: the skipped turns take a stock card and throw it). `scripts/fixtures/cards-demos.json` holds no demo for this game, so this is its first. No level adds a mechanic.

## 3. Rules page lines (`docs/gameplay/games/rummy.md`)

None.

## For Joe

Nothing.
