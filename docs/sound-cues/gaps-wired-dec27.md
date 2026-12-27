# Joe's six sound waves, wired

27 December 2026. Joe picked every sound on the review page of 25 and 26 December (draft PR #957, whose branch keeps all the
takes, prompts and notes; it is never merged). `scripts/sound-wiring-dec27/picks.json` lists each slot with the take or the
existing file it plays; `wire.ts` writes the manifest from it.

**Checked against the batch's new rules (PRs #989 to #992):**

| Game | New rules | Sounds |
|---|---|---|
| The Storm | Three storms, everyone returns together | All fit. `storm.rise` now marks the next storm |
| The Reactor | Too much power cuts the output | `reactor.trip`, a generator cutting out, fits as it is |
| Swerve | The gun never stops | Changed: `swerve.fire` turned down to the old shot's loudness (`volume: 0.55`), so four a second stay under the Lance |
| Three Cups | Two pairs swap at once | Fits: one swish a move, so a double or a fake sounds the same |
| Codebreaker | Two free rows, fewer tries | Fits |
| Blueprint | A match is kept as it is made; Check is Done | Changed: Done clicks (`blueprint.check`) after a kept match, not the match chime again |
| Pipeline | The valve opens by itself | Changed: the valve's own water sound leaves out the first pipe's flow |
| Roofbound | A gold landing turns the next gate | Fits |

**Still silent or on a shared sound:** the December games' win and loss sounds and the rare finishes (the `NEW_PUZZLE_CUES`
list in `scripts/sound-review-fixes-check.ts`). The music is below.

## Music (Joe's picks, 27 December 2026)

Takes and prompts are on the same branch as the sounds, in `docs/sound-cues/review-gaps/music/`.

| Track | Games | File |
|---|---|---|
| Joulz, take 2 (the tenser one) | The Storm, The Reactor | `music_storm.mp3` |
| Joulz, take 1 | Charge & Bank, Circuit Duel, The Divide | `music_chargebank.mp3` |
| Flight, take 1 | Touchdown | `music_touchdown.mp3` |
| Flight, take 2 | Outpost (Joe: it fits a strategy game) | `music_outpost.mp3` |
| Speed race, take 1 | Downhill | `music_downhill.mp3` |
| Speed race, take 2 | Slipstream | `music_slipstream.mp3` |
| Swerve, take 1 | Swerve | `music_swerve.mp3` |
| Swerve, take 2 | Puck Rush | `music_puckrush.mp3` |
| Vertigo, take 2 | Vertigo | `music_vertigo.mp3` |
| Vertigo, take 1 | Gold Rush | `music_goldrush.mp3` |

Joe asked for both Joulz takes to be used; which game gets which is Claude's split, and so are Outpost as the
strategy game and Puck Rush and Gold Rush for the takes of Swerve and Vertigo he wanted used in another game.
