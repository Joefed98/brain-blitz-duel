# Lane D moments (5 Dec 2026)

Joe's picks for the moments that had no manifest slot (the `N###` rows of the whole-app sound audit). Each group's slots live in
`src/lib/fx/moments/group<n>.ts` (spread into the manifest by `index.ts`), their files in `public/sounds/<slot>.mp3`, their
cue-sheet rows in `docs/sound-cues/moments-group<n>.md`. The table below is filled by each group's pull request: N id, moment,
what was done (new slot + call site / replaced an existing slot's file / held for Joe) and why.

| N | moment | done | slot or file | note |
|---|---|---|---|---|
| N136 | Intro demo plays (the looping how-to demo) | HELD | none | Demos are hushed on purpose (`hushForDemo`, so the intro bed is not fought) and most are stopped until re-recorded; a sound at each loop start is a product choice. Joe: should a demo play any sound, and once or each loop? |
| N137 | GO | NEW slot | `moment.go.strike` | Plays alone instead of `shared.celebrate.zap` + `shared.celebrate.thunder` (those two slots are shared with Create a room and Prepare, untouched) once decoded; the old pair plays until then. |
| N140 | No first-move / first-tap sound for puzzles | HELD | none | Every first move already plays the ordinary `move` tick (`FeedbackStage.draft`); a first-move sound would double it or replace it for the first move only, and puzzles' own cues differ. Joe: replace the first tick, or add on top? |
| N141 | Game menu: sound / music switches | HELD | none | `shared.ui.on` / `shared.ui.off` already carry Joe's own picks (wired in #639) and play for every switch, the game menu's included; a different game-menu pick would need the menu's switches opted out of the UI sound. Joe: keep the ui.on / ui.off picks, or this one for the game menu (one sound for on and off)? |
| N142 | Game menu: Sound effects and Music sliders | NEW slot | `moment.menu.slider` | A tick at each slider step (play cap 70 ms), both sliders, in the game menu and Settings (`VolumeSliders`). |
| N143 | Any chrome button tap | HELD | none | `shared.ui.tap` / `shared.ui.confirm` already carry Joe's own picks (#639) and are exactly this moment; a second pick for the same taps would replace them. Joe: which pick stands? |
| N144 | Word check valid / invalid | NEW slot | `moment.word.valid` | The pick (a "valid word" ding) plays for a valid check, in place of `correct`; the invalid check keeps `wrong` (Joe's pick, already wired). |
| N146 | Undo / reset with a borrowed sound | REPLACED | `checkout.undo`, `target.undo`, `target.reset`, `fillomino.undo`, `blockparty.reset` -> `moment.undo.swipe.mp3` | See docs/sound-cues/moments-group4.md. |
| N147 | Undo / reset with a placeholder sound | REPLACED | `tubes.undo`, `tubes.uncover`, `measure.reset`, `wordslide.resetArm` (own files overwritten) | The pick is a reset swish; it now plays for Polypotions' undo and uncover too, as the row listed them. |
| N148 | Hint used or offered (Cards & Board) | REPLACED | `cards.hint`, `cards.hintIdle` (-> `cards.hint.mp3`, half volume) | `cards.deadEnd` is N183's. |
| N149 | Level / difficulty changed or new level begins | HELD | none | No real call site: no level-up moment exists (the level is picked on the game page and nothing fires). Joe: which moment should it play at (picking a level on the game page, or a level's round intro)? |
| N151 | Stage skipped (Number stage games) | REPLACED | six `.skip` slots -> `moment.stage.skip.mp3` | Includes `equation.skip` and `numpyramid.skip`, which had their own recordings. |
| N152 | Stage failed (Number stage games) | REPLACED | six `.fail` slots -> `moment.stage.fail.mp3` | `checkout.bust` untouched. |
| N153 | Out of moves / dead end in Pattern and Logic | REPLACED | `fences.over`, `push.stuck`, `tubes.outOfPours`, `swapword.out` | The slots that borrowed or were placeholders; Gravity, Lightbender, Colour Flood, Regions and Labyrinth keep their own; `strikeout.lastStrike` is a "one strike left" warning, not an out of moves, so it stays. |
| N154 | Word solved: Nucleus, Roundabout | REPLACED | `wordsmith.finish`, `letterwheel.finish` -> `moment.finish.word-a.mp3` | |
| N155 | Word solved: Interlock, Lookout, Swapword, Forage, Letterfall | REPLACED | five `.finish` slots -> `moment.finish.word-b.mp3` | |
| N156 | Word solved: Strikeout, Cryptogrid | REPLACED | `strikeout.finish`, `codeword.finish` -> `moment.finish.word-c.mp3` | `strikeout.solve` (one word solved) untouched. |
| N157 | Number solved | REPLACED | eight `.solve` slots -> `moment.finish.number.mp3` | Exact's `target.solve` (Joe's own pick) untouched. |
| N158 | Speed finish: Flash | REPLACED | `reaction.done` (own file overwritten) | `reaction.goldPulse` (borrowed `done.goldPulse`, runs of 120+) still plays on top as before. Joe: silence it? |
| N159 | Speed finish: Ascend, Bonk, Chain | REPLACED | `numhunt.discsPop`, `whack.finale`, `chain.finishShine` -> `moment.finish.speed.mp3` | |
| N160 | Speed finish: Pull! | REPLACED | `clayshoot.finalBurst` (own file overwritten) | |
| N161 | Attention finish | REPLACED | `spotdiff.allFound` (the one that borrowed) | Labyrinth, Matchmaker and Eagle Eye keep their own recordings; Joe: extend the pick to them? |
| N162 | Attention finish: Tally, Bomb Defusal | REPLACED | `countup.countersLock` (Tally) | Bomb Defusal keeps its own. |
| N163 | Pattern finish (own recordings) | HELD | none | Seven games' own recordings (Gridlock's car, Tessellate, Pipeline, Chroma Lines, Skid, Heave, Lightbender) would all become one generic sound. Joe: replace all seven, or none? |
| N166 | Time-out on an unsolved puzzle | REPLACED | `time_up` (own file overwritten) | `time_up` is the one clock-out sound for puzzles and arcade; the voice line plays with it. |
| N167 | Signature beat after a solve | HELD | none | Joe's keep list says `shared.signature.solve` / `.fast` stay as today; this pick is the same moment. Joe: keep today's or use this? |
| N168 | Reveal verdict: solved / zero | NEW slot | `moment.reveal.solved` | Solved only (the pick is a "solved" ding); a zero keeps `wrong`. |
| N169 | Perfect score on the reveal | HELD | none | `shared.perfect` already carries Joe's own pick (#639), the same moment. Joe: which pick stands? |
| N171 | Hero moment: run, dance, grand | HELD | none | `shared.celebrate.heroDance` has Joe's own pick already; this pick (whoosh + flourish) would double `heroRun`'s whoosh in the 200 lap. Joe: which slot(s) should it replace? |
| N172 | Named perfect moment drawn | HELD | none | Nothing draws these moments yet (Stage 12 family PRs not on main), no call site. |
| N173 | Per-game signature | HELD | none | The 80+ `<game>.signature` slots have no file and nothing fires them (Stage 12); one pick for 80 slots is Joe's call. |
| N174 | Per-game designed finish sound | HELD | none | Same: `<game>.finish` slots are silent and unfired (Stage 12). |
| N175 | Family template time-out finish | HELD | none | The visual does not exist yet; no call site. |
| N176 | 'Time's up' voice on an arcade run that ended itself | HELD | none | Already fixed on this base (`TimerBar` `endedEarly`: nothing plays when a run ends itself); the pick would be a new run-end sound over each game's own end cue. Joe: still wanted? |
| N179 | Retro payoffs | REPLACED | `snake.allEaten`, `burst.flawlessFinish`, `wavefront.bossDown`, `hover.allBarriers` -> `moment.finish.retro.mp3` | `breaker.wallCleared`, `beat.fullCombo` keep their own. |
| N180 | Action run end | HELD | none | The row mixes crashes (falling back to `arc_crash`) and finishes (borrowing `banner.fullClear`); the pick ("impact then rising flourish") fits neither alone. Joe: crash, finish, or both? |
| N181 | Strategy run end | REPLACED | `tilt.allMazes`, `bubble.reefCleared`, `inkbridge.allLevels`, `balltrack.allHome` -> `moment.finish.strategy.mp3` | The pick is a success chime, so the fails (pit, reef lost, ink out, marbles lost) keep theirs. |
| N182 | Cards & Board clear | REPLACED | `mahjong.shower`, `freecell.bounce`, `tripeaks.peaksLight`, `pyramid.outline`, `fivehands.final` -> `moment.finish.cards.mp3` | These are the sounds that really play at the clear (the old `.clear` / `.win` slots are only their fallback). |
| N183 | Cards & Board stuck / buzzer | REPLACED | `cards.deadEnd`, `tripeaks.stuck` -> `moment.cards.stuck.mp3` | |
| N184 | Sports run end | REPLACED | `homerun.inningsEnd` (own file overwritten) | `freekick.net` only plays when the goal's own recording is missing (never), and Apex, Cue Ball and Curl Champ have their own; Joe: more? |
| N185 | Overcharge build-up (2.4 s before) | NEW slot | `moment.overcharge.build` | Plays as the warn phase begins, with the gold edge. |
