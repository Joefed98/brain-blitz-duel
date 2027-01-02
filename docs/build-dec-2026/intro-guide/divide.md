# The Divide (`divide`)

Joulz · 60 s clock · Easy, Normal, Hard, Expert · written for `divideRev` 2 and the signed December look

> **`divideRev` 3 (1 January 2027):** the help is in `src/lib/duel/instructions.ts`. The intro demo was recorded again
> (16.2 s, five clips on one board, one thumb): "Swipe out, cut back to an edge", "Shut a spark in to cage it", "Charged: swipe
> for lightning", "A touched wire burns: get home", "Claim 75% to win". The plan below was `divideRev` 2's.

## 1. How to play

**Goal:** Loop out from your land and claim the ground inside.

**Intro line:** Swipe to steer. Loop back to your land.

**Controls**
- Swipe anywhere to steer your spark.
- Tap to stop, on your own land only.

**Score well**
- You leave a wire behind you off your land. A red spark that touches it costs a life.
- Get back to your land to close the loop. What it holds is yours, unless a red spark is inside.
- Loop round the three gold coins.
- Go deep: your wire turns gold. Close big, deep loops within 6 seconds of each other for more.

**Scoring:** Territory 100, all of it at 65 % on Normal. Gold beacons 40. Clean captures 25, less 10 a cut. Deep chains 20. Speed 15, all of it with the target reached by 40 s on Normal.

**Levels**
- Easy: one slow red spark, claim 55 %.
- Normal: two red sparks, claim 65 %.
- Hard: three that bounce off the walls, claim 72 %.
- Expert: four fast ones, claim 78 %, and one that runs along the rail for the last 15 seconds.

**On a computer:** the arrows steer, Space stops.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Controls line 1: the gold strip under the board is gone.
   - Old: "Swipe anywhere to steer your spark; your thumb can rest on the gold strip under the board."
   - New: "Swipe anywhere to steer your spark."
2. Out of date: Score, Speed: “par” is not explained and no time is given.
   - Old: "Speed: full with the target reached by the level's par, to 0 at the buzzer, up to 15."
   - New: "Speed: full with the target reached by 40 seconds on Easy and Normal, 42 on Hard or 45 on Expert, to 0 at the buzzer, up to 15."
3. Go deep to chain: the screen shows it now, so say what to look for.
   - Old: "Go deep to chain: a capture is deep when you get at least three cells clear of your land, corners included, and claim at least 5 % of the field. Close the next deep one within 6 s for ×2, then ×3."
   - New: "Go deep to chain: your wire turns gold when you are far enough out, three cells clear of your land. Claim at least 5 % of the field with it. The ring round your spark counts 6 seconds: close the next deep loop in time for ×2, then ×3."
4. Goal: name the land first, in fewer words.
   - Old: "Leave your land, loop back and claim the ground you enclose."
   - New: "Loop out from your land and claim the ground inside."
5. Off your land: name the danger’s colour, as your own spark is a spark too.
   - Old: "Off your land you lay a trail. A spark that touches it cuts it: you lose a life and the land it held."
   - New: "Off your land you lay a wire. A red spark that touches it cuts it: you lose a life and go back to where you left your land."

**Checked against:** `src/lib/arcade/divide.ts` and `divideLevels.ts` (loops, cuts, depth, targets, points), `src/puzzles/divide.tsx` (swipe, tap, keys); the look branch's `divide2.renderer.ts` (wire colours, ring, coins, no strip).

## 2. Intro demo

Normal deal, about 22 s, then loops. The play screen has no words, so show a thumb mark with a trail for each swipe.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Loop | A thumb swipes up, left and down. The gold spark leaves the rail, loops back to it and the ground inside fills in | Swipe out, then loop back | 6 |
| 2. Beacon | The next loop goes round a gold coin, the coin lights and the per cent at the top climbs | Loop round the gold coins | 4 |
| 3. Deep chain | The wire turns gold far from land. Two big loops close within 6 seconds and ×2 shows by the spark | Two deep loops in 6 seconds | 7 |
| 4. Cut | A red spark crosses the open wire, the wire is gone, a life goes and the spark is back on its land | Red on your wire: lose a life | 5 |

Hard and Expert add: red sparks that bounce off the walls, and on Expert one along the rail at the end.

**Needs:** one new recording on `divideRev` 2, played in clips. The demo draws the thumb mark; play does not.

## 3. Rules page lines (`docs/gameplay/games/divide.md`)

1. Controls: the gold strip is gone in the signed look.
   - Old: "**Agreed** · Swipe on the board or the gold strip, or use desktop arrow keys. Travel at ten cells per second and turn at cell centres. Tap to stop on owned land. The outer edge stops movement. Out in the field you cannot park, reverse straight back or turn into your own wire."
   - New: "**Agreed** · Swipe anywhere on the play area, or use desktop arrow keys. Travel at ten cells per second and turn at cell centres. Tap to stop on owned land, or press Space on desktop. The outer edge stops movement. Out in the field you cannot park, reverse straight back or turn into your own wire."
2. Details to test: these were settled in the build, and the page still lists them as open.
   - Old: "**Agreed** · **Details to test** — Measure depth from the nearest land owned at launch, so running alongside the rail cannot fake depth. Confirm the grid distance convention and whether an intervening shallow capture immediately resets the chain or simply leaves its timer running. Make it clear when depth has been reached and how long remains to close the next loop."
   - New: "**Agreed** · **Depth as built** — Depth is measured from the nearest land owned at launch, corners included, so running alongside the rail cannot fake it. A shallow capture leaves the chain and its timer as they were. The wire turns gold when depth is reached, and the ring round the spark shows how long remains to close the next loop."

## For Joe

Nothing.
