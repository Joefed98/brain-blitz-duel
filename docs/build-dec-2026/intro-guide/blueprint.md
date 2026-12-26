# Blueprint (`blueprint`)

Pattern · 90 s clock (Easy 75 s, Hard 105 s, Expert 110 s) · Easy, Normal, Hard, Expert · written for `blueprintRev` 3 (26 December 2026) and the signed December look

## 1. How to play

**Goal:** Stack cubes to match every shadow.

**Intro line:** Tap a square to add a cube. Match, then use fewer.

**Controls**
- Tap a square on the platform to add a cube there. Flick a stack down, or tap Remove, to take one off.
- Swipe the platform sideways, or tap a turn arrow, to see its other sides. The shadows don't change.
- A match is kept at once, with no Check. The shadows turn gold and nothing can undo it.
- After a match, Done ends the round. A match on par ends it for you.

**Score well**
- Match first: the speed points stop at your first match.
- Then take cubes off. Only a match with fewer cubes counts for more, so you can try anything.
- Par on the screen is the fewest cubes that work. One tall stack can fill a peak in the front and the side at once.
- On Normal and Hard, tap one shadow to light its lamp. It then follows your build. After the first match every shadow does.
- A Check before you match costs only time, and shows how all your shadows stand.

**Scoring:** Finish 150. Speed up to 30, all of it for a first match by 40 s on Normal. Cubes up to 20, all of it at par and nothing for the fullest stack. Not finished: up to 130 for the shadows right in your last Check or at the buzzer, whichever is better.

**Levels**
- Easy: 3 × 3, up to 2 high. All three shadows follow your build.
- Normal: 4 × 4, up to 3 high, one lamp.
- Hard: 4 × 4, up to 4 high, one lamp.
- Expert: 5 × 5, up to 5 high. Front and side only, no lamp.

**On a computer:** Arrows pick a square, Space adds a cube, Backspace removes one, Z undoes, Enter checks, or ends the round after a match.

**Lines that changed for `blueprintRev` 2** (`src/lib/duel/blueprintText.ts`, read by `instructions.ts`)

1. Out of date: How line 2: your shadow now fills the goal's own panel.
   - Old: "Front, Side and Top are the goal's shadows. Yours sit beside them."
   - New: "Front, Side and Top are the shadows to match. Yours fill them in: bright is right, hatched is missing, coral is too many."
2. Help line: missing, the new quarter turn.
   - Old: none
   - New: "Swipe the platform or tap a turn arrow to see its other sides. It only turns your view."
3. Goal: the short goal says the same in fewer words, and "match" is the test.
   - Old: "Build a stack of cubes that casts the shadows you are shown."
   - New: "Stack cubes to match every shadow."
4. Intro line: the squares are flat until you build on them.
   - Old: "Tap a column to add a cube, then Check."
   - New: "Tap a square to add a cube, then Check."

**Checked against:** `src/lib/duel/blueprint.ts`, `blueprintLevels.ts`, `standard/blueprintRules.ts`; the look branch's `src/puzzles/blueprint.tsx` and `blueprintLook.tsx` (a drag of more than 28 px turns the platform a quarter; a tap adds a cube).

## 2. Intro demo

The fixed intro shadows (4 × 4, up to 3 high, as on Normal, par 14), about 17 s, then loops. Show a trail for the swipe in stage 3.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Build | A thumb taps a square and a cube drops in, then two more | Tap a square to add a cube | 4 |
| 2. Lamp | A thumb taps the Front panel. Its lamp lights, and the next cube fills a square of that shadow | Light one shadow to follow it | 3 |
| 3. Turn | A swipe turns the platform a quarter, and a tap adds a cube at the back | Swipe to see the other sides | 3 |
| 4. Match | The last cube the shadows need drops in: every shadow turns gold, "Kept 16" | Every shadow matched: it is kept | 3 |
| 5. Fewer | Two flicks down take a cube off each, the shadows stay gold, and par ends the round | Flick cubes off, down to par | 5 |

Hard and Expert add: no lamp and no Top panel on Expert, so leave stage 2 out there. On Easy all three shadows follow the build, so leave stage 2 out there too.

**Recorded** on `blueprintRev` 3 (`scripts/staged-demos/games/blueprint.ts`), played in clips (most of the cubes go down between stages 3 and 4).

## 3. Rules page lines (`docs/gameplay/games/blueprint.md`)

1. Controls: missing, the quarter turn and Reset.
   - Old: "**Trial** · 120 seconds on Normal. Select a column to add, use Remove for the top cube, Undo to revise and Check to submit. Arrows, Space, Backspace, Z and Enter mirror the controls."
   - New: "**Trial** · 120 seconds on Normal. Select a column to add, use Remove for the top cube, Undo to revise, Reset to clear and Check to submit. Swipe the platform or tap a turn arrow to turn it a quarter. The turn changes the view only, never the shadows or the score. Arrows, Space, Backspace, Z and Enter mirror the build controls."

## For Joe

- On a computer, the arrow keys keep their first directions after the platform is turned, so Up may no longer look like up. Recommend turning the keys with the platform.
