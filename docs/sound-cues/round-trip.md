# Round Trip: sound slots

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Round Trip (Logic) joined the app on 18 Dec 2026. Each moment has its own slot in `src/lib/fx/manifest.ts` with
`url: null`, so it plays nothing until Joe's file arrives; then save it as `public/sounds/<slot>.mp3`, point the slot's
url there and re-run `bun scripts/sound-cue-sheet.ts`.

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `roundtrip.join` | The pen enters a town and the leg snaps to it | The town's medallion fills with cyan enamel |
| `roundtrip.close` | Every town joined, the pen goes back into Start | The last leg home draws in |
| `roundtrip.undo` | Undo leg (button, Z or Backspace) | The last leg goes |
| `roundtrip.clear` | Clear (button or R) | Every leg goes; back to Start |
| `roundtrip.win` | The loop closes: the round is won on the board | The light runs round the loop, the towns light in order, the rim lights teal (1.3 s) |
| `roundtrip.loss` | The buzzer with the loop open | The open end and the unjoined towns ring red, the way home dashed (0.7 s) |

## To record

| # | Slot | Prompt for ElevenLabs |
|---|---|---|
| 1 | `roundtrip.join` | A small clean glassy tick, a bead snapping onto a wire, 0.12 s |
| 2 | `roundtrip.close` | A soft rising two-note glass chime, a circle completing, 0.4 s |
| 3 | `roundtrip.undo` | A short soft reverse whoosh, 0.1 s |
| 4 | `roundtrip.clear` | A light paper slide wiping a map clean, 0.3 s |
| 5 | `roundtrip.win` | A bright shimmering run of light chimes travelling round, ending warm, 1.3 s |
| 6 | `roundtrip.loss` | A low soft descending two-note tone, muted, 0.7 s |
| 7 | `roundtrip.signature` | A calm compass-like glassy ping with a short sparkle, 0.8 s |
| 8 | `roundtrip.finish` | A warm settled chord with a soft map-paper rustle, 1.2 s |
