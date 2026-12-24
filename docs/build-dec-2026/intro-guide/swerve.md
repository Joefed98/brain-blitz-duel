# Swerve (`swerve`)

Action · 60 s clock · Easy, Normal, Hard, Expert · written for `swerveRev` 4 and the signed December look

## 1. How to play

**Goal:** Break teal rocks, collect shards.

**Intro line:** Drag to steer, hold the red button to fire.

**Controls**
- Drag anywhere to steer. The ship moves the way your thumb moves.
- Hold the red Fire button at the bottom right to shoot.
- Tap the blue Lance button beside it when its ring is full.

**Score well**
- Break rocks with glowing teal veins, then fly through the shards they leave.
- Pass close to a rock without touching. Five close passes fill the Lance.
- Save the Lance for a line of teal rocks. Dark iron rocks stop it.
- Shoot an orange rock when teal rocks are near it. It blows them up too.

**Scoring:** Shards 100, all of it at 150. Near misses 40, all of it at 30. Lance breaks 30, all of it at 24 rocks. Shields 30, 10 for each one left at the end.

**Levels**
- Easy: fewer rocks, shots that lock on, and more room for a close pass.
- Normal: big rocks split in two, and iron gets in the way.
- Hard: spinning groups of rocks and iron canyons, less room for a close pass.
- Expert: rocks that drift across you, dust that hides the distance, least room.

**On a computer:** the arrows steer, hold Space to fire, Shift or L for the Lance.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Controls line 1: the buttons have pictures and no words, so say which one is Fire.
   - Old: "Drag to steer, hold Fire to shoot."
   - New: "Drag to steer, hold the red button to shoot."
2. Out of date: Controls line 2: say which button is the Lance.
   - Old: "Fly close past rocks to charge the Lance, then tap Lance."
   - New: "Fly close past rocks to charge the Lance, then tap the blue button."
3. Out of date: The Lance: its button is blue at all times. The ring round it fills, and there is no gold.
   - Old: "The Lance: five near misses fill the meter and its button turns gold. One tap sends a beam straight ahead that breaks every teal rock on its line until iron stops it, and empties the meter. Fire never spends the charge, so keep shooting and save the beam for a column of rocks. An iron rock crosses in front of some columns: wait for it to clear."
   - New: "The Lance: five near misses fill the ring round the blue button. One tap sends a beam straight ahead that breaks every teal rock on its line until iron stops it, and empties the ring. Fire never spends the charge, so keep shooting and save the beam for a column of rocks. An iron rock crosses in front of some columns: wait for it to clear."
4. Out of date: Near misses: the meter is the ring now.
   - Old: "Near misses: pass a rock inside the thin band round it, without touching, to fill one of the meter’s five segments."
   - New: "Near misses: pass very close to a rock without touching it to fill one of the five parts of the Lance’s ring."
5. Out of date: Orange rocks: they are cracked and glowing, with no star.
   - Old: "Orange rocks with a star explode when shot. The blast shatters every teal rock near it, sets off other orange rocks, and leaves iron and your ship alone. Rocks a blast breaks spill shards but don’t count as Lance breaks."
   - New: "Orange rocks with glowing cracks explode when shot. The blast shatters every teal rock near it, sets off other orange rocks, and leaves iron and your ship alone. Rocks a blast breaks spill shards but don’t count as Lance breaks."
6. Out of date: Teal rocks break: on Easy a big one shatters whole.
   - Old: "Teal rocks break: a big one splits in two, a small one shatters. Fly through the shards to collect them."
   - New: "Teal rocks break: a small one shatters, and a big one splits in two (on Easy it shatters too). Fly through the shards to collect them."
7. Out of date: Levels: the lock shows as the rock’s veins flaring, with no sight drawn. Expert also has the turning clusters.
   - Old: "Levels: Easy is a sparse field with a lock-on sight and a wide band; Normal adds splitting rocks and iron; Hard turning clusters and iron canyons; Expert drifting rocks, a debris storm and a thinner band."
   - New: "Levels: Easy has fewer rocks, shots that lock on (the rock’s veins flare) and more room for a near miss; Normal adds splitting rocks and iron; Hard adds turning clusters and iron canyons; Expert has turning clusters, drifting rocks and a debris storm, with the least room for a near miss."

**Checked against:** `src/lib/arcade/swerve2.ts` (rocks, shots, Lance, near misses, levels, points), `src/puzzles/swerve.tsx` (drag, the two buttons, keys); the look branch's `swerve4Look.renderer.ts` (button colours, ring, rock faces).

## 2. Intro demo

Normal deal, about 21 s, then loops. The two buttons are on screen with pictures only, so the demo names them. Show a thumb mark on the drag and on each button press.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Steer and fire | One thumb drags the ship behind a teal rock, the other holds the red button and the rock breaks | Drag to steer, hold red to fire | 5 |
| 2. Shards | The ship flies through the shards the rock left and the score climbs | Fly through the shards | 3 |
| 3. Near miss | The ship slips past an iron rock without touching and one part of the blue ring lights | Close passes charge the Lance | 4 |
| 4. Lance | The ring is full, a column of teal rocks lines up, a tap on the blue button breaks them all | Full ring? Tap blue | 5 |
| 5. Hit | The ship clips an iron rock, it flashes and one of the three shields at the top left goes | Touch a rock, lose a shield | 4 |

Hard and Expert add: iron walls on both sides (Hard) and rocks drifting across the ship (Expert).

**Needs:** one new recording on `swerveRev` 4, played in clips. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/swerve.md`)

1. Scoring, shards: the target as built is 150.
   - Old: "| **Agreed** | Shards collected | 100 | **Trial** Scale proportionally to 60 shards flown through. |"
   - New: "| **Agreed** | Shards collected | 100 | **Trial** Scale proportionally to 150 shards flown through. |"
2. Scoring, near misses: the target as built is 30.
   - Old: "| **Agreed** | Near misses | 40 | **Trial** Two per close pass, up to 20 passes. |"
   - New: "| **Agreed** | Near misses | 40 | **Trial** Scale proportionally to 30 close passes. |"
3. Scoring, Lance: the target as built is 24.
   - Old: "| **Agreed** | Lance destruction | 30 | **Trial** Three per teal asteroid broken directly by a beam, up to ten. |"
   - New: "| **Agreed** | Lance destruction | 30 | **Trial** Scale proportionally to 24 teal asteroids broken directly by a beam. |"
4. Controls: the Lance’s own button and key are missing.
   - Old: none
   - New: "**Agreed** · **Lance** — Tap the blue button beside the red Fire button, or press Shift or L on desktop. The ring round it shows the charge, one part for each near miss. A press before it is full does nothing."

## For Joe

Nothing.
