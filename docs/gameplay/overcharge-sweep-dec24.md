# Overcharge sweep, 24 December 2026

Joe agreed on 22 December 2026 that the universal Overcharge window (`src/lib/arcade/overcharge.ts`, 8 seconds of double points) goes from every game as it is revised ([Platform rules](platform-rules.md)). Circuit Duel's own Overdrive stays. Old stamps replay and score as before, so the shared code stays for them.

## Result

- 66 arcade games were dealt at every level: the 53 a player can start and 13 retired ones.
- **No game a player can start deals Overcharge.** 20 of them used to; each one's newest stamp dropped it.
- **One stamp still deals it: Thirteen, `pyramidRev 5`.** Thirteen is retired: Practice, rooms and the Daily refuse it (`src/lib/duel/practice.functions.ts:98`), but its generator still deals that stamp.
- Ball Tracker (`btRev 12`) is a Logic puzzle now. It had Overcharge as an arcade game (`btRev 10`) and no longer deals it.
- Circuit Duel's Overdrive (`od`, `src/lib/arcade/circuit.ts:253`) is a faster pulse. It is not a double-points window.

## Every arcade game

The first line in each row deals the stamp. The second, where given, is the game that stamp plays. The proof for every row is `scripts/no-overcharge-check.ts`: it deals the round and reads its start state, which carries `oc` only when there is a window. No game marked "never" imports the shared Overcharge code.

| Game | Type id | Stamp dealt today | Deals Overcharge? | Last stamp that did | Lines (in `src/lib/`) |
|---|---|---|---|---|---|
| Thirteen (retired) | `pyramid` | pyramidRev=5 | **Yes** | 5 (today's) | `duel/arcade.server.ts:305`, `arcade/cards/pyramid.ts:1075` |
| Blockzone | `blockfall` | blockfallRev=6 | No | 5 | `duel/arcade.server.ts:351`, `arcade/blockfall.ts:465` |
| Bonk | `whack` | whackRev=8 | No | 7 | `duel/whackDeal.server.ts:50`, `arcade/whack.ts:1054` |
| Breaker | `breaker` | brkRev=16 | No | 15 | `duel/arcade.server.ts:572`, `arcade/breaker.ts:2604` |
| Coral Pop | `bubble` | bubbleRev=16 | No | 15 | `duel/arcade.server.ts:732`, `arcade/bubble.ts:2147` |
| Fission | `burst` | burstRev=18 | No | 17 | `duel/arcade.server.ts:1032`, `arcade/burstFusion.ts:374` |
| Gemstone | `matchup` | matchupRev=16 | No | 15 | `duel/arcade.server.ts:479`, `arcade/matchup.ts:3242` |
| High Rise | `skyline` | skylineRev=15 | No | 14 | `duel/arcade.server.ts:406`, `arcade/skyline.ts:1698` |
| Hover | `hover` | hoverRev=16 | No | 14 | `duel/hover.server.ts:27`, `arcade/hoverRace.ts:558` |
| Iron Wall | `bastion` | bastionRev=8 | No | 7 | `duel/arcade.server.ts:884`, `arcade/bastionValley.ts:923` |
| Mahjong Solitaire | `mahjong` | mahjongRev=6 | No | 5 | `duel/arcade.server.ts:654`, `arcade/mahjong.ts:1225` |
| Meteor | `snake` | snakeRev=18 | No | 17 | `duel/arcade.server.ts:504`, `arcade/snakeLoops.ts:590` |
| Moon Climb | `ricochet` | ricoRev=9 | No | 8 | `duel/arcade.server.ts:534`, `arcade/moonRace.ts:465` |
| Orbit | `orbit` | orbitRev=20 | No | 19 | `duel/arcade.server.ts:1110`, `arcade/orbitRev3.ts:1739` |
| Pinball | `pinball` | pinRev=13 | No | 10 | `duel/arcade.server.ts:591`, `arcade/pinball4.ts:1734` |
| Pull! | `clayshoot` | clayRev=14 | No | 13 | `duel/clayDeal.server.ts:70`, `arcade/clayShoot.ts:1755` |
| Rally | `rally` | rallyRev=17 | No | 16 | `duel/arcade.server.ts:699`, `arcade/rallyAttack.ts:389` |
| Spacewalk | `cross` | crossRev=18 | No | 17 | `duel/arcade.server.ts:518`, `arcade/crossCargo.ts:340` |
| Summit | `tripeaks` | tripeaksRev=8 | No | 7 | `duel/arcade.server.ts:241`, `arcade/cards/tripeaks.ts:949` |
| Tempo | `beat` | beatRev=16 | No | 15 | `duel/arcade.server.ts:763`, `arcade/beatSong.ts:361` |
| Wavefront | `wavefront` | wavRev=19 | No | 18 | `duel/arcade.server.ts:815`, `arcade/wavefrontFleet.ts:749` |
| Apex | `racing` | racingRev=6 | No | never | `duel/sports.server.ts:126` |
| Charge & Bank | `chargebank` | bankRev=2 | No | never | `duel/chargebank2Deal.server.ts:1229` |
| Circuit Duel | `circuit` | circuitRev=2 | No | never | `duel/circuit.server.ts:15`, `arcade/circuit.ts:253` |
| Crazy Golf | `minigolf` | golfRev=7 | No | never | `duel/sports.server.ts:238` |
| Cue Ball | `pool` | poolRev=9 | No | never | `duel/sports.server.ts:288` |
| Curl Champ | `curling` | curlRev=7 | No | never | `duel/sports.server.ts:307` |
| Downhill | `downhill` | downhillRev=3 | No | never | `duel/downhill.server.ts:21` |
| Five Hands | `fivehands` | fiveHandsRev=5 | No | never | `duel/arcade.server.ts:290` |
| Flightpath | `bullseye` | bullRev=11 | No | never | `duel/arcade.server.ts:445` |
| Free Cell | `freecell` | freecellRev=8 | No | never | `duel/arcade.server.ts:222` |
| Gold Rush | `goldrush` | goldrushRev=3 | No | never | `duel/goldrush.server.ts:20` |
| Grappler | `swing` | swingRev=21 | No | never | `duel/arcade.server.ts:1224` |
| Home Run | `homerun` | homerunRev=9 | No | never | `duel/sports.server.ts:76` |
| Landing Lights | `landing` | landingRev=2 | No | never | `duel/landing.server.ts:15` |
| Minefield | `minesweeper` | minesRev=9 | No | never | `duel/arcade.server.ts:634` |
| Night Shift | `nightshift` | shiftRev=2 | No | never | `duel/arcade.server.ts:831` |
| Outpost | `outpost` | outpostRev=2 | No | never | `duel/arcade.server.ts:863` |
| Puck Rush | `puckrush` | puckRev=3 | No | never | `duel/sports.server.ts:347` |
| Rainbow Bridge | `inkbridge` | inkRev=19 | No | never | `duel/arcade.server.ts:1010` |
| Ringer | `alleyroll` | alleyRollRev=4 | No | never | `duel/sports.server.ts:330` |
| Roofbound | `flip` | flipRev=16 | No | never | `duel/arcade.server.ts:930` |
| Rummy Rush | `rummy` | rummyRev=2 | No | never | `duel/rummy.ts:59`, `arcade/cards/rummy.ts:40` |
| Slipstream | `slipstream` | slipstreamRev=2 | No | never | `duel/slipstream.server.ts:17` |
| Swerve | `swerve` | swerveRev=4 | No | never | `duel/arcade.server.ts:378` |
| Swish | `bintoss` | binRev=12 | No | never | `duel/arcade.server.ts:427` |
| Tenfall | `tendrop` | tenRev=9 | No | never | `duel/tenDropDeal.server.ts:47` |
| The Divide | `divide` | divideRev=2 | No | never | `duel/divide.server.ts:15` |
| The Reactor | `reactor` | reactorRev=2 | No | never | `duel/arcade.server.ts:329` |
| The Storm | `storm` | stormRev=2 | No | never | `duel/storm.server.ts:16` |
| Tilt | `tilt` | tiltRev=15 | No | never | `duel/arcade.server.ts:1264` |
| Top Bins | `freekick` | freekickRev=10 | No | never | `duel/sports.server.ts:95` |
| Touchdown | `touchdown` | touchdownRev=2 | No | never | `duel/touchdown.server.ts:17` |
| Vertigo | `vertigo` | vertigoRev=3 | No | never | `duel/arcade.server.ts:841` |
| Dual (retired) | `dual` | none | No | never | `duel/arcade.server.ts:527` |
| Full House (retired) | `pokersquares` | pokerSquaresRev=2 | No | never | `duel/arcade.server.ts:264` |
| Golf Solitaire (retired) | `golfsol` | golfSolRev=1 | No | never | `duel/arcade.server.ts:312` |
| Hot Floor (retired) | `hotfloor` | none | No | never | `duel/arcade.server.ts:1309` |
| Junction (retired) | `junction` | junctionRev=3 | No | never | `duel/arcade.server.ts:959` |
| Letterfall (retired) | `wordfall` | wordfallRev=3 | No | never | `duel/arcade.server.ts:788` |
| Mixed Signals (retired) | `stroop` | clashRev=10 | No | never | `duel/arcade.server.ts:916` |
| Muggins (retired) | `muggins` | mugginsRev=1 | No | never | `duel/arcade.server.ts:336` |
| Rooftop Run (retired) | `rooftop` | none | No | never | `duel/arcade.server.ts:912` |
| Scrumper (retired) | `snip` | snipRev=11 | No | never | `duel/arcade.server.ts:1159` |
| Slice (retired) | `slice` | sliceRev=13 | No | never | `duel/arcade.server.ts:717` |
| Steady (retired) | `steady` | none | No | never | `duel/arcade.server.ts:705` |

## Player-facing words and sounds

Nothing could be removed from the instructions, guides, moment names or sounds:

- **Instructions and guide:** no current help, guide or guide-by-level text names Overcharge, except Thirteen's help (`src/lib/duel/instructions.ts:2122`), which is true of its stamp. The older lines (Mahjong :1365, Summit :1768, Pull! :2360, Bonk :2406, Ball Tracker :2951) are only returned for the older stamps, and existing checks read them there.
- **Moment names:** no perfect moment (`src/lib/words/moments.ts`) names it.
- **Reveal words:** "(n more in Overcharge)" is written only when the stored round has a window.
- **Sound cues:** no newly dealt round can fire them. Stored rounds on the older stamps still can, and `overcharge-sounds-check`, `moments-group1-check`, `moments-group4-check` and `moments-decisions-check` assert them, so they stay: `src/lib/feel/overcharge.ts:110`–`:134`, `src/lib/fx/manifest.ts:255`–`:256`, `src/lib/fx/moments/group1.ts:11`–`:14`, `src/lib/fx/moments/decisions.ts:19`. Fences also plays the start sound's file (`manifest.ts:1041`), so that file must stay whatever happens to the cue.

## Leftovers in renderers, art and screen components (not touched)

All of these draw older stamps, so each can go only if those rounds stop being shown. On current rounds they draw nothing.

| File | Lines | What |
|---|---|---|
| `src/components/frame/OverchargeEvent.tsx` | whole file (:20, :47) | the "Overcharge ×2" pill and its spoken line |
| `src/components/duel/PhoneShell.tsx` | :53, :237 | mounts the pill |
| `src/components/frame/ScoreBug.tsx` | :5, :110–:121 | "Double points" under the score |
| `src/components/frame/RaceStrip.tsx` | :5, :138, :159–:160 | hides the race strip during the window |
| `src/components/duel/ArcadeReveal.tsx` | :222–:225 | the doubled points in the summary |
| `src/components/duel/RevealBreakdown.tsx` | :60–:66, :104 | the gold bar and its sound |
| `src/components/fx/ScreenEdge.tsx` | :21, :41, :75, :132–:135 | the edge glow (some values are shared with other beats) |
| `src/components/frame/overcharge-event.css`, `race-strip.css`, `score-bug.css`, `src/lib/feel/feel.css`, `src/polish-layout/reveal-screen.css` | | styles for the above |
| `src/lib/arcade/breaker.renderer.ts` | :708–:713 | `brkRev 14` art game |
| `src/lib/arcade/burst.renderer.ts` | :507–:509 | `burstRev 15` art game |
| `src/lib/arcade/pinball4.renderer.ts` | :660, :1196, :1239–:1241 | `pinRev 10` art game |
| `src/lib/arcade/retroOrbit.renderer.ts` | :2, :157–:159 | the window's drawing in Orbit |
| `src/lib/arcade/snake.renderer.ts` | :776 | portrait layout for `oc` rounds |
| `src/lib/arcade/wavefront.renderer.ts` | :1365–:1371 | `wavRev 17` art game |
| `src/lib/arcade/bastionTank.renderer.ts`, `mahjong.renderer.ts` | :3102, :846 | the older stamps' art games |
| `src/puzzles/blockfall.tsx`, `matchup.tsx`, `bubble.tsx` | :16 and :255, :22 and :108, :91 | stamp tests that name the Overcharge stamp |
| `src/components/frame/HeaderLine.tsx`, `src/components/results/BreakdownSheet.tsx` | :10, :8 | comments only |

## What removing it from Thirteen needs

Thirteen has no page in the 22 December record, so its gameplay without the window is Joe's decision. The smallest change is `pyramidRev 6`, which is `pyramidRev 4`'s play and scoring with no window:

1. The stamp and its game: `src/lib/arcade/cards/pyramid.ts` (`PY_REV_OC` is at :60) and the server's replay, `src/lib/duel/cards.ts:267`–`:276`.
2. The deal: `src/lib/duel/arcade.server.ts:305`, behind a new era pin in `src/lib/duel/dealEra.ts` so `pyramidRev 5` can still be dealt to checks.
3. The scoring tables: `src/lib/arcade/liveBands.ts:293` and `src/lib/arcade/standard/pyramid.ts:6`.
4. The help: `src/lib/duel/instructions.ts:2122` only under the older pin.
5. `src/lib/duel/practiceStamps.data.ts` regenerated, and the renderer's stamp tests looked at.
6. Proof of 200 on a legal server replay at every level, a self-replay entry, and changes to existing check lines that name `pyramidRev 5` (`arcade-review-fixes-check` :100, `d6-normal-stamps-check` :233, `cards-nov7-check` :104, `overcharge-o4-check`), each shown to Joe first.

## The check

`bun scripts/no-overcharge-check.ts` fails if any current stamp deals the window, or if a game without one names Overcharge or Overdrive to a player. Circuit Duel's Overdrive is the one exception. It also proves that it can find the window, on the last Overcharge stamp of 21 games. **It fails today, on Thirteen only.** It is a routine check, so it runs on every push.

## Noticed, not changed

- `src/lib/gameIdentity/games.data.ts` still lists Overcharge as planned ("yes") for Bonk :32, Pull! :35, Blockzone :76 and Coral Pop :92, and "done" for Breaker :70 and Gemstone :91. Players never see it.
- Five older checks already fail on the base branch because newer stamps are dealt: `overcharge-o1-check`, `overcharge-o2-check`, `overcharge-o3-check`, `overcharge-o4-check` and `highrise-overcharge-check`. Their failing lines ask what is dealt today, what the live tables list, or whether a demo of an older stamp still plays. In `overcharge-o4-check`, Pull! and Bonk scoring lines fail too, because it grades old rounds on today's stamp; with `speedPreRedesign` pinned those scoring lines pass.
