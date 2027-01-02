# Sound cues: Downhill (Sports, Dec 2026)

Downhill's cues (src/lib/fx/gameSounds.ts `downhillSounds`, an observer of the sim's pops and end; nothing here writes to
the sim). Every file is a library stand-in from another game until Joe records Downhill's own; each slot is its own
manifest entry, so a recording drops in by changing that entry's url alone. `downhill.signature` is
silent until recorded; the music is `music_downhill` ([music.md](music.md)).

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `downhill.gate` | Downhill | A gate passed clean (a library stand-in until Joe's recording) | `hover.gate.mp3` (0.7) | 0–24 | 476 ms |
| `downhill.miss` | Downhill | A gate missed (a library stand-in until Joe's recording) | `beat.missThud.mp3` (0.8) | 0–24 | 300 ms |
| `downhill.pole` | Downhill | A pole or its panel clipped (a library stand-in until Joe's recording) | `arc_wood_knock.mp3` | 0–24 | 90 ms |
| `downhill.gold` | Downhill | A gold flag taken (a library stand-in until Joe's recording) | `clayshoot.goldChime.mp3` | 0–10 | 474 ms |
| `downhill.fence` | Downhill | The skier runs into a fence (a library stand-in until Joe's recording) | `racing.scrape.mp3` (gap 400 ms) | 0–20 | 788 ms |
| `downhill.push` | Downhill | A full pole push on the beat (a library stand-in until Joe's recording) | `arrow.whoosh.mp3` (0.8) | 0–30 | 528 ms |
| `downhill.halfPush` | Downhill | A half push, early or late (a library stand-in until Joe's recording) | `arrow.whoosh.mp3` (0.45) | 0–30 | 528 ms |
| `downhill.tuck` | Downhill | The skier drops into a tuck (a library stand-in until Joe's recording) | `signals.whoosh.mp3` (0.5) | 0–10 | 528 ms |
| `downhill.carve` | Downhill | Skis on edge in a hard carve (loop) (a library stand-in until Joe's recording) | `curling_slide_loop.mp3` | loop | 2177 ms |
| `downhill.skid` | Downhill | The race: the skis are thrown and scrape (a library stand-in until Joe's recording) | `racing.scrape.mp3` (0.45, gap 250 ms) | 0–20 | 788 ms |
| `downhill.land` | Downhill | The race: a heavy landing off a roll (a library stand-in until Joe's recording) | `beat.missThud.mp3` (0.5) | 0–10 | 300 ms |
| `downhill.fall` | Downhill | The race: a fall (a library stand-in until Joe's recording) | `beat.missThud.mp3` | 0–10 | 300 ms |
| `downhill.finish` | Downhill | Across the finish line (a library stand-in until Joe's recording) | `racing_flag.mp3` | 0–1 | 1357 ms |
| `downhill.underPar` | Downhill | The win finish: down under par (a library stand-in until Joe's recording) | `curling_applause.mp3` | 0–1 | 1995 ms |
| `downhill.lightsOut` | Downhill | The loss finish: the clock runs out on the hill (a library stand-in until Joe's recording) | `sports_crowd_groan.mp3` (0.45) | 0–1 | 1995 ms |
