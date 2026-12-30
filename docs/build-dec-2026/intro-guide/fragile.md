# Fragile (`fragile`)

Speed · 60 s clock · Easy, Normal, Hard, Expert · written for `fragileRev` 2 (30 Dec 2026)

## 1. How to play

**Goal:** Fill every globe, then send it through the ring.

**Intro line:** Flick globes up. Send the gold ones through the ring.

The rules lines are the game's own in `src/lib/duel/instructions.ts`; none changes here.

## 2. Intro demo

Normal, the intro's own round, 15.6 s, then loops. The thumb comes in under the glass, waits, and goes up through it, so the globe is never hidden.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. The stand | A thumb flicks the first globe up off the stand | Flick a globe up off the stand | 2.4 |
| 2. Keep it up | It comes down, the floor marks where, and the thumb sends it up again | Flick it again before it lands | 2.3 |
| 3. Three up | A second and a third go up, all three fill and the first turns gold | More in the air fill faster | 4.8 |
| 4. The ring | One gold globe comes down and is flicked up through the moving ring | Flick gold ones through the ring | 3.4 |
| 5. The spikes | On purpose, one is left to fall: it breaks and a shield goes | Let one fall and it breaks | 2.8 |

**How it is recorded:** `scripts/staged-demos/games/fragile.ts` plans each flick through the game's own sim from where the globes really are. A run that cracks or drops a globe before stage 5 stops with a message: record it again.

## 3. Rules page lines

None.
