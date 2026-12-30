# Return to Sender (`sender`)

Action · 75 s clock · Easy, Normal, Hard, Expert · written for `senderRev` 2 (30 Dec 2026)

## 1. How to play

**Goal:** Fling the ships' own missiles back at them and save the city.

**Intro line:** Hold to catch, lift to let go.

The rules lines are the game's own in `src/lib/duel/instructions.ts`; none changes here.

## 2. Intro demo

Normal, the intro's own round, 15.9 s, then loops. The well opens above the thumb, so the thumb never covers it.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Catch | The thumb holds beside a falling missile: the well opens, catches it and swings it round | Hold beside a missile to catch it | 2.1 |
| 2. Let go | It goes once round with its line showing, then the thumb lifts and it flies back into its ship | Lift as it points at its own ship | 2.4 |
| 3. Colours | Three colours in the sky: the pink missile is caught and goes back to the pink ship | Send it to the ship of its colour | 4.2 |
| 4. The double | Two missiles caught in one well, one lift, both ships go down | Fling two home for a double | 4.7 |
| 5. The mistake | On purpose, the well opens right on a missile and bursts, and the next takes a second to come | On top of a missile, it blows up | 2.5 |

**How it is recorded:** `scripts/staged-demos/games/sender.ts` lets the game's own planner win the round (`scripts/sender-oracle.ts`) and makes its holds with the thumb; stages 1, 2 and 5 are fresh rounds. A run that leaves the plan stops with a message: record it again.

## 3. Rules page lines

None.
