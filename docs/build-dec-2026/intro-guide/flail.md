# Flail (`flail`)

Retro · Practice only · Easy, Normal, Hard, Expert · written for `flailRev` 3 (1 Jan 2027)

## 1. How to play

**Goal:** Throw the spiked ball through all six waves and call it home.

The lines in the app are `src/lib/duel/instructions.ts`; the rules are `docs/arcade-standard/flail.md`.

## 2. Intro demo

Normal deal, 14.1 s, then loops. One of the skill table's pilots (`scripts/flail-throw-bots.ts`) plays the example at a thumb's pace; the thumb rests well under the
ship and never covers it.

| Stage | What the demo does | What the player learns (caption) |
|---|---|---|
| 1. Swing | The thumb goes down and circles: the ball comes round, the ring closes, the dotted line shows the throw | Hold, and circle to swing |
| 2. Throw | The thumb lifts: the ball goes through three ships and hangs out there | Let go to throw it |
| 3. Home | The thumb goes down: the ball comes back through two more, into the next swing | Touch, and it cuts its way home |
| 4. Big cut | A second throw, out and home, takes ten | Five in one throw is a big cut |
| 5. Slow, on purpose | A lazy swing, let go too soon: the ball breaks one ship and stops | A slow throw stops at one ship |
| 6. Bare | It is called home; the ship flies clear until it is back | Fly clear until it is back |
| 7. Armour | A full-speed throw goes through an armoured ship and its whole line | Full speed goes through armour |

**Left out:** mines, chargers and the boss, which the help lines cover.

Recorded by `scripts/staged-demos/games/flail.ts`, in one round of the example.
