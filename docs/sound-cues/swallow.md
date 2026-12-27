# Sound cues: Swallow the Sun (Retro, 27 Dec 2026)

Swallow the Sun's cues (src/lib/fx/gameSounds.ts `swallowSounds`, an observer of the sim's events; nothing here writes to the sim). Every
file is a library stand-in from another game until Joe records Swallow the Sun's own; each slot is its own manifest entry, so a
recording drops in by changing that entry's url alone. `swallow.signature`, `swallow.finish`, `swallow.finish.win`, `swallow.finish.loss`,
`swallow.box` and `music_swallow` are silent until recorded.

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `swallow.eat` | Swallow the Sun | A world or a pinch of dust eaten (a library stand-in until Joe's recording) | `arc_pickup.mp3` (0.7) | 0–60 | 100 ms |
| `swallow.peel` | Swallow the Sun | A skim peeling a bigger world (loop while it does, quieter while you hang still) (a library stand-in until Joe's recording) | `bubble.reefRumble.mp3` (0.7) | loop | 588 ms |
| `swallow.skim` | Swallow the Sun | A world peeled down and eaten: a skim counts (a library stand-in until Joe's recording) | `skyline.goldChime.mp3` | 0–11 | 382 ms |
| `swallow.tear` | Swallow the Sun | Torn by a bigger world or a flare (a library stand-in until Joe's recording) | `arc_lose_life.mp3` | 0–8 | 220 ms |
| `swallow.sun` | Swallow the Sun | The sun eaten: the win finish begins (a library stand-in until Joe's recording) | `podium_fanfare.mp3` | 0–1 | 1368 ms |
| `swallow.gone` | Swallow the Sun | Burned, torn away, faded or out of time (a library stand-in until Joe's recording) | `moment.stage.fail.mp3` | 0–1 | 800 ms |
