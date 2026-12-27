# Sound cues: Slipstream (Sports, Dec 2026)

Slipstream's cues (src/lib/fx/gameSounds.ts `slipstreamSounds`, an observer of the sim's pops and end; nothing here
writes to the sim). Every file is a library stand-in from another game until Joe records Slipstream's own; each slot is
its own manifest entry, so a recording drops in by changing that entry's url alone. `slipstream.signature` is
silent until recorded; the music is `music_slipstream` ([music.md](music.md)).

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `slipstream.draftIn` | Slipstream | Into a rival's slipstream (a library stand-in until Joe's recording) | `bintoss.wind.mp3` (0.5) | 0–30 | 836 ms |
| `slipstream.pass` | Slipstream | Past a rival (a library stand-in until Joe's recording) | `arrow.whoosh.mp3` (0.7) | 0–15 | 528 ms |
| `slipstream.slingshot` | Slipstream | A slingshot pass, straight out of a slipstream or a swoop (a library stand-in until Joe's recording) | `clayshoot.goldChime.mp3` | 0–5 | 474 ms |
| `slipstream.passedBy` | Slipstream | A rival goes past you (a library stand-in until Joe's recording) | `signals.whoosh.mp3` (0.5) | 0–15 | 528 ms |
| `slipstream.empty` | Slipstream | Out of energy (a library stand-in until Joe's recording) | `beat.missThud.mp3` (0.8) | 0–5 | 300 ms |
| `slipstream.climb` | Slipstream | A swipe up climbs the banking (a library stand-in until Joe's recording) | `signals.whoosh.mp3` (0.4) | 0–6 | 528 ms |
| `slipstream.swoop` | Slipstream | A good swoop off the banking (a library stand-in until Joe's recording) | `balltrack.booster.mp3` (0.7) | 0–6 | 235 ms |
| `slipstream.perfectSwoop` | Slipstream | A perfect swoop, on the gold chevrons (a library stand-in until Joe's recording) | `sfx_spark_chime.mp3` | 0–6 | 627 ms |
| `slipstream.missDive` | Slipstream | A dive too early or late for a burst (a library stand-in until Joe's recording) | `pairmatch.miss.mp3` (0.7) | 0–6 | 183 ms |
| `slipstream.cover` | Slipstream | An attack covered: onto his wheel (a library stand-in until Joe's recording) | `hover.gate.mp3` (0.7) | 0–10 | 476 ms |
| `slipstream.bell` | Slipstream | The bell: the leader starts the last lap (a library stand-in until Joe's recording) | `arc_fair_bell.mp3` | 0–1 | 1045 ms |
| `slipstream.wind` | Slipstream | The wind while you sprint (loop) (a library stand-in until Joe's recording) | `racing.speedRush.mp3` | loop | 1411 ms |
| `slipstream.finish` | Slipstream | Across the line (a library stand-in until Joe's recording) | `racing_flag.mp3` | 0–1 | 1357 ms |
| `slipstream.win` | Slipstream | The win finish: first over the line (a library stand-in until Joe's recording) | `curling_applause.mp3` | 0–1 | 1995 ms |
| `slipstream.loss` | Slipstream | The loss finish: not first, or the clock ran out (a library stand-in until Joe's recording) | `sports_crowd_groan.mp3` (0.45) | 0–1 | 1995 ms |
