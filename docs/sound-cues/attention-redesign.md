# Sound cues: the Attention redesign (14 Dec 2026)

The new moments of the Attention redesign (Joe's signed-off gallery, draft #719). Each slot is in `src/lib/fx/manifest.ts`
with no file yet (`url: null`): until Joe's recording lands, `attnSound` plays the library sound named in
`ATTENTION_SOUND_FALLBACKS` (`src/components/puzzles/attention/attentionFx.ts`). Presentation only: none of them reads or
changes an answer, a clock or a score.

| Cue | Game | Trigger | Length |
|---|---|---|---|
| `pairmatch.turnOver` | Matchmaker | pairRev 5: the 3 s preview ends and every card turns face down (stand-in: `pairmatch.flip`) | 300 ms |
| `maze.gateShut` | Labyrinth | mazeRev 7: a step into a shut gate is stopped by its grille (stand-in: `maze.bump`) | 150 ms |
| `maze.gatePass` | Labyrinth | mazeRev 7: the trail passes through an open gate; its lanterns flare (stand-in: `tick`) | 200 ms |

## For Joe to record

- `pairmatch.turnOver`: a soft ripple of thin cards turning over on felt, quick, left to right. 0.3 s
- `maze.gateShut`: a small iron grille rattling against stone, short, muted, no ring. 0.15 s
- `maze.gatePass`: a warm low whoosh as a lantern flares, with a faint latch click. 0.2 s
