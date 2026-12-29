# Swerve (`swerve`)

Action · 60 s clock · Easy, Normal, Hard, Expert · written for `swerveRev` 5 (26 Dec 2026) and the signed December look

## 1. How to play

**Goal:** Break teal rocks, collect shards.

**Intro line:** Drag to steer: the gun fires by itself.

**Controls**
- Drag anywhere to steer. The ship moves the way your thumb moves.
- The gun fires by itself, straight ahead, from the first second.
- Tap the blue Lance button at the bottom right when its ring is full.

**Score well**
- Break rocks with glowing teal veins, then fly through the shards they leave.
- Pass close to a rock without touching. Five close passes fill the Lance.
- Fire the Lance at a line of teal rocks: four or more in one beam pay the most. With the ring full, the rocks it would cut light up.
- Wait for the dark iron rock to clear the line, then don’t wait: your gun is eating it.
- Touch a rock and you lose a shield and the charge.

**Scoring:** Shards 80, all of it at 100. Near misses 50, one each. Lance breaks 50: a beam pays 1, 3, 6 or 10 for one, two, three, four or more rocks. Untouched 20, all of it with three shields left at the end.

**Levels**
- Easy: fewer rocks, shots that lock on, longer lines for the Lance, and more room for a close pass.
- Normal: big rocks split in two, and iron gets in the way.
- Hard: spinning groups of rocks and iron canyons, less room for a close pass.
- Expert: rocks that drift across you, dust that hides the distance, least room.

**On a computer:** the arrows steer, Space, Shift or L for the Lance.

**Checked against:** `src/lib/arcade/swerve2.ts`, `src/puzzles/swerve.tsx`, `src/lib/arcade/swerve4Look.renderer.ts`, `src/lib/duel/instructions.ts`.

## 2. Intro demo

Normal deal, about 16 s, then loops. One new recording on `swerveRev` 5, played in clips. The demo draws the thumb marks; play does not.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Steer | One thumb drags the ship behind teal rocks and they break by themselves | Just steer: the gun fires itself | 3 |
| 2. Near miss | The ship threads two pairs of iron rocks and the ring round the blue button fills | Close passes charge the Lance | 3 |
| 3. Lance | The iron clears, the line of teal rocks lights up, a tap on the blue button cuts it | Full ring? Tap blue to cut a line | 3 |
| 4. The cut | A second line, cut whole as soon as the iron is off it | Four or more in one beam pays most | 3 |
| 5. Shards | The ship flies through what the beam and the gun left | Fly through the shards | 2 |
| 6. Hit | With the ring full the ship clips an iron rock: a shield goes and the ring empties | Hit a rock, lose shield and charge | 3 |

## 3. Rules page lines (`docs/gameplay/games/swerve.md`), as written for `swerveRev` 4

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
