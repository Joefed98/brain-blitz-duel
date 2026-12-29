# Word Thief (`wordthief`)

Word · 90 s clock (Hard 80, Expert 75) · Easy, Normal, Hard, Expert · written for `thiefRev` 2 and the signed December look

## 1. How to play

**Goal:** Make words as letters arrive, then grow them longer.

**Intro line:** Tap letters, then Enter. Tap a word to grow it.

**Controls**
- Letters arrive one at a time. Tap them to spell a word, then tap Enter to bank it.
- Tap a banked word to grow it: use all its letters and new ones, mixed up (CAT, CART, TRACE).
- Tap a letter in your word to take it off. Clear takes them all off.

**Score well**
- Longer words are worth more: 3 letters 1, 4 letters 2, 5 letters 4, 6 letters 6, 7 letters 9.
- Bank a short word early, then grow it. The grown word takes the old one's place.
- Adding letters only at the end is refused, so mix them.
- Past the goal, keep going for the extra points. Done stops early.

**Scoring:** Finish 150 for reaching the goal. Speed up to 30, all of it within 55 s on Normal. Extra points up to 20, all of it at 6 points past the goal on Normal. Not finished: up to 130 for your points against the goal.

**Levels**
- Easy: 20 letters, words of 3 or more, goal 8.
- Normal: 24 letters, words of 3 or more, goal 12.
- Hard: 26 letters with J, X and Z possible, words of 4 or more, goal 13, 80 s.
- Expert: 28 letters with Q possible too, words of 4 or more, goal 15, 75 s.

**On a computer:** type the letters, Enter to bank, Backspace to take one off, Esc to clear.

**Lines that change in the app** (`src/lib/duel/wordPlay/thief.ts`)

1. Out of date: how line "Tap letters": 3 letters is not enough on Hard and Expert, where the line also shows.
   - Old: "Tap letters, then Enter, to bank a word of 3 or more letters."
   - New: "Tap letters, then Enter, to bank a word of 3 or more letters (4 on Hard and Expert)."
2. Out of date: help line "Past the goal": gives Normal's number at every level.
   - Old: "Past the goal, keep going: 6 more points on Normal fill the extra points. Done stops early."
   - New: "Past the goal, keep going: 6 more points fill the extra points (5 on Hard and Expert). Done stops early."
3. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: reach it within 55 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: reach it within 55 s for all of it (50 s on Easy), falling to 0 at the buzzer, up to 30."
4. Out of date: score text, extra points: gives Normal's number at every level.
   - Old: "Extra points: your points past the goal, all of it at 6 more on Normal, up to 20."
   - New: "Extra points: your points past the goal, all of it at 6 more (5 on Hard and Expert), up to 20."
5. Goal: shorter, and it fits one line.
   - Old: "Make words from the letters as they arrive, then grow them into longer ones."
   - New: "Make words as letters arrive, then grow them longer."

**Checked against:** `src/lib/duel/wordPlay/thief.ts` (level table, goal, extra points), `src/lib/duel/wordThief.ts` (word values, growing), `score.ts`; the look branch's `src/puzzles/looks/thief.tsx` and `src/puzzles/wordThief.tsx` (letters, bank, word strip, buttons, keys).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Bank | C, A and T are waiting. A finger taps them, the strip shows +1, it taps Enter and CAT goes into the bank | Tap letters, then Enter | 4 |
| 2. Grow | R lands. The finger taps CAT, it turns blue, then spells C, A, R, T and taps Enter: CART takes its place | Tap a word to grow it | 5 |
| 3. Again | E lands. CART grows to TRACE and its worth goes from 2 to 4 | Mix the letters for more points | 5 |
| 4. End only | D lands. The finger adds it to the end of TRACE and it is refused: the bank stays as it was | Adding only at the end fails | 4 |

**Needs:** one new recording on `thiefRev` 2, with an example whose first letters are C, A, T, R, E, D, played in clips: on Normal the letters land 2.4 s apart, so the waits are cut. No demo is bundled for Word Thief today. `src/lib/duel/wordDemoStamps.ts` does not list Word Thief, so nothing there stops a saved demo on `thiefRev` 1 from playing. Hard and Expert need words of 4 letters or more, so stage 1 banks CART there and the growing starts from it.

## 3. Rules page lines (`docs/gameplay/games/wordthief.md`)

1. At time or failure: when a qualified round ends.
   - Old: "**Trial** · Use bank value against goal. A timed letter must have arrived before it can be spent. If the player qualifies, continue for extra value until 200 or time."
   - New: "**Trial** · Use bank value against goal. A timed letter must have arrived before it can be spent. If the player qualifies, continue for extra value until every extra point is in, they tap Done, or time."

## For Joe

Nothing.
