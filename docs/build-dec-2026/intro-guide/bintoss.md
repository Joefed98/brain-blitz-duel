# Swish (`bintoss`)

Sports · 60 s clock · Easy, Normal, Hard, Expert · written for `binRev` 12 and the signed December look

## 1. How to play

**Goal:** Bounce paper balls off things into the bucket.

**Intro line:** Tap an object, then flick the ball at it.

**Controls**
- Tap an object to call it: it gets a gold line. Tap it again to let it go.
- Flick to throw. The ball goes the way you flick, and a faster flick goes further.
- From Normal up, tap two objects in order to call a double bounce.

**Score well**
- Call before you throw. Bouncing off the object you called pays 20.
- Two called objects, hit in order, pay 25.
- No call still pays 15 for a bounce and 10 for a straight throw.
- Do not rush. A missed call that still goes in pays 10; a miss pays nothing.

**Scoring:** Baskets up to 200: straight in 10, off an object 15, off the one you called 20, off two in order 25. Ten throws. Time out: you keep what you scored.

**Levels**
- Easy: one still object.
- Normal: two objects. Moving objects, a moving bucket and double bounces come in one at a time.
- Hard: three objects, with two of those tricks on every throw.
- Expert: three objects and every trick on every throw, with the least room for error.

**On a computer:** 1, 2 and 3 to tap the objects from left to right, Space for a straight middling flick. Use the mouse to flick.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Books and crates": the crates are cardboard boxes, and the fan's wind is drawn as pale wisps.
   - Old: "Books and crates stop the ball or bank it; the pad springs it away faster than it came; the fan pushes it sideways while it is in the wind lines."
   - New: "Books and boxes stop the ball or bounce it; the green-framed pad springs it away faster than it came; the fan pushes it sideways while it is in the pale wisps of wind."
2. Missing: not every object can be called on every throw. Tapping one that cannot only gives a brief pale flash. Add to help line "Every call offered".
   - Old: "Every call offered can be sunk with a flick."
   - New: "Every call offered can be sunk with a flick. An object that only flashes pale when you tap it cannot be called on this throw."
3. Goal: "bank" and "trick shots" need explaining.
   - Old: "Bank trick shots into the bucket."
   - New: "Bounce paper balls off things into the bucket."

**Checked against:** `src/lib/arcade/swish10.ts` (calls, points, levels), `swish10.renderer.ts` (`swTapItem`); the look branch's `swishLook.renderer.ts` and `src/puzzles/binToss.tsx`.

## 2. Intro demo

Normal deal, about 17 s, then loops. There is no aim line and no words on screen. Draw a thumb mark for each tap and leave each flick's trail on screen while the ball flies.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Flick | A thumb flicks up: the paper ball flies straight into the red bucket | Flick to throw | 3 |
| 2. Call | A thumb taps the books, a gold line appears round them. The flick bounces the ball off them and in | Tap it first, then hit it | 5 |
| 3. Too soft | A slow flick: the ball drops short of the bucket and the next ball rolls up | A slow flick falls short | 3 |
| 4. Two in order | Cut to a later throw: two objects are tapped and show 1 and 2. The ball bounces off both, in order, and in | Call two for the most points | 6 |

Hard and Expert add: several moving things at once. They need no stage of their own.

**Needs:** new clips on `binRev` 12, two from the first throws and one from throws 7 to 10. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/bintoss.md`)

None.

## For Joe

Nothing.
