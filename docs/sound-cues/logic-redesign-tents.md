# Sound cues: Tents and Trees, the Logic redesign (14 Dec 2026)

Tents and Trees' redesign (Joe's logic gallery: the campsite, round 2, signed off in round 3) adds one moment. Its slot
plays a library recording as its stand-in until Joe's file arrives; then its url in `src/lib/fx/manifest.ts` becomes
`/sounds/<slot>.mp3`. Keep it short, dry and quiet. Today's other Tents cues are in [logic.md](logic.md) and
[logic-elevenlabs-2.md](logic-elevenlabs-2.md) and are unchanged: a tent pitched (`tents.pitch`), grass marked
(`tents.grass`), either cleared (`tents.clear`), a signpost met (`tents.signMet`), a tent touching a tent
(`tents.touch`), a tent with no tree (`tents.lonely`) and the solve, whose lanterns now light at dusk (`tents.solve`).

| Cue | Trigger | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| `tents.campLost` | The buzzer with the camp unfinished: wrong tents ringed red, the missing ones outlined | `tents.lonely.mp3` | A canvas tent flap dropping slack and a soft low wooden knock, a little sad, dry, 0.4 s |
