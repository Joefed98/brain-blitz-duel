# Sound cues: Hanoi, the Logic redesign (14 Dec 2026)

Hanoi's redesign (Joe's logic gallery: option A, a scattered start on four posts with a gold target post, round 2,
signed off as round 1 drew it) adds two moments, the board's own finishes. Each slot plays a library recording as its
stand-in until Joe's file arrives; then its url in `src/lib/fx/manifest.ts` becomes `/sounds/<slot>.mp3`. Keep them
short, warm and wooden. Today's other Hanoi cues are unchanged ([logic.md](logic.md),
[logic-elevenlabs.md](logic-elevenlabs.md)): a ring lifted (`tower.lift`), lowered back (`tower.lower`), dropped on a
post (`tower.drop`, pitched by the ring's size), a refused move (`tower.illegal`), a ring home on gold in order
(`tower.glint`), undo (`tower.undo`), reset (`tower.reset`), the solve (`tower.solve`) and the reveal's near miss
(`tower.near`).

| Cue | Trigger | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| `tower.goldRipple` | The win on the board: the tower on the gold post turns gold ring by ring from the bottom up, each settling, with sparks | `done.goldPulse.mp3` | A quick rising run of small warm wood-block taps turning into a soft gold shimmer, like a stack of rings lighting up one after another, bright and clean, 1 s |
| `tower.ringsDim` | The loss on the board (the buzzer): every ring off the gold post dims and the gold post shows how many are missing | `checkout.thud.mp3` | A soft low wooden knock with a short falling hum, like rings settling back on a table, a little sad, dry, 0.5 s |
