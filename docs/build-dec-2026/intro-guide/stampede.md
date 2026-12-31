# Stampede (`stampede`)

Action · one run at three walls, 75 s at most · Easy, Normal, Hard, Expert · written for `stampedeRev` 2 (30 Dec 2026)

## 1. How to play

**Goal:** Build a crowd big enough to get over three walls.

**Controls**
- Drag anywhere to steer.
- Lift your thumb and the men fan out across the road. Hold and they run in a tight pack.

**Score well**
- Split them at the gates: fill a gate to its max and send the rest through the other. The number over each gate is how many are
  heading for it, gold when it is just full and orange when it is over.
- Fan out for the green men waiting on the road, then pack tight past the saw or mob. Its lane is marked in red.
- Each wall needs its number of men. Bring fewer and the run ends there.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: the counts stand over the gates from `stampedeRev` 2.
   - Old: "The count under each gate is how many are heading for it."
   - New: "The count over each gate is how many are heading for it."

## 2. Intro demo

Normal deal, 14 s, then loops. It is the example's first stretch of road, up to its first wall. The thumb steers well below the men
and their number.

| Stage | What the demo does | Caption | Seconds |
|---|---|---|---|
| 1. Steer | Five men head for ×2, which takes 2: the thumb slides right until it reads 2 of 2 in gold and 3 beside it | Drag to split them at the gates | 2.9 |
| 2. The max | The same at the next two gates: 4 of 4, then 16 of 16 with the other 11 through the −5 | Fill the max, split off the rest | 3.0 |
| 3. Fan and pack | The thumb lifts and the men fan out over the green men; it presses and they pack tight past the saw | Lift to gather men, hold to dodge | 2.2 |
| 4. The wall | 122 men go over the wall that needs 85 | Bring enough men to clear the wall | 3.7 |
| 5. The mistake | At 16 of 16 the thumb drifts left: 26 go for the 16 places and ten are lost | Men over the max are lost | 2.5 |

Recorded by `scripts/staged-demos/games/stampede.ts` over two rounds of the example (the mistake has its own).
