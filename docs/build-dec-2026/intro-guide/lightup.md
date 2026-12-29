# Lamplighter (`lightup`)

Logic · 90 s clock (Easy, Hard and Expert 120 s) · Easy, Normal, Hard, Expert · written for `lampRev` 1 and the signed December look

## 1. How to play

**Goal:** Place lamps so every open square is lit.

**Intro line:** A lamp lights its row and column.

**Controls**
- Tap a square for a lamp. It lights its row and column up to a wall. Tap again for a dot, again to clear.
- A wall’s number is how many lamps touch it. Lamps must never shine on each other.
- On a square with gold corners, a lamp lights only two sides, shown by its arrows. Tap again to turn it.

**Score well**
- Start with walls that have only just enough open squares around them.
- Put dots where no lamp can go. They cost nothing.
- Each wrong square you put a lamp on costs points, unless you tap it straight on to a dot.
- A corner lamp’s dark sides stop light, so another lamp can shine at them.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Easy and Normal, 63 s on Hard, 78 s on Expert. No wrong lamps 20, less 5 for each wrong square. Not finished: up to 130 for right lamps facing the right way, less 5 for each other lamp.

**Levels**
- Easy: 9 × 6, one square with gold corners.
- Normal: 9 × 10, two of them.
- Hard: 9 × 11, three of them, and one stays empty.
- Expert: 9 × 12, three of them and fewer numbers.

**On a computer:** arrows to move, Space for a lamp, a dot or clear.

**Lines that change in the app** (`src/lib/duel/logicDec22/text.ts`)

1. Intro line: "lamp", as everywhere else in the game.
   - Old: "A bulb lights its row and column."
   - New: "A lamp lights its row and column."

**Checked against:** `src/lib/duel/logicDec22/lampRules.ts`, `grade.server.ts` (`lampGame`, `lampMistakes`), `src/lib/duel/lightUp.ts`; the look branch's `src/puzzles/lightUp.tsx` and its look sheets (gold corners, arrows, ticks on met walls, "still dark" count).

## 2. Intro demo

Normal deal (the fixed example), about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Light | A finger taps the top row's fourth square, above a wall marked 2. A lamp drops in and the whole row turns amber | A lamp lights its row and column | 3 |
| 2. Number | It taps the square to the right of the same wall. Two lamps now touch the 2 and it gets a gold tick | A wall counts its lamps | 3 |
| 3. Clash | It taps a third square in the top row: that lamp and the first turn red. The next tap makes it a dot and the red goes | Lamps must not see each other | 5 |
| 4. Corners | Cut to the gold corners near the bottom right, with a lamp just left of them. The first tap points up and left and clashes with it; the next turns the arrows up and right and the red goes | Gold corners: tap to turn | 6 |

Hard and Expert add: nothing new to do. Hard leaves one square with gold corners empty; no stage needed.

**Needs:** one new recording on `lampRev` 1 in two clips, from the start and from near the end. No demo is bundled with the app.

## 3. Rules page lines (`docs/gameplay/games/lightup.md`)

1. Scoring, Speed: the built full-speed times are longer on Hard and Expert.
   - Old: "| **Agreed** | Speed | 30 | Full credit within **Trial** 45 seconds. |"
   - New: "| **Agreed** | Speed | 30 | Full credit within **Trial** 45 seconds on Easy and Normal, 63 on Hard and 78 on Expert. |"
2. Scoring, Total: the same times.
   - Old: "| **Agreed** | **Total** | **200** | Solve within **Trial** 45 seconds with no chargeable wrong placements. |"
   - New: "| **Agreed** | **Total** | **200** | Solve within the level's full-speed time with no chargeable wrong placements. |"

## For Joe

- The signed picture ticks every 0 wall from the start; the game ticks a 0 only once every open square beside it is lit or dotted (your Logic review, 15 November). Recommend keeping the game's way, so a tick always means something is settled.
