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

Recorded again on 1 January 2027 for the rolling race (`vertigoRev` 4); sections 1 and 3 are still the plan for `vertigoRev` 3,
and the race's own rules are in `docs/arcade-standard/vertigo.md`. Normal's intro example, 21.5 s, then loops. One thumb does
everything: it slides to steer, lifts and taps to hop, and lands again in the air to swipe.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Steer | The ball rolls off the start, a thumb slides and it glances off a kerb twice, faster each time | Slide to steer, glance off kerbs | 4.3 |
| 2. Hop | A gap comes up, a quick tap and the ball clears it | Tap to hop | 2.7 |
| 3. Back spin | A jump straight into a sharp corner: a swipe down in the air, the ball lands slow and makes the turn | Swipe down in the air to slow | 4.2 |
| 4. Side spin | A jump into a bend: a swipe left in the air and the ball hooks round it | Swipe sideways to hook a bend | 3.0 |
| 5. Three ways | The road splits in three, the ball takes the low one, hops its gap and rides a strip | Low road: short, but no kerbs | 3.5 |
| 6. Underside | A wall ahead: the ball rolls over the edge, along a strip underneath and back up past the wall | Go over the edge and underneath | 3.7 |

The script is `scripts/staged-demos/games/vertigo.ts`: the computer players' planner says where to push, and one thumb makes the
run. It is checked tick for tick while it records.

## 3. Rules page lines (`docs/gameplay/games/vertigo.md`)

1. Levels, Easy: a course has two gaps at least, and often more. Its tiles are few.
   - Old: "| **Trial** | Easy | Wider decks, two gaps, glass and tiles. Gentle bends and no moving platform. |"
   - New: "| **Trial** | Easy | Wider decks, at least two gaps, glass and a few weak tiles. Gentle bends, two splits and no moving platform. |"
2. Levels, Expert: the number of splits is missing.
   - Old: "| **Trial** | Expert | Fastest course, tightest turns, narrowest glass, two moving platforms, more weak tiles and the longest gap. |"
   - New: "| **Trial** | Expert | Fastest course, tightest turns, narrowest glass, two moving platforms, more weak tiles, the longest gap and three splits (two at every other level). |"

## For Joe

Nothing.
