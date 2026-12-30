# Past Lives (`pastlives`)

Action · 75 s clock · Easy, Normal, Hard, Expert · written for `pastRev` 2 (30 Dec 2026)

## 1. How to play

**Goal:** Pick up every power cell of every life without running into your own past.

**Intro line:** Drag to run. Don't touch a ghost.

The rules lines are the game's own in `src/lib/duel/instructions.ts`; none changes here.

## 2. Intro demo

Normal, the intro's own round, 18.3 s, then loops. The thumb goes down well clear of him, one drag to a cell.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Run | A drag well below him sends him to a cell, a second to the next | Drag anywhere to run to a cell | 3.1 |
| 2. The last cell | He takes the third: the life ends, a ghost starts from the middle and new cells light up | Take the last one to end this life | 1.8 |
| 3. The ghost | The next life, run round the first one with its dotted trail showing where it goes | Now dodge the life you just lived | 6.3 |
| 4. The ring | A later life, two cells left: he takes the far one first and ends on the one beside the hollow ring | End each life by the hollow ring | 4.3 |
| 5. The mistake | On purpose, he is sent at a ghost: the red ring, the hit, its path lit, a shield gone | Touch one and it costs a shield | 2.8 |

**How it is recorded:** `scripts/staged-demos/games/pastlives.ts` works out each drag through the game's own sim from where he and the ghosts really are. A run where a ghost touches him before stage 5 stops with a message: record it again.

## 3. Rules page lines

None.
