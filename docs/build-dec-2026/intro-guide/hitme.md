# Hit Me (`hitme`)

Cards & Board · Practice only · Easy, Normal, Hard, Expert · written for `hitRev` 2 (30 Dec 2026)

## 1. How to play

**Goal:** Make 21 to fire your guns before the ships land.

The lines in the app are `src/lib/duel/instructions.ts`; the rules are `docs/arcade-standard/hitme.md`. No change is asked for.

## 2. Intro demo

Normal deal, 17.5 s, then loops. The cards are held back until ships are well down every lane, so every shot is seen to hit. The example's shoe opens 9, 10, J, Q, K, ace, 9, 2, 9, 6, K. The two-card 21 is played before the plain one and shown after it.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Deal | The thumb flicks a 9, a 10 and a jack to three guns | Flick each card up to a gun | 3.7 |
| 2. 21 | A 2 makes 12, a 9 makes 21: the gun fires itself and takes both ships in its lane | Make 21 to clear the whole lane | 4.1 |
| 3. Blackjack | An ace on a ten: all four guns fire, one ship or more in every lane | An ace and a ten fire all four | 3.1 |
| 4. Early shot | The thumb taps a gun holding 16: one hit, one red ship | From 12, tap a gun to fire early | 2.5 |
| 5. Bust, on purpose | A king on 19 makes 29: the tray goes red, then counts down | Go over 21 and that gun jams | 4.0 |

The thumb lets go over the tray's cards, so the total under them can be read.

Recorded by `scripts/staged-demos/games/hitme.ts`, in one round of the example.
