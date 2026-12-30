# Tight Fit on the arcade scoring standard (`tightFitRev` 2)

**Tight Fit** (`tightfit`, Pattern, new 27 Dec 2026) is built from the pitch and mockup Joe chose on PR 986. Walls come down a
crystal cave, each with a shape cut out of it: turn the crystal of joined cubes until its outline is the hole, then go through.

The name has not been searched; it is for Joe's adviser.

## Which standard

Walls keep coming and a run ends when the shields do, so it is on the **arcade scoring standard**, on the arcade play screen
(`arcadeRun: true`) with the sim, replay and checkpoints of every arcade game.

## The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Walls (core) | 120 | straight line: floor(120 × walls fitted ÷ the level's walls) |
| No wasted turns | 60 | floor(60 × walls fitted in their par ÷ the level's walls); a spin counts as a turn. A pair has one par for both its walls: both count, or neither |
| Speed | 20 | fit every wall, then earn up to 20 between natural travel and the course target |

**A win is reaching the end of the tunnel with a shield left**; losing the last shield is a loss, cause "crash".

## Rules (the sim, `src/lib/arcade/tightfit.ts`)

- 60 ticks a second, integers only, no clock and no `Math.random`. The walls are dealt on the server (`tightfitDeal.ts`) and stored.
- **Input** (k 7): `a` 0 to 3 a quarter turn left, right, up, down (the front face goes with the thumb), 4 and 5 a spin clockwise and
  anticlockwise, 6 and 7 the charge on and off. A tap on the left half of the screen spins anticlockwise, on the right clockwise.
  Hold the charge button to accelerate. A second finger can still swipe or tap. On a keyboard use arrows, Q, E and Space.
  The dashed gold contour includes a queued turn. It becomes a solid mint rim when the crystal is settled and fits.
  In revision 1 holding still in the swipe area for 14 ticks starts a charge.
- A pass takes 20 ticks. A crash takes 32 ticks to clear (44 on revision 1). The new crystal is visible on its first playable frame.
- A charge brings the wall 4.5 times as fast and carries on into the next wall until the finger lifts.
- **A turn takes 8 ticks.** One more can be asked for meanwhile and waits; any beyond that are lost and not counted. A crystal still
  turning when the wall comes fits nothing ("Too late"). So a flurry of swipes cannot pass through the right way round by luck.
- **Pairs (from Normal up):** one crystal meets two walls in a row, and the second hole is shown small from the start. The crystal
  goes on through as it stands, its turns counted on, and the second wall follows sooner. The first hole has at least two
  nearest fits, equally far off, and they are not all right: the wrong one is one or more turns further from the second hole
  (two or more on Expert). Par is the fewest turns through both. The first wall still pays its share if the second is a crash.
  A longer way to the first fit is never the short way through both (quarter turns do not allow it), so none is dealt.
- The outline must be exactly the hole. No wall is dealt whose crystal has a way round that would slip through the hole without
  filling it (both are drawn on the same middle, so that is where it is read), so what looks as if it fits does fit.
- The holes keep changing: never the same shape twice running, whichever way round, and at most 3 times a run (2 from Hard up).
  A run has about 6 shapes on Easy and Normal, 10 on Hard and 12 on Expert.

## Speed on revision 2

At 60 ticks a second, allow one second to read each wall and a fifth of a second per move on the shortest route. Start turning on tick 60. Charge on tick 60 plus 12 times the number of turns. Use the same par for the two walls of a pair, counted once. Any split of the turns that hits that par must be able to earn 200.

For a course of `n` walls let `T` be their total travel in uncharged ticks and `p` the sum of single and pair pars. Up to `u = 59n + 12p` ticks are uncharged. The charged distance is `2(T − u)`, covered in steps of 9. Each leg can overshoot by at most 8 distance units. Full speed is due by `u + floor((2(T − u) + 8n) / 9) + 20(n − 1)`. The slow end is `T + 20(n − 1)`. Both stop on contact with the final wall. Failure to fit any wall still costs the speed part.

Revision 1 keeps its fixed windows and replay path. See the [audit](../audit-dec30/perfect/tightfit.md) for measured scores.

## Levels

| Level | Walls | A wall arrives in | Pairs | A pair's walls take | Shields | Cubes | Fewest turns | New here | Revision 1 speed full / none |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 12 | 5.2 s | 0 | | 4 | 3 to 5 | 1 to 2 | | 32 / 62 s |
| Normal | 15 | 4.4 s | 3 | 5.5 s, 2.8 s | 3 | 4 to 6 | 1 to 2, a pair 2 to 3 | pairs | 38 / 66 s |
| Hard | 17 | 4.0 s | 5 | 5.3 s, 2.5 s | 3 | 5 to 7 | 1 to 3, a pair 2 to 3 | never flat | 43 / 68 s |
| Expert | 19 | 3.6 s | 7 | 5.2 s, 2.3 s | 3 | 6 to 7 | 2 to 3, a pair 2 to 3 | a cube hidden behind the outline; arrives nearly right; the wrong fit in a pair costs two turns or more | 48 / 68 s |

Fewer of the 24 ways round fit at each level (about 4.3, 2.8, 2.1 and 1.8 on average).

What a player earns, from tightfit-check (20 deals a level; the last three were asked for after Codex's review of 27 Dec 2026):

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Reads each wall, and both holes of a pair, a second's look at each | 200 | 200 | 200 | 200 |
| Reads each wall, never the small second hole | 200 | 190 | 178 | 173 |
| Turns, looks, turns again until it fits | 120 | 66 | 38 | 32 |
| Six quick swipes, a look, six more | 64 | 14 | 9 | 11 |
| Swipes without stopping | 1 | 1 | 1 | 1 |

## Proof

- `tightfit-200-check`: every room deal at every level reaches 200 through `gradeAnswer`, from the public walls alone.
- `tightfit-check`: the turns, the run, the levels, a fitting crystal drawn inside its hole within 2 px, what a guess earns.
- `arcade-standard-check` (`scripts/arcade-standard/tightfit.ts`), `arcade-self-replay-check` (`tightfit/<level>`).

## Look

`src/lib/arcade/tightfit.renderer.ts` draws the cave, the jade walls and the amber crystal over pictures rendered in
Blender (`scripts/tightfit-art/render.py`) and one sky painted by `scripts/new-games-art.ts`, in `public/tightfit/`. Joe's setting for it
(27 Dec 2026) is a jade and turquoise crystal cave; each level has its own light in the same cave. The crystal leans back while
the wall is far off and squares up as it arrives, its front plane then exactly the hole's size. The performance box is the cut-out
(`src/puzzles/tightfitBox.tsx`).
