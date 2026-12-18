# Vertigo (Action, `vertigo`)

**Goal:** roll the ball across the suspended course to the far platform, as fast as you can without falling.

**How it's played.** You look over the ball's shoulder down a course of ramps hung high above a city. The ball rolls forward on its own. **Drag** left and right to steer it across the ramp, **tap** to hop gaps. Ramps tilt, platforms slide and hammers swing. Fall off and you restart from the last checkpoint with a 3 s penalty. A faint **ghost** ball runs the par line ahead of you (solo ghost trial); beating it is the time target.

**Why it's skilful.** The ball never stops, so you read the course early and pick a line: the safe middle, or the risky edge past a gem. Hops need timing against moving platforms. Speed strips on the edge reward a bold line.

**How it reaches 200** (arcade standard, `vertigoRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Course (core) | 120 | a straight line over the distance reached, full at the far platform |
| Time | 40 | full at the ghost's par time, shrinking to 0 at twice par |
| Gems | 25 | share of the gems taken |
| Clean | 15 | less 5 for each fall |

No input scores 0; any played run scores at least 1.

**Fairness.** The course (ramp tilts, gaps, platform and hammer phases, gems) is dealt from the seed, identical for every player. The ball runs on the fixed 60-tick integer sim; the server replays the steering and hop log. The ghost is the oracle's own input log, replayed by the same sim, so it is the same for everyone. Every deal is proved to reach 200 by the oracle.

**Levels.**

| Level | Checkpoints | Ramp width | Hazards |
| --- | --- | --- | --- |
| Easy | 4 | wide | gaps only |
| Normal | 5 | medium | + sliding platforms |
| Hard | 6 | narrow | + swinging hammers, tilting ramps |
| Expert | 7 | rails | + gaps in the rails, boost strips, shorter ghost par |

**How close to a game we have: Tilt (Strategy).** This is the closest pair of the nine: both are a ball you steer through a built course. The difference is only the controls and the view. In Tilt you tilt the whole board and the ball goes any way, through a maze, scored on par time per maze. In Vertigo the ball runs forward by itself, you steer across the ramp and hop, and you look down the course in 3D. Plainly: if a build ends up as "drag to roll a ball anywhere", it is Tilt in 3D and should be dropped. It is worth keeping only with the auto-forward lane control. The 3D engine in `src/lib/three/` (Tilt's pilot) already exists, so the build cost is lower than most.

**The one question.** Does auto-forward steering and hopping give a different skill from Tilt's free tilt? **Stop if** testers call it "Tilt with ramps", or the bots show the same near-perfect line works on every deal (no reading needed).

**Found while drawing.** (1) The three pills (checkpoint, time, ghost) didn't fit at 375 px, so the pills are two rows. (2) Perspective makes the far course small and thin; you can read about four ramps ahead, which is the reading distance a player would get. (3) The gallery's progress bar runs red to gold, so Vertigo's shows course progress, not time.
