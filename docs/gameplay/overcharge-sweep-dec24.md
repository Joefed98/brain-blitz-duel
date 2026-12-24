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

## Thirteen: Joe's decision, 24 December 2026

Thirteen gets no new stamp. The check covers the games a player can start, and fails the moment a retired game that still deals Overcharge is brought back.

If Thirteen ever returns it first needs a stamp without the window: the smallest is `pyramidRev 6`, `pyramidRev 4`'s play and scoring. That touches `src/lib/arcade/cards/pyramid.ts`, `src/lib/duel/cards.ts:267`, `src/lib/duel/arcade.server.ts:305` (behind a new pin in `src/lib/duel/dealEra.ts`), `src/lib/arcade/liveBands.ts:293`, `src/lib/arcade/standard/pyramid.ts:6` and the help at `src/lib/duel/instructions.ts:2122`, plus a proof of 200 at every level.

## The check

`bun scripts/no-overcharge-check.ts` fails if a game a player can start deals the window, or if a game that doesn't deal it names Overcharge or Overdrive to a player. Circuit Duel's Overdrive is the one exception. It passes today (10 of 10 runs).

- Retired games are still dealt and read. One that deals the window is printed as a note, so Thirteen stays in sight.
- For each of those, the check takes the game out of `RETIRED_TYPES` for one reading and proves that it would then fail.
- It also proves that it can find the window, on the last Overcharge stamp of 21 games.
- It is a routine check, so it runs on every push.

## Noticed, not changed

- `src/lib/gameIdentity/games.data.ts` still lists Overcharge as planned ("yes") for Bonk :32, Pull! :35, Blockzone :76 and Coral Pop :92, and "done" for Breaker :70 and Gemstone :91. Players never see it.

## The five older checks

They failed on the base branch because they expected older stamps to be dealt today. Joe approved lines that only pin a deal or name a stamp (24 December 2026). Those are made. Each game has exactly one pin that deals its Overcharge stamp at every level.

| Check | Failing before | Failing now | What is left |
|---|---|---|---|
| `overcharge-o1-check` | 32 of 491 | 4 of 490 | the old-demo line for Blockzone, Hover, Fission, Wavefront |
| `overcharge-o2-check` | 8 of 406 | 1 of 406 | the old-demo line for Spacewalk |
| `overcharge-o3-check` | 7 of 504 | 1 of 505 | the old-demo line for Coral Pop |
| `overcharge-o4-check` | 51 of 710 | 2 of 701 | the old-demo line for Pull!, Bonk |
| `highrise-overcharge-check` | 7 of 100 | 1 of 100 | the old-demo line |

No assertion was removed. The totals of o1 and o4 moved because some lines run only for a bot run that scores inside the window, and the runs now play the older deals. The scoring and Undo lines that failed in `overcharge-o4-check` (Mahjong, Pull!, Bonk) pass on the right deals, so the older stamps score as before.

### Waiting for Joe's yes: the old-demo lines

These say that an intro demo recorded before Overcharge "still plays". The intro now accepts only a demo on today's stamp, so the line has to say the opposite. That is more than a pin or a name, so it is not made. With these lines all five checks pass (tried in temporary copies).

**scripts/overcharge-o1-check.ts L335**

```diff
-    ok(acceptIntroDemo(c.type, demo(c.before("normal"))) !== null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} still plays`);
+    ok(acceptIntroDemo(c.type, demo(c.before("normal"))) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${c.before("normal")} or ${c.rev} stays stopped`);
```

**scripts/overcharge-o2-check.ts L300**

```diff
-  ok((acceptIntroDemo(c.type, demo(c.before("normal"))) !== null) === demosPlay, `${T}: a demo recorded on ${c.field} ${c.before("normal")} ${demosPlay ? "still plays" : `stops (${c.field} ${c.later?.rev} accepts only its own)`}`);
+  const oldPlays = demosPlay && LIVE_REV[c.type] === undefined;
+  for (const rev of [c.before("normal"), c.rev]) ok((acceptIntroDemo(c.type, demo(rev)) !== null) === oldPlays, `${T}: a demo recorded on ${c.field} ${rev} ${oldPlays ? "still plays" : `stops (${c.field} ${LIVE_REV[c.type] ?? c.later?.rev} accepts only its own)`}`);
```

**scripts/overcharge-o3-check.ts L322**

```diff
-    ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
+    if (c.type === "bubble") ok(acceptIntroDemo(c.type, demo(c.before)) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${c.before} or ${c.rev} no longer plays`);
+    else ok(acceptIntroDemo(c.type, demo(c.before)) !== null, `${T}: a demo recorded on ${c.field} ${c.before} still plays`);
```

**scripts/overcharge-o4-check.ts L433**

```diff
-  ok(acceptIntroDemo(c.type, demo(demoBefore)) !== null, `${T}: a demo recorded on ${c.field} ${demoBefore} still plays`);
+  if (c.type === "clayshoot" || c.type === "whack") ok(acceptIntroDemo(c.type, demo(demoBefore)) === null && acceptIntroDemo(c.type, demo(c.rev)) === null, `${T}: a demo recorded on ${c.field} ${demoBefore} or ${c.rev} stays stopped`);
+  else ok(acceptIntroDemo(c.type, demo(demoBefore)) !== null, `${T}: a demo recorded on ${c.field} ${demoBefore} still plays`);
```

**scripts/highrise-overcharge-check.ts L153**

```diff
-ok(demoRevAccepted("skyline", 12) && demoRevAccepted("skyline", 13), "a demo recorded on skylineRev 12 (the live one, on its own stamp, with no window) or 13 plays");
+ok(demoRevAccepted("skyline", SKYLINE_REV_PAIRS) && !demoRevAccepted("skyline", 12) && !demoRevAccepted("skyline", 13), "a demo recorded on skylineRev 15 plays; one on 12 or 13 stays stopped");
```

### Made: before and after

**scripts/overcharge-o1-check.ts**

```diff
# line 44
-import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra"; // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): setDealPin

# line 59
+// Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): rooms deal later stamps now, so the Overcharge stamps' own eras are pinned.
+setDealPin("blockfallPreChain", true); // blockfallRev 4
+setDealPin("hoverPreZoom", true); // hoverRev 13
+setDealPin("burstPreRedesign", true); // burstRev 15
+setDealPin("wavPreRedesign", true); // wavRev 17
+/** The stamps rooms deal today (each has its own check). */
+const LIVE_REV: Partial<Record<string, number>> = { blockfall: 6, hover: 16, burst: 18, wavefront: 19 };

# line 232
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.since?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${c.since?.rev ?? c.rev}`);
-  ok(new RegExp(`${c.field}=${c.since?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (LIVE_REV[c.type] ?? c.since?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${LIVE_REV[c.type] ?? c.since?.rev ?? c.rev}`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
+  ok(new RegExp(`${c.field}=${LIVE_REV[c.type] ?? c.since?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV

# line 329
-    ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+    ok(acceptIntroDemo(c.type, demo(LIVE_REV[c.type] ?? c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${LIVE_REV[c.type] ?? c.rev} plays`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
```

**scripts/overcharge-o2-check.ts**

```diff
# line 33
-import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra"; // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): setDealPin

# line 47
+// Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): rooms deal crossRev 18 now, so the Overcharge stamp's own era is pinned.
+setDealPin("crossPreRedesign", true); // crossRev 15
+/** The stamp rooms deal today, for a game without a `later` line (it has its own check). */
+const LIVE_REV: Partial<Record<string, number>> = { cross: 18 };

# line 203
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.later?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${c.later?.rev ?? c.rev}`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (c.rev → c.later?.rev ?? c.rev)
-  ok(new RegExp(`${c.field}=${c.later?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (c.rev → c.later?.rev ?? c.rev)
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (LIVE_REV[c.type] ?? c.later?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${LIVE_REV[c.type] ?? c.later?.rev ?? c.rev}`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (c.rev → c.later?.rev ?? c.rev)
+  ok(new RegExp(`${c.field}=${LIVE_REV[c.type] ?? c.later?.rev ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV // Changed with Joe's approval, 18 Dec 2026 (the Rally and Tempo redesign: rallyRev 16, beatRev 15) (c.rev → c.later?.rev ?? c.rev)

# line 297
-  ok((acceptIntroDemo(c.type, demo(c.rev)) !== null) === demosPlay, `${T}: a demo recorded on ${c.field} ${c.rev} ${demosPlay ? "plays" : "stops"}`);
+  ok((acceptIntroDemo(c.type, demo(LIVE_REV[c.type] ?? c.rev)) !== null) === demosPlay, `${T}: a demo recorded on ${c.field} ${LIVE_REV[c.type] ?? c.rev} ${demosPlay ? "plays" : "stops"}`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
```

**scripts/overcharge-o3-check.ts**

```diff
# line 51
+// Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): rooms deal bubbleRev 16 now, so the Overcharge stamp's own era is pinned.
+setDealPin("strategyPreRedesign", true); // bubbleRev 13

# line 223
-  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.after?.rev ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${c.after?.rev ?? c.rev}`); // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)
+  ok(LIVE_BANDS[c.type]?.field === c.field && LIVE_BANDS[c.type]?.rev === (c.type === "bubble" ? 16 : (c.after?.rev ?? c.rev)), `${T}: LIVE_BANDS lists ${c.field} ${c.type === "bubble" ? 16 : (c.after?.rev ?? c.rev)}`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): bubbleRev 16 // Changed with Joe's approval, 19 Dec 2026 (the Action redesign build: orbitRev 19 and bastionRev 7 now deal after the Overcharge stamps)

# line 321
-    ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+    ok(acceptIntroDemo(c.type, demo(c.type === "bubble" ? 16 : c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.type === "bubble" ? 16 : c.rev} plays`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): bubbleRev 16
```

**scripts/overcharge-o4-check.ts**

```diff
# line 59
+// Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): one era further back, the Overcharge stamps themselves.
+setDealPin("mahjongPreTurtle", true); // mahjongRev 4
+setDealPin("tripeaksPreTable", true); // tripeaksRev 5
+setDealPin("speedPreRedesign", true); // clayRev 12 and whackRev 6
+/** The stamps dealt today (each has its own check); Thirteen is retired on pyramidRev 5. */
+const LIVE_REV: Partial<Record<string, number>> = { mahjong: 6, tripeaks: 8, clayshoot: 14, whack: 8 };

# line 252
-  if (band) ok(band.field === c.field && band.rev === c.rev, `${T}: LIVE_BANDS lists ${c.field} ${c.rev}`);
-  ok(new RegExp(`${c.field}=${c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`);
+  if (band) ok(band.field === c.field && band.rev === (LIVE_REV[c.type] ?? c.rev), `${T}: LIVE_BANDS lists ${c.field} ${LIVE_REV[c.type] ?? c.rev}`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
+  ok(new RegExp(`${c.field}=${LIVE_REV[c.type] ?? c.rev}\\b`).test(PRACTICE_STAMPS[c.type] ?? ""), `${T}: the practice stamps follow (${PRACTICE_STAMPS[c.type]})`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV

# line 428
-  ok(acceptIntroDemo(c.type, demo(c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${c.rev} plays`);
+  ok(acceptIntroDemo(c.type, demo(LIVE_REV[c.type] ?? c.rev)) !== null, `${T}: a demo recorded on ${c.field} ${LIVE_REV[c.type] ?? c.rev} plays`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): LIVE_REV
```

**scripts/highrise-overcharge-check.ts**

```diff
# line 28
+  SKYLINE_REV_PAIRS, // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): the stamp dealt today

# line 36
-import { withDealOptions } from "../src/lib/duel/dealEra";
+import { setDealPin, withDealOptions } from "../src/lib/duel/dealEra"; // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): setDealPin

# line 47
+setDealPin("skylinePreGold", true); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): skylineRev 14 (gold blocks without Overcharge) came between; skylineRev 13 is the deal before it

# line 69
-ok(LIVE_BANDS.skyline!.rev === SKYLINE_REV_OVERCHARGE && LIVE_BANDS.skyline!.std?.rev === SKYLINE_REV_OVERCHARGE, "LIVE_BANDS lists skylineRev 13 and its spec");
-ok(/skylineRev=13\b/.test(PRACTICE_STAMPS.skyline ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.skyline})`);
+ok(LIVE_BANDS.skyline!.rev === SKYLINE_REV_PAIRS && LIVE_BANDS.skyline!.std?.rev === SKYLINE_REV_PAIRS, "LIVE_BANDS lists skylineRev 15 and its spec"); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): 13 → 15
+ok(/skylineRev=15\b/.test(PRACTICE_STAMPS.skyline ?? ""), `the practice stamps follow (${PRACTICE_STAMPS.skyline})`); // Changed with Joe's approval, 24 Dec 2026 (the Overcharge sweep): 13 → 15
```
