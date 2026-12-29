# Crowns and Common Ground: sound slots

> Joe's picks of 26 Dec 2026 are in (scripts/sound-wiring-dec27/); a slot in the table with `url: null` in the manifest is still silent.

Crowns (Logic) and Common Ground (Attention) joined the app on 17 Dec 2026. Each moment has its own slot in
`src/lib/fx/manifest.ts` with `url: null`, so it plays nothing until Joe's file arrives; then save it as
`public/sounds/<slot>.mp3`, point the slot's url there and re-run `bun scripts/sound-cue-sheet.ts`.

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `queens.crown` | A crown is placed on a square that breaks no rule | The gold crown drops into the square |
| `queens.cross` | A square is crossed out (a note) | A small ✕ appears |
| `queens.clear` | A square is cleared | The crown or ✕ goes |
| `queens.clash` | A crown is placed where it breaks a rule (touching, or one too many in a line or region) | The crowns that clash ring red |
| `queens.undo` | Undo | The last change goes back |
| `queens.reset` | Reset | The board clears |
| `queens.win` | Every crown placed: the round is won on the board | The rows light in turn, every crown flashes gold, a band of light sweeps across, a gold rim (about 1.2 s on Normal) |
| `queens.loss` | The buzzer with the board unfinished | The crowns that break a rule ring red, touching ones linked in red (0.6 s) |
| `commonground.pair` | The shared picture is tapped: a new pair of cards appears | The new pair replaces the old |
| `commonground.wrong` | A picture that is not on both cards is tapped | A red ring and ✕ on it; the cards dim and lock for 0.8 s |
| `commonground.win` | The level's full count of pairs is reached | The shared picture lights gold on both cards, a gold bolt jumps between them, the cards glow (1.4 s) |
| `commonground.loss` | The buzzer before the full count | The pair on screen is ringed in cyan, the rest of each card fades, a cyan bolt (1.2 s) |

## To record

| # | Slot | Prompt for ElevenLabs |
|---|---|---|
| 1 | `queens.crown` | A small bright metallic clink, a gold coin set down on a wooden board, 0.15 s |
| 2 | `queens.cross` | A soft dry pencil tick on paper, 0.1 s |
| 3 | `queens.clear` | A soft quick wooden lift, a light tap reversed, 0.1 s |
| 4 | `queens.clash` | A low muted double knock with a short buzz, gentle, 0.2 s |
| 5 | `queens.undo` | A short soft reverse whoosh, 0.1 s |
| 6 | `queens.reset` | A light sweep of small pieces sliding off a board, 0.4 s |
| 7 | `queens.win` | A rising run of small chimes, one a row, ending on a bright regal fanfare sparkle, 1.2 s |
| 8 | `queens.loss` | A low soft descending two-note tone, muted, 0.6 s |
| 9 | `commonground.pair` | A crisp light card flick with a bright little ding, 0.2 s |
| 10 | `commonground.wrong` | A soft dull buzz with a short wooden thud, 0.2 s |
| 11 | `commonground.win` | A bright electric zap between two points, then a warm golden shimmer, 1.4 s |
| 12 | `commonground.loss` | A cool soft electric crackle fading out, gentle, 1.2 s |
