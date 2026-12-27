# Sound cues: Gold Rush (Retro, Dec 2026)

Gold Rush's cues (src/lib/fx/gameSounds.ts `goldrushSounds`, an observer of the sim's pops and end; nothing here writes
to the sim). Every file is a library stand-in from another game until Joe records Gold Rush's own; each slot is its own
manifest entry, so a recording drops in by changing that entry's url alone. `goldrush.signature` is
silent until recorded; the music is `music_goldrush` ([music.md](music.md)).

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `goldrush.dig` | Gold Rush | A cell of dirt dug (a library stand-in until Joe's recording) | `maze.step.mp3` (0.6, gap 90 ms) | 0–300 | 38 ms |
| `goldrush.gem` | Gold Rush | A gem into the pack (a library stand-in until Joe's recording) | `skyline.goldChime.mp3` | 0–36 | 382 ms |
| `goldrush.wobble` | Gold Rush | A rock starts to shake loose (a library stand-in until Joe's recording) | `cave.rockCrumble.mp3` (0.7) | 0–90 | 528 ms |
| `goldrush.rumble` | Gold Rush | A rock shaking or falling (loop) (a library stand-in until Joe's recording) | `bubble.reefRumble.mp3` | loop | 588 ms |
| `goldrush.rockLand` | Gold Rush | A falling rock lands (a library stand-in until Joe's recording) | `arc_fair_thud.mp3` | 0–90 | 160 ms |
| `goldrush.prop` | Gold Rush | A prop goes in under a rock (a library stand-in until Joe's recording) | `arc_wood_knock.mp3` | 0–6 | 90 ms |
| `goldrush.tnt` | Gold Rush | The TNT blasts (a library stand-in until Joe's recording) | `arc_retro_explode.mp3` | 0–3 | 260 ms |
| `goldrush.hurt` | Gold Rush | A beetle's touch costs a life (a library stand-in until Joe's recording) | `arc_lose_life.mp3` | 0–3 | 220 ms |
| `goldrush.deeper` | Gold Rush | Down the hatch to the next depth (a library stand-in until Joe's recording) | `flip.land.mp3` | 0–2 | 168 ms |
| `goldrush.escape` | Gold Rush | The win finish: out by the ladder (a library stand-in until Joe's recording) | `podium_fanfare.mp3` | 0–1 | 1368 ms |
| `goldrush.crush` | Gold Rush | The loss finish: crushed by a rock (a library stand-in until Joe's recording) | `cave.rockCrumble.mp3` | 0–1 | 528 ms |
| `goldrush.lampOut` | Gold Rush | The loss finish: the lamp, the lives or the clock run out (a library stand-in until Joe's recording) | `moment.stage.fail.mp3` | 0–1 | 800 ms |
