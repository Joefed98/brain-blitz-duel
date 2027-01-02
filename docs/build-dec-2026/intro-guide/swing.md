# Grappler (`swing`)

Action · 90 s clock · Easy, Normal, Hard, Expert · written for `swingRev` 24, the race through the forest (2 January 2027)

## 1. How to play

**Goal:** Reach the flag in 90 seconds.

**Intro line:** Hold to catch, drag down to pull, lift to fly.

**Controls**
- Hold to catch the lit ring.
- Drag down to pull the rope in for speed.
- Lift to fly. Tap to kick or leap.

**Score well**
- Pull as he passes the bottom of the swing. A pull made early or late only shortens the rope.
- The dotted line is where he would fly if you let go now. Gold marks a good place to end up.
- The treetops are the fastest way, the middle is steady and the ground is slow.
- On a brass wheel, pull in hard and keep holding to go over the top. Lift in the gold part of the circle and it throws you on.
- The sooner you tap as his feet land on a trunk, the higher and faster he goes.

**Scoring:** Course 150 at the flag; short of it, up to 149 for how far you got. Time up to 50, all of it at the course’s best time or faster.

**Levels:** each level up has longer gaps, tighter gates, wider rivers, faster moving vines and an earlier, quicker pterodactyl. The controls
never change.

**On a computer:** hold Space to catch and let go to fly. Down pulls the rope in, Up lets it out.

**Checked against:** `src/lib/arcade/grapplerRace.ts`, `grapplerCourse.ts`, `grapplerLevels.ts`, `src/puzzles/grapplerRace.tsx`.

## 2. Intro demo

Normal deal, about 20 s, then loops. The thumb mark shows where the thumb is and how far it has been dragged.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Hold and lift | The thumb presses, he catches the lit ring, swings up, the thumb lifts and he flies to the next | Hold to catch, lift to fly | 4 to 5 |
| 2. The pump | On the way down the thumb drags down, the rope comes in and he leaves the vine faster | Drag down to pull for speed | 4 to 5 |
| 3. Over the top | On a brass wheel he goes right round, the circle turns gold, the thumb lifts and he is thrown on | On a wheel, lift in the gold | 3 to 5 |
| 4. Kick or leap | His feet land on a trunk or reach the end of a branch, and a tap springs him on | Tap to kick or leap | 2 to 4 |
| 5. The floor | He drops to the forest floor, runs slowly and catches a low vine back up | The ground is safe but slow | 3 to 4 |

**Needs:** a recording on `swingRev` 24 (`scripts/staged-demos/games/swing.ts`).

## 3. Rules page lines (`docs/gameplay/games/swing.md`)

The box at its top says what replaced it.

## For Joe

Nothing.
