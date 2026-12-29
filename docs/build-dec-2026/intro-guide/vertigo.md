# Vertigo (`vertigo`)

Action · 45 s clock · Easy, Normal, Hard, Expert · written for `vertigoRev` 3 and the signed December look

## 1. How to play

**Goal:** Race the ball to the finish gate.

**Intro line:** Drag to steer, tap to hop, flick up to boost.

**Controls**
- Drag anywhere to steer. If you picked Tilt on your phone, lean the phone instead.
- Tap to hop over a gap, a sliding platform or a loose tile.
- Flick up to boost. You start with one boost.

**Score well**
- Roll along an amber edge strip to earn another boost. You can hold three.
- Turns push you wide. Steer into them.
- Where the road splits, the wide side is safe and longer. The narrow side is short and crumbles.
- A fall costs two seconds and puts you back at the last checkpoint.

**Scoring:** Course 150 at the gate. Speed up to 50, all of it at the course’s target time. Not finished: up to 149 for how far you got.

**Levels**
- Easy: a wide, slower road, gentle turns, no sliding platforms.
- Normal: a narrower road, more weak tiles, a sliding platform.
- Hard: narrower and quicker, two sliding platforms, tiles in turns.
- Expert: the fastest and narrowest, sharp turns, the longest gap.

**On a computer:** Left and Right or A and D to steer, Space or Up to hop, Shift or W to boost.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Weak tiles: they are red and cracked in the new look. Amber now means the boost strip only.
   - Old: "Weak tiles glow amber a beat ahead and drop under you: stay on the sound ones or hop."
   - New: "Weak tiles are red and cracked, and drop as you reach them: stay on the pale ones or hop."
2. Out of date: Levels: Easy has a few weak tiles too, and Hard also has two sliding platforms and tiles in turns.
   - Old: "Levels: Easy is slow and wide with nothing moving; Normal adds weak tiles and a sliding platform; Hard narrower glass in turns; Expert fastest, tiles in turns and two platforms."
   - New: "Levels: Easy is slow and wide with few weak tiles and nothing moving; Normal has more weak tiles and a sliding platform; Hard is narrower, with two sliding platforms and tiles in turns; Expert is the fastest and narrowest, with the longest gap."
3. Tilt or drag: say how to boost with tilt.
   - Old: "Tilt or drag: on a phone, choose in the game menu (⋮) or Settings → Game controls. With tilt, lean the phone to steer and tap anywhere to hop."
   - New: "Tilt or drag: on a phone, choose in the game menu (⋮) or Settings → Game controls. With tilt, lean the phone to steer, tap anywhere to hop and swipe up to boost."
4. Boost cells: say where they are shown.
   - Old: "Flick up to boost: ride an amber edge strip to fill a cell, then spend it for 1.6 s at ×1.5."
   - New: "Flick up to boost: each light at the top right is one boost. Ride an amber edge strip to fill another."
5. Keys: missing today.
   - Old: none
   - New: "On a computer: Left and Right or A and D steer, Space or Up hops, and Shift or W boosts."

**Checked against:** `src/lib/arcade/vertigo.ts` (road, tiles, splits, falls, levels, points), `vertigoDrag.ts` and `vertigoSteer.ts` (drag, tap, flick), `src/puzzles/vertigo.tsx` (tilt, keys); the look branch's `vertigoStone.renderer.ts` (tiles, strips, boost lights).

## 2. Intro demo

Normal deal, about 21 s, then loops. This demo is the only place the controls are taught: the hint line at the foot of the play screen is gone. Show a thumb mark with a trail for the drag and the flick. When the player has picked Tilt, show a small phone leaning left and right in stage 1 in place of the drag, with "Lean the phone to steer" as the caption.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Steer | The ball rolls into a bend, a thumb drags the same way and it holds the inside line | Drag anywhere to steer | 4 |
| 2. Hop | A gap comes up, a quick tap at the edge and the ball clears it | Tap to hop | 3 |
| 3. Boost | The ball rolls along an amber strip, a light fills at the top right, a flick up and it shoots ahead | Ride amber, then flick up | 5 |
| 4. Split | The road splits, a drag takes the narrow side, the ball stays on pale tiles while red ones drop | Narrow side: short but it falls | 5 |
| 5. Fall | A bend pushes the ball over the edge, two seconds pass and it starts from the checkpoint | A fall costs two seconds | 4 |

Hard and Expert add: weak tiles in the bends and two sliding platforms.

**Needs:** one new recording on `vertigoRev` 3, played in clips, and one leaning-phone overlay for Tilt. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/vertigo.md`)

1. Levels, Easy: a course has two gaps at least, and often more. Its tiles are few.
   - Old: "| **Trial** | Easy | Wider decks, two gaps, glass and tiles. Gentle bends and no moving platform. |"
   - New: "| **Trial** | Easy | Wider decks, at least two gaps, glass and a few weak tiles. Gentle bends, two splits and no moving platform. |"
2. Levels, Expert: the number of splits is missing.
   - Old: "| **Trial** | Expert | Fastest course, tightest turns, narrowest glass, two moving platforms, more weak tiles and the longest gap. |"
   - New: "| **Trial** | Expert | Fastest course, tightest turns, narrowest glass, two moving platforms, more weak tiles, the longest gap and three splits (two at every other level). |"

## For Joe

Nothing.
