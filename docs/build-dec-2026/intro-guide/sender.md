# Return to Sender (`sender`)

Action · 75 s clock · Easy, Normal, Hard, Expert · written for `senderRev` 3 (1 Jan 2027)

## 1. How to play

**Goal:** Send the ships' own missiles back to them and save the city.

**Intro line:** Hold to catch, lift to let go.

The rules lines are the game's own in `src/lib/duel/instructions.ts`; none changes here.

## 2. Intro demo

Normal, the intro's own round, 17.8 s, then loops. The well opens above the thumb, so the thumb never covers it. The game's own hints are off in it.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Catch | The thumb holds under two falling missiles and both are caught and swing round | Hold, and the swing catches them | 1.7 |
| 2. Blink | The thumb blinks as the line points at its ship: one goes home, then the other | Blink: the front one goes back | 3.2 |
| 3. Lift | One is blinked home, then the thumb lifts and the two left fly home together | Lift, and the rest go at once | 3.3 |
| 4. The full house | A volley of three caught in one hold and sent home one at a time | All of one volley: a full house | 6.7 |
| 5. The mistake | On purpose, the hold runs out: the well snaps and both come down on the city | Hold too long and they all fall | 2.9 |

**How it is recorded:** `scripts/staged-demos/games/sender.ts` lets a steady computer hand plan the round (`scripts/sender-volley-bots.ts`) and makes its touches with the thumb; stages 3 and 5 are fresh rounds. A run that leaves the plan stops with a message: record it again.

## 3. Rules page lines

None.
