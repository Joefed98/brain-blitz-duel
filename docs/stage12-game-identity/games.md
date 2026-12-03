# Every game's identity: what it already has, and the gap (stage 12, slim plan)

83 active games from main's registry (3 Dec 2026). Joe's rule (3 Dec 2026): **reuse first**. Most games already have an
end moment, perfect moments and effects from the November overhauls; stage 12 **wires them into one identity slot**
(`GAME_IDENTITY`, PR 1) and fills only the gaps. Nothing that exists is rebuilt.

**Columns.** *Has: finish* = the game's round-end payoff today (from the overhaul reviews in
`docs/design/game-reviews/`, built in each family's stage 2). *Has: moments and feel* = named moments the game already
shows (its success-layer labels, its renderer's own callouts) and its feel. **Feel pilot** = the five games with the full
lane C feel (run-end hit-stop, combo callouts and the charging frame, streak pitch, the last-ten-seconds surge,
`src/lib/feel/pilot.ts`); every other game has the effects kit's moments only. *Gap* = what its family PR adds. Two gaps
are shared by every non-pilot game and are not repeated in each row: **the feel table** (the run-end hold, the surge,
callouts where the game has combos; one `FEEL_LOOK` line a game) and **the signature and finish sound slots** (silent).
Perfect-moment names: an existing label is kept as the name; a game with none takes the approved draft. Overcharge:
**done** (on main), **yes** (Joe's list, rule 5), **no**.

## Word (PR F1, with Number)

| Game | Has: finish | Has: moments and feel | Gap | Overcharge |
|---|---|---|---|---|
| Nucleus `wordsmith` | WordDropList at round end (longest word gold) | bonus words, wordFx moments | name **Every tile**; the every-tile word lifted in the drop | no |
| Interlock `tilegrid` | Words light in order on Done | wordFx | name **Locked in** | no |
| Slider `wordslide` | Every row a word: rows brighten | lock snap, two-note | name **On par** | no |
| Forage `wordhunt` | WordDropList in the reveal only | trace, miss pill | an in-board finish (the longest trace redrawn); name **Long trace** | no |
| Lookout `wordsearch` | All lines redraw at the sixth word | bonus word | name **Sharp eye** | no |
| Roundabout `letterwheel` | The wheel's grid fills | miss vs repeat | name **Full wheel** | no |
| Strikeout `strikeout` | WordDropList in the reveal only | key cue | an in-board finish (the words stack); name **Clean strike** | no |
| Cryptogrid `codeword` | Diagonal flip on crack | non-words flash | name **Cracked clean** | no |
| Swapword `swapword` | WordDropList in the reveal only | intro swap | an in-board finish (swapped tiles flip once); name **Fewest swaps** | no |

## Number (PR F1, with Word)

| Game | Has: finish | Has: moments and feel | Gap | Overcharge |
|---|---|---|---|---|
| Counterweight `balance` | Kit win | scales level | name **Dead level** | no |
| Exact `target` | Result tile flies home, target flips gold | "4 away" near miss | name **Exact** | no |
| Operator `equation` | Kit moment on the last equation | — | name **First try** | no |
| Integer Pyramid `numpyramid` | Stones turn gold bottom row first | — | name **Capstone** | no |
| Brimful `measure` | none found in the stage | pours | a finish (jugs at their marks); name **To the line** | no |
| Checkout `checkout` | none found in the stage | — | a finish (the receipt totals); name **Exact change** | no |
| Ballpark `numline` | Each guess stamps on the line | marker stamp | name **On the nose** | no |
| Kakuro `kakuro` | Runs light across then down | combo on runs | name **No pencil** | no |

## Speed and Attention (PR F2)

| Game | Has: finish | Has: moments and feel | Gap | Overcharge |
|---|---|---|---|---|
| Flash `reaction` | Kit win | — | name **Lightning** | no |
| Ascend `numhunt` | Discs pop in order | **feel pilot** | slot wiring only | no |
| Don’t Break the Chain `chain` | none found | — | a finish (the chain lights); name **Unbroken** | no |
| Bonk `whack` | none found | diamond | a finish (hit tally); name **Diamond** (kept) | yes |
| Tenfall `tendrop` | none found | — | a finish (stacks summed); name **Clean ten** | no |
| Pull! `clayshoot` | none found | — | a finish (shards and hollow rings); name **Double** | yes |
| Eagle Eye `symscan` | Kit moment | — | name **Eagle eye** | no |
| Double Take `spotdiff` | Kit moment | — | name **Spotted** | no |
| Tally `countup` | none found | — | a finish (your counts beside the true ones); name **Spot on** | no |
| Labyrinth `maze` | Today's trace | dead-end note | name **On par** | no |
| Bomb Defusal `bomb` | DEFUSE payoff | timer beeps faster on a wrong cut | name **Clean cut** | no |
| Matchmaker `pairmatch` | The wave, streak and gold count-up | gold pair | name **Gold pair** (kept) | no |

## Pattern and Logic (PR F3)

| Game | Has: finish | Has: moments and feel | Gap | Overcharge |
|---|---|---|---|---|
| Gridlock `unblock` | Drive-out | — | name **On par** | no |
| Tessellate `blockparty` | Shine across | — | name **Perfect fit** | no |
| Pipeline `pipes` | Water runs through | — | name **Full flow** | no |
| Chroma Lines `flow` | Board-filled payoff | pulse along the line | name **Every cell** | no |
| Skid `iceslide` | The ice shatters | wall tap | name **On par** | no |
| Heave `push` | Kit moment | — | name **On par** | no |
| Lightbender `laser` | Solve payoff | "1 gem dark" near miss | name **Every target** | no |
| Topsy-Turvy `gravity` | Kit win | — | name **Home clean** | no |
| Box Six `sudoku` | Lines turn gold from the last cell | — | name **No pencil** | no |
| Hanoi `tower` | Tower stacks gold | "3 moves off" near miss | name **Fewest moves** | no |
| Polypotions `tubes` | Kit moment | — | name **Pure** | no |
| Safe Cracker `safe` | Bolts slide back, the door swings | — | name **First try** | no |
| Mosaic `nonogram` | The picture flips to colour | pencil scratch | name **Clean picture** | no |
| Colour Flood `flood` | Kit moment | — | name **Under par** | no |
| Minefield `minesweeper` | Mines defuse one by one | — | name **No mines hit** | no (Joe, 3 Dec) |
| Tents and Trees `tents` | Lanterns light in every tent | chime | name **Clean camp** | no |
| Shikaku `shikaku` | Logic 2 solve effect | — | name **Clean cut** | no |
| Lamplighter `lightup` | Logic 2 solve effect | — | name **All lit** | no |
| Trail `trail` | The path lights 1 to 36 | — | name **No undo** | no |
| Loopline `fences` | The loop draws | failing numbers glow | name **Closed loop** | no |
| Regions `fillomino` | Regions fill in size order | — | name **Every region** | no |
| Island Link `bridges` | Every bridge lights | rubber-band snap | name **All linked** | no |

**The puzzles' one shared gap:** a payoff plays on a solve, but a round that runs out of time ends with nothing. F1–F3
add one family-template finish for the unfinished round ("11 of 14 words", "3 of 4 scales"), drawn from the stage's own
progress figures (`progressFigures.ts`), inside the time the reveal already waits.

## Retro (PR F4)

| Game | Has: finish | Has: moments and feel | Gap | Overcharge |
|---|---|---|---|---|
| Hover `hover` | Fly-off, COURSE COMPLETE, barriers count up | DEAD CENTRE!, TIGHT GATE!, STAR CHAIN!, rising gate chime | slot wiring | yes |
| Breaker `breaker` | WALL CLEARED!, TIME BONUS | FIREBALL!, **feel pilot** | slot wiring only | done |
| Pinball `pinball` | Counter roll | J-O-U-L-Z gold border | slot wiring | yes |
| Blockzone `blockfall` | none in the world | hard-drop streak, lock flash | a payoff (lines count up, RUN BANKED); name **Four lines** | yes |
| Rally `rally` | none in the world | GOLD!, TARGET!, spin swirl | a payoff (gold count up); name **Spin return** | yes |
| Tempo `beat` | FULL COMBO! (success layer) | PERFECT rays, hold crackle | accuracy count-up after FULL COMBO; name **Perfect** (kept) | yes |
| Meteor `snake` | ALL EATEN! (success layer) | DODGED!, SHOWER DODGED!, warp vwoop | length count-up when not all eaten; name **Warp** | yes |
| Spacewalk `cross` | none in the world | CLOSE CALL!, DOCKED!, streak count | a payoff (crossings tally); name **No-stop crossing** | yes |
| Wavefront `wavefront` | Staged explosion, SECTOR CLEAR, ships count up | SAUCER!, DIVER DOWN! | slot wiring | yes |
| Fission `burst` | FLAWLESS! (success layer) | FREEZE! | WAVE n CLEARED with the quick-clear bonus; name **Chain reaction** | yes |

## Action and Strategy (PR F5)

| Game | Has: finish | Has: moments and feel | Gap | Overcharge |
|---|---|---|---|---|
| High Rise `skyline` | Camera pulls back, floors count up | crane bell perfect drop, PERFECT IN THE WIND!, **feel pilot** | slot wiring only | done |
| Moon Climb `ricochet` | SURVIVED! | flow streak | name **Flow** (kept) | yes |
| Iron Wall `bastion` | End card: waves tally, WALL HELD | weak spots, drones | slot wiring | yes |
| Roofbound `flip` | End card: SURVIVED!, flow best counts up | molten PERFECT, ALL 10 STARS!, double-flip ring | slot wiring | no |
| Orbit `orbit` | Sun bloom, ALL 40 PLANETS!, planets count up | slingshots, perfect orbits | slot wiring | yes |
| Grappler `swing` | COURSE CLEARED!, stretches tally | OVER THE LAVA!, streak | slot wiring | no |
| Gemstone `matchup` | Goals tick off | PAR SMASHED!, cascades, **feel pilot** | slot wiring only | done |
| Coral Pop `bubble` | REEF CLEARED!, bubbles count up | perfect, reef rumble, warning line | slot wiring | yes |
| Rainbow Bridge `inkbridge` | Level dots fill, score counts up | TRICK SHOT!, coin burst, Captain cheers | slot wiring | no |
| Tilt `tilt` | Four discs with ticks or times | rim dial, maze spin-away | slot wiring | no |
| Ball Tracker `balltrack` | ALL 36 HOME! cascade | combo beside the cups, carry arc | slot wiring | yes |

## Cards & Board and Sports (PR F6)

| Game | Has: finish | Has: moments and feel | Gap | Overcharge |
|---|---|---|---|---|
| Mahjong Solitaire `mahjong` | Tile shower, CLEARED! | pair matches | slot wiring | yes |
| Free Cell `freecell` | Bouncing-cards cascade, ALL HOME! | home chime climbing a scale | slot wiring | no |
| Summit `tripeaks` | Peaks light, score counts up | run pitch, **feel pilot** | slot wiring only | yes |
| Five Hands `fivehands` | "+15 × 1.4" count-up | hand names | slot wiring | no |
| Thirteen `pyramid` | Outline lights, CLEARED! | — | name **Kings out** | yes |
| Home Run `homerun` | Landing spots on the field, distance counts up | crowd, catch groan | name **Moonshot** | no |
| Top Bins `freekick` | The ten kicks on the goal frame | crowd goal reaction | name **Top bins** | no |
| Apex `racing` | Chequered flag, lap times | lights out | name **Clean lap** | no |
| Crazy Golf `minigolf` | The scorecard fills | — | name **Hole in one** | no |
| Cue Ball `pool` | Black drops, CLEARED! | YOU’RE STRIPES banner | name **Clearance** | no |
| Curl Champ `curling` | House zooms, counting stones light | — | name **On the button** | no |

## Totals

- **Finish gaps:** 16 games need a new in-game finish (Forage, Strikeout, Swapword, Brimful, Checkout, Chain, Bonk,
  Tenfall, Pull!, Tally, Blockzone, Rally, Spacewalk, Fission's wave clear, and count-ups after Tempo's and Meteor's
  banners). Every other game's existing payoff is wired into the slot as it is; the puzzles add the time-out finish.
- **Feel:** 5 games have it (the pilot); 78 get a `FEEL_LOOK` line through the family PRs.
- **Overcharge:** 3 done; 19 to add (Retro 9, Moon Climb, Iron Wall, Orbit, Coral Pop, Ball Tracker, Mahjong, Summit,
  Thirteen, Pull!, Bonk); 61 no, Minefield included (Joe, 3 Dec 2026).
- "None found" means no payoff was found in the stage's code; the family PR confirms it before adding one.
