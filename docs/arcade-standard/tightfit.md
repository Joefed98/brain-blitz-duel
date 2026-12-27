# Tight Fit on the arcade scoring standard (`tightFitRev` 1)

**Tight Fit** (`tightfit`, Pattern, new 27 Dec 2026) is built from the pitch and mockup Joe chose on PR 986. Walls come down a
tunnel, each with a shape cut out of it: turn the crystal of joined cubes until its outline is the hole, then go through.

The name has not been searched; it is for Joe's adviser.

## Which standard

Walls keep coming and a run ends when the shields do, so it is on the **arcade scoring standard**, on the arcade play screen
(`arcadeRun: true`) with the sim, replay and checkpoints of every arcade game.

## The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Walls (core) | 140 | straight line: floor(140 × walls fitted ÷ the level's walls) |
| No wasted turns | 40 | floor(40 × walls fitted in their par ÷ the level's walls); a spin counts as a turn |
| Speed | 20 | only with every wall fitted: full by the level's first figure below, nothing at the second |

**A win is reaching the end of the tunnel with a shield left**; losing the last shield is a loss, cause "crash".

## Rules (the sim, `src/lib/arcade/tightfit.ts`)

- 60 ticks a second, integers only, no clock and no `Math.random`. The walls are dealt on the server (`tightfitDeal.ts`) and stored.
- **Input** (k 7): `a` 0 to 3 a quarter turn left, right, up, down (the front face goes with the thumb), 4 and 5 a spin clockwise and
  anticlockwise, 6 and 7 the charge on and off. A tap on the left half of the screen spins anticlockwise, on the right clockwise.
  A finger held still for 14 ticks charges, and can go on swiping. Keys: arrows, Q and E, Space.
- A charge brings the wall 4.5 times as fast and carries on into the next wall until the finger lifts.
- The outline must be exactly the hole. No wall is dealt whose crystal has a way round that would slip through the hole without
  filling it (both are drawn on the same middle, so that is where it is read), so what looks as if it fits does fit.
- The holes keep changing: never the same shape twice running, whichever way round, and at most 3 times a run (2 from Hard up).
  A run has about 6 shapes on Easy and Normal, 10 on Hard and 12 on Expert.

## Levels: more to turn over in your head

| Level | Walls | A wall arrives in | Shields | Cubes | Fewest turns | New here | Speed full / none |
|---|---|---|---|---|---|---|---|
| Easy | 12 | 5.2 s | 4 | 3 to 5 | 1 to 2 | | 32 / 62 s |
| Normal | 15 | 4.4 s | 3 | 4 to 5 | 1 to 2 | | 38 / 66 s |
| Hard | 17 | 4.0 s | 3 | 5 to 6 | 1 to 3 | never flat | 43 / 68 s |
| Expert | 19 | 3.6 s | 3 | 6 to 7 | 2 to 3 | a cube hidden behind the outline; arrives nearly right | 48 / 68 s |

Fewer of the 24 ways round fit at each level (about 4.3, 2.8, 1.8 and 1.6 on average). Turning at random scores 14 or less on
average and never reaches the end (tightfit-check, 40 deals a level).

## Proof

- `tightfit-200-check`: every room deal at every level reaches 200 through `gradeAnswer`, from the public walls alone.
- `tightfit-check`: the turns, the run, the levels, a fitting crystal drawn inside its hole within 2 px, what a guess earns.
- `arcade-standard-check` (`scripts/arcade-standard/tightfit.ts`), `arcade-self-replay-check` (`tightfit/<level>`).

## Look

`src/lib/arcade/tightfit.renderer.ts` draws the tunnel, wall and crystal over pictures rendered in Blender
(`scripts/tightfit-art/render.py`) and skies painted by `scripts/new-games-art.ts`, in `public/tightfit/`. The crystal leans back while
the wall is far off and squares up as it arrives, its front plane then exactly the hole's size. The performance box is the cut-out
(`src/puzzles/tightfitBox.tsx`).
