# Stage 12, puzzle finishes: step 1, the audit (F1–F3)

> **Status (4 Dec 2026):** step 1 only, an audit. No app code changed. Done: the 51 puzzle games played in practice on
> main 42eba4ca (`bun scripts/shots/capture.ts`, 375×667, dark, phases solve, timeout and reveal), their stage code,
> sound cues and overhaul galleries read, and this page written with a contact sheet per family. **Next:** Joe's word on
> the recommendations below, then F1 (Word and Number), F2 (Speed and Attention) and F3 (Pattern and Logic) as drafts.

**Joe's bar:** bold, exciting, desirable, never flat, never "Game over". Each game is judged on its **finish moment**,
what the board does the moment the round is won, before the reveal. The time-out, the moment name and the sound
follow in their own columns. One item is shared by every puzzle and is written once below, not in every row.

Contact sheets (375×667, dark, main 42eba4ca, practice on the fixed intro example). Each row shows the finish moment
(500 ms after the solving input, or the dev preview of the effect where the tool can't solve), then the reveal (a
solved run, or an untouched run at time-up), then a half-played run at time-up:

- [F1 Word and Number](audit-puzzles/f1-word-number.jpg)
- [F2 Speed and Attention](audit-puzzles/f2-speed-attention.jpg)
- [F3 Pattern and Logic](audit-puzzles/f3-pattern-logic.jpg)

## Summary

| Recommendation | Count | Games |
|---|---|---|
| **Keep as is** (the finish meets the bar; wire it into the slot, add its moment name and sound) | 33 | Interlock, Lookout, Roundabout, Strikeout, Cryptogrid, Swapword · Exact, Integer Pyramid, Checkout, Ballpark, Kakuro · Ascend · Tally, Matchmaker · Gridlock, Tessellate, Pipeline, Chroma Lines, Skid, Lightbender · Box Six, Hanoi, Safe Cracker, Mosaic, Colour Flood, Minefield, Tents and Trees, Shikaku, Lamplighter, Trail, Loopline, Regions, Island Link |
| **Upgrade** (a finish exists but it is small, generic or nearly invisible) | 12 | Slider · Counterweight, Operator, Brimful · Flash · Eagle Eye, Double Take, Labyrinth, Bomb Defusal · Heave, Topsy-Turvy · Polypotions |
| **Build new** (most rounds end with nothing on the board) | 6 | Nucleus, Forage · Chain, Bonk, Tenfall, Pull! |

**The five weakest finishes today**

1. **Don't Break the Chain**: the shine runs along the chain only when all 40 links are made. A run that reaches the
   buzzer, which is most runs, ends on the board as it was.
2. **Bonk**: the finale plays only at 120 or more on the phone's count. Below that the field just stops, and the
   reveal says "Finished" over 0 of 200.
3. **Pull!**: the same 120 threshold for its final burst. Its gold sparkle slot is silent.
4. **Forage**: the gold ripple across the grid plays only at 120 or more. Otherwise the round ends with the grid
   frozen, and the best word appears only in the reveal.
5. **Bomb Defusal**: the defuse is sound only. The captured frames 150–900 ms after a 200-point solve show the bomb
   exactly as before: no light change you would notice, and the timer just stops. The failure reveal's headline is
   "Exploded at step 4", the nearest thing in the puzzles to "Game over".

Close behind: **Operator** (a quiet green tick per equation, then the dark board) and **Nucleus** (the same 120
threshold as Forage).

## Shared across all 51 (one item, done once in F1–F3)

- **No time-out finish anywhere.** When the clock runs out on an unsolved puzzle, the timer plays `time_up` with its
  glow, and nothing else happens: no signature beat (`signatureTierForVerdict` needs a correct answer), and no picture
  of what was achieved. The reveal opens straight away. The plan's family-template time-out finish ("11 of 14 words")
  is still a **build new for all 51**, drawn from `progressFigures.ts` inside the time the reveal already waits.
- **The reveal's verdict on a miss.** The headline reads "Not solved" beside a red ✗ (`AnswerReveal.tsx`
  `verdictText`) whenever the score is 0. That is not "Game over", but it reads as a fail stamp. Recommendation:
  in F1–F3, word it as what was achieved ("3 of 15 pairs", "1 of 12 words"), the same words the time-out finish draws,
  and drop the red cross for an outline. Bomb Defusal's "Exploded at step 4" becomes "Defused 3 of 6 steps".
- **Named perfect moments.** `src/lib/words/moments.ts` names all 51, but no puzzle draws its name yet. Only Bonk's
  Diamond and Matchmaker's Gold pair appear on screen today, as their own labels. Every row below needs its name drawn.
- **Sound.** All but two solves have a sound, but in 22 of the 51 the finish cue is a shared `done.*` stand-in, not the game's own
  recording: `done.chimeSweep` (Interlock, Forage, Lookout, Swapword, Kakuro's solve), `done.glowSweep` (Operator,
  Integer Pyramid, Ballpark), `done.goldPulse` (Checkout, Chain, Tenfall, Flash's gold pulse), `done.spinUp` (Nucleus,
  Roundabout), `done.tileFlip` (Strikeout, Cryptogrid), `done.rising` (Counterweight, Topsy-Turvy), `done.corks`
  (Brimful, Polypotions), `done.pops` (Ascend, Bonk). Silent slots: `strikeout.solve`, `balance.finish`,
  `clayshoot.goldSparkle`, `minesweeper.defuse`. Labyrinth and Double Take have no solve cue at all. All of these are
  covered by PR 1's silent `<game>.finish` slots, so this is Joe's recording list, not a code gap.
- **The solved reveal is good everywhere.** Captain Joulz's moment above the verdict, "Solved in 12.2 s", the score's
  parts, the stars and the board. Nothing to change there.

## Changed since games.md (3 Dec)

games.md was written from the overhaul reviews and in places is already out of date. On today's main:

| Game | games.md said | Today |
|---|---|---|
| Forage | WordDropList in the reveal only | a gold ripple across the grid at round end, **only for 120+** (`useWordFinish`, `wordhunt.finish`) |
| Strikeout | reveal only | every tile flips gold row by row (`strikeout.finish`) |
| Swapword | reveal only | a gold wave round the figure-eight (`swapword.finish`, `swapword.scale`) |
| Nucleus | WordDropList at round end | the atom spins up and the centre glows at round end, **only for 120+**; the WordDropList is in the reveal |
| Brimful | none found | `measure.solve`, with each jug's line flashing as it is met |
| Checkout | none found | `checkout.solve`, plus `checkout.bigFinish` for a big finishing dart |
| Don't Break the Chain | none found | a shine runs along the made chain, **only on a full chain** (`fireChainFinish`) |
| Bonk | none found | a finale over the field, **only for 120+** (`whack.finale`) |
| Pull! | none found | a final burst and gold sparkle, **only for 120+** (`clayshoot.finalBurst`) |
| Tally | none found | the counters tick and lock in turn (`fireTallyFinish`, `countup.countersLock`) |
| Ascend | "slot wiring only", no name | the name is now **Clean climb** in `moments.ts` |
| Minefield | Logic, "mines defuse one by one" | as listed; it is an arcade game in the Logic category (`minesRev 2`), so F3 wires it but its finish lives in its renderer |

Of the ten "none found" games in games.md, eight now have a finish, but four of those play only for a good run.

## Every game

**Columns.** *Finish today*: what the board does on the win. *Evidence*: **C** captured solve (score in brackets),
**P** the dev preview of the effect on the board as it stood, **K** code and the overhaul gallery only (the capture
driver no longer reaches a solve on today's board). *Sound*: the finish cue's file (**own**, a shared **stand-in**, or
**silent**). *Bar*: **Bold** meets the bar, **Solid** good but could be bigger, **Plain** small or generic, **Flat**
nothing for most rounds. The time-out column is the shared gap above unless a row says otherwise.

### Word (F1)

| Game | Finish today | Evidence | Sound | Bar | Recommendation |
|---|---|---|---|---|---|
| Nucleus `wordsmith` | At round end, if the run counts 120+: the atom's ring spins once and the centre glows. Below 120, nothing | P | stand-in `done.spinUp` | Flat | **Build new**: a finish for every run, the word wall (the words drop in, the best lifted gold, an every-tile word as **Every tile**); keep the spin as its top note for 120+ |
| Interlock `tilegrid` | The words pulse gold in order, then the bonus counts up on the words pill | P | stand-in `done.chimeSweep` | Solid | **Keep**; draw **Locked in** |
| Slider `wordslide` | Each row's lock icon pops in turn (scale 0.8 → 1.15) | P | own | Plain | **Upgrade**: the rows themselves turn gold top to bottom (not only the lock icons), and **On par** stamps when moves ≤ par |
| Forage `wordhunt` | A gold ripple across the grid, only for 120+. Below 120, nothing; the best word only in the reveal | P | stand-in `done.chimeSweep` | Flat | **Build new**: the longest trace redrawn gold over the grid on every run (**Long trace**), with the ripple kept for 120+ |
| Lookout `wordsearch` | Every loop redraws in order and the found letters pulse gold | P | stand-in | Solid | **Keep**; draw **Sharp eye** |
| Roundabout `letterwheel` | The wheel spins a full turn and the grid lights corner to corner | P | stand-in `done.spinUp` | Bold | **Keep**; draw **Full wheel** |
| Strikeout `strikeout` | All 25 tiles flip gold, row by row | P | stand-in `done.tileFlip`; `strikeout.solve` silent | Solid | **Keep**; draw **Clean strike**; own sound |
| Cryptogrid `codeword` | The grid flips gold on a diagonal | P | stand-in `done.tileFlip` | Bold | **Keep**; draw **Cracked clean** |
| Swapword `swapword` | A gold wave round the figure-eight | P | stand-in `done.chimeSweep` | Solid | **Keep**; draw **Fewest swaps** |

### Number (F1)

| Game | Finish today | Evidence | Sound | Bar | Recommendation |
|---|---|---|---|---|---|
| Counterweight `balance` | The fourth scale's pointer gets the kit's win; the stage's own finish slot is silent | C (200) | stand-in `done.rising`; `balance.finish` silent | Plain | **Upgrade**: all four scales swing level together, the pointers lock gold, **Dead level** |
| Exact `target` | The result tile flies home and the target plaque flips gold | K (driver reached 98) | own (`target.solve`, 138 ms) | Solid | **Keep**; draw **Exact**; a fuller sound than its 138 ms tick |
| Operator `equation` | Each equation ticks green; the last one gets the kit moment over a dark board | C (200) | stand-in `done.glowSweep` | Plain | **Upgrade**: the four equations light gold in turn and the last result strikes (the family's "sum closes"); **First try** |
| Integer Pyramid `numpyramid` | The stones turn gold from the bottom row up | C (200) | stand-in `done.glowSweep` | Bold | **Keep**; draw **Capstone** |
| Brimful `measure` | Each jug's line flashes as it's met; the solve plays `measure.solve` | P (driver predates the overhaul) | stand-in `done.corks` | Plain | **Upgrade**: on the last stage every jug fills to its mark and shimmers, **To the line** |
| Checkout `checkout` | The finishing ring lights; a big finish has its own sound | P | stand-in `done.goldPulse`; `checkout.bigFinish` own | Solid | **Keep**; draw **Exact change** |
| Ballpark `numline` | Each true spot flies in from your marker and stamps on the line | P | stand-in `done.glowSweep` | Solid | **Keep**; draw **On the nose** |
| Kakuro `kakuro` | The runs light across, then down | K (driver reached 8) | `kakuro.clear` own; solve stand-in `done.chimeSweep` | Solid | **Keep**; draw **No pencil** |

### Speed (F2)

| Game | Finish today | Evidence | Sound | Bar | Recommendation |
|---|---|---|---|---|---|
| Flash `reaction` | When the flashes are done, the kit's win on the done panel and a gold pulse | P | own (`reaction.done`); gold pulse stand-in | Plain | **Upgrade**: the trace, a spark line of the run's reaction times with the best stamped (**Lightning** under 200 ms) |
| Ascend `numhunt` | The discs pop gold in order (feel pilot) | P | stand-in `done.pops` | Bold | **Keep**; draw **Clean climb** |
| Don't Break the Chain `chain` | A shine runs along the chain, only on a full 40 | P | stand-in `done.goldPulse` | Flat | **Build new**: the chain lights to its length on every run, counted ("31 links"), **Unbroken** on a full chain |
| Bonk `whack` | A finale over the field, only for 120+ | P | stand-in `done.pops` | Flat | **Build new**: a hit tally on every run (gold hits, then diamonds, counted), the finale kept for 120+, **Diamond** |
| Tenfall `tendrop` | "TEN!" per target; clearing all ten plays a gold pulse | C (186) | stand-in `done.goldPulse` | Plain | **Build new** for the round end: the stacks summed, each made target lit; clearing all ten as **Clean ten** |
| Pull! `clayshoot` | A final burst, only for 120+; its gold sparkle is silent | P | own burst; `clayshoot.goldSparkle` silent | Flat | **Build new**: every shot drawn back over the sky (shards for hits, hollow rings for misses), **Double** |

### Attention (F2)

| Game | Finish today | Evidence | Sound | Bar | Recommendation |
|---|---|---|---|---|---|
| Eagle Eye `symscan` | Each submitted grid flies its eagles off; a clean grid sparkles | P | own | Solid per grid, nothing at round end | **Upgrade**: the round end rings each eagle found across the grids and counts them; **Eagle eye** |
| Double Take `spotdiff` | The found differences glow (preview); a picture slides out | P (driver found 6 of 12) | no solve cue | Plain | **Upgrade**: the differences ringed in turn on the last picture, counted, **Spotted**; own sound |
| Tally `countup` | The counters tick and lock in turn | P | stand-in `ui.counterLock` | Solid | **Keep**; draw **Spot on** beside an exact tray |
| Labyrinth `maze` | Your trail redrawn (preview) | K (driver walked 0 steps) | no solve cue | Plain | **Upgrade**: the route lights from start to exit, then par stamps, **On par**; own sound |
| Bomb Defusal `bomb` | Sound only: `bomb.defuse`, then `bomb.solve`; the bomb looks as before | C (200) | own | Plain | **Upgrade**: a visible defuse (the timer freezes and turns green, the panel lights in turn, the casing opens), **Clean cut**; the failure headline reworded (see the shared section) |
| Matchmaker `pairmatch` | The card wave, then the streak and gold count up | P | own | Bold | **Keep**; **Gold pair** already shows |

### Pattern (F3)

| Game | Finish today | Evidence | Sound | Bar | Recommendation |
|---|---|---|---|---|---|
| Gridlock `unblock` | The gold car drives out with speed streaks | K (Ready never showed in time) | own (`pz_car_escape`) | Bold | **Keep**; draw **On par** |
| Tessellate `blockparty` | A band of light sweeps the board, the pieces pulse and the studs glint (480 ms) | C (200) | own | Solid | **Keep**; draw **Perfect fit** (the sweep is quick because practice opens its reveal about 250 ms after the drop) |
| Pipeline `pipes` | Water runs through every pipe | K (driver reached 3) | own | Bold | **Keep**; draw **Full flow** |
| Chroma Lines `flow` | The board-filled payoff, a pulse along each line | K (driver reached 13) | own | Solid | **Keep**; draw **Every cell** |
| Skid `iceslide` | The ice shatters | K (driver reached 0) | own | Bold | **Keep**; draw **On par** |
| Heave `push` | The kit moment on the last crate | K (driver reached 0) | own | Plain | **Upgrade**: every crate on its mark locks gold in turn, the gold crate last, **On par** |
| Lightbender `laser` | The beam lights every gem | K (driver reached 0) | own | Solid | **Keep**; draw **Every target** |
| Topsy-Turvy `gravity` | The kit win, a board-clear tick per board | K (driver reached 0) | stand-in `done.rising` | Plain | **Upgrade**: each ball drops into its hole with a pop, then the holes light, **Home clean**; own sound |

### Logic (F3)

| Game | Finish today | Evidence | Sound | Bar | Recommendation |
|---|---|---|---|---|---|
| Box Six `sudoku` | The lines turn gold from the last cell outwards | C (200) | own | Bold | **Keep**; draw **No pencil** |
| Hanoi `tower` | The finished tower glints gold from the base | C (200) | own | Solid | **Keep**; draw **Fewest moves** |
| Polypotions `tubes` | The flasks cork; little else shows in the frames | C (200) | stand-in `done.corks` | Plain | **Upgrade**: each corked flask glows in its colour in turn, **Pure**; own sound |
| Safe Cracker `safe` | The drums lock, the bolts slide and the door swings | C (200) | own (`pz_safe_open`) | Bold | **Keep**; draw **First try** |
| Mosaic `nonogram` | The picture flips to colour row by row | C (200) | own | Bold | **Keep**; draw **Clean picture** |
| Colour Flood `flood` | The last flood fills the board, then the board glints | C (200) | own | Solid | **Keep**; draw **Under par** |
| Minefield `minesweeper` | The mines defuse one by one (an arcade game in Logic) | P | own (`mines_clear`); `minesweeper.defuse` silent | Solid | **Keep**; draw **No mines hit** |
| Tents and Trees `tents` | A lantern lights in every tent | C (200) | own | Solid | **Keep**; draw **Clean camp** |
| Shikaku `shikaku` | The panes ripple corner to corner | K (driver reached 35) | own | Solid | **Keep**; draw **Clean cut** |
| Lamplighter `lightup` | Every lamp brightens together | K (driver reached 52) | own | Solid | **Keep**; draw **All lit** |
| Trail `trail` | The path lights gold 1 to 36 in one run | C (200) | own | Bold | **Keep**; draw **No undo** |
| Loopline `fences` | The loop draws round | K (driver reached 6) | own | Solid | **Keep**; draw **Closed loop** |
| Regions `fillomino` | The regions light in size order | K (driver reached 4) | own | Solid | **Keep**; draw **Every region** |
| Island Link `bridges` | A light runs across every bridge | K (driver reached 20) | own | Solid | **Keep**; draw **All linked** |

## Notes for F1–F3

- **The capture tool reached a real solve in 14 of the 51** (marked C). 18 games have no solve driver (Word, five of
  Speed, Eagle Eye, Tally, Matchmaker, Minefield), and 18 drivers stop short on today's boards and stamps (the Number
  ones predate the November overhaul's labels; the Pattern, Logic 2, Labyrinth, Double Take, Exact and Kakuro ones no
  longer finish). Gridlock's intro waits about 30 s for its deal here, so the tool never saw Ready. Each family PR needs
  working solve drivers to show its finishes in its gallery, so mending them belongs in F1–F3.
- **The 120 threshold** (`END_OF_RUN_FX_SCORE`, `WORD_FINISH_SCORE`) is why four of the six "build new" games end flat
  for ordinary players. The new finish shows on every run; the existing effect stays as the top note above the threshold.
- **Time budget.** Practice opens the reveal about 250 ms after a solve, and `WORD_FINISH_MAX_MS` caps a word finish. The
  upgrades must fit inside the signature beat's existing hold (`signatureHoldUntil`), as the plan requires. No upgrade
  above needs a longer hold.
- Nothing here touches a board's size, a stamp or a score.

Frames for every game: `.shots/s12/` in the audit session (not committed), regenerated with
`bun scripts/shots/capture.ts --category=<id> --sizes=375x667 --phases=solve,timeout,reveal`.
