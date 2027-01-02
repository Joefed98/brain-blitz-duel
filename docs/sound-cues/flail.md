# Sound cues: Flail (Retro, 27 Dec 2026)

Flail's cues (src/lib/fx/gameSounds.ts `flailSounds`, an observer of the sim's events; nothing here writes to the sim). Every
file is a library stand-in from another game until Joe records Flail's own; each slot is its own manifest entry, so a
recording drops in by changing that entry's url alone. `flail.signature`, `flail.finish`, `flail.finish.win`, `flail.finish.loss`,
`flail.box` and `music_flail` are silent until recorded.

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `flail.burn` | Flail | The ball is burning (loop while it is) (a library stand-in until Joe's recording) | `orbit.thrust.mp3` (0.45) | loop | 1332 ms |
| `flail.whirr` | Flail | The swing, from a throw's least speed up: its pitch rises with the ball (flailRev 3) (a library stand-in until Joe's recording) | `orbit.thrust.mp3` (0.45) | loop | 1332 ms |
| `flail.throw` | Flail | Let go: lower for a lazy throw, higher at full speed (flailRev 3) (a library stand-in until Joe's recording) | `arrow.whoosh.mp3` (0.8) | 0–40 | 528 ms |
| `flail.call` | Flail | Touched: the ball starts home (flailRev 3) (a library stand-in until Joe's recording) | `arc_retro_pickup.mp3` (0.5) | 0–40 | 100 ms |
| `flail.catch` | Flail | The chain takes it again (flailRev 3) (a library stand-in until Joe's recording) | `arc_latch.mp3` (0.8) | 0–40 | 100 ms |
| `flail.kill` | Flail | A ship wrecked (a library stand-in until Joe's recording) | `arc_retro_hit.mp3` (0.8) | 0–45 | 120 ms |
| `flail.clang` | Flail | Armour or a plate turns the ball (a library stand-in until Joe's recording) | `arc_clank.mp3` (0.7) | 0–20 | 150 ms |
| `flail.down` | Flail | One of a pair of twins knocked down (a library stand-in until Joe's recording) | `arc_shape_pop.mp3` (0.7) | 0–8 | 150 ms |
| `flail.up` | Flail | A twin gets up again (a library stand-in until Joe's recording) | `arc_retro_blip.mp3` (0.7) | 0–8 | 50 ms |
| `flail.hurt` | Flail | A shield lost (a library stand-in until Joe's recording) | `arc_lose_life.mp3` | 0–5 | 220 ms |
| `flail.blast` | Flail | A mine goes off (a library stand-in until Joe's recording) | `arc_retro_explode.mp3` | 0–4 | 260 ms |
| `flail.bossHit` | Flail | The boss takes a hit (a library stand-in until Joe's recording) | `arc_crash.mp3` (0.8) | 0–6 | 200 ms |
| `flail.big` | Flail | Four wrecked in one swing; from flailRev 3 the ball back from a throw that wrecked five or more (a library stand-in until Joe's recording) | `skyline.goldChime.mp3` | 0–9 | 382 ms |
| `flail.wave` | Flail | A new wave comes in, or a cold ball is lit again (a library stand-in until Joe's recording) | `arc_retro_note.mp3` (0.7) | 0–6 | 90 ms |
| `flail.win` | Flail | The last wave cleared: the win finish begins (a library stand-in until Joe's recording) | `podium_fanfare.mp3` | 0–1 | 1368 ms |
| `flail.lost` | Flail | The last shield gone, or out of time (a library stand-in until Joe's recording) | `moment.stage.fail.mp3` | 0–1 | 800 ms |
