# Sound cues: Polypotions, the Logic redesign (14 Dec 2026)

Polypotions' redesign (Joe's logic gallery: glass flasks on wooden shelves, round 2, signed off as drawn) adds two
moments, the board's own finishes. Each slot plays a library recording as its stand-in until Joe's file arrives; then
its url in `src/lib/fx/manifest.ts` becomes `/sounds/<slot>.mp3`. Keep them short, glassy and quiet. Today's other
Polypotions cues are unchanged ([logic.md](logic.md), [logic-elevenlabs-2.md](logic-elevenlabs-2.md)): a flask lifted
(`tubes.lift`), the pour (`tubes.pour`), a refused pour (`tubes.wrong`), a flask corked (`tubes.cork`, `tubes.combo`
for a second within 4 s), undo (`tubes.undo`), reset (`tubes.reset`), a layer uncovered on Expert (`tubes.uncover`),
out of pours (`tubes.outOfPours`) and the solve (`tubes.solve`, `tubes.glint`).

| Cue | Trigger | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| `tubes.allGlow` | The win on the board: every flask's cork settles and the flask lights in its colour, in turn | `done.glowSweep.mp3` | A row of small glass bottles ringing softly one after another as they light up, a warm rising shimmer, bright and clean, 1 s |
| `tubes.cloudOver` | The loss on the board (the buzzer or out of pours): every mixed flask clouds over and is marked red | `cave.lavaBubble.mp3` | A murky liquid going cloudy in a glass flask, a dull low bubble and a soft muffled glass tap, a little sad, dry, 0.5 s |
