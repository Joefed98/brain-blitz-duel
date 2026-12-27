# Sound cues: Touchdown (Retro, Dec 2026)

Touchdown's cues (src/lib/fx/gameSounds.ts `touchdownSounds`, an observer of the sim's pops and end; nothing here writes
to the sim). Every file is a library stand-in from another game until Joe records Touchdown's own; each slot is its own
manifest entry, so a recording drops in by changing that entry's url alone. `touchdown.signature` and
`touchdown.finish` are silent until recorded; the music is `music_touchdown` ([music.md](music.md)).

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `touchdown.burn` | Touchdown | THRUST held with fuel in the tank (loop) (a library stand-in until Joe's recording) | `orbit.thrust.mp3` (0.6) | loop | 1332 ms |
| `touchdown.land` | Touchdown | A pad landed, not both soft and in the gold band (a library stand-in until Joe's recording) | `flip.land.mp3` | 0–6 | 168 ms |
| `touchdown.clean` | Touchdown | A pad landed soft and in the gold band (a library stand-in until Joe's recording) | `flip.sweetLanding.mp3` | 0–6 | 388 ms |
| `touchdown.crash` | Touchdown | The loss finish: a crash (a library stand-in until Joe's recording) | `arc_retro_explode.mp3` | 0–1 | 260 ms |
| `touchdown.dry` | Touchdown | The tank runs dry: TANK DRY (a library stand-in until Joe's recording) | `arc_lose_life.mp3` (0.8) | 0–1 | 220 ms |
| `touchdown.gust` | Touchdown | A gust's front reaches the craft (a library stand-in until Joe's recording) | `bintoss.wind.mp3` (0.7) | 0–12 | 800 ms |
| `touchdown.nextPad` | Touchdown | The next pad's craft drops in (a library stand-in until Joe's recording) | `cross.land.mp3` | 0–5 | 38 ms |
| `touchdown.win` | Touchdown | The win finish: every pad landed (a library stand-in until Joe's recording) | `podium_fanfare.mp3` | 0–1 | 1368 ms |
