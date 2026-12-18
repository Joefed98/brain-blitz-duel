# Minefield, the Logic redesign's sounds (14 Dec 2026)

Minefield's finish now plays on the board (Joe's round 3): on the win every mine's flag turns gold, out from the last
square dug; at the buzzer every mine is shown and the flags are judged (ringed gold on a mine, struck through on a safe
square). The stage plays these cues in step with the renderer's plan (`minesFinishPlan`, `src/lib/arcade/minesweeperView.ts`)
through `minesFinishCue` in `src/lib/fx/gameSounds.ts`. Each slot plays a library recording as its stand-in until Joe's
file arrives; then its url in `src/lib/fx/manifest.ts` becomes `/sounds/<slot>.mp3`.

Every other Minefield moment keeps its slot ([minefield.md](minefield.md), [arcade.md](arcade.md)): a square dug
(`minesweeper.reveal`), an area opening up (`minesweeper.cascade`, `minesweeper.cascadeTick`), a flag placed and lifted
(`minesweeper.flag`, `minesweeper.unflag`), a mine hit (`minesweeper.hit`), the clear (`minesweeper.clear`). The Reveal /
Flag switch plays the effects kit's `tap`.

| Cue | Trigger | Stand-in | Prompt for ElevenLabs |
|---|---|---|---|
| `minesweeper.flagGold` | Minefield: on the win, each mine's flag turning gold, one after another (the rate rising a little each) | `sfx_spark_chime.mp3` at 0.45 | A tiny bright metallic ting, like a small brass bell tapped once with a fingernail, clean, no tail, 0.2 s |
| `minesweeper.minesShown` | Minefield: at the buzzer, the moment every mine starts to appear | `checkout.thud.mp3` at 0.6 | A soft low muffled thump in earth, like a sandbag set down on soil, dull, no ring, 0.4 s |
| `minesweeper.flagsJudged` | Minefield: at the buzzer, the flags judged (gold rings on mines, strikes on safe squares) | `sfx_spark_chime.mp3` at 0.35, rate 0.8 | Two quiet notes on a wooden marimba, the second lower, a gentle verdict, dry, 0.4 s |
