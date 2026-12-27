# One Match and Tight Fit: sound slots

One Match (Logic) and Tight Fit (Pattern) are new on 27 Dec 2026. Each moment has its own slot in `src/lib/fx/manifest.ts`
with `url: null`, so until Joe's file arrives it plays the shared sound named below (`playSlotOr`, src/puzzles/onematch.tsx and
tightfit.tsx); then save the file as `public/sounds/<slot>.mp3`, point the slot's url there and re-run
`bun scripts/sound-cue-sheet.ts`.

## Cues

| Cue | Trigger | Plays today | Visual length |
|---|---|---|---|
| `onematch.turn` | The loose bomb turns a quarter turn | `shared.celebrate.countTick` | The turntable and its arms swing round (0.15 s) |
| `onematch.light` | The match lights a bomb | `shared.celebrate.crackle1` | The fuse catches (0.25 s) |
| `onematch.blast` | Bombs go off (each beat of the chain, higher as it grows) | `shared.celebrate.crackle1` | Fire along each arm to the next bomb (0.25 s a beat) |
| `onematch.lot` | The chain took the whole board | `shared.celebrate.chime` | Every scorch glows, the board rests (0.75 s) |
| `onematch.short` | The chain stopped with bombs left | `shared.celebrate.zap` | The bombs left stand in the smoke (0.75 s) |
| `onematch.out` | The match burnt out unused | `shared.celebrate.zap` | The flame dies in a curl of smoke (0.75 s) |
| `tightfit.turn` | The crystal turns or spins a quarter turn | `shared.celebrate.countTick` | The crystal rolls round (0.13 s) |
| `tightfit.charge` | The finger holds and the wall comes faster | `shared.celebrate.countTick` | Speed lines down the cave, until the finger lifts |
| `tightfit.pass` | A wall is fitted | `shared.celebrate.countTick` | Sparks off the hole's edges (0.4 s) |
| `tightfit.neat` | A wall is fitted in its fewest turns | `shared.celebrate.chime` | The same with "Perfect" in gold (0.5 s) |
| `tightfit.crash` | The crystal hits the wall and a shield goes | `shared.celebrate.crackle1` | The crash, red light and "Crash" (0.8 s) |

## To record

| # | Slot | Prompt for ElevenLabs |
|---|---|---|
| 1 | `onematch.turn` | A small oiled brass turntable clicking round one notch, 0.2 s |
| 2 | `onematch.light` | A match touching a fuse: a short dry fizz catching, 0.4 s |
| 3 | `onematch.blast` | One tight, punchy firework thump with a crackling tail, no debris, 0.3 s |
| 4 | `onematch.lot` | A bright brass-and-bell flourish over a last soft boom, 0.9 s |
| 5 | `onematch.short` | A fuse fizzling out on a wooden bench, a small falling tone, 0.6 s |
| 6 | `onematch.out` | A match flame puffing out with a wisp of air, 0.6 s |
| 7 | `onematch.signature` | A match struck and flaring, ending on one warm low note, 0.8 s |
| 8 | `onematch.finish` | Distant fireworks over a warm rising chord, 1.2 s |
| 9 | `tightfit.turn` | A block of crystal turning over in the air: a quick glassy whoosh with a soft click, 0.15 s |
| 10 | `tightfit.charge` | A smooth rush of air building down a cave, 0.5 s |
| 11 | `tightfit.pass` | Crystal sliding through carved stone with a finger's width to spare: a bright scrape and a rush past, 0.4 s |
| 12 | `tightfit.neat` | The same with a clear two-note crystal ring on top, 0.5 s |
| 13 | `tightfit.crash` | A heavy crystal block striking a jade wall, a low boom and a shiver of glass, 0.8 s |
| 14 | `tightfit.signature` | A glass chord opening out as if leaving a cave, 0.8 s |
| 15 | `tightfit.finish` | A wide, bright crystal chord bursting into open air, 1.2 s |
