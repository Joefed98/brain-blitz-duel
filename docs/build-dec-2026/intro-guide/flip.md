# Roofbound (`flip`)

Action · 90 s clock · Easy, Normal, Hard, Expert · written for `flipRev` 19 (1 Jan 2027), the lava sprint

## 1. How to play

**Goal:** Get out of the cave in 90 seconds.

**Intro line:** Tap a surface to leap to it. Hold his own to slide.

**Controls**
- Tap a surface: he leaps to it. Anywhere on the screen counts as the surface it lies on.
- Hold the surface he is on: he slides until you lift.

**Run well**
- Speed climbs for as long as you run clean. A stumble takes it.
- What is dangerous glows before he gets there. One surface is always left open, or has only a low bar to slide under.
- Leap in the last stride before a danger for a kick of speed. The later, the bigger.
- Blue crystal carries him fastest and fills the ring round him. Rough rock drags him back.
- A full ring stays full until he leaps at cracked rock: he dashes through it, and the speed holds for four seconds.
- Hold his own surface to slide under a low bar.

**Scoring:** Distance 150 for getting out (short of it, by how far). Time 50, all of it at the cave's best run.

**Levels:** a row shuts two of the six surfaces on Easy, three on Normal and Hard, four on Expert. Each level up is faster, with the rows closer together and a longer cave.

**On a computer:** Q and E are the roof, A and D the walls, Z and C the floor, Space slides. The arrow keys work too.

**Checked against:** `src/lib/arcade/flipRace.ts`, `src/puzzles/flipRace.tsx`, `src/lib/duel/instructions.ts`.

## 2. Intro demo

Normal deal, 15.5 s, then loops. One recording on `flipRev` 19, played in clips. The demo draws the finger marks; play shows only the light under the finger.

| Stage | Seconds | Caption | What the finger does |
|---|---|---|---|
| 1 | 2.9 | Tap a surface to leap to it | Taps surfaces; the Captain leaps to each one touched |
| 2 | 3.2 | Leave late for a kick of speed | Waits for the last stride, then taps |
| 3 | 3.2 | Run on crystal to fill the ring | Rests; the ring fills |
| 4 | 3.5 | Ring full: tap cracked rock to smash it | Taps the cracked wall's surface |
| 5 | 2.7 | Hold his own surface to slide | Holds the surface he is on until the bar is past |

Script: `scripts/staged-demos/games/flip.ts` (the cave's proved best run, made with real touches).

## For Joe

The intro's still and the tile are the game itself. New sounds are listed in `docs/sound-cues/roofbound.md`.
