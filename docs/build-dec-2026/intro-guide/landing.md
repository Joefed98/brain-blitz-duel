# Landing Lights (`landing`)

Attention · 75 s clock · Easy, Normal, Hard, Expert · written for `landingRev` 2 and the signed December look

## 1. How to play

**Goal:** Land each plane on its colour. Never let two touch.

**Intro line:** Drag each plane to the runway of its colour.

**Controls**
- Touch a plane and drag a line to the runway of its colour. End it on the half with the arrows.
- Touch the plane again at any time to draw a new line.
- White helicopters (Expert) land on the pad marked H, from any side.

**Score well**
- Red rings mean two planes are too close. Draw one of them round, straight away.
- An amber ring is low fuel. Land that plane before the ring empties: it counts 2.
- A coloured mark at the edge shows where the next plane comes in. Keep that spot clear.
- Send a slow plane the long way round to let another land first.

**Scoring:** Landings up to 120, all of it at the goal for your level. Survive up to 50 for the share of the 75 s flown without a touch. Clean 30, less 5 for each close call and each low-fuel plane lost. A touch ends the run. No plane landed scores 0.

**Levels**
- Easy: 2 runways, up to 4 planes at once, goal 18, no low fuel.
- Normal: 3 runways, up to 6 planes, low fuel, goal 26.
- Hard: 3 runways, up to 8 planes, fast jets, goal 32.
- Expert: 4 runways and the H pad, up to 10 planes with two rushes, jets and helicopters, goal 38.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 1. Planes and runways are told apart by colour alone.
   - Old: "Touch a plane and drag to draw its path; end it on the runway of its colour and shape."
   - New: "Touch a plane and drag to draw its path; end it on the half of its runway with the arrows, in the plane’s colour."
2. Out of date: Normal's figures show at every level.
   - Old: "One schedule for everyone, 75 seconds; on Normal 3 runways, up to 6 planes at once, goal 26."
   - New: "The same planes come at the same times for everyone, for 75 seconds. Normal has 3 runways, up to 6 planes at once and a goal of 26."
3. Out of date: the score line gives Normal's goal at every level.
   - Old: "Landings: all of it at 26 landed (a low-fuel landing counts 2), up to 120."
   - New: "Landings: all of it at the goal for your level, up to 120: Easy 18, Normal 26, Hard 32, Expert 38. A low-fuel landing counts 2."
4. Missing: the mark at the edge.
   - Old: none
   - New: "A coloured mark at the edge shows where the next plane comes in, 2 s before it does."

**Checked against:** `src/lib/arcade/landing*.ts`; the look branch's planes, runways and pad: orange, blue, green and violet with no shapes or marks, white helicopters and an H on the pad.

## 2. Intro demo

Normal deal, about 20 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Land | A thumb goes down on an orange plane and draws a line on to the arrow end of the orange runway. The plane follows it and lands | Drag it to its own colour | 6 |
| 2. Too close | Two planes near each other and red rings show. One is drawn round and the rings go | Red rings: steer one away | 5 |
| 3. New line | A plane already on a line is touched again and sent the long way while another lands | Touch it again to change course | 5 |
| 4. Low fuel | A plane comes in with an amber ring. It is drawn straight in, and the count goes up by 2 | Amber ring: land it first | 4 |

Expert adds: helicopters. One extra stage of 4 s at that level: a white helicopter is drawn on to the H pad. Caption: "Helicopters land on the H". Easy leaves out stage 4.

**Needs:** a new recording on `landingRev` 2, in clips cut to the last part of each flight, because a plane takes longer than this to cross the field. A thumb mark and trail, with the line's end a little ahead of the thumb as in play. One short Expert clip.

## 3. Rules page lines (`docs/gameplay/games/landing.md`)

1. Keep: colour alone, as Joe decided. The H stays on the pad.
   - Old: "**Agreed** · Keep matching colours and shapes, directional approaches, low-fuel warnings, faster jets and the helicopter pad. Low-fuel arrivals must land within 25 seconds or divert. They count twice towards the stated goal."
   - New: "**Agreed** · Keep matching colours, directional approaches, low-fuel warnings, faster jets and the helicopter pad. Colour alone matches a plane to its runway: no shapes or marks. Helicopters are white and land on the white pad with an H. Low-fuel arrivals must land within 25 seconds or divert. They count twice towards the stated goal."

## For Joe

Nothing.
