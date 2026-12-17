# Sound cues: Colour Flood, the Logic redesign (14 Dec 2026)

Colour Flood's redesign (Joe's logic gallery: liquid paint on the 10-wide boards, round 2, signed off as drawn) adds four
moments. Each slot plays a library recording as its stand-in until Joe's file arrives; then its url in
`src/lib/fx/manifest.ts` becomes `/sounds/<slot>.mp3`. Keep them wet and glossy, paint rather than water. Today's other
Colour Flood cues are unchanged ([logic.md](logic.md)): a pour (`flood.spread`, lower for a bigger gulp), a big pour of 20+
squares (`flood.combo`), the counter reaching par (`flood.nearPar`), the last move used (`flood.outOfMoves`), the drop
you're on tapped (`flood.reject`) and the flood (`flood.solve`).

| Cue | Trigger | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| `flood.potPress` | A paint drop pressed (a counted move), just before the pour | `bubble.thup.mp3` | A soft wet tap on a glossy paint pot's lid, a small thick drop of paint, very short and quiet, 0.12 s |
| `flood.wastedMove` | A move that joins nothing (the pool changes colour but takes no square): the tray shakes | `beat.missThud.mp3` | A dull, flat little splat of paint landing on itself, muted and a touch disappointed, 0.15 s |
| `flood.pourWave` | The win on the board: the last colour pours across the board in a wave and a sheen sweeps it, "Flooded" | `done.glowSweep.mp3` | A rich wave of thick glossy paint rolling across a board in one long pour, ending in a bright wet shimmer, 1.2 s |
| `flood.paintDrain` | The loss on the board: the dry pools drain, go matte and crack, ringed red, "Paint ran dry" | `cave.lavaBubble.mp3` | Thick paint draining away with a slow glug, then a dry papery crackle as it cracks, low and soft, 0.6 s |
