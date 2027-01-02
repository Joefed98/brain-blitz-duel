# Gameplay decisions

One page per game, split without changes from the record "Joulz gameplay decisions" of 22 December 2026 (ChatGPT with Joe, reviewed by Claude). A build session reads the page for its own game, [Platform rules](platform-rules.md) and, for a puzzle, [Shared puzzle rules](shared-puzzle-rules.md). It does not need the other pages.

## From the record

**Agreed** · 22 December 2026 · **108 retained designs** across 48 Arcade games and 60 puzzles. Flash has a separate retirement entry. High Rise gameplay is agreed and its Ranked place is deferred.

**Agreed** marks a decision, a requirement to test something or a fixed value. **Trial** marks provisional timing, content, scoring, examples or test settings. Read the marker at the start of a paragraph or table row unless a closer marker overrides it. The marker covers written numbers too. A trial score formula never changes the agreed platform ceiling. Open questions remain open. Dates, source versions and historical results identify evidence. They do not set gameplay targets.

**Scope** — This record adopts the amended review. It authorises no code, checks, artwork, mockups, merges or releases. No trial becomes final through inclusion here.

## How to use a page

- Each game page keeps the record's eleven headings in the same order: Objective, Keep, Cut, Change, Add, Controls, Levels, Scoring, At time or failure, Open details, Mode fit.
- The table at the top of a page gives the game's type id and the stamps `main` dealt at 591e720f. `src/lib/duel/practiceStamps.data.ts` is the live source for stamps.
- A **Trial** value is a starting point for Joe's tuning. An **Agreed** line is a decision.
- **Mode fit is a testing shortlist only.** The Ranked roster is not decided (Joe, 22 December 2026). Nothing in Mode fit is a build instruction.
- The five staged designs (Gemstone, Coral Pop, Rainbow Bridge, Outpost, Iron Wall) show Stage 1 and Stage 2. Pipeline, Safe Cracker, Colour Flood and Integer Pyramid show a version to test and a fallback.
- These pages authorise no code, checks, artwork, merges or releases by themselves. A later decision is added to the game's own page with its date.

## Pages

| Category | Game | Type id | Page |
|---|---|---|---|
| Puzzles · Word | Slider | `wordslide` | [games/wordslide.md](games/wordslide.md) |
| Puzzles · Word | Roundabout | `letterwheel` | [games/letterwheel.md](games/letterwheel.md) |
| Puzzles · Word | Lookout | `wordsearch` | [games/wordsearch.md](games/wordsearch.md) |
| Puzzles · Word | Strikeout | `strikeout` | [games/strikeout.md](games/strikeout.md) |
| Puzzles · Word | Swapword | `swapword` | [games/swapword.md](games/swapword.md) |
| Puzzles · Word | Interlock | `tilegrid` | [games/tilegrid.md](games/tilegrid.md) |
| Puzzles · Word | Forage | `wordhunt` | [games/wordhunt.md](games/wordhunt.md) |
| Puzzles · Word | Nucleus | `wordsmith` | [games/wordsmith.md](games/wordsmith.md) |
| Puzzles · Word | Word Thief | `wordthief` | [games/wordthief.md](games/wordthief.md) |
| Puzzles · Number | Checkout | `checkout` | [games/checkout.md](games/checkout.md) |
| Puzzles · Number | Kakuro | `kakuro` | [games/kakuro.md](games/kakuro.md) |
| Puzzles · Number | Ballpark | `numline` | [games/numline.md](games/numline.md) |
| Puzzles · Number | Counterweight | `balance` | [games/balance.md](games/balance.md) |
| Puzzles · Number | Integer Pyramid | `numpyramid` | [games/numpyramid.md](games/numpyramid.md) |
| Puzzles · Number | Exact | `target` | [games/target.md](games/target.md) |
| Puzzles · Attention | Double Take | `spotdiff` | [games/spotdiff.md](games/spotdiff.md) |
| Puzzles · Attention | Matchmaker | `pairmatch` | [games/pairmatch.md](games/pairmatch.md) |
| Puzzles · Attention | Labyrinth | `maze` | [games/maze.md](games/maze.md) |
| Puzzles · Attention | Bomb Defusal | `bomb` | [games/bomb.md](games/bomb.md) |
| Puzzles · Attention | Common Ground | `commonground` | [games/commonground.md](games/commonground.md) |
| Puzzles · Attention | Three Cups | `cups` | [games/cups.md](games/cups.md) |
| Puzzles · Attention | Landing Lights | `landing` | [games/landing.md](games/landing.md) |
| Puzzles · Pattern | Heave | `push` | [games/push.md](games/push.md) |
| Puzzles · Pattern | Topsy-Turvy | `gravity` | [games/gravity.md](games/gravity.md) |
| Puzzles · Pattern | Pipeline | `pipes` | [games/pipes.md](games/pipes.md) |
| Puzzles · Pattern | Tessellate | `blockparty` | [games/blockparty.md](games/blockparty.md) |
| Puzzles · Pattern | Gridlock | `unblock` | [games/unblock.md](games/unblock.md) |
| Puzzles · Pattern | Skid | `iceslide` | [games/iceslide.md](games/iceslide.md) |
| Puzzles · Pattern | Lightbender | `laser` | [games/laser.md](games/laser.md) |
| Puzzles · Pattern | Chroma Lines | `flow` | [games/flow.md](games/flow.md) |
| Puzzles · Pattern | Trio | `trio` | [games/trio.md](games/trio.md) |
| Puzzles · Pattern | Blueprint | `blueprint` | [games/blueprint.md](games/blueprint.md) |
| Puzzles · Pattern | Untangle | `untangle` | [games/untangle.md](games/untangle.md) |
| Puzzles · Pattern | Turntable | `rings` | [games/rings.md](games/rings.md) |
| Puzzles · Logic | Tents and Trees | `tents` | [games/tents.md](games/tents.md) |
| Puzzles · Logic | Lamplighter | `lightup` | [games/lightup.md](games/lightup.md) |
| Puzzles · Logic | Trail | `trail` | [games/trail.md](games/trail.md) |
| Puzzles · Logic | Island Link | `bridges` | [games/bridges.md](games/bridges.md) |
| Puzzles · Logic | Shikaku | `shikaku` | [games/shikaku.md](games/shikaku.md) |
| Puzzles · Logic | Mosaic | `nonogram` | [games/nonogram.md](games/nonogram.md) |
| Puzzles · Logic | Minefield | `minesweeper` | [games/minesweeper.md](games/minesweeper.md) |
| Puzzles · Logic | Box Six | `sudoku` | [games/sudoku.md](games/sudoku.md) |
| Puzzles · Logic | Safe Cracker | `safe` | [games/safe.md](games/safe.md) |
| Puzzles · Logic | Polypotions | `tubes` | [games/tubes.md](games/tubes.md) |
| Puzzles · Logic | Regions | `fillomino` | [games/fillomino.md](games/fillomino.md) |
| Puzzles · Logic | Loopline | `fences` | [games/fences.md](games/fences.md) |
| Puzzles · Logic | Hanoi | `tower` | [games/tower.md](games/tower.md) |
| Puzzles · Logic | Colour Flood | `flood` | [games/flood.md](games/flood.md) |
| Puzzles · Logic | Crowns | `queens` | [games/queens.md](games/queens.md) |
| Puzzles · Logic | Round Trip | `roundtrip` | [games/roundtrip.md](games/roundtrip.md) |
| Puzzles · Logic | Codebreaker | `codebreaker` | [games/codebreaker.md](games/codebreaker.md) |
| Puzzles · Logic | Ball Tracker | `balltrack` | [games/balltrack.md](games/balltrack.md) |
| Puzzles · Speed | Bonk | `whack` | [games/whack.md](games/whack.md) |
| Puzzles · Speed | Ascend | `numhunt` | [games/numhunt.md](games/numhunt.md) |
| Puzzles · Speed | Don’t Break the Chain | `chain` | [games/chain.md](games/chain.md) |
| Puzzles · Speed | Pull! | `clayshoot` | [games/clayshoot.md](games/clayshoot.md) |
| Puzzles · Speed | Tenfall | `tendrop` | [games/tendrop.md](games/tendrop.md) |
| Puzzles · Speed | Snap | `snap` | [games/snap.md](games/snap.md) |
| Puzzles · Speed | Hundred Metres | `sprint` | [games/sprint.md](games/sprint.md) |
| Puzzles · Speed | True Colours | `truecolours` | [games/truecolours.md](games/truecolours.md) |
| Arcade · Strategy | Gemstone | `matchup` | [games/matchup.md](games/matchup.md) |
| Arcade · Strategy | Coral Pop | `bubble` | [games/bubble.md](games/bubble.md) |
| Arcade · Strategy | Rainbow Bridge | `inkbridge` | [games/inkbridge.md](games/inkbridge.md) |
| Arcade · Strategy | Tilt | `tilt` | [games/tilt.md](games/tilt.md) |
| Arcade · Strategy | Outpost | `outpost` | [games/outpost.md](games/outpost.md) |
| Arcade · Joulz | The Storm | `storm` | [games/storm.md](games/storm.md) |
| Arcade · Joulz | Charge & Bank | `chargebank` | [games/chargebank.md](games/chargebank.md) |
| Arcade · Joulz | Circuit Duel | `circuit` | [games/circuit.md](games/circuit.md) |
| Arcade · Joulz | The Divide | `divide` | [games/divide.md](games/divide.md) |
| Arcade · Joulz | The Reactor | `reactor` | [games/reactor.md](games/reactor.md) |
| Arcade · Action | High Rise | `skyline` | [games/skyline.md](games/skyline.md) |
| Arcade · Action | Roofbound | `flip` | [games/flip.md](games/flip.md) |
| Arcade · Action | Moon Climb | `ricochet` | [games/ricochet.md](games/ricochet.md) |
| Arcade · Action | Orbit | `orbit` | [games/orbit.md](games/orbit.md) |
| Arcade · Action | Iron Wall | `bastion` | [games/bastion.md](games/bastion.md) |
| Arcade · Action | Grappler | `swing` | [games/swing.md](games/swing.md) |
| Arcade · Action | Night Shift | `nightshift` | [games/nightshift.md](games/nightshift.md) |
| Arcade · Action | Vertigo | `vertigo` | [games/vertigo.md](games/vertigo.md) |
| Arcade · Action | Swerve | `swerve` | [games/swerve.md](games/swerve.md) |
| Arcade · Action | One Bolt | `onebolt` | [games/onebolt.md](games/onebolt.md) |
| Arcade · Action | Past Lives | `pastlives` | [games/pastlives.md](games/pastlives.md) |
| Arcade · Action | Return to Sender | `sender` | [games/sender.md](games/sender.md) |
| Arcade · Retro | Gold Rush | `goldrush` | [games/goldrush.md](games/goldrush.md) |
| Arcade · Retro | Touchdown | `touchdown` | [games/touchdown.md](games/touchdown.md) |
| Arcade · Retro | Blockzone | `blockfall` | [games/blockfall.md](games/blockfall.md) |
| Arcade · Retro | Breaker | `breaker` | [games/breaker.md](games/breaker.md) |
| Arcade · Retro | Meteor | `snake` | [games/snake.md](games/snake.md) |
| Arcade · Retro | Hover | `hover` | [games/hover.md](games/hover.md) |
| Arcade · Retro | Spacewalk | `cross` | [games/cross.md](games/cross.md) |
| Arcade · Retro | Wavefront | `wavefront` | [games/wavefront.md](games/wavefront.md) |
| Arcade · Retro | Rally | `rally` | [games/rally.md](games/rally.md) |
| Arcade · Retro | Fission | `burst` | [games/burst.md](games/burst.md) |
| Arcade · Retro | Tempo | `beat` | [games/beat.md](games/beat.md) |
| Arcade · Retro | Pinball | `pinball` | [games/pinball.md](games/pinball.md) |
| Arcade · Sports | Apex | `racing` | [games/racing.md](games/racing.md) |
| Arcade · Sports | Crazy Golf | `minigolf` | [games/minigolf.md](games/minigolf.md) |
| Arcade · Sports | Curl Champ | `curling` | [games/curling.md](games/curling.md) |
| Arcade · Sports | Cue Ball | `pool` | [games/pool.md](games/pool.md) |
| Arcade · Sports | Downhill | `downhill` | [games/downhill.md](games/downhill.md) |
| Arcade · Sports | Slipstream | `slipstream` | [games/slipstream.md](games/slipstream.md) |
| Arcade · Sports | Puck Rush | `puckrush` | [games/puckrush.md](games/puckrush.md) |
| Arcade · Sports | All-Rounder | `allrounder` | [games/allrounder.md](games/allrounder.md) |
| Arcade · Sports | Ringer | `alleyroll` | [games/alleyroll.md](games/alleyroll.md) |
| Arcade · Sports | Swish | `bintoss` | [games/bintoss.md](games/bintoss.md) |
| Arcade · Sports | Flightpath | `bullseye` | [games/bullseye.md](games/bullseye.md) |
| Arcade · Sports | Home Run | `homerun` | [games/homerun.md](games/homerun.md) |
| Arcade · Sports | Top Bins | `freekick` | [games/freekick.md](games/freekick.md) |
| Arcade · Cards & Board | Five Hands | `fivehands` | [games/fivehands.md](games/fivehands.md) |
| Arcade · Cards & Board | Summit | `tripeaks` | [games/tripeaks.md](games/tripeaks.md) |
| Arcade · Cards & Board | Mahjong Solitaire | `mahjong` | [games/mahjong.md](games/mahjong.md) |
| Arcade · Cards & Board | Free Cell | `freecell` | [games/freecell.md](games/freecell.md) |
| Arcade · Cards & Board | Rummy Rush | `rummy` | [games/rummy.md](games/rummy.md) |
| Arcade · Cards & Board | Hit Me | `hitme` | [games/hitme.md](games/hitme.md) |
| Retirement | Flash | `reaction` | [games/reaction.md](games/reaction.md) |
