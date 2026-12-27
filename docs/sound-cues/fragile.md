# Sound cues: Fragile (Speed, Dec 2026)

Fragile's cues (src/lib/fx/gameSounds.ts `fragileSounds`, an observer of the sim's pops; nothing here writes to the sim). Every
file is a library stand-in from another game until Fragile has its own; each slot is its own manifest entry, so a recording
drops in by changing that entry's url alone. `fragile.signature`, `fragile.finish`, `fragile.finish.win`, `fragile.finish.loss` and
`fragile.box` are silent until recorded.

| Cue | Game | Trigger | File | Per round | Length |
|---|---|---|---|---|---|
| `fragile.launch` | Fragile | A globe flicked off the stand (a library stand-in until its own recording) | `arc_hover_tap.mp3` (0.7) | 14–40 | 110 ms |
| `fragile.flick` | Fragile | A globe in the air flicked (a library stand-in until its own recording) | `bubble.thup.mp3` (0.7) | 20–120 | 138 ms |
| `fragile.gold` | Fragile | A globe fills and turns gold (a library stand-in until its own recording) | `gem.glint.mp3` | 0–25 | 300 ms |
| `fragile.bank` | Fragile | A gold globe through the ring (a library stand-in until its own recording) | `flip.sweetGold.mp3` | 0–25 | 405 ms |
| `fragile.rim` | Fragile | A globe strikes the ring’s rim (a library stand-in until its own recording) | `arc_clank.mp3` (0.6) | 0–12 | 150 ms |
| `fragile.clink` | Fragile | Two globes touch (a library stand-in until its own recording) | `arc_marble_clink.mp3` (0.6) | 0–40 | 120 ms |
| `fragile.crack` | Fragile | A globe cracks (a library stand-in until its own recording) | `bastion.panelCrack.mp3` (0.7) | 0–6 | 473 ms |
| `fragile.smash` | Fragile | A globe breaks on the spikes or the second knock (a library stand-in until its own recording) | `gem.shatter.mp3` | 0–4 | 400 ms |
| `fragile.fade` | Fragile | A gold globe fades (Hard and Expert) (a library stand-in until its own recording) | `arc_lose_life.mp3` (0.5) | 0–6 | 220 ms |
