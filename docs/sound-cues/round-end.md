# Round-end sound cues (December 2026 looks build)

Three slots a game, in `src/lib/fx/roundEndSlots.ts` with `url: null` until a file exists. The shared round end
(`src/lib/roundEnd/run.ts`) dispatches them as the finish and the performance box begin, only for a game that has
registered its own; `docs/build-dec-2026/README.md` is the guide. Presentation only.

| Cue | When | Stands in today | Suggested length |
| --- | --- | --- | --- |
| `alleyroll.finish.win` | Ringer: its win finish begins | silent until recorded | 3 s |
| `alleyroll.finish.loss` | Ringer: its loss finish begins | silent until recorded | 3 s |
| `alleyroll.box` | Ringer: its performance box arrives | silent until recorded | 0.6 s |
| `balance.finish.win` | Counterweight: its win finish begins | silent until recorded | 3 s |
| `balance.finish.loss` | Counterweight: its loss finish begins | silent until recorded | 3 s |
| `balance.box` | Counterweight: its performance box arrives | silent until recorded | 0.6 s |
| `balltrack.finish.win` | Ball Tracker: its win finish begins | silent until recorded | 3 s |
| `balltrack.finish.loss` | Ball Tracker: its loss finish begins | silent until recorded | 3 s |
| `balltrack.box` | Ball Tracker: its performance box arrives | silent until recorded | 0.6 s |
| `bastion.finish.win` | Iron Wall: its win finish begins | silent until recorded | 3 s |
| `bastion.finish.loss` | Iron Wall: its loss finish begins | silent until recorded | 3 s |
| `bastion.box` | Iron Wall: its performance box arrives | silent until recorded | 0.6 s |
| `beat.finish.win` | Tempo: its win finish begins | silent until recorded | 3 s |
| `beat.finish.loss` | Tempo: its loss finish begins | silent until recorded | 3 s |
| `beat.box` | Tempo: its performance box arrives | silent until recorded | 0.6 s |
| `bintoss.finish.win` | Swish: its win finish begins | silent until recorded | 3 s |
| `bintoss.finish.loss` | Swish: its loss finish begins | silent until recorded | 3 s |
| `bintoss.box` | Swish: its performance box arrives | silent until recorded | 0.6 s |
| `blockfall.finish.win` | Blockzone: its win finish begins | silent until recorded | 3 s |
| `blockfall.finish.loss` | Blockzone: its loss finish begins | silent until recorded | 3 s |
| `blockfall.box` | Blockzone: its performance box arrives | silent until recorded | 0.6 s |
| `blockparty.finish.win` | Tessellate: its win finish begins | silent until recorded | 3 s |
| `blockparty.finish.loss` | Tessellate: its loss finish begins | silent until recorded | 3 s |
| `blockparty.box` | Tessellate: its performance box arrives | silent until recorded | 0.6 s |
| `blueprint.finish.win` | Blueprint: its win finish begins | silent until recorded | 3 s |
| `blueprint.finish.loss` | Blueprint: its loss finish begins | silent until recorded | 3 s |
| `blueprint.box` | Blueprint: its performance box arrives | silent until recorded | 0.6 s |
| `bomb.finish.win` | Bomb Defusal: its win finish begins | silent until recorded | 3 s |
| `bomb.finish.loss` | Bomb Defusal: its loss finish begins | silent until recorded | 3 s |
| `bomb.box` | Bomb Defusal: its performance box arrives | silent until recorded | 0.6 s |
| `breaker.finish.win` | Breaker: its win finish begins | silent until recorded | 3 s |
| `breaker.finish.loss` | Breaker: its loss finish begins | silent until recorded | 3 s |
| `breaker.box` | Breaker: its performance box arrives | silent until recorded | 0.6 s |
| `bridges.finish.win` | Island Link: its win finish begins | silent until recorded | 3 s |
| `bridges.finish.loss` | Island Link: its loss finish begins | silent until recorded | 3 s |
| `bridges.box` | Island Link: its performance box arrives | silent until recorded | 0.6 s |
| `bubble.finish.win` | Coral Pop: its win finish begins | silent until recorded | 3 s |
| `bubble.finish.loss` | Coral Pop: its loss finish begins | silent until recorded | 3 s |
| `bubble.box` | Coral Pop: its performance box arrives | silent until recorded | 0.6 s |
| `bullseye.finish.win` | Flightpath: its win finish begins | silent until recorded | 3 s |
| `bullseye.finish.loss` | Flightpath: its loss finish begins | silent until recorded | 3 s |
| `bullseye.box` | Flightpath: its performance box arrives | silent until recorded | 0.6 s |
| `burst.finish.win` | Fission: its win finish begins | silent until recorded | 3 s |
| `burst.finish.loss` | Fission: its loss finish begins | silent until recorded | 3 s |
| `burst.box` | Fission: its performance box arrives | silent until recorded | 0.6 s |
| `chain.finish.win` | Don’t Break the Chain: its win finish begins | silent until recorded | 3 s |
| `chain.finish.loss` | Don’t Break the Chain: its loss finish begins | silent until recorded | 3 s |
| `chain.box` | Don’t Break the Chain: its performance box arrives | silent until recorded | 0.6 s |
| `chargebank.finish.win` | Charge & Bank: its win finish begins | silent until recorded | 3 s |
| `chargebank.finish.loss` | Charge & Bank: its loss finish begins | silent until recorded | 3 s |
| `chargebank.box` | Charge & Bank: its performance box arrives | silent until recorded | 0.6 s |
| `checkout.finish.win` | Checkout: its win finish begins | silent until recorded | 3 s |
| `checkout.finish.loss` | Checkout: its loss finish begins | silent until recorded | 3 s |
| `checkout.box` | Checkout: its performance box arrives | silent until recorded | 0.6 s |
| `circuit.finish.win` | Circuit Duel: its win finish begins | silent until recorded | 3 s |
| `circuit.finish.loss` | Circuit Duel: its loss finish begins | silent until recorded | 3 s |
| `circuit.box` | Circuit Duel: its performance box arrives | silent until recorded | 0.6 s |
| `clayshoot.finish.win` | Pull!: its win finish begins | silent until recorded | 3 s |
| `clayshoot.finish.loss` | Pull!: its loss finish begins | silent until recorded | 3 s |
| `clayshoot.box` | Pull!: its performance box arrives | silent until recorded | 0.6 s |
| `codebreaker.finish.win` | Codebreaker: its win finish begins | silent until recorded | 3 s |
| `codebreaker.finish.loss` | Codebreaker: its loss finish begins | silent until recorded | 3 s |
| `codebreaker.box` | Codebreaker: its performance box arrives | silent until recorded | 0.6 s |
| `commonground.finish.win` | Common Ground: its win finish begins | silent until recorded | 3 s |
| `commonground.finish.loss` | Common Ground: its loss finish begins | silent until recorded | 3 s |
| `commonground.box` | Common Ground: its performance box arrives | silent until recorded | 0.6 s |
| `cross.finish.win` | Spacewalk: its win finish begins | silent until recorded | 3 s |
| `cross.finish.loss` | Spacewalk: its loss finish begins | silent until recorded | 3 s |
| `cross.box` | Spacewalk: its performance box arrives | silent until recorded | 0.6 s |
| `cups.finish.win` | Three Cups: its win finish begins | silent until recorded | 3 s |
| `cups.finish.loss` | Three Cups: its loss finish begins | silent until recorded | 3 s |
| `cups.box` | Three Cups: its performance box arrives | silent until recorded | 0.6 s |
| `curling.finish.win` | Curl Champ: its win finish begins | silent until recorded | 3 s |
| `curling.finish.loss` | Curl Champ: its loss finish begins | silent until recorded | 3 s |
| `curling.box` | Curl Champ: its performance box arrives | silent until recorded | 0.6 s |
| `divide.finish.win` | The Divide: its win finish begins | silent until recorded | 3 s |
| `divide.finish.loss` | The Divide: its loss finish begins | silent until recorded | 3 s |
| `divide.box` | The Divide: its performance box arrives | silent until recorded | 0.6 s |
| `onebolt.finish.win` | One Bolt: its win finish begins | silent until recorded | 3 s |
| `onebolt.finish.loss` | One Bolt: its loss finish begins | silent until recorded | 3 s |
| `onebolt.box` | One Bolt: its performance box arrives | silent until recorded | 0.6 s |
| `hitme.finish.win` | Hit Me: its win finish begins | silent until recorded | 3 s |
| `hitme.finish.loss` | Hit Me: its loss finish begins | silent until recorded | 3 s |
| `hitme.box` | Hit Me: its performance box arrives | silent until recorded | 0.6 s |
| `downhill.finish.win` | Downhill: its win finish begins | silent until recorded | 3 s |
| `downhill.finish.loss` | Downhill: its loss finish begins | silent until recorded | 3 s |
| `downhill.box` | Downhill: its performance box arrives | silent until recorded | 0.6 s |
| `fences.finish.win` | Loopline: its win finish begins | silent until recorded | 3 s |
| `fences.finish.loss` | Loopline: its loss finish begins | silent until recorded | 3 s |
| `fences.box` | Loopline: its performance box arrives | silent until recorded | 0.6 s |
| `fillomino.finish.win` | Regions: its win finish begins | silent until recorded | 3 s |
| `fillomino.finish.loss` | Regions: its loss finish begins | silent until recorded | 3 s |
| `fillomino.box` | Regions: its performance box arrives | silent until recorded | 0.6 s |
| `fivehands.finish.win` | Five Hands: its win finish begins | silent until recorded | 3 s |
| `fivehands.finish.loss` | Five Hands: its loss finish begins | silent until recorded | 3 s |
| `fivehands.box` | Five Hands: its performance box arrives | silent until recorded | 0.6 s |
| `flip.finish.win` | Roofbound: its win finish begins | silent until recorded | 3 s |
| `flip.finish.loss` | Roofbound: its loss finish begins | silent until recorded | 3 s |
| `flip.box` | Roofbound: its performance box arrives | silent until recorded | 0.6 s |
| `flood.finish.win` | Colour Flood: its win finish begins | silent until recorded | 3 s |
| `flood.finish.loss` | Colour Flood: its loss finish begins | silent until recorded | 3 s |
| `flood.box` | Colour Flood: its performance box arrives | silent until recorded | 0.6 s |
| `flow.finish.win` | Chroma Lines: its win finish begins | silent until recorded | 3 s |
| `flow.finish.loss` | Chroma Lines: its loss finish begins | silent until recorded | 3 s |
| `flow.box` | Chroma Lines: its performance box arrives | silent until recorded | 0.6 s |
| `freecell.finish.win` | Free Cell: its win finish begins | silent until recorded | 3 s |
| `freecell.finish.loss` | Free Cell: its loss finish begins | silent until recorded | 3 s |
| `freecell.box` | Free Cell: its performance box arrives | silent until recorded | 0.6 s |
| `freekick.finish.win` | Top Bins: its win finish begins | silent until recorded | 3 s |
| `freekick.finish.loss` | Top Bins: its loss finish begins | silent until recorded | 3 s |
| `freekick.box` | Top Bins: its performance box arrives | silent until recorded | 0.6 s |
| `goldrush.finish.win` | Gold Rush: its win finish begins | silent until recorded | 3 s |
| `goldrush.finish.loss` | Gold Rush: its loss finish begins | silent until recorded | 3 s |
| `goldrush.box` | Gold Rush: its performance box arrives | silent until recorded | 0.6 s |
| `gravity.finish.win` | Topsy-Turvy: its win finish begins | silent until recorded | 3 s |
| `gravity.finish.loss` | Topsy-Turvy: its loss finish begins | silent until recorded | 3 s |
| `gravity.box` | Topsy-Turvy: its performance box arrives | silent until recorded | 0.6 s |
| `homerun.finish.win` | Home Run: its win finish begins | silent until recorded | 3 s |
| `homerun.finish.loss` | Home Run: its loss finish begins | silent until recorded | 3 s |
| `homerun.box` | Home Run: its performance box arrives | silent until recorded | 0.6 s |
| `hover.finish.win` | Hover: its win finish begins | silent until recorded | 3 s |
| `hover.finish.loss` | Hover: its loss finish begins | silent until recorded | 3 s |
| `hover.box` | Hover: its performance box arrives | silent until recorded | 0.6 s |
| `iceslide.finish.win` | Skid: its win finish begins | silent until recorded | 3 s |
| `iceslide.finish.loss` | Skid: its loss finish begins | silent until recorded | 3 s |
| `iceslide.box` | Skid: its performance box arrives | silent until recorded | 0.6 s |
| `inkbridge.finish.win` | Rainbow Bridge: its win finish begins | silent until recorded | 3 s |
| `inkbridge.finish.loss` | Rainbow Bridge: its loss finish begins | silent until recorded | 3 s |
| `inkbridge.box` | Rainbow Bridge: its performance box arrives | silent until recorded | 0.6 s |
| `kakuro.finish.win` | Kakuro: its win finish begins | silent until recorded | 3 s |
| `kakuro.finish.loss` | Kakuro: its loss finish begins | silent until recorded | 3 s |
| `kakuro.box` | Kakuro: its performance box arrives | silent until recorded | 0.6 s |
| `landing.finish.win` | Landing Lights: its win finish begins | silent until recorded | 3 s |
| `landing.finish.loss` | Landing Lights: its loss finish begins | silent until recorded | 3 s |
| `landing.box` | Landing Lights: its performance box arrives | silent until recorded | 0.6 s |
| `onematch.finish.win` | One Match: its win finish begins | silent until recorded | 3 s |
| `onematch.finish.loss` | One Match: its loss finish begins | silent until recorded | 3 s |
| `onematch.box` | One Match: its performance box arrives | silent until recorded | 0.6 s |
| `tightfit.finish.win` | Tight Fit: its win finish begins | silent until recorded | 3 s |
| `tightfit.finish.loss` | Tight Fit: its loss finish begins | silent until recorded | 3 s |
| `tightfit.box` | Tight Fit: its performance box arrives | silent until recorded | 0.6 s |
| `laser.finish.win` | Lightbender: its win finish begins | silent until recorded | 3 s |
| `laser.finish.loss` | Lightbender: its loss finish begins | silent until recorded | 3 s |
| `laser.box` | Lightbender: its performance box arrives | silent until recorded | 0.6 s |
| `letterwheel.finish.win` | Roundabout: its win finish begins | silent until recorded | 3 s |
| `letterwheel.finish.loss` | Roundabout: its loss finish begins | silent until recorded | 3 s |
| `letterwheel.box` | Roundabout: its performance box arrives | silent until recorded | 0.6 s |
| `lightup.finish.win` | Lamplighter: its win finish begins | silent until recorded | 3 s |
| `lightup.finish.loss` | Lamplighter: its loss finish begins | silent until recorded | 3 s |
| `lightup.box` | Lamplighter: its performance box arrives | silent until recorded | 0.6 s |
| `mahjong.finish.win` | Mahjong Solitaire: its win finish begins | silent until recorded | 3 s |
| `mahjong.finish.loss` | Mahjong Solitaire: its loss finish begins | silent until recorded | 3 s |
| `mahjong.box` | Mahjong Solitaire: its performance box arrives | silent until recorded | 0.6 s |
| `matchup.finish.win` | Gemstone: its win finish begins | silent until recorded | 3 s |
| `matchup.finish.loss` | Gemstone: its loss finish begins | silent until recorded | 3 s |
| `matchup.box` | Gemstone: its performance box arrives | silent until recorded | 0.6 s |
| `maze.finish.win` | Labyrinth: its win finish begins | silent until recorded | 3 s |
| `maze.finish.loss` | Labyrinth: its loss finish begins | silent until recorded | 3 s |
| `maze.box` | Labyrinth: its performance box arrives | silent until recorded | 0.6 s |
| `minesweeper.finish.win` | Minefield: its win finish begins | silent until recorded | 3 s |
| `minesweeper.finish.loss` | Minefield: its loss finish begins | silent until recorded | 3 s |
| `minesweeper.box` | Minefield: its performance box arrives | silent until recorded | 0.6 s |
| `minigolf.finish.win` | Crazy Golf: its win finish begins | silent until recorded | 3 s |
| `minigolf.finish.loss` | Crazy Golf: its loss finish begins | silent until recorded | 3 s |
| `minigolf.box` | Crazy Golf: its performance box arrives | silent until recorded | 0.6 s |
| `nightshift.finish.win` | Night Shift: its win finish begins | silent until recorded | 3 s |
| `nightshift.finish.loss` | Night Shift: its loss finish begins | silent until recorded | 3 s |
| `nightshift.box` | Night Shift: its performance box arrives | silent until recorded | 0.6 s |
| `nonogram.finish.win` | Mosaic: its win finish begins | silent until recorded | 3 s |
| `nonogram.finish.loss` | Mosaic: its loss finish begins | silent until recorded | 3 s |
| `nonogram.box` | Mosaic: its performance box arrives | silent until recorded | 0.6 s |
| `numhunt.finish.win` | Ascend: its win finish begins | silent until recorded | 3 s |
| `numhunt.finish.loss` | Ascend: its loss finish begins | silent until recorded | 3 s |
| `numhunt.box` | Ascend: its performance box arrives | silent until recorded | 0.6 s |
| `numline.finish.win` | Ballpark: its win finish begins | silent until recorded | 3 s |
| `numline.finish.loss` | Ballpark: its loss finish begins | silent until recorded | 3 s |
| `numline.box` | Ballpark: its performance box arrives | silent until recorded | 0.6 s |
| `numpyramid.finish.win` | Integer Pyramid: its win finish begins | silent until recorded | 3 s |
| `numpyramid.finish.loss` | Integer Pyramid: its loss finish begins | silent until recorded | 3 s |
| `numpyramid.box` | Integer Pyramid: its performance box arrives | silent until recorded | 0.6 s |
| `orbit.finish.win` | Orbit: its win finish begins | silent until recorded | 3 s |
| `orbit.finish.loss` | Orbit: its loss finish begins | silent until recorded | 3 s |
| `orbit.box` | Orbit: its performance box arrives | silent until recorded | 0.6 s |
| `outpost.finish.win` | Outpost: its win finish begins | silent until recorded | 3 s |
| `outpost.finish.loss` | Outpost: its loss finish begins | silent until recorded | 3 s |
| `outpost.box` | Outpost: its performance box arrives | silent until recorded | 0.6 s |
| `pairmatch.finish.win` | Matchmaker: its win finish begins | silent until recorded | 3 s |
| `pairmatch.finish.loss` | Matchmaker: its loss finish begins | silent until recorded | 3 s |
| `pairmatch.box` | Matchmaker: its performance box arrives | silent until recorded | 0.6 s |
| `pinball.finish.win` | Pinball: its win finish begins | silent until recorded | 3 s |
| `pinball.finish.loss` | Pinball: its loss finish begins | silent until recorded | 3 s |
| `pinball.box` | Pinball: its performance box arrives | silent until recorded | 0.6 s |
| `pipes.finish.win` | Pipeline: its win finish begins | silent until recorded | 3 s |
| `pipes.finish.loss` | Pipeline: its loss finish begins | silent until recorded | 3 s |
| `pipes.box` | Pipeline: its performance box arrives | silent until recorded | 0.6 s |
| `pool.finish.win` | Cue Ball: its win finish begins | silent until recorded | 3 s |
| `pool.finish.loss` | Cue Ball: its loss finish begins | silent until recorded | 3 s |
| `pool.box` | Cue Ball: its performance box arrives | silent until recorded | 0.6 s |
| `puckrush.finish.win` | Puck Rush: its win finish begins | silent until recorded | 3 s |
| `puckrush.finish.loss` | Puck Rush: its loss finish begins | silent until recorded | 3 s |
| `puckrush.box` | Puck Rush: its performance box arrives | silent until recorded | 0.6 s |
| `push.finish.win` | Heave: its win finish begins | silent until recorded | 3 s |
| `push.finish.loss` | Heave: its loss finish begins | silent until recorded | 3 s |
| `push.box` | Heave: its performance box arrives | silent until recorded | 0.6 s |
| `queens.finish.win` | Crowns: its win finish begins | silent until recorded | 3 s |
| `queens.finish.loss` | Crowns: its loss finish begins | silent until recorded | 3 s |
| `queens.box` | Crowns: its performance box arrives | silent until recorded | 0.6 s |
| `racing.finish.win` | Apex: its win finish begins | silent until recorded | 3 s |
| `racing.finish.loss` | Apex: its loss finish begins | silent until recorded | 3 s |
| `racing.box` | Apex: its performance box arrives | silent until recorded | 0.6 s |
| `rally.finish.win` | Rally: its win finish begins | silent until recorded | 3 s |
| `rally.finish.loss` | Rally: its loss finish begins | silent until recorded | 3 s |
| `rally.box` | Rally: its performance box arrives | silent until recorded | 0.6 s |
| `reactor.finish.win` | The Reactor: its win finish begins | silent until recorded | 3 s |
| `reactor.finish.loss` | The Reactor: its loss finish begins | silent until recorded | 3 s |
| `reactor.box` | The Reactor: its performance box arrives | silent until recorded | 0.6 s |
| `ricochet.finish.win` | Moon Climb: its win finish begins | silent until recorded | 3 s |
| `ricochet.finish.loss` | Moon Climb: its loss finish begins | silent until recorded | 3 s |
| `ricochet.box` | Moon Climb: its performance box arrives | silent until recorded | 0.6 s |
| `rings.finish.win` | Turntable: its win finish begins | silent until recorded | 3 s |
| `rings.finish.loss` | Turntable: its loss finish begins | silent until recorded | 3 s |
| `rings.box` | Turntable: its performance box arrives | silent until recorded | 0.6 s |
| `roundtrip.finish.win` | Round Trip: its win finish begins | silent until recorded | 3 s |
| `roundtrip.finish.loss` | Round Trip: its loss finish begins | silent until recorded | 3 s |
| `roundtrip.box` | Round Trip: its performance box arrives | silent until recorded | 0.6 s |
| `rummy.finish.win` | Rummy Rush: its win finish begins | silent until recorded | 3 s |
| `rummy.finish.loss` | Rummy Rush: its loss finish begins | silent until recorded | 3 s |
| `rummy.box` | Rummy Rush: its performance box arrives | silent until recorded | 0.6 s |
| `safe.finish.win` | Safe Cracker: its win finish begins | silent until recorded | 3 s |
| `safe.finish.loss` | Safe Cracker: its loss finish begins | silent until recorded | 3 s |
| `safe.box` | Safe Cracker: its performance box arrives | silent until recorded | 0.6 s |
| `shikaku.finish.win` | Shikaku: its win finish begins | silent until recorded | 3 s |
| `shikaku.finish.loss` | Shikaku: its loss finish begins | silent until recorded | 3 s |
| `shikaku.box` | Shikaku: its performance box arrives | silent until recorded | 0.6 s |
| `skyline.finish.win` | High Rise: its win finish begins | silent until recorded | 3 s |
| `skyline.finish.loss` | High Rise: its loss finish begins | silent until recorded | 3 s |
| `skyline.box` | High Rise: its performance box arrives | silent until recorded | 0.6 s |
| `slipstream.finish.win` | Slipstream: its win finish begins | silent until recorded | 3 s |
| `slipstream.finish.loss` | Slipstream: its loss finish begins | silent until recorded | 3 s |
| `slipstream.box` | Slipstream: its performance box arrives | silent until recorded | 0.6 s |
| `snake.finish.win` | Meteor: its win finish begins | silent until recorded | 3 s |
| `snake.finish.loss` | Meteor: its loss finish begins | silent until recorded | 3 s |
| `snake.box` | Meteor: its performance box arrives | silent until recorded | 0.6 s |
| `snap.finish.win` | Snap: its win finish begins | silent until recorded | 3 s |
| `snap.finish.loss` | Snap: its loss finish begins | silent until recorded | 3 s |
| `snap.box` | Snap: its performance box arrives | silent until recorded | 0.6 s |
| `spotdiff.finish.win` | Double Take: its win finish begins | silent until recorded | 3 s |
| `spotdiff.finish.loss` | Double Take: its loss finish begins | silent until recorded | 3 s |
| `spotdiff.box` | Double Take: its performance box arrives | silent until recorded | 0.6 s |
| `sprint.finish.win` | Hundred Metres: its win finish begins | silent until recorded | 3 s |
| `sprint.finish.loss` | Hundred Metres: its loss finish begins | silent until recorded | 3 s |
| `sprint.box` | Hundred Metres: its performance box arrives | silent until recorded | 0.6 s |
| `storm.finish.win` | The Storm: its win finish begins | silent until recorded | 3 s |
| `storm.finish.loss` | The Storm: its loss finish begins | silent until recorded | 3 s |
| `storm.box` | The Storm: its performance box arrives | silent until recorded | 0.6 s |
| `strikeout.finish.win` | Strikeout: its win finish begins | silent until recorded | 3 s |
| `strikeout.finish.loss` | Strikeout: its loss finish begins | silent until recorded | 3 s |
| `strikeout.box` | Strikeout: its performance box arrives | silent until recorded | 0.6 s |
| `sudoku.finish.win` | Box Six: its win finish begins | silent until recorded | 3 s |
| `sudoku.finish.loss` | Box Six: its loss finish begins | silent until recorded | 3 s |
| `sudoku.box` | Box Six: its performance box arrives | silent until recorded | 0.6 s |
| `swapword.finish.win` | Swapword: its win finish begins | silent until recorded | 3 s |
| `swapword.finish.loss` | Swapword: its loss finish begins | silent until recorded | 3 s |
| `swapword.box` | Swapword: its performance box arrives | silent until recorded | 0.6 s |
| `swerve.finish.win` | Swerve: its win finish begins | silent until recorded | 3 s |
| `swerve.finish.loss` | Swerve: its loss finish begins | silent until recorded | 3 s |
| `swerve.box` | Swerve: its performance box arrives | silent until recorded | 0.6 s |
| `swing.finish.win` | Grappler: its win finish begins | silent until recorded | 3 s |
| `swing.finish.loss` | Grappler: its loss finish begins | silent until recorded | 3 s |
| `swing.box` | Grappler: its performance box arrives | silent until recorded | 0.6 s |
| `target.finish.win` | Exact: its win finish begins | silent until recorded | 3 s |
| `target.finish.loss` | Exact: its loss finish begins | silent until recorded | 3 s |
| `target.box` | Exact: its performance box arrives | silent until recorded | 0.6 s |
| `tendrop.finish.win` | Tenfall: its win finish begins | silent until recorded | 3 s |
| `tendrop.finish.loss` | Tenfall: its loss finish begins | silent until recorded | 3 s |
| `tendrop.box` | Tenfall: its performance box arrives | silent until recorded | 0.6 s |
| `tents.finish.win` | Tents and Trees: its win finish begins | silent until recorded | 3 s |
| `tents.finish.loss` | Tents and Trees: its loss finish begins | silent until recorded | 3 s |
| `tents.box` | Tents and Trees: its performance box arrives | silent until recorded | 0.6 s |
| `tilegrid.finish.win` | Interlock: its win finish begins | silent until recorded | 3 s |
| `tilegrid.finish.loss` | Interlock: its loss finish begins | silent until recorded | 3 s |
| `tilegrid.box` | Interlock: its performance box arrives | silent until recorded | 0.6 s |
| `tilt.finish.win` | Tilt: its win finish begins | silent until recorded | 3 s |
| `tilt.finish.loss` | Tilt: its loss finish begins | silent until recorded | 3 s |
| `tilt.box` | Tilt: its performance box arrives | silent until recorded | 0.6 s |
| `touchdown.finish.win` | Touchdown: its win finish begins | silent until recorded | 3 s |
| `touchdown.finish.loss` | Touchdown: its loss finish begins | silent until recorded | 3 s |
| `touchdown.box` | Touchdown: its performance box arrives | silent until recorded | 0.6 s |
| `fragile.finish.win` | Fragile: its win finish begins | silent until recorded | 3 s |
| `fragile.finish.loss` | Fragile: its loss finish begins | silent until recorded | 3 s |
| `fragile.box` | Fragile: its performance box arrives | silent until recorded | 0.6 s |
| `bringdown.finish.win` | Bring It Down: its win finish begins | silent until recorded | 3 s |
| `bringdown.finish.loss` | Bring It Down: its loss finish begins | silent until recorded | 3 s |
| `bringdown.box` | Bring It Down: its performance box arrives | silent until recorded | 0.6 s |
| `swallow.finish.win` | Swallow the Sun: its win finish begins | silent until recorded | 3.6 s |
| `swallow.finish.loss` | Swallow the Sun: its loss finish begins | silent until recorded | 2.8 s |
| `swallow.box` | Swallow the Sun: its performance box arrives | silent until recorded | 0.6 s |
| `flail.finish.win` | Flail: its win finish begins | silent until recorded | 3.4 s |
| `flail.finish.loss` | Flail: its loss finish begins | silent until recorded | 2.8 s |
| `flail.box` | Flail: its performance box arrives | silent until recorded | 0.6 s |
| `tower.finish.win` | Hanoi: its win finish begins | silent until recorded | 3 s |
| `tower.finish.loss` | Hanoi: its loss finish begins | silent until recorded | 3 s |
| `tower.box` | Hanoi: its performance box arrives | silent until recorded | 0.6 s |
| `trail.finish.win` | Trail: its win finish begins | silent until recorded | 3 s |
| `trail.finish.loss` | Trail: its loss finish begins | silent until recorded | 3 s |
| `trail.box` | Trail: its performance box arrives | silent until recorded | 0.6 s |
| `trio.finish.win` | Trio: its win finish begins | silent until recorded | 3 s |
| `trio.finish.loss` | Trio: its loss finish begins | silent until recorded | 3 s |
| `trio.box` | Trio: its performance box arrives | silent until recorded | 0.6 s |
| `tripeaks.finish.win` | Summit: its win finish begins | silent until recorded | 3 s |
| `tripeaks.finish.loss` | Summit: its loss finish begins | silent until recorded | 3 s |
| `tripeaks.box` | Summit: its performance box arrives | silent until recorded | 0.6 s |
| `truecolours.finish.win` | True Colours: its win finish begins | silent until recorded | 3 s |
| `truecolours.finish.loss` | True Colours: its loss finish begins | silent until recorded | 3 s |
| `truecolours.box` | True Colours: its performance box arrives | silent until recorded | 0.6 s |
| `tubes.finish.win` | Polypotions: its win finish begins | silent until recorded | 3 s |
| `tubes.finish.loss` | Polypotions: its loss finish begins | silent until recorded | 3 s |
| `tubes.box` | Polypotions: its performance box arrives | silent until recorded | 0.6 s |
| `unblock.finish.win` | Gridlock: its win finish begins | silent until recorded | 3 s |
| `unblock.finish.loss` | Gridlock: its loss finish begins | silent until recorded | 3 s |
| `unblock.box` | Gridlock: its performance box arrives | silent until recorded | 0.6 s |
| `untangle.finish.win` | Untangle: its win finish begins | silent until recorded | 3 s |
| `untangle.finish.loss` | Untangle: its loss finish begins | silent until recorded | 3 s |
| `untangle.box` | Untangle: its performance box arrives | silent until recorded | 0.6 s |
| `vertigo.finish.win` | Vertigo: its win finish begins | silent until recorded | 3 s |
| `vertigo.finish.loss` | Vertigo: its loss finish begins | silent until recorded | 3 s |
| `vertigo.box` | Vertigo: its performance box arrives | silent until recorded | 0.6 s |
| `wavefront.finish.win` | Wavefront: its win finish begins | silent until recorded | 3 s |
| `wavefront.finish.loss` | Wavefront: its loss finish begins | silent until recorded | 3 s |
| `wavefront.box` | Wavefront: its performance box arrives | silent until recorded | 0.6 s |
| `whack.finish.win` | Bonk: its win finish begins | silent until recorded | 3 s |
| `whack.finish.loss` | Bonk: its loss finish begins | silent until recorded | 3 s |
| `whack.box` | Bonk: its performance box arrives | silent until recorded | 0.6 s |
| `wordhunt.finish.win` | Forage: its win finish begins | silent until recorded | 3 s |
| `wordhunt.finish.loss` | Forage: its loss finish begins | silent until recorded | 3 s |
| `wordhunt.box` | Forage: its performance box arrives | silent until recorded | 0.6 s |
| `wordsearch.finish.win` | Lookout: its win finish begins | silent until recorded | 3 s |
| `wordsearch.finish.loss` | Lookout: its loss finish begins | silent until recorded | 3 s |
| `wordsearch.box` | Lookout: its performance box arrives | silent until recorded | 0.6 s |
| `wordslide.finish.win` | Slider: its win finish begins | silent until recorded | 3 s |
| `wordslide.finish.loss` | Slider: its loss finish begins | silent until recorded | 3 s |
| `wordslide.box` | Slider: its performance box arrives | silent until recorded | 0.6 s |
| `wordsmith.finish.win` | Nucleus: its win finish begins | silent until recorded | 3 s |
| `wordsmith.finish.loss` | Nucleus: its loss finish begins | silent until recorded | 3 s |
| `wordsmith.box` | Nucleus: its performance box arrives | silent until recorded | 0.6 s |
| `wordthief.finish.win` | Word Thief: its win finish begins | silent until recorded | 3 s |
| `wordthief.finish.loss` | Word Thief: its loss finish begins | silent until recorded | 3 s |
| `wordthief.box` | Word Thief: its performance box arrives | silent until recorded | 0.6 s |
| `pastlives.finish.win` | Past Lives: its win finish begins | silent until recorded | 3 s |
| `pastlives.finish.loss` | Past Lives: its loss finish begins | silent until recorded | 3 s |
| `pastlives.box` | Past Lives: its performance box arrives | silent until recorded | 0.6 s |
| `sender.finish.win` | Return to Sender: its win finish begins | silent until recorded | 3 s |
| `sender.finish.loss` | Return to Sender: its loss finish begins | silent until recorded | 3 s |
| `sender.box` | Return to Sender: its performance box arrives | silent until recorded | 0.6 s |
