# Heave (`push`)

Pattern · 90 s clock (Easy 75, Hard 100, Expert 110) · Easy, Normal, Hard, Expert · written for `pushRev` 6 (26 December 2026) and the signed December look. The lines under "Lines that change in the app" and section 3 were written for `pushRev` 5.

## 1. How to play

**Goal:** Push every crate onto a marked square.

**Intro line:** Tap to walk. Swipe to push a crate.

**Controls**
- Tap a square to walk there, by the shortest way round. Swipe to push the crate beside you one square. You can't pull.
- Keep the gold crate on the gold plate to hold the shutter open.
- Undo takes back your last push, with any walking since. Reset starts the room again.

**Score well**
- Send the other crates through the shutter first. Move the gold crate last.
- Walking is free, so walk round to the right side before you push.
- Use few pushes. Par on the screen is the fewest. An Undo costs the same as a push.
- Keep crates out of corners. A crate stuck off its mark gets an amber ring and an exclamation mark.

**Scoring:** Finish 150. Speed up to 30, all of it by 45 s. Moves up to 20, all of it at the fewest pushes and nothing at twice that. Not finished: up to 130 for extra crates on marks, less for wasted moves.

**Levels**
- Easy: 3 crates, one shutter guarding a mark.
- Normal: 5 crates, a room in two sections.
- Hard: 6 crates. The gold crate has to open the shutter twice.
- Expert: 7 crates and a second shutter. Any crate holds its blue plate.

**On a computer:** Click a square to walk there, arrows or WASD to walk and push, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 1: the arrow pad is gone, so the swipe must be told first.
   - Old: "Walk into a crate to push it; crates can’t be pulled."
   - New: "Swipe to walk one square. Walk into a crate to push it; crates can’t be pulled."
2. Out of date: Help line "Swipe or use the arrows": phones have no arrows, and how line 1 now says the rest.
   - Old: "Swipe or use the arrows to walk one square at a time. Walking is free; you push one crate at a time."
   - New: "Walking is free. You push one crate at a time."
3. Out of date: Help line "Shutters": a closed shutter is steel with red lights.
   - Old: "Shutters are floor while their plate is held (green) and a wall when it isn’t (red bars). A dashed line joins each plate to its shutter."
   - New: "Shutters are floor while their plate is held (green lights) and a wall when it isn’t (red lights). A dashed line joins each plate to its shutter."
4. Out of date: Help line "A crate on a mark": the sign is a green diamond.
   - Old: "A crate on a mark gets a gold ring, and can be pushed off again to open a way."
   - New: "A crate on a mark shows a green diamond, and can be pushed off again to open a way."
5. Out of date: Help line "Arrows or swipe": there is no pad to choose.
   - Old: "Arrows or swipe: choose in the game menu (⋮) or Settings → Game controls."
   - New: none
6. Out of date: Help line "Levels": the second plate is blue.
   - Old: "Levels: Easy has 3 crates and one guarded mark; Normal 5 and two sections; Hard 6, and the gold crate has to open the shutter twice; Expert 7, with a second shutter whose steel plate any crate can hold."
   - New: "Levels: Easy has 3 crates and one guarded mark; Normal 5 and two sections; Hard 6, and the gold crate has to open the shutter twice; Expert 7, with a second shutter whose blue plate any crate can hold."
7. Intro line: how line 1 is too long for the intro.
   - Old: none
   - New: "Swipe to walk. Walk into a crate to push it."

**Checked against:** `src/lib/duel/push.ts`, `standard/` scorer for `pushRev` 5; the look branch's `src/puzzles/push.tsx` and `HeaveBoard.tsx` (24 px swipe, one step a swipe).

## 2. Intro demo

The Normal deal (five crates, one shutter), in clips, about 16 s, then loops. The demo teaches the tap that walks and the swipe that pushes.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Walk and push | A tap behind a crate walks the worker round to it, and a swipe pushes it | Tap to walk, swipe to push | 4 |
| 2. Hold | The worker walks round and pushes the gold crate onto its plate: the shutter opens | Gold holds the shutter open | 4 |
| 3. Through | A wooden crate is pushed through the open shutter | Send crates through first | 4 |
| 4. Gold home | With the rest home, the worker walks round and pushes the gold crate up to its mark. The shutter shuts behind | Then bring the gold crate home | 5 |

Hard and Expert add: opening the shutter twice, and a blue plate that any crate can hold. The blue plate needs its own stage on Expert.

**Recorded** on `pushRev` 6 (26 December 2026), in clips (`scripts/staged-demos/games/push.ts`). The touch marks are drawn over the demo only.

## 3. Rules page lines (`docs/gameplay/games/push.md`)

1. Controls: phones have no arrows on the screen.
   - Old: "**Agreed** · **Board and controls** — Keep the brick warehouse, worker, wooden crates with steel corners, gold crate and diamond destination marks. Swipe or use arrows to walk one square at a time. Walk into a crate to push it one square into clear space. Push only one crate at a time. No pulling."
   - New: "**Agreed** · **Board and controls** — Keep the brick warehouse, worker, wooden crates with steel corners, gold crate and diamond destination marks. Swipe to walk one square at a time, or use the arrow keys on a computer. No arrows are drawn. Walk into a crate to push it one square into clear space. Push only one crate at a time. No pulling."

## For Joe

Nothing.
