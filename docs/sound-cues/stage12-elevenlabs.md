# Stage 12: each game's signature and finish sounds (for Joe to record)

Stage 12's identity slot (`src/lib/gameIdentity/`, PR 1) gives every active game two sound slots: `<game>.signature`, a
short sound that is the game's own (its intro title and its perfect moment), and `<game>.finish`, the sound of its designed
finish after the score is locked. Both are in `src/lib/fx/manifest.ts` with `url: null`, so they are **silent until Joe
records them** and nothing plays them yet: the family PRs (F1–F6) fire them from the finish and the perfect moment. The
eleven Word games and Grappler and Apex that already had a `.finish` slot keep it (and its file) and get only the
signature.

Recording brief (ElevenLabs, as the earlier batches): signature 0.5–0.8 s, a short, recognisable motif in the game's own
material (a tile click for Word, a chime for Number, a pixel arpeggio for Retro, felt and card for Cards & Board); finish
1–1.2 s, a resolving phrase that ends cleanly (never a "fail" sting: the finish celebrates what was achieved). Levelled
to the library's median for their length (`docs/sound-cues/levels-nov-2026.md`), mono, 44.1 kHz.

| Cue | Game | Trigger | Plays today | Per round | Length |
|---|---|---|---|---|---|
| `balance.signature` | Counterweight | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `balance.finish` | Counterweight | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `balltrack.signature` | Ball Tracker | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `balltrack.finish` | Ball Tracker | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `rings.signature` | Turntable | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `rings.finish` | Turntable | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `bastion.signature` | Iron Wall | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `bastion.finish` | Iron Wall | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `beat.signature` | Tempo | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `beat.finish` | Tempo | The RUN BANKED marquee opens (stage 12 F4: every run that ends without the game's perfect banner) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `blockfall.signature` | Blockzone | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `blockfall.finish` | Blockzone | The RUN BANKED marquee opens on a run with no lines (stage 12 F4; otherwise `blockfall.linesCount` plays) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `blockparty.signature` | Tessellate | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `blockparty.finish` | Tessellate | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `bomb.signature` | Bomb Defusal | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `bomb.finish` | Bomb Defusal | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `breaker.signature` | Breaker | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `breaker.finish` | Breaker | The RUN BANKED marquee opens (stage 12 F4: every run that ends without the game's perfect banner) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `bridges.signature` | Island Link | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `bridges.finish` | Island Link | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `landing.signature` | Landing Lights | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `landing.finish` | Landing Lights | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `onematch.signature` | One Match | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `onematch.finish` | One Match | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `tightfit.signature` | Tight Fit | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tightfit.finish` | Tight Fit | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `bubble.signature` | Coral Pop | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `bubble.finish` | Coral Pop | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `burst.signature` | Fission | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `burst.finish` | Fission | The RUN BANKED marquee opens (stage 12 F4: every run that ends without the game's perfect banner) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `chain.signature` | Don’t Break the Chain | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `chain.finish` | Don’t Break the Chain | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `checkout.signature` | Checkout | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `checkout.finish` | Checkout | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `clayshoot.signature` | Pull! | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `clayshoot.finish` | Pull! | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `codeword.signature` | Cryptogrid | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `countup.signature` | Tally | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `countup.finish` | Tally | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `cross.signature` | Spacewalk | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `cross.finish` | Spacewalk | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `cups.signature` | Three Cups | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `cups.finish` | Three Cups | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `curling.signature` | Curl Champ | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `curling.finish` | Curl Champ | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `puckrush.signature` | Puck Rush | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `puckrush.finish` | Puck Rush | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `vertigo.signature` | Vertigo | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `vertigo.finish` | Vertigo | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `touchdown.signature` | Touchdown | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `touchdown.finish` | Touchdown | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `fragile.signature` | Fragile | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `fragile.finish` | Fragile | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `bringdown.signature` | Bring It Down | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `bringdown.finish` | Bring It Down | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `swallow.signature` | Swallow the Sun | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `swallow.finish` | Swallow the Sun | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `flail.signature` | Flail | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `flail.finish` | Flail | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `equation.signature` | Operator | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `equation.finish` | Operator | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `fences.signature` | Loopline | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `fences.finish` | Loopline | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `queens.signature` | Crowns | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `queens.finish` | Crowns | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `commonground.signature` | Common Ground | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `commonground.finish` | Common Ground | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `roundtrip.signature` | Round Trip | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `roundtrip.finish` | Round Trip | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `truecolours.signature` | True Colours | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `truecolours.finish` | True Colours | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `fillomino.signature` | Regions | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `fillomino.finish` | Regions | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `fivehands.signature` | Five Hands | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `fivehands.finish` | Five Hands | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `flip.signature` | Roofbound | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `flip.finish` | Roofbound | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `flood.signature` | Colour Flood | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `flood.finish` | Colour Flood | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `flow.signature` | Chroma Lines | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `flow.finish` | Chroma Lines | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `freecell.signature` | Free Cell | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `freecell.finish` | Free Cell | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `freekick.signature` | Top Bins | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `freekick.finish` | Top Bins | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `gravity.signature` | Topsy-Turvy | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `gravity.finish` | Topsy-Turvy | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `homerun.signature` | Home Run | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `homerun.finish` | Home Run | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `alleyroll.signature` | Ringer | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `alleyroll.finish` | Ringer | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `bintoss.signature` | Swish | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `bintoss.finish` | Swish | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `bullseye.signature` | Flightpath | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `bullseye.finish` | Flightpath | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `swerve.signature` | Swerve | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `swerve.finish` | Swerve | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `hover.signature` | Hover | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `hover.finish` | Hover | The RUN BANKED marquee opens (stage 12 F4: every run that ends without the game's perfect banner) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `iceslide.signature` | Skid | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `iceslide.finish` | Skid | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `inkbridge.signature` | Rainbow Bridge | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `inkbridge.finish` | Rainbow Bridge | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `kakuro.signature` | Kakuro | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `kakuro.finish` | Kakuro | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `laser.signature` | Lightbender | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `laser.finish` | Lightbender | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `letterwheel.signature` | Roundabout | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `lightup.signature` | Lamplighter | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `lightup.finish` | Lamplighter | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `mahjong.signature` | Mahjong Solitaire | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `mahjong.finish` | Mahjong Solitaire | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `matchup.signature` | Gemstone | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `matchup.finish` | Gemstone | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `maze.signature` | Labyrinth | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `maze.finish` | Labyrinth | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `measure.signature` | Brimful | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `measure.finish` | Brimful | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `minesweeper.signature` | Minefield | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `minesweeper.finish` | Minefield | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `minigolf.signature` | Crazy Golf | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `minigolf.finish` | Crazy Golf | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `nonogram.signature` | Mosaic | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `nonogram.finish` | Mosaic | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `numhunt.signature` | Ascend | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `numhunt.finish` | Ascend | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `numline.signature` | Ballpark | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `numline.finish` | Ballpark | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `numpyramid.signature` | Integer Pyramid | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `numpyramid.finish` | Integer Pyramid | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `orbit.signature` | Orbit | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `orbit.finish` | Orbit | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `pairmatch.signature` | Matchmaker | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `pairmatch.finish` | Matchmaker | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `pinball.signature` | Pinball | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `pinball.finish` | Pinball | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `pipes.signature` | Pipeline | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `pipes.finish` | Pipeline | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `pool.signature` | Cue Ball | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `pool.finish` | Cue Ball | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `push.signature` | Heave | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `push.finish` | Heave | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `pyramid.signature` | Thirteen | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `pyramid.finish` | Thirteen | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `racing.signature` | Apex | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `downhill.signature` | Downhill | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `slipstream.signature` | Slipstream | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `goldrush.signature` | Gold Rush | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `goldrush.finish` | Gold Rush | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `rally.signature` | Rally | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `rally.finish` | Rally | The RUN BANKED marquee opens (stage 12 F4: every run that ends without the game's perfect banner) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `reaction.signature` | Flash | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `reaction.finish` | Flash | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `reactor.signature` | The Reactor | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `reactor.finish` | The Reactor | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `ricochet.signature` | Moon Climb | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `ricochet.finish` | Moon Climb | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `rummy.signature` | Rummy Rush | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `rummy.finish` | Rummy Rush | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `sprint.signature` | Hundred Metres | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `safe.signature` | Safe Cracker | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `safe.finish` | Safe Cracker | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `codebreaker.signature` | Codebreaker | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `codebreaker.finish` | Codebreaker | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `blueprint.signature` | Blueprint | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `blueprint.finish` | Blueprint | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `untangle.signature` | Untangle | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `untangle.finish` | Untangle | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `shikaku.signature` | Shikaku | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `shikaku.finish` | Shikaku | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `skyline.signature` | High Rise | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `skyline.finish` | High Rise | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `snake.signature` | Meteor | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `snake.finish` | Meteor | The RUN BANKED marquee opens (stage 12 F4: every run that ends without the game's perfect banner) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `spotdiff.signature` | Double Take | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `spotdiff.finish` | Double Take | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `strikeout.signature` | Strikeout | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `sudoku.signature` | Box Six | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `sudoku.finish` | Box Six | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `swapword.signature` | Swapword | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `swing.signature` | Grappler | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `symscan.signature` | Eagle Eye | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `symscan.finish` | Eagle Eye | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `target.signature` | Exact | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `target.finish` | Exact | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `tendrop.signature` | Tenfall | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tendrop.finish` | Tenfall | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `tents.signature` | Tents and Trees | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tents.finish` | Tents and Trees | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `tilegrid.signature` | Interlock | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tilt.signature` | Tilt | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tilt.finish` | Tilt | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `tower.signature` | Hanoi | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tower.finish` | Hanoi | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `trail.signature` | Trail | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `trail.finish` | Trail | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `tripeaks.signature` | Summit | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tripeaks.finish` | Summit | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `tubes.signature` | Polypotions | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `tubes.finish` | Polypotions | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `unblock.signature` | Gridlock | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `unblock.finish` | Gridlock | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `wavefront.signature` | Wavefront | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `wavefront.finish` | Wavefront | The RUN BANKED marquee opens (stage 12 F4: every run that ends without the game's perfect banner) | `shared.celebrate.streak` until recorded | 0–1 | 1200 ms |
| `whack.signature` | Bonk | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `whack.finish` | Bonk | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `wordhunt.signature` | Forage | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `wordsearch.signature` | Lookout | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `wordslide.signature` | Slider | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `wordsmith.signature` | Nucleus | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `nightshift.signature` | Night Shift | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `nightshift.finish` | Night Shift | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `outpost.signature` | Outpost | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `outpost.finish` | Outpost | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `pastlives.signature` | Past Lives | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `pastlives.finish` | Past Lives | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
| `sender.signature` | Return to Sender | The game's own short signature: the intro's title and its perfect moment (stage 12 identity slot) | silent until recorded | 0–1 | 800 ms |
| `sender.finish` | Return to Sender | The game's designed finish, after the score is locked (stage 12 identity slot) | silent until recorded | 0–1 | 1200 ms |
