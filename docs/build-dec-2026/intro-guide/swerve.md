# Swerve (`swerve`)

Action · 90 s clock · Easy, Normal, Hard, Expert · written for `swerveRev` 6 (31 Dec 2026), the space race

## 1. How to play

**Goal:** Fly the course in 90 seconds.

**Intro line:** Left thumb points the nose. Hold your right for the engine, lift it to drift.

**Controls**
- Left thumb: points the nose.
- Right thumb: hold for the engine, lift to drift.
- Flick it sideways to roll, up to flip, down to boost.

**Fly well**
- Engine on, the ship comes round to its nose slowly: turns are wide and heavy.
- Engine off, it keeps the way and the speed it had, and the nose swings free.
- The flip and burn: lift your right thumb, swing the nose to where you want to go, then press. It is far tighter than a turn with the
  engine on.
- Roll through a gap too thin for the wings. Flip up and over a ridge. Close to rock both give you speed; in open space they cost a little.
- Fly close past rock to fill the ring round your right thumb, then flick down to spend it.
- Hit a rock and you lose all your speed and wait half a second, a little longer each time.
- Blue lights mark the short way, which asks the most of you. Gold and pink ones go round it.

**Scoring:** Course 150 for the finish ring (short of it, the way flown). Time 50, all of it at the course’s best run.

**Levels:** each level up is faster, with thinner gaps, sharper bends, taller ridges and more rock in the way. The controls never change.

**On a computer:** the arrow keys point the nose, Space is the engine, A and D roll, W flips and S boosts.

**Checked against:** `src/lib/arcade/swerveRace.ts`, `src/puzzles/swerveRace.tsx`, `src/lib/duel/instructions.ts`.

## 2. Intro demo

Normal deal, about 14 s, then loops. One recording on `swerveRev` 6, played in clips. The demo draws the thumb marks; play does not.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Fly | Right thumb held, left thumb leans the nose into a wide arc | Hold right to fly, left to point | 2 |
| 2. Drift and burn | Right thumb lifts, the nose swings round a corner, right thumb presses and the ship is thrown round | Lift, swing round, press: a burn | 2.8 |
| 3. Roll | A flick sideways, the ship goes through a slot on its edge | Flick sideways: roll through a gap | 2.8 |
| 4. Flip | A flick up, the ship goes over a ridge | Flick up: flip over a ridge | 3.2 |
| 5. Boost | The ring is part full, a flick down | Fly close, then flick down: boost | 3.4 |

## For Joe

The intro’s still and the tile are the game itself. New sounds are listed in `docs/sound-cues/swerve.md`.
