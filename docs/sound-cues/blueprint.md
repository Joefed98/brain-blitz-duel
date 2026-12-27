# Blueprint sound cues (Dec 2026)

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Blueprint's own cues (`src/lib/fx/manifest.ts`). Each is silent (`url: null`) until Joe records it; the game plays
nothing for a silent cue. The two identity slots (`blueprint.signature`, `blueprint.finish`) are on the stage 12
table (`stage12-elevenlabs.md`). Its music slot (`music_pattern_blueprint`) is in the manifest beside the other
Pattern games' and is listed on the cue sheet with them.

| Cue | When it plays | Feel | Length |
|---|---|---|---|
| `blueprint.drop` | A cube drops onto the picked column | a ceramic cube set down on lacquer | 140 ms |
| `blueprint.lift` | Remove or Undo takes a cube off | the same, lifted and softer | 120 ms |
| `blueprint.check` | Check on Easy (the shadows are live already); blueprintRev 3: Done, with a match kept | a drafting pen's click | 160 ms |
| `blueprint.miss` | A Check from Normal up that does not match (it costs 5) | a dull paper flick | 400 ms |
| `blueprint.lamp` | The lamp lights a shadow card | a desk lamp's switch and a warm hum | 500 ms |
| `blueprint.match` | Every shadow matches (blueprintRev 3: each match as it is kept, in place of that cube's own sound) | a bright chime over the stack | 1400 ms |
