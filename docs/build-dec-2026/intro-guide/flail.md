# Flail (`flail`)

Retro · Practice only · Easy, Normal, Hard, Expert · written for `flailRev` 2 (30 Dec 2026)

## 1. How to play

**Goal:** Swing the spiked ball and wreck all six waves.

The lines in the app are `src/lib/duel/instructions.ts`; the rules are `docs/arcade-standard/flail.md`. No change is asked for.

## 2. Intro demo

Normal deal, 14.6 s, then loops. One of the skill table's pilots (`scripts/flail-bots.ts`) flies the example at a thumb's pace; the thumb rests well under the ship and never covers it. The armour is broken before the ball goes cold a second time, and shown after it.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Swing | The thumb goes down and curves round: the ship flies and the ball comes round behind it | Drag in circles to swing the ball | 2.4 |
| 2. Big swing | The ball goes through four ships in one swing: four studs light, "Big swing" | Wreck four in one big swing | 2.5 |
| 3. Cold | Too long one way: the fire goes out. The thumb circles the other way, the ball wakes and wrecks again | Ball gone cold? Swing it back | 3.9 |
| 4. Armour | The ball catches fire and goes through an armoured ship | A burning ball breaks armour | 2.4 |
| 5. Stopping, on purpose | The thumb stops, the ball hangs, and two shields go | Stop swinging and they ram you | 3.5 |

**Left out:** mines and your own burning ball, which the help lines cover.

Recorded by `scripts/staged-demos/games/flail.ts`, in one round of the example.
