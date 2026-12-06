# Sound cues: Lane D moments, group 4 (game finishes and shared in-game moments)

5 Dec 2026. Joe's picks for the `N136`–`N185` rows of the whole-app sound audit (ElevenLabs takes, trimmed and levelled by
`scripts/sound-nov-2026/process.py`). The five new slots are in
`src/lib/fx/moments/group4.ts`, the 61 existing ones on their own lines in `src/lib/fx/manifest.ts` (and `newGameSounds.data.ts` for the seven it sets); the call-site helpers are `src/lib/fx/moments/group4Play.ts`. Presentation only: no
gameplay, scoring, grading or timing changed, and a slot whose file has not decoded plays exactly what the moment played
before (never silence, never both). The table of every N, held ones included, is in
[../sound-picks-dec-2026/moments.md](../sound-picks-dec-2026/moments.md).

## New slots

| Cue | Trigger | Length |
|---|---|---|
| `moment.go.strike` | GO: the 3-2-1 ends and the round starts (`goStrike`, the room's and a rated match's intro). Plays alone in place of `shared.celebrate.zap` and `shared.celebrate.thunder` once its file has decoded; they play as before until then. N137. | 1.2 s **Lane D stack note (6 Dec 2026): not wired in the stack: group 2's N061 `go` plays at GO until Joe decides.** |
| `moment.menu.slider` | The Sound effects or Music slider moves a step (`VolumeSliders`, the game menu and Settings); a play cap of 70 ms keeps a drag to a ticking. N142. | 0.48 s |
| `moment.word.valid` | A Word game's word check answers yes (`FeedbackStage`; games whose checks are silent, such as Lookout and Roundabout, stay so): the pick plays and the burst shows, in place of the generic `correct`. N144. | 0.6 s |
| `moment.reveal.solved` | The answer reveal opens on a solved round (`AnswerReveal`, once a round): in place of the generic `correct`; a zero keeps `wrong` and a partial credit stays silent. N168. | 0.8 s |

## Slots that now play a pick (existing slots, repointed or overwritten)

One file serves the moment's slots where more than one game plays it; each slot keeps its own volume and play caps.

| N | Moment | Slots | File |
|---|---|---|---|
| N146 | Undo / reset that borrowed a shared sound | `checkout.undo`, `target.undo`, `target.reset`, `fillomino.undo`, `blockparty.reset` | `moment.undo.swipe.mp3` |
| N147 | Undo / reset that was a synthesised placeholder | `tubes.undo`, `tubes.uncover`, `measure.reset`, `wordslide.resetArm` | each slot's own file (`public/sounds/<slot>.mp3`), the pick written over it |
| N148 | Cards & Board hint used or offered | `cards.hint`, `cards.hintIdle` (the idle glow, at half volume) | `cards.hint.mp3` |
| N151 | Number stage skipped | `balance.skip`, `equation.skip`, `numpyramid.skip`, `measure.skip`, `checkout.skip`, `numline.skip` | `moment.stage.skip.mp3` |
| N152 | Number stage failed | `balance.fail`, `equation.fail`, `measure.fail`, `numpyramid.fail`, `checkout.fail`, `numline.fail` (`checkout.bust` is its own moment and stays) | `moment.stage.fail.mp3` |
| N153 | Out of moves in Pattern and Logic (the slots that borrowed or were placeholders) | `fences.over`, `push.stuck`, `tubes.outOfPours`, `swapword.out` | `moment.outofmoves.mp3`; `tubes.outOfPours.mp3` and `swapword.out.mp3` carry the pick themselves |
| N154 | Word solved: Nucleus, Roundabout | `wordsmith.finish`, `letterwheel.finish` | `moment.finish.word-a.mp3` |
| N155 | Word solved: Interlock, Lookout, Swapword, Forage, Letterfall | `tilegrid.finish`, `wordsearch.finish`, `swapword.finish`, `wordhunt.finish`, `wordfall.finish` | `moment.finish.word-b.mp3` |
| N156 | Word solved: Strikeout, Cryptogrid | `strikeout.finish`, `codeword.finish` (not `strikeout.solve`, which is a single word solved) | `moment.finish.word-c.mp3` |
| N157 | Number solved | `balance.solve`, `equation.solve`, `numpyramid.solve`, `measure.solve`, `checkout.solve`, `numline.solve`, `tendrop.solve`, `kakuro.solve` | `moment.finish.number.mp3` |
| N158 | Speed finish: Flash | `reaction.done` | `reaction.done.mp3` |
| N159 | Speed finish: Ascend, Bonk, Chain | `numhunt.discsPop`, `whack.finale`, `chain.finishShine` | `moment.finish.speed.mp3` |
| N160 | Speed finish: Pull! | `clayshoot.finalBurst` | `clayshoot.finalBurst.mp3` |
| N161 | Attention finish: Double Take (the one that borrowed; Labyrinth, Matchmaker and Eagle Eye keep their own recordings) | `spotdiff.allFound` | `spotdiff.allFound.mp3` |
| N162 | Attention finish: Tally (Bomb Defusal keeps its own) | `countup.countersLock` | `countup.countersLock.mp3` |
| N166 | The clock reaches 0 | `time_up` (the voice line plays with it) | `time_up.mp3` **Lane D stack note (6 Dec 2026): time_up.mp3 is group 1's N018 file in the stack until Joe decides.** |
| N179 | Retro payoffs that borrowed `banner.fullClear` | `snake.allEaten`, `burst.flawlessFinish`, `wavefront.bossDown`, `hover.allBarriers` (`breaker.wallCleared` and `beat.fullCombo` keep their own) | `moment.finish.retro.mp3` |
| N181 | Strategy run end that borrowed `banner.fullClear` | `tilt.allMazes`, `bubble.reefCleared`, `inkbridge.allLevels`, `balltrack.allHome` (the fails keep theirs) | `moment.finish.strategy.mp3` |
| N182 | Cards & Board clear: the sounds that really play at the clear (the `overCue` ones; the old `mahjong.clear`, `freecell.win`, `tripeaks.clear`, `pyramid.clear` only play as their fallback) | `mahjong.shower`, `freecell.bounce`, `tripeaks.peaksLight`, `pyramid.outline`, `fivehands.final` | `moment.finish.cards.mp3` |
| N183 | Cards & Board stuck | `cards.deadEnd`, `tripeaks.stuck` | `moment.cards.stuck.mp3` |
| N184 | Sports run end that was a placeholder | `homerun.inningsEnd` | `homerun.inningsEnd.mp3` |

**Lane D stack note (6 Dec 2026):** N185's slot `moment.overcharge.build` (2400 ms, volume 0.7, gapMs 1000, `public/sounds/moment.overcharge.build.mp3` from `docs/sound-picks-dec-2026/effects/N185.mp3`) is not defined by this group in the stack: group 1's N001 defines the same slot name with its own file (listed in `moments-group1.md`), and the build-up plays it once. Joe decides between the two picks.
