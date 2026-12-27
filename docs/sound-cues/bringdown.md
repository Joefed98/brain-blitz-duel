# Sound cues: Bring It Down (Strategy, Dec 2026)

Bring It Down's cues (src/lib/fx/gameSounds.ts `bringdownSounds`, an observer of the sim's pops; nothing here writes to the sim). Every
file is a library stand-in from another game until Bring It Down has its own; each slot is its own manifest entry, so a recording
drops in by changing that entry's url alone. `bringdown.signature`, `bringdown.finish`, `bringdown.finish.win`, `bringdown.finish.loss` and
`bringdown.box` are silent until recorded.

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `bringdown.charge` | Bring It Down | A charge planted (a library stand-in until its own recording) | `bastion.cannon.mp3` (0.6) | 1–8 | 800 ms |
| `bringdown.topple` | Bring It Down | A rocking tower swiped over (a library stand-in until its own recording) | `bastion.debris.mp3` (0.5) | 20–54 | 588 ms |
| `bringdown.far` | Bring It Down | A tower swiped with its lean (a library stand-in until its own recording) | `storm.rise.mp3` (0.6) | 0–20 | 662 ms |
| `bringdown.hit` | Bring It Down | A falling tower strikes one that stands (a library stand-in until its own recording) | `arc_crash.mp3` (0.45) | 20–54 | 200 ms |
| `bringdown.land` | Bring It Down | A tower lands (a library stand-in until its own recording) | `arc_big_explode.mp3` (0.5) | 25–54 | 810 ms |
| `bringdown.settle` | Bring It Down | A rocking tower settles (a library stand-in until its own recording) | `arc_lose_life.mp3` (0.5) | 0–8 | 220 ms |
| `bringdown.home` | Bring It Down | A home is hit (a library stand-in until its own recording) | `arc_retro_explode.mp3` | 0–8 | 260 ms |
| `bringdown.clang` | Bring It Down | A charge tried on a steel tower (a library stand-in until its own recording) | `arc_clank.mp3` | 0–5 | 150 ms |
| `bringdown.clear` | Bring It Down | A block is down (a library stand-in until its own recording) | `alleyroll.goldCup.mp3` (0.8) | 0–5 | 1200 ms |
| `bringdown.no` | Bring It Down | A swipe with no charge left (a library stand-in until its own recording) | `arc_hover_tap.mp3` (0.5) | 0–5 | 110 ms |
