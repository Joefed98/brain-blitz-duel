# True Colours: sound slots

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

True Colours (Speed) joined the app on 18 Dec 2026. Each moment has its own slot in `src/lib/fx/manifest.ts` with
`url: null`, so it plays nothing until Joe's file arrives; then save it as `public/sounds/<slot>.mp3`, point the slot's
url there and re-run `bun scripts/sound-cue-sheet.ts`.

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `truecolours.right` | A right grab at ×1 | The token glows green, the float "+5 ×1 · 0.62 s" rises |
| `truecolours.streak` | A right grab at ×2 or ×3 | The same glow; the float pays double or triple |
| `truecolours.wrong` | A wrong grab | The token shakes red, the card's rim turns red, "Locked 0.6 s" |
| `truecolours.timeout` | A card runs out | "Too slow: −5" under the card; the next card flips |
| `truecolours.win` | The twentieth card grabbed with fewer than three wrong | The card turns to gold foil, sparkles, every object lights in its true colour (1.4 s) |
| `truecolours.loss` | The third wrong grab or lost card | The grabbed token cracks red, the rest dim, the inlay turns red (0.8 s) |

## To record

| # | Slot | Prompt for ElevenLabs |
|---|---|---|
| 1 | `truecolours.right` | A crisp short card-table tap with a bright little click, 0.14 s |
| 2 | `truecolours.streak` | The same tap with a rising sparkle on top, 0.22 s |
| 3 | `truecolours.wrong` | A dull wooden thunk with a short low buzz, 0.26 s |
| 4 | `truecolours.timeout` | A soft card flick and a muted low tone, 0.26 s |
| 5 | `truecolours.win` | A card flipping to foil with a warm shimmering chime run, 1.4 s |
| 6 | `truecolours.loss` | A small porcelain crack and a low soft falling tone, 0.8 s |
| 7 | `truecolours.signature` | A quick card riffle ending on a bright single chime, 0.8 s |
| 8 | `truecolours.finish` | A warm settled chord with a soft felt thump, 1.2 s |
