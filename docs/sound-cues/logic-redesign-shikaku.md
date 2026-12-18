# Logic redesign: Shikaku's new sounds (ElevenLabs)

Shikaku's card table (14 Dec 2026, the Logic redesign). Each new moment has its own slot in
`src/lib/fx/manifest.ts`, playing a library recording as its stand-in until Joe's file arrives; then save it as
`public/sounds/<slot>.mp3` and point the slot's url there. Today's slots (`shikaku.dragStart`, `.snap`, `.place`,
`.invalid`, `.remove`, `.solve`) keep their sounds: laying, refusing and removing a card play them as before.

## Cues

| Cue | Trigger | Visual length |
|---|---|---|
| `shikaku.cardsGold` | The round is won on the board: every card turns gold | ≤1.1 s: the cards lift and turn gold in a ripple from the top-left, sparks from the board's middle |
| `shikaku.gapsShown` | The buzzer with squares still uncovered | 360 ms: each uncovered square outlined in red dashes |
| `shikaku.undoCard` | Undo in the dock (the mockup pass) | 180 ms: the last card laid lifts away, or a card taken off is laid again |
| `shikaku.resetTable` | Reset in the dock | instant: every card taken off the table |

## To record

| # | Slot | Stand-in file | Prompt for ElevenLabs |
|---|---|---|---|
| 1 | `shikaku.cardsGold` | `pairmatch.cardWave.mp3` | A run of playing cards flipped quickly one after another on felt, ending in a soft bright shimmer like a small chime, warm and dry, 1.0 s |
| 2 | `shikaku.gapsShown` | `lightup.dark.mp3` | A low, soft muted thud with a faint falling tone, like a buzzer heard through a wall, gentle and short, 0.4 s |
| 3 | `shikaku.undoCard` | `fences.undo.mp3` | One playing card slid quickly back off felt, a soft dry swish, 0.1 s |
| 4 | `shikaku.resetTable` | `fences.reset.mp3` | A hand sweeping a few playing cards off felt into a pile, soft and dry, 0.4 s |
