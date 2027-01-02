# Tight Fit on the arcade scoring standard (`tightFitRev` 1 to 3)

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
| Speed | 20 | only with every wall fitted: full by the level's first figure below, nothing at the second |

**A win is reaching the end of the tunnel with a shield left**; losing the last shield is a loss, cause "crash".

## Rules (the sim, `src/lib/arcade/tightfit.ts`)

- 60 ticks a second, integers only, no clock and no `Math.random`. The walls are dealt on the server (`tightfitDeal.ts`) and stored.
- **Input** (k 7): `a` 0 to 3 a quarter turn left, right, up, down (the front face goes with the thumb), 4 and 5 a spin clockwise and
  anticlockwise, 6 and 7 the charge on and off. A tap on the left half of the screen spins anticlockwise, on the right clockwise.
  A finger held still for 14 ticks charges, and can go on swiping. Keys: arrows, Q and E, Space.
- A charge brings the wall 4.5 times as fast and carries on into the next wall until the finger lifts.
- **A turn takes 8 ticks.** One more can be asked for meanwhile and waits; any beyond that are lost and not counted. A crystal still
  turning when the wall comes fits nothing ("Still turning"). So a flurry of swipes cannot pass through the right way round by luck.
- **Pairs (from Normal up):** one crystal meets two walls in a row, and the second hole is shown small from the start. The crystal
  goes on through as it stands, its turns counted on, and the second wall follows sooner. The first hole has at least two
  nearest fits, equally far off, and they are not all right: the wrong one is one or more turns further from the second hole
  (two or more on Expert). Par is the fewest turns through both. The first wall still pays its share if the second is a crash.
  A longer way to the first fit is never the short way through both (quarter turns do not allow it), so none is dealt.
- The outline must be exactly the hole. No wall is dealt whose crystal has a way round that would slip through the hole without
  filling it (both are drawn on the same middle, so that is where it is read), so what looks as if it fits does fit.
- The holes keep changing: never the same shape twice running, whichever way round, and at most 3 times a run (2 from Hard up).
  A run has about 6 shapes on Easy and Normal, 10 on Hard and 12 on Expert.

## Levels: more to turn over in your head

| Level | Walls | A wall arrives in | Pairs | A pair's walls take | Shields | Cubes | Fewest turns | New here | Speed full / none |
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

## Rev 2 (30 Dec 2026): the late grace

The walls, the parts and their lines are rev 1's. Two things were unfair to a thumb that had already done right:

- **A turn begun in time is let end.** The wall leans on the crystal for up to 6 ticks while its last turn finishes, so a turn
  begun 2 ticks or more before the wall counts. There is no grace when another turn is waiting behind it, so a flurry of swipes gains
  nothing. The wait comes off the pause after the wall: no run is longer for it.
- **A charge held over from the last wall waits 30 ticks at a new crystal**, so it can be seen before it is rushed at. A
  fresh press charges at once, and the second wall of a pair (the same crystal) is not held back.
- On the screen (`src/puzzles/tightfit.tsx`): a quick flick of 12 px is a swipe that way, where it used to be taken for a tap and spin the crystal.

Rounds with no stamp or stamp 1 replay and score as they did (`scripts/fixtures/tightfit-rev1.json`).

## Proof

- `tightfit-polish-check`: rev 1 against its recorded runs, each rule above, what the grace gives a guess, rev 2 dealt and reaching 200.

- `tightfit-200-check`: every room deal at every level reaches 200 through `gradeAnswer`, from the public walls alone.
- `tightfit-check`: the turns, the run, the levels, a fitting crystal drawn inside its hole within 2 px, what a guess earns.
- `arcade-standard-check` (`scripts/arcade-standard/tightfit.ts`), `arcade-self-replay-check` (`tightfit/<level>`).

## Look

`src/lib/arcade/tightfit.renderer.ts` draws the cave, the jade walls and the amber crystal over pictures rendered in
Blender (`scripts/tightfit-art/render.py`) and one sky painted by `scripts/new-games-art.ts`, in `public/tightfit/`. Joe's setting for it
(27 Dec 2026) is a jade and turquoise crystal cave; each level has its own light in the same cave. The crystal leans back while
the wall is far off and squares up as it arrives, its front plane then exactly the hole's size. The performance box is the cut-out
(`src/puzzles/tightfitBox.tsx`).

Since 30 Dec 2026 (every round, old or new: the picture never touches the sim) the hole is full of pale light with its squares marked, the jade is dark round it, and its
edge is drawn over the crystal. A wall comes into view nearer, so its hole is never tiny. A fit holds the picture for 3 ticks as the hole's edge flares; a crash holds
it for 9, with the squares that struck the wall burning red on it. "Perfect" counts a run of them.

## Rev 3 (2 Jan 2027): the level pace

Rooms deal `tightFitRev` 3: rev 2's walls, crystals, turns and parts, with the walls coming on faster from Normal up (`TIGHT_FIT_PACE_SPECS`) and Speed's line to match.

| Level | A wall arrives in | A pair's walls take | Speed full / none |
|---|---|---|---|
| Easy | as rev 2 | | 31 / 42 s |
| Normal | 3.7 s | 4.7 s, 2.4 s | 33 / 44 s |
| Hard | 3.2 s | 4.2 s, 2.0 s | 36 / 48 s |
| Expert | 2.7 s | 3.9 s, 1.8 s | 39 / 52 s |

Rounds on stamps 1 and 2, or none, keep their own times and replay as they did. Measured in `docs/design/difficulty/puzzle-levels-jan-2027.md`.
