# Blueprint sound cues (Dec 2026)

Blueprint's own cues (`src/lib/fx/manifest.ts`). Each is silent (`url: null`) until Joe records it; the game plays
nothing for a silent cue. The two identity slots (`blueprint.signature`, `blueprint.finish`) are on the stage 12
table (`stage12-elevenlabs.md`). Its music slot (`music_pattern_blueprint`) is in the manifest beside the other
Pattern games' and is listed on the cue sheet with them.

| Cue | When it plays | Feel | Length |
|---|---|---|---|
| `blueprint.drop` | A cube drops onto the picked column | a ceramic cube set down on lacquer | 140 ms |
| `blueprint.lift` | Remove or Undo takes a cube off | the same, lifted and softer | 120 ms |
| `blueprint.check` | Check on Easy (the shadows are live already) | a drafting pen's click | 160 ms |
| `blueprint.miss` | A Check from Normal up that does not match (it costs 5) | a dull paper flick | 400 ms |
| `blueprint.lamp` | The lamp lights a shadow card | a desk lamp's switch and a warm hum | 500 ms |
| `blueprint.match` | Every shadow matches: the cubes turn to gold | a bright chime over the stack | 1400 ms |
