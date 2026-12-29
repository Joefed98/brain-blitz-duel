# Swapword (`swapword`)

Word · 120 s clock (Hard and Expert 110) · Easy, Normal, Hard, Expert · written for `swapwordRev` 9 and the signed December look

## 1. How to play

**Goal:** Swap tiles until every word reads.

**Intro line:** Drag a tile onto another.

**Controls**
- Drag a tile onto another to swap them. Or tap one, then the other.
- Gold is in place. Mint belongs elsewhere in its word. Cream fits neither of its words.
- The arrows at the top show swaps left. The flag shows the fewest swaps that finish it.

**Score well**
- Look for a swap that turns both tiles gold.
- Leave gold tiles alone. Swapping back costs a swap too.
- Finish in the fewest swaps for all the swap points.
- The round ends when your swaps run out.

**Scoring:** Finish 150 for every word. Speed up to 30, all of it within 60 s on Normal. Swaps up to 20, all of it at the fewest swaps. Not finished: up to 130 for tiles put in place, less any moved out.

**Levels**
- Easy: six words, 9 to 11 tiles out of place, 16 spare swaps.
- Normal: six words, 15 to 17 tiles out of place, 12 spare swaps.
- Hard: eight words in three loops, 21 to 24 tiles out of place, 8 spare swaps, 110 s.
- Expert: six 7-letter words, 26 to 29 tiles out of place, 6 spare swaps, 110 s.

**Lines that change in the app** (`src/lib/duel/wordPlay/swapword.ts`)

1. Out of date: how line "Gold": misplaced tiles are mint now.
   - Old: "Gold is in place; teal belongs elsewhere in its word."
   - New: "Gold is in place; mint belongs elsewhere in its word; cream fits neither of its words."
2. Out of date: how line "Par": the top row has a flag and arrows, and no "par".
   - Old: "Par is the fewest swaps that mend the board. Your swaps are limited."
   - New: "The flag shows the fewest swaps that mend the board. The arrows show how many you have left."
3. Out of date: help line "Teal tiles": the colours are mint and cream.
   - Old: "Teal tiles belong elsewhere in a word through them; grey tiles fit neither word. A letter shows teal only as often as it is still needed."
   - New: "Mint tiles belong elsewhere in a word through them; cream tiles fit neither word. A letter shows mint only as often as it is still needed."
4. Out of date: help line "The limit": gives Normal's number at every level, and uses "par".
   - Old: "The limit is 12 more than par on Normal. The round ends when it is spent, after your last swap is counted."
   - New: "Spare swaps over the fewest: 16 on Easy, 12 on Normal, 8 on Hard, 6 on Expert. The round ends when they are spent, after your last swap is counted."
5. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: finish within 60 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: finish within 60 s for all of it (45 s on Easy, 70 s on Hard, 75 s on Expert), falling to 0 at the buzzer, up to 30."
6. Out of date: score text, swaps: the screen has no "par".
   - Old: "Swaps: all of it at par, then evenly down to 0 at the swap limit, up to 20."
   - New: "Swaps: all of it at the fewest swaps, then evenly down to 0 at the swap limit, up to 20."
7. Out of date: intro score line: Hard has eight words.
   - Old: "Mend all six words; bonuses for speed and for few swaps. Up to 200."
   - New: "Mend every word; bonuses for speed and for few swaps. Up to 200."

**Checked against:** `src/lib/duel/wordPlay/swapword.ts` (level table, swap limit), `src/lib/duel/swapword.ts` (boards, colours), `score.ts`; the look branch's `src/puzzles/swapword.tsx` (drag, tap, arrows, flag).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Swap | A finger drags a tile over another, their words are outlined, it lets go, and both tiles turn gold | Drag a tile onto another | 4 |
| 2. Colours | A ring marks a gold tile, then a mint one, then a cream one | Gold is right. Mint is close | 4 |
| 3. Mint tile | The finger taps a mint tile, then another square in the same word: it lands and turns gold | Mint moves within its word | 4 |
| 4. Three tiles | Cut to the last three wrong tiles: two swaps put all three in place, and the swaps left drop by two | Few swaps score more | 6 |

**Needs:** one new recording on `swapwordRev` 9, played in clips. No demo is bundled for Swapword today. The rings in stage 2 are drawn over the demo only. The still example on the intro says "teal" and "grey" and needs the new colours too. Hard and Expert add bigger boards; no stage of their own.

## 3. Rules page lines (`docs/gameplay/games/swapword.md`)

1. Objective: Hard has eight words.
   - Old: "**Agreed** · Repair six interlocking words in as few exchanges as possible. Read the crossing before disturbing a correct letter."
   - New: "**Agreed** · Repair every interlocking word (six, or eight on Hard) in as few exchanges as possible. Read the crossing before disturbing a correct letter."
2. Keep: the signed colours.
   - Old: "**Agreed** · Keep gold for correct letters, teal for misplaced letters, the swap allowance and a visible minimum."
   - New: "**Agreed** · Keep gold for correct letters, mint for letters that belong elsewhere in their word, cream for letters in neither word, the swap allowance and a visible minimum."
3. Scoring: Hard has eight words.
   - Old: "**Trial** · 150 for six correct words, 30 for speed and 20 for par swaps. Reduce the last component linearly from par to zero at the displayed move limit. A deliberate reverse swap counts."
   - New: "**Trial** · 150 for every word correct, 30 for speed and 20 for par swaps. Reduce the last component linearly from par to zero at the displayed move limit. A deliberate reverse swap counts."

## For Joe

Nothing.
