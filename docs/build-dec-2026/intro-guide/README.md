# Intro and how to play plan, December 2026

One file for each game, for the session that rebuilds the tiles, intro demos and how to play pages. Each file has the how to play text, the staged demo plan, and the rules page lines that were wrong or missing, with the old and new line in full.

The code has 109 playable games (61 puzzles, 48 arcade). The agreed record has 108: the extra one is Flash, which the record retires. The 22 games already in `RETIRED_TYPES` have no file.

Nothing here has been played or recorded. The text was checked by reading each game's rules page, its code on the batch and its new look on the `claude/looks-<slug>-dec24` branch. Demo seconds are estimates.

## Decided by Joe, 24 December 2026

1. **Rules pages:** all 93 lines are applied to the 60 pages in `docs/gameplay/games/`, exactly as written in section 3 of each game file. None was left out. The "Old" lines quoted there are therefore no longer on the pages.
2. **Demo captions:** show each stage's short line under the demo.
3. **Thumb marks:** draw taps and swipe trails over demos only, never in play.
4. **Demo length:** use the longer staged length, 14 to 24 seconds, in place of today's 8 second loop.
5. **Levels:** build the Normal demo first for every game, then the Hard and Expert stages.
6. **New recordings:** record a new demo for every game.

Items 2 to 6 are for the later build session. Nothing in the app has changed yet.

Applying the lines also settles three questions about the signed looks: Roundabout has no crossing count, Nucleus has no refill mark and Flightpath has no summary after each set.

## Still open for Joe

These are about single games. Joe has not answered them yet.

| Game | Question | Recommended |
|---|---|---|
| Flash | Retire it in the code with this batch, as the record says? | Yes, before the tiles and guides are rebuilt |
| Common Ground | Lock after a wrong tap: 0.5 s in the signed picture, 0.8 s in the rules and the game | 0.8 s |
| Crowns | Tapping ✕ to clear it passes through a crown, and costs 5 points if that crown clashes | Make it free if the next tap clears it (a gameplay change, so it needs a new stamp) |
| Shikaku | The rules page leaves the cost of a wrong rectangle open. The game takes 5 points for each different one | Agree 5 |
| Colour Flood | Keep the locked colour being tested, or drop it? | Keep it until players have tried it |
| Pipeline | Turning a pipe back: your note says long press or swipe, the game uses a tap on its left half | Keep the left half |
| Blueprint | On a computer, the arrow keys don't turn with the platform | Turn them with it |
| Lamplighter | The signed picture ticks every 0 wall at the start. The game waits until the squares beside it are settled | Keep the game's way |
| Ringer | Does Expert keep its brass pin? | Keep it |
| Gemstone | Tray on Easy and Normal: 2 rows in the signed picture, 3 in the rules and the game | 3 rows |
| Coral Pop | Three special-shot places by the launcher never fill, because those shots aren't built | Hide them until they are |
| Coral Pop | The rules give Normal double roots and swinging sections. Neither is built | Leave them for Stage 2 and out of the text |
| Rainbow Bridge | The rules give Hard rotating obstacles and Expert chained launches. Neither is built | Leave them for Stage 2 and out of the text |
| Rainbow Bridge | Pot width on Hard and Expert: 48 and 42 in the build notes, 58 in the game | 58 |

## For the build session

- **Merge the look branches first.** The new lines describe the new screens, so they are wrong on the old ones.
- **Where the text lives:** mostly `src/lib/duel/instructions.ts`, with some games' lines in their own files. Each game file names the place. Search for the old line, as it may also appear in level text (`src/lib/levels/`) or in the caption of the intro's still picture (`src/puzzles/`).
- **The intro shows** the goal, one line and "Up to N points". The `?` help shows everything. A level with its own text uses its own first line in the intro.
- **After changing instructions** run `bun scripts/game-guide.ts`.
- **Lengths used here:** goal 60 characters, intro line 50, each bullet 110, caption 34. These are limits on the words, not a measured fit: check at 375 × 667 and 390 × 844. Longer help lines wrap.
- **Score text:** many games show Normal's times and targets at every level. The new lines give each level's figure.
- **Demos:** clips cut together and captions don't exist yet, so build those once for all games. Arcade demo length is `DEMO_LENGTH_TICKS` in `src/lib/arcade/introDemo.ts`.
- **Bomb Defusal:** `src/lib/duel/introDemo.functions.ts` refuses any demo that isn't version 3, so a new one won't play until that changes.
- **Word Thief:** `src/lib/duel/wordDemoStamps.ts` leaves it out, so an old demo could still play.
- **Safe Cracker:** its demo is still drawn on the old board.
- **Ball Tracker:** `src/lib/desktopKeys.ts` still lists the old arcade game's keys.
- **3D games:** a staged demo keeps only the touches and draws today's art, so a new 3D look (the final Captain, for one) needs no new recording. Record again only when a game's stamp or controls change.
- **Colour only:** the rules lines for True Colours, Landing Lights, Codebreaker and Topsy-Turvy are in their files. Gridlock and Chroma Lines need the same change and have it too.

## All games

"Lines" counts each old and new pair in the file. The rules page lines are all applied; the app text lines are for the build session.

| Category | Game | File | Status |
|---|---|---|---|
| Word | Nucleus | [wordsmith.md](wordsmith.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Word | Interlock | [tilegrid.md](tilegrid.md) | App text: 5 lines to change. Rules page: right. Demo: 4 stages, 19 s, new recording. |
| Word | Slider | [wordslide.md](wordslide.md) | App text: 4 lines to change. Rules page: right. Demo: 4 stages, 20 s, new recording. |
| Word | Forage | [wordhunt.md](wordhunt.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Word | Lookout | [wordsearch.md](wordsearch.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Word | Roundabout | [letterwheel.md](letterwheel.md) | App text: 6 lines to change. Rules page: 2 lines. Demo: 4 stages, 17 s, new recording. |
| Word | Strikeout | [strikeout.md](strikeout.md) | App text: 5 lines to change. Rules page: right. Demo: 5 stages, 20 s, new recording. |
| Word | Swapword | [swapword.md](swapword.md) | App text: 7 lines to change. Rules page: 3 lines. Demo: 4 stages, 18 s, new recording. |
| Word | Word Thief | [wordthief.md](wordthief.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Number | Counterweight | [balance.md](balance.md) | App text: 6 lines to change. Rules page: 2 lines. Demo: 4 stages, 19 s, new recording. |
| Number | Exact | [target.md](target.md) | App text: 4 lines to change. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Number | Integer Pyramid | [numpyramid.md](numpyramid.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 4 stages, 19 s, new recording. |
| Number | Checkout | [checkout.md](checkout.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 5 stages, 20 s, new recording. |
| Number | Ballpark | [numline.md](numline.md) | App text: 2 lines to change. Rules page: 1 line. Demo: 4 stages, 16 s, new recording. |
| Number | Kakuro | [kakuro.md](kakuro.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 5 stages, 19 s, new recording. |
| Speed | Flash | [reaction.md](reaction.md) | Retired by the agreed record, still playable in the code. No guide written. Question for Joe. |
| Speed | Ascend | [numhunt.md](numhunt.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 3 stages, 15 s, new recording. |
| Speed | Don’t Break the Chain | [chain.md](chain.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Speed | Bonk | [whack.md](whack.md) | App text: 6 lines to change. Rules page: right. Demo: 4 stages, 16 s, new recording. |
| Speed | Tenfall | [tendrop.md](tendrop.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Speed | Pull! | [clayshoot.md](clayshoot.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Speed | Snap | [snap.md](snap.md) | App text: 1 line to change. Rules page: right. Demo: 4 stages, 18 s, new recording. |
| Speed | Hundred Metres | [sprint.md](sprint.md) | App text: 3 lines to change. Rules page: 1 line. Demo: 4 stages, 17 s, new recording. |
| Speed | True Colours | [truecolours.md](truecolours.md) | App text: 3 lines to change. Rules page: 3 lines. Demo: 4 stages, 16 s, new recording. |
| Attention | Double Take | [spotdiff.md](spotdiff.md) | App text: right today. Rules page: right. Demo: 4 stages, 15 s, new recording. |
| Attention | Labyrinth | [maze.md](maze.md) | App text: 7 lines to change. Rules page: 3 lines. Demo: 4 stages, 17 s, new recording. |
| Attention | Bomb Defusal | [bomb.md](bomb.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 20 s, new recording. |
| Attention | Matchmaker | [pairmatch.md](pairmatch.md) | App text: right today. Rules page: 2 lines. Demo: 4 stages, 15 s, new recording. |
| Attention | Common Ground | [commonground.md](commonground.md) | App text: right today. Rules page: right. Demo: 4 stages, 14 s, new recording. Question for Joe. |
| Attention | Three Cups | [cups.md](cups.md) | App text: right today. Rules page: 1 line. Demo: 5 stages, 16 s, new recording. |
| Attention | Landing Lights | [landing.md](landing.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 20 s, new recording. |
| Pattern | Gridlock | [unblock.md](unblock.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 17 s, new recording. |
| Pattern | Tessellate | [blockparty.md](blockparty.md) | App text: 3 lines to change. Rules page: 2 lines. Demo: 5 stages, 18 s, new recording. |
| Pattern | Pipeline | [pipes.md](pipes.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 5 stages, 20 s, new recording. Question for Joe. |
| Pattern | Chroma Lines | [flow.md](flow.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 5 stages, 19 s, new recording. |
| Pattern | Skid | [iceslide.md](iceslide.md) | App text: 5 lines to change. Rules page: 3 lines. Demo: 5 stages, 18 s, new recording. |
| Pattern | Heave | [push.md](push.md) | App text: 7 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Pattern | Lightbender | [laser.md](laser.md) | App text: 5 lines to change. Rules page: 2 lines. Demo: 4 stages, 18 s, new recording. |
| Pattern | Topsy-Turvy | [gravity.md](gravity.md) | App text: 11 lines to change. Rules page: 3 lines. Demo: 4 stages, 17 s, new recording. |
| Pattern | Turntable | [rings.md](rings.md) | App text: 5 lines to change. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Pattern | Trio | [trio.md](trio.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Pattern | Blueprint | [blueprint.md](blueprint.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 5 stages, 20 s, new recording. Question for Joe. |
| Pattern | Untangle | [untangle.md](untangle.md) | App text: 2 lines to change. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Logic | Box Six | [sudoku.md](sudoku.md) | App text: 3 lines to change. Rules page: 2 lines. Demo: 4 stages, 17 s, new recording. |
| Logic | Hanoi | [tower.md](tower.md) | App text: 2 lines to change. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Logic | Polypotions | [tubes.md](tubes.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Logic | Safe Cracker | [safe.md](safe.md) | App text: 4 lines to change. Rules page: right. Demo: 4 stages, 18 s, new recording. |
| Logic | Mosaic | [nonogram.md](nonogram.md) | App text: right today. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Logic | Colour Flood | [flood.md](flood.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. Question for Joe. |
| Logic | Minefield | [minesweeper.md](minesweeper.md) | App text: 3 lines to change. Rules page: right. Demo: 4 stages, 16 s, new recording. |
| Logic | Tents and Trees | [tents.md](tents.md) | App text: 3 lines to change. Rules page: 3 lines. Demo: 4 stages, 17 s, new recording. |
| Logic | Shikaku | [shikaku.md](shikaku.md) | App text: 2 lines to change. Rules page: 1 line. Demo: 4 stages, 17 s, new recording. Question for Joe. |
| Logic | Lamplighter | [lightup.md](lightup.md) | App text: 1 line to change. Rules page: 2 lines. Demo: 4 stages, 17 s, new recording. Question for Joe. |
| Logic | Ball Tracker | [balltrack.md](balltrack.md) | App text: right today. Rules page: right. Demo: 4 stages, 16 s, new recording. |
| Logic | Trail | [trail.md](trail.md) | App text: 3 lines to change. Rules page: 2 lines. Demo: 4 stages, 17 s, new recording. |
| Logic | Loopline | [fences.md](fences.md) | App text: 3 lines to change. Rules page: right. Demo: 5 stages, 18 s, new recording. |
| Logic | Regions | [fillomino.md](fillomino.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 4 stages, 17 s, new recording. |
| Logic | Island Link | [bridges.md](bridges.md) | App text: 3 lines to change. Rules page: 2 lines. Demo: 4 stages, 17 s, new recording. |
| Logic | Crowns | [queens.md](queens.md) | App text: 4 lines to change. Rules page: 2 lines. Demo: 4 stages, 17 s, new recording. Question for Joe. |
| Logic | Round Trip | [roundtrip.md](roundtrip.md) | App text: 4 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Logic | Codebreaker | [codebreaker.md](codebreaker.md) | App text: 11 lines to change. Rules page: 2 lines. Demo: 5 stages, 19 s, new recording. |
| Strategy | Gemstone | [matchup.md](matchup.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 4 stages, 19 s, new recording. Question for Joe. |
| Strategy | Outpost | [outpost.md](outpost.md) | App text: 4 lines to change. Rules page: right. Demo: 4 stages, 20 s, new recording. |
| Strategy | Coral Pop | [bubble.md](bubble.md) | App text: 5 lines to change. Rules page: 2 lines. Demo: 4 stages, 17 s, new recording. Question for Joe. |
| Strategy | Rainbow Bridge | [inkbridge.md](inkbridge.md) | App text: 6 lines to change. Rules page: right. Demo: 4 stages, 20 s, new recording. Question for Joe. |
| Strategy | Tilt | [tilt.md](tilt.md) | App text: 5 lines to change. Rules page: right. Demo: 4 stages, 18 s, new recording. |
| Joulz | The Reactor | [reactor.md](reactor.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 5 stages, 22 s, new recording. |
| Joulz | The Storm | [storm.md](storm.md) | App text: 3 lines to change. Rules page: right. Demo: 5 stages, 20 s, new recording. |
| Joulz | Charge & Bank | [chargebank.md](chargebank.md) | App text: 5 lines to change. Rules page: right. Demo: 5 stages, 22 s, new recording. |
| Joulz | Circuit Duel | [circuit.md](circuit.md) | App text: 6 lines to change. Rules page: right. Demo: 4 stages, 20 s, new recording. |
| Joulz | The Divide | [divide.md](divide.md) | App text: 5 lines to change. Rules page: 2 lines. Demo: 4 stages, 22 s, new recording. |
| Action | Swerve | [swerve.md](swerve.md) | App text: 7 lines to change. Rules page: 4 lines. Demo: 5 stages, 21 s, new recording. |
| Action | High Rise | [skyline.md](skyline.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 4 stages, 18 s, new recording. |
| Action | Vertigo | [vertigo.md](vertigo.md) | App text: 5 lines to change. Rules page: 2 lines. Demo: 5 stages, 21 s, new recording. |
| Action | Moon Climb | [ricochet.md](ricochet.md) | App text: 4 lines to change. Rules page: right. Demo: 5 stages, 21 s, new recording. |
| Action | Iron Wall | [bastion.md](bastion.md) | App text: 4 lines to change. Rules page: 2 lines. Demo: 5 stages, 22 s, new recording. |
| Action | Roofbound | [flip.md](flip.md) | App text: 6 lines to change. Rules page: 1 line. Demo: 5 stages, 19 s, new recording. |
| Action | Orbit | [orbit.md](orbit.md) | App text: 4 lines to change. Rules page: right. Demo: 5 stages, 20 s, new recording. |
| Action | Grappler | [swing.md](swing.md) | App text: 5 lines to change. Rules page: right. Demo: 5 stages, 21 s, new recording. |
| Action | Night Shift | [nightshift.md](nightshift.md) | App text: 6 lines to change. Rules page: right. Demo: 5 stages, 21 s, new recording. |
| Retro | Hover | [hover.md](hover.md) | App text: 1 line to change. Rules page: right. Demo: 5 stages, 18 s, new recording. |
| Retro | Breaker | [breaker.md](breaker.md) | App text: 2 lines to change. Rules page: 1 line. Demo: 5 stages, 17 s, new recording. |
| Retro | Pinball | [pinball.md](pinball.md) | App text: right today. Rules page: right. Demo: 5 stages, 18 s, new recording. |
| Retro | Blockzone | [blockfall.md](blockfall.md) | App text: 4 lines to change. Rules page: right. Demo: 4 stages, 15 s, new recording. |
| Retro | Touchdown | [touchdown.md](touchdown.md) | App text: 5 lines to change. Rules page: right. Demo: 5 stages, 17 s, new recording. |
| Retro | Rally | [rally.md](rally.md) | App text: 3 lines to change. Rules page: right. Demo: 5 stages, 17 s, new recording. |
| Retro | Tempo | [beat.md](beat.md) | App text: 4 lines to change. Rules page: right. Demo: 5 stages, 17 s, new recording. |
| Retro | Meteor | [snake.md](snake.md) | App text: 5 lines to change. Rules page: right. Demo: 5 stages, 18 s, new recording. |
| Retro | Spacewalk | [cross.md](cross.md) | App text: 1 line to change. Rules page: right. Demo: 5 stages, 19 s, new recording. |
| Retro | Wavefront | [wavefront.md](wavefront.md) | App text: right today. Rules page: right. Demo: 4 stages, 16 s, new recording. |
| Retro | Fission | [burst.md](burst.md) | App text: 3 lines to change. Rules page: right. Demo: 4 stages, 16 s, new recording. |
| Retro | Gold Rush | [goldrush.md](goldrush.md) | App text: right today. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Sports | Swish | [bintoss.md](bintoss.md) | App text: 3 lines to change. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Sports | Flightpath | [bullseye.md](bullseye.md) | App text: 6 lines to change. Rules page: 2 lines. Demo: 4 stages, 19 s, new recording. |
| Sports | Home Run | [homerun.md](homerun.md) | App text: 6 lines to change. Rules page: right. Demo: 4 stages, 19 s, new recording. |
| Sports | Top Bins | [freekick.md](freekick.md) | App text: 4 lines to change. Rules page: right. Demo: 5 stages, 23 s, new recording. |
| Sports | Apex | [racing.md](racing.md) | App text: 5 lines to change. Rules page: 1 line. Demo: 5 stages, 23 s, new recording. |
| Sports | Crazy Golf | [minigolf.md](minigolf.md) | App text: 5 lines to change. Rules page: 2 lines. Demo: 4 stages, 19 s, new recording. |
| Sports | Cue Ball | [pool.md](pool.md) | App text: 4 lines to change. Rules page: right. Demo: 5 stages, 22 s, new recording. |
| Sports | Curl Champ | [curling.md](curling.md) | App text: 9 lines to change. Rules page: 1 line. Demo: 5 stages, 24 s, new recording. |
| Sports | Ringer | [alleyroll.md](alleyroll.md) | App text: 4 lines to change. Rules page: right. Demo: 4 stages, 17 s, new recording. Question for Joe. |
| Sports | Puck Rush | [puckrush.md](puckrush.md) | App text: 2 lines to change. Rules page: right. Demo: 4 stages, 17 s, new recording. |
| Sports | Downhill | [downhill.md](downhill.md) | App text: 4 lines to change. Rules page: right. Demo: 4 stages, 18 s, new recording. |
| Sports | Slipstream | [slipstream.md](slipstream.md) | App text: 3 lines to change. Rules page: right. Demo: 5 stages, 24 s, new recording. |
| Cards & Board | Mahjong Solitaire | [mahjong.md](mahjong.md) | App text: 5 lines to change. Rules page: right. Demo: 5 stages, 19 s, new recording. |
| Cards & Board | Free Cell | [freecell.md](freecell.md) | App text: 3 lines to change. Rules page: 1 line. Demo: 5 stages, 20 s, new recording. |
| Cards & Board | Summit | [tripeaks.md](tripeaks.md) | App text: 2 lines to change. Rules page: right. Demo: 4 stages, 19 s, new recording. |
| Cards & Board | Five Hands | [fivehands.md](fivehands.md) | App text: 3 lines to change. Rules page: 2 lines. Demo: 4 stages, 18 s, new recording. |
| Cards & Board | Rummy Rush | [rummy.md](rummy.md) | App text: 2 lines to change. Rules page: right. Demo: 5 stages, 20 s, new recording. |

## Text that waits for a new look

`after-looks.patch` holds the plan's lines that describe a look not merged yet (Free Kick, Racing, Slipstream, Downhill). Put a game's lines in when its look merges, then run `bun scripts/game-guide.ts`
and `bun scripts/game-catalogue.ts`, and take those lines out of the patch.
