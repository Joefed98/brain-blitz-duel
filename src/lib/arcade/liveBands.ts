/**
 * The band curve each arcade game's new rounds score on: the revision stamp the
 * room generators deal (the same constants `arcade.server.ts`, `hover.server.ts`
 * and `ballTrack.server.ts` stamp) and that revision's curve. The "?" help reads
 * its numbers from here, so it follows the stamp rooms deal.
 *
 * Display only: scoring still picks its curve from the stored round's own state.
 * arcade-help-bands-check fails if a generator deals another revision than the one
 * listed here, or if a sim exports a newer band curve than the one listed.
 */
import { bandCurve, bandHelp, type BandCurve, type BandHelpWords } from "./scoreBands";
import { roundMaxFor } from "../duel/roundMax";
import { BT_V9_BAND_CURVE, BT_REV_OC, BT_REV_STRICT } from "./ballTrack";
import { LANDING_REV, LL_BAND_CURVE, LL_STD_SPEC } from "./landing";
import { OM_BAND_CURVE, OM_STD_SPEC, ONE_MATCH_REV } from "./onematch";
import { TF_BAND_CURVE, TF_STD_SPEC, TIGHT_FIT_REV } from "./tightfit";
import { FLIP_REV_STRICT } from "./flip";
import { FLIP_REV_RACE, FLIP_V19_BAND_CURVE, FR_STD_SPEC } from "./flipRace";
import { INK_REV_PLUCK, INK_REV_STRICT, INK_V22_BAND_CURVE } from "./inkBridge";
import { INK_V21_STD } from "./inkAnchors";
import { INK_V22_STD } from "./inkPluck";
import { MATCHUP_REV_LEVELS, MATCHUP_REV_STRICT, MATCHUP_V17_BAND_CURVE } from "./matchup";
import { BUB_REV_SHOTS, BUB_REV_STRICT, BUB_V16_BAND_CURVE, BUB_V17_STD_SPEC } from "./bubble";
import { WAV_REV_STRICT } from "./wavefront";
import { FLEET20_STD, WAV_REV_DEALT, WAV_V20_BAND_CURVE } from "./wavefrontFleet";
import { CROSS_REV_STRICT } from "./cross";
import { CROSS_KEPT_STD, CROSS_REV_DEALT, CROSS_V19_BAND_CURVE } from "./crossCargo";
import { MINES_REV_NORMAL_BLAST, MINES_STD_SPEC_ACC, MINES_STD_SPEC_BLAST, MINES_STD_SPEC_V3, MINES_V1_BAND_CURVE } from "./minesweeper";
import { MAHJONG_BRIDGE_SPEC, MAHJONG_CLOCKS_SPEC, MAHJONG_REV_CLOCKS, MAHJONG_TURTLE_SPEC, MAHJONG_TWO_CURVE } from "./mahjong";
import { RALLY_REV_STRICT } from "./rally";
import { RALLY_V18_BAND_CURVE, RALLY_BUILD_STD, RALLY_REV_BUILD } from "./rallyAttack";
import { SNAKE_REV_STRICT } from "./snake";
import { METEOR_RUSH_STD_SPEC, SNAKE_REV_RUSH, SNAKE_V19_BAND_CURVE } from "./meteorRush";
import { BINTOSS_REV_STRICT } from "./binToss";
import { BINTOSS_REV_FLICK, SW11_BAND_CURVE, SW12_STD_SPEC } from "./swish10";
import { stdHelp, type StdSpec } from "./arcadeStandard";
import { SNIP_REV_EXPAND, SNIP_REV_STRICT, SNIP_V11_BAND_CURVE } from "./snip";
import { SKYLINE_REV_STRICT, SKYLINE_STD_SPEC_V16, SKYLINE_V16_BAND_CURVE } from "./skyline";
import { SKYLINE_REV_THROW } from "./skylineThrow";
import { HOVER_REV_STRICT } from "./hover";
import { HK_V17_BAND_CURVE, HOVER_LEVELS_STD_SPEC, HOVER_REV_LEVELS } from "./hoverSkim";
import { JUNC_REV_BAND, JUNC_BAND_CURVE } from "./junction";
import { BRK18_SPEC, BRK_V18_BAND_CURVE, BRK_REV_DRILL, BRK_REV_STRICT } from "./breaker";
import { TILT_REV_STRICT } from "./tilt";
import { TILT_REV_TIMED, TILT_V16_BAND_CURVE, TILT_V16_STD } from "./tiltPlates";
import { ORBIT_REV_PACED, ORBIT_REV_STRICT } from "./orbit";
import { ORBIT_PACED_STD_SPEC, ORBIT_V20_BAND_CURVE } from "./orbitRace";
import { BEAT_REV_STRICT } from "./beat";
import { BEAT_BUILD_STD, BEAT_REV_DEALT, BEAT_V16_BAND_CURVE } from "./beatSong";
import { SLICE_REV_STRICT, SLICE_REV_LINE, SLICE_V13_BAND_CURVE } from "./slice";
import { SWING_REV_STRICT } from "./swing";
import { GR_V24_BAND_CURVE, GR_STD_SPEC, SWING_REV_FOREST } from "./grapplerRace";
import { BURST_REV_STRICT } from "./burst";
import { BURST_REV_DEALT, BURST_STEPS_STD, BURST_V19_BAND_CURVE } from "./burstFusion";
import { BULLSEYE_REV_STRICT } from "./bullseye";
import { BULLSEYE_REV_BUILD, FP13_BAND_CURVE, FP13_STD_SPEC } from "./flight10";
import { PIN_V14_BAND_CURVE, PIN_BUILD_STD, PIN_REV_BUILD } from "./pinballCalls";
import { PIN_REV_STRICT } from "./pinball";
import { HOMERUN_REV_10, HOMERUN_STD_SPEC_V10, HOMERUN_V10_BAND_CURVE } from "./homerun";
import { FREEKICK_REV_11, FREEKICK_V9_BAND_CURVE, FREEKICK_V11_STD_SPEC } from "./freekickV8";
import { BASTION_REV_ARMOUR, BASTION_STD_SPEC_V10 } from "./bastionValley";
import { HOMERUN_REV_DEALT, HOMERUN_STD_SPEC_DEALT, HOMERUN_V5_BAND_CURVE } from "./homerun";
import { FREEKICK_REV_DEALT, FREEKICK_V6_STD_SPEC, FREEKICK_V5_BAND_CURVE } from "./freekick";
import { RACING_REV_DEALT, RACING_V7_STD_SPEC } from "./racing";
import { dealPinned } from "../duel/dealEra";
import { levelPaceLive } from "@/lib/duel/levelPace";
import { logicDec22Live } from "../duel/logicDec22/live";
import { FC_STD_SPEC_V6, FC_STD_SPEC, FC_REV_DEALT, FC_STD_SPEC_V9 } from "./cards/freecell";
import { TP_OC_STD_SPEC, TP_STOCK_SPEC, SUMMIT9_BAND_CURVE, SUMMIT9_STD_SPEC, TP_REV_DEALT } from "./cards/tripeaks";
import { PS_REV, PS_STD_SPEC, PS_V2_BAND_CURVE } from "./cards/pokerSquares";
import { FH_STD_SPEC } from "./cards/fiveHands";
import { FH_REV_TIMED, FH_STD_SPEC_V6 } from "./cards/fiveHandsDraft";
import { BF_LADDER_SPEC, BLOCKFALL_REV_DEALT } from "./blockfall";
import { STORM_REV_KINDER, STORM_STD_SPEC_V4 } from "./storm";
import { BANK_REV_CATCH, CHARGEBANK_STD_SPEC_V4 } from "./chargebank4";
import { CIRCUIT_REV_DEALT, CIRCUIT_STD_SPEC_V3 } from "./circuit";
import { DIVIDE_REV_CAGE, DIVIDE_STD_SPEC_V3 } from "./divide3";
import { HIT_REV_DEALT, HITME_STD_SPEC_V3 } from "./hitme";
import { ROUNDER_REV, ROUNDER_STD_SPEC } from "./allrounder";
import { BOLT_REV_DEALT, ONEBOLT3_STD_SPEC } from "./onebolt";
import { ALLEYROLL_REV_DEALT, AR2_STD_SPEC, AR_V2_BAND_CURVE } from "./alleyroll";
import { DOWNHILL_REV, DOWNHILL_STD_SPEC, DOWNHILL_STD_SPEC_V4 } from "./downhill";
import { SLIPSTREAM_REV_DEALT, SLIPSTREAM_V4_STD_SPEC } from "./slipstream";
import { ST_STD_SPEC_V2, STAMPEDE_REV_DEALT } from "./stampede";
import { PUCKRUSH_REV_DEALT, PR_STD_SPEC_V4, PR_BAND_CURVE } from "./puckrush";
import { VERTIGO_REV_DEALT } from "./vertigo";
import { VG_STD_SPEC_LEVELS, VR_CURVE } from "./vertigoRoll";
import { ALLEYROLL_REV_FEEL, AR4_BAND_CURVE, AR5_STD_SPEC } from "./ringer3";
import { SVR_BAND_CURVE, SVR_STD_SPEC, SWERVE_REV_LEVELS } from "./swerveRace";
import { GOLDRUSH_REV_SIZE, GOLDRUSH4_STD_SPEC } from "./goldrush2";
import { TOUCHDOWN_REV2, TOUCHDOWN2_STD_SPEC } from "./touchdown";
import { BRINGDOWN_REV_TOUCH, BRINGDOWN2_STD_SPEC } from "./bringdown";
import { FRAGILE_REV_PACE2, FRAGILE4_STD_SPEC } from "./fragile";
import { PAST_REV, PAST_STD_SPEC_V3 } from "./pastlives";
import { SENDER_REV } from "./sender";
import { VOLLEY_STD_SPEC } from "./senderVolley";
import { FLAIL_REV_THROW, FLAIL_THROW_SPEC } from "./flailThrow";
import { SWALLOW2_STD_SPEC, SWALLOW_REV2 } from "./swallow";
import { OUTPOST_REV_VALLEYS, VY_BAND_CURVE, VY_STD } from "./outpostValleys";
import { MOON_RACE_CURVE, MOON_REV_TALL, MOON_TALL_STD_SPEC } from "./moonRace";
import { PY_REV_OC, PY_OC_STD_SPEC, PY_V2_BAND_CURVE } from "./cards/pyramid";
import { GS_REV, GS_STD_SPEC, GS_V1_BAND_CURVE } from "./cards/golfSol";
import { RUMMY_REV_PAR, RUMMY_STD_SPEC, RUMMY_STD_SPEC_V2 } from "./cards/rummy";
import { NIGHTSHIFT_STD_SPEC_PACE, SHIFT_REV_DEALT } from "./nightshift";
import { MG_REV, MG_STD_SPEC, MG_V1_BAND_CURVE } from "./cards/muggins";
import { MINIGOLF_REV_BUILD, MINIGOLF_STD_SPEC_V8 } from "./minigolf";
import { RC_REV_DEALT, RC_STD_SPEC_V3, RC_V3_BAND_CURVE } from "./reactor";
import { MINIGOLF_REV_D6, MINIGOLF_STD_SPEC_V4 } from "./minigolf";
import { POOL_REV, POOL_STD_SPEC } from "./pool";
import { CURLING_REV_V10, CURLING_STD_SPEC } from "./curling";

export interface LiveBand {
  /** The puzzle field that carries the stamp, and the revision new rounds are dealt. */
  field: string;
  rev: number;
  curve: BandCurve;
  /**
   * A game raised to 200 by its expansion (docs/scoring-200.md): the score-band revision (band 3, its strict
   * curve) rooms dealt before it. `rev` and `curve` are then the expansion's revision and base curve (which
   * scores to 150 before the expansion's feature bonus); the strict-curve checks read this revision.
   */
  strictRev?: number;
  /**
   * A game on the arcade scoring standard (arcadeStandard.ts): its spec (core and features, summing to 200). `curve`
   * is then the core's straight line (0 → the core's maximum at its full-at figure), and the help reads the spec.
   */
  std?: StdSpec;
  /**
   * A game born on the arcade scoring standard (its first revision; the Cards & Board and Sports games, 30 Oct 2026): it
   * has no score-band revision, target revision or strict curve behind it, so the band-era checks pass it by
   * (liveBornOnStandard); arcade-standard-check proves its standard instead.
   */
  born?: true;
}

/** A standard game's core as a band curve: its straight line from 0 to the core's maximum at its full-at figure. */
function stdCoreCurve(spec: StdSpec): BandCurve {
  const core = spec.parts[0]!;
  return bandCurve([0, core.of ?? 1], [0, core.max]);
}

export const LIVE_BANDS = {
  // D6 (27 Nov 2026): btRev 9, Normal's parts full where the realistic elite fills them (28 marbles home).
  // btRev 10 (Overcharge, stage 12 O3, 4 Dec 2026): btRev 9's play and lines, one seeded 8 s window of double marbles home.
  balltrack: { field: "btRev", rev: BT_REV_OC, curve: BT_V9_BAND_CURVE, strictRev: BT_REV_STRICT },
  // wavRev 14 (the Retro overhaul, 15 Nov 2026): wavRev 13 plus the charged shot; the same parts.
  // wavRev 15 (stage 3, 16 Nov 2026): larger hit cells. wavRev 16 (D5, 22 Nov 2026): the wider formation; the same parts.
  // wavRev 17 (Overcharge, stage 12 O1, 3 Dec 2026): wavRev 16's play and lines, one seeded 8 s window of double core units.
  // wavRev 19 (the gameplay build, 22 Dec 2026): the five waves 20/25/30/35/40; the bosses and speed add up to 50 more.
  wavefront: { field: "wavRev", rev: WAV_REV_DEALT, curve: WAV_V20_BAND_CURVE, strictRev: WAV_REV_STRICT, std: FLEET20_STD },
  // flipRev 11 (3 Nov 2026): the core's straight line (clean half seconds → 100; a saved crash costs 20 s); perfect landings,
  // double flips and the flow streak up to 100 more. flipRev 10: half seconds survived → 150 (FLIP_V10_BAND_CURVE).
  // flipRev 12 (3 Nov 2026): flipRev 11's game and core line, dealt from the proved courses.
  // flipRev 13 (15 Nov 2026, the Action overhaul): grace (no crash ends the run, each costs 10 s); the core full at 55 s.
  // flipRev 16 (22 Dec 2026, docs/arcade-standard/flip.md "flipRev 16"): the cave of forty gates, 4 a clean one and 40 for gold.
  // flipRev 17 (26 Dec 2026, "flipRev 17"): the paired gates, 3 a clean one and 80 for gold.
  // flipRev 19 (1 Jan 2027, "flipRev 19"): the lava sprint: distance 150, time 50.
  flip: { field: "flipRev", rev: FLIP_REV_RACE, curve: FLIP_V19_BAND_CURVE, strictRev: FLIP_REV_STRICT, std: FR_STD_SPEC },
  // inkRev 14 (3 Nov 2026: inkRev 13's rules and parts with a bigger coin, clovers and birds; inkRev 13 before it, clovers,
  // ink par, more birds): levels on a straight line to 120; ink par, trick shots, clovers and speed add up to 80 more.
  // D6 (27 Nov 2026): inkRev 16, inkRev 15's world on each level's own figures (the levels line unchanged).
  // inkRev 19 (flexible ink, Stage 1, 22 Dec 2026): 12 for each coin potted (0 → 120); ink efficiency and speed on top.
  // inkRev 20 (six anchor puzzles, 26 Dec 2026): 20 for each of six coins (0 → 120); ink efficiency and speed on top.
  // inkRev 22 (the pluck, 1 Jan 2027): 10 for each of six coins (0 → 60); ink saved, plucks and speed on top.
  inkbridge: { field: "inkRev", rev: INK_REV_PLUCK, curve: INK_V22_BAND_CURVE, strictRev: INK_REV_STRICT, std: INK_V22_STD },
  // matchupRev 12 (the arcade scoring standard, six goals and six treasures): the core's straight line (gems cleared, to
  // 108); treasure, goals, ice and big lines pay fixed amounts on top, to 200 (the help says so). matchupRev 11 before it.
  // matchupRev 13 (two-hit ice and levels): Normal's core line, matchupRev 12's (the help states Normal's figures).
  // matchupRev 14 (D6, 23 Nov 2026): Normal's parts full within the realistic elite's reach; its core line.
  // matchupRev 15 (Overcharge, 29 Nov 2026): matchupRev 14's play and lines, with one seeded 8 s window where gems count twice.
  // matchupRev 16 (planned refills, Stage 1, 22 Dec 2026): Normal's gems line (0 → 40); goals, chests and refills on top.
  // matchupRev 17 (the difficulty pass, 2 Jan 2027): the same four parts, gems 0 → 50.
  matchup: { field: "matchupRev", rev: MATCHUP_REV_LEVELS, curve: MATCHUP_V17_BAND_CURVE, strictRev: MATCHUP_REV_STRICT },
  // bubbleRev 11 (the arcade scoring standard): the core's straight line; the spec lists every part.
  // bubbleRev 13 (Overcharge, stage 12 O3, 4 Dec 2026): bubbleRev 12's play and lines, one seeded 8 s window of double bubbles.
  // bubbleRev 16 (coral roots, Stage 1, 22 Dec 2026): the share of the reef's own bubbles (0 → 120); chests and shots on top.
  bubble: { field: "bubbleRev", rev: BUB_REV_SHOTS, curve: BUB_V16_BAND_CURVE, strictRev: BUB_REV_STRICT, std: BUB_V17_STD_SPEC },
  // crossRev 11 (3 Nov 2026): no coins; the core 150 on a straight line, full at 76 units; the no-stop streak 40 and close
  // calls 10 (the help says so); a hit costs 15. crossRev 10: 150 at 92 units (CROSS_V10_BAND_CURVE), coins and a clean streak.
  // crossRev 15 (Overcharge, stage 12 O2, 4 Dec 2026): crossRev 13's Normal and 14's levels, one seeded 8 s window of double rows.
  // crossRev 18 (the cargo run, 22 Dec 2026): 20 a delivery; decks, damage-free deliveries and speed add up to 100 more.
  // crossRev 19 (the timetable, 26 Dec 2026): 10 a delivery; docking at open bays, decks, damage-free deliveries and speed add up to 150 more.
  // crossRev 20 (2 Jan 2027): the same, with a swipe made as a wait ends kept.
  cross: { field: "crossRev", rev: CROSS_REV_DEALT, curve: CROSS_V19_BAND_CURVE, strictRev: CROSS_REV_STRICT, std: CROSS_KEPT_STD },
  // rallyRev 12 (the arcade scoring standard): gold-ball hits on a straight line, pads and gold targets fixed.
  // rallyRev 13 (the Retro overhaul, 15 Nov 2026): two lives; gold hits 130 + pads 30 + targets 30 + spin shots 10.
  // rallyRev 14 (D5's ladder, 23 Nov 2026): rallyRev 13's play; the lines lowered to the realistic elite's (rally.ts RALLY_V14_LINES).
  // rallyRev 15 (Overcharge, stage 12 O2, 4 Dec 2026): rallyRev 14's play and lines, one seeded 8 s window of double gold-ball hits.
  // rallyRev 16 (the Retro redesign, 18 Dec 2026): every return placed (corner 3, pad 2, elsewhere 1, gold target 5 more) to 150, best streak 50.
  // rallyRev 17 (the gameplay build, 22 Dec 2026): finishes 80, gold returns 50, setups 40, blue returns 30.
  rally: { field: "rallyRev", rev: RALLY_REV_BUILD, curve: RALLY_V18_BAND_CURVE, strictRev: RALLY_REV_STRICT, std: RALLY_BUILD_STD },
  // snakeRev 12 (1 Nov 2026): the core's straight line to 120 at 20 core stars (a gold star counts 2); gold stars, combos, lane rides
  // and warp stars pay up to 80 more (the help says so). snakeRev 11: 120 at 27 stars (SNAKE_V11_BAND_CURVE).
  // snakeRev 13 (the Retro overhaul, 15 Nov 2026): wrap-around edges; the core full at 36 core stars.
  // snakeRev 16 (D5's ladder, 23 Nov 2026): snakeRev 15's play and core line; the feature lines lowered (snake.ts SNAKE_V16_LINES).
  // snakeRev 17 (Overcharge, stage 12 O1, 3 Dec 2026): snakeRev 16's play and lines, with one seeded 8 s window where core stars count twice.
  // snakeRev 18 (22 Dec 2026, the bright tail and its loops): stars 140, gold stars 40, enclosed stars 20.
  // snakeRev 19 (31 Dec 2026, the rush): stars 150, each worth more the sooner it is reached, gold stars 50.
  snake: { field: "snakeRev", rev: SNAKE_REV_RUSH, curve: SNAKE_V19_BAND_CURVE, strictRev: SNAKE_REV_STRICT, std: METEOR_RUSH_STD_SPEC },
  // Swish (binRev 11, 22 Dec 2026, the agreed gameplay): each basket pays for its route; one part.
  bintoss: { field: "binRev", rev: BINTOSS_REV_FLICK, curve: SW11_BAND_CURVE, strictRev: BINTOSS_REV_STRICT, std: SW12_STD_SPEC },
  snip: { field: "snipRev", rev: SNIP_REV_EXPAND, curve: SNIP_V11_BAND_CURVE, strictRev: SNIP_REV_STRICT },
  // hoverRev 10 (the arcade scoring standard): the core, barriers on one straight line to 120; the features add 80 (the help says so).
  // hoverRev 12 (D5, 23 Nov 2026): the same five parts on fitted lines; the core full at HOVER_V12_FIT.coreAt barriers.
  // hoverRev 13 (Overcharge, stage 12 O1, 3 Dec 2026): hoverRev 12's play and lines, one seeded 8 s window of double barriers.
  // hoverRev 16 (22 Dec 2026, the flight race): the distance 150, the time 50.
  // hoverRev 17 (31 Dec 2026, the skimming race): the distance 150, the time 50 against the course's best run.
  // hoverRev 18 (2 Jan 2027, the levels made real): the same two parts, the time all paid within the level’s seconds of the best run.
  hover: { field: "hoverRev", rev: HOVER_REV_LEVELS, curve: HK_V17_BAND_CURVE, strictRev: HOVER_REV_STRICT, std: HOVER_LEVELS_STD_SPEC },
  // skylineRev 9 (the arcade scoring standard): floors on a straight line to 140, then perfect drops, the streak and gold.
  // skylineRev 11 (15 Nov 2026, the Action overhaul): lives and the wide-block rescue; the same parts.
  // skylineRev 12 (22–23 Nov 2026, D5): skylineRev 11's play on Normal; floors full at 45 (140), perfect drops at 24, the
  // perfect streak at 5 in a row and gold blocks at 2 of the 5; the block-width ladder at the other levels (own lines).
  // skylineRev 13 (Overcharge, 29 Nov 2026): skylineRev 12's play and lines, with one seeded 8 s window where floors count twice.
  // skylineRev 15 (22 Dec 2026): the pairs of floors; five points a floor, 200 at 40.
  // skylineRev 16 (1 Jan 2027): the thrown floor; the height on a straight line to 160, then the level floors.
  skyline: { field: "skylineRev", rev: SKYLINE_REV_THROW, curve: SKYLINE_V16_BAND_CURVE, strictRev: SKYLINE_REV_STRICT, std: SKYLINE_STD_SPEC_V16 },
  junction: { field: "junctionRev", rev: JUNC_REV_BAND, curve: JUNC_BAND_CURVE },
  // brkRev 11 (the arcade scoring standard): the bricks' straight line to 140; clear 10, speed 20 and gold 30 on top (the help says so).
  // brkRev 12 (the Retro overhaul, 15 Nov 2026): the 9-row wall, its core on the board's 81 bricks.
  // brkRev 13 (D5's ladder, 23 Nov 2026): brkRev 12's play, the core full at 79 of the 81 bricks, gold 15 each, speed full by 80 s.
  // brkRev 14 (Overcharge, 29 Nov 2026): brkRev 13's play and lines, with one seeded 8 s window where bricks count twice.
  // brkRev 16 (22 Dec 2026, the gameplay record): the hits taken out of the wall 180, the clear 10, speed 10.
  // brkRev 17 (26 Dec 2026, the last launch): the wall's hits 100, those by a charged ball 60, the clear 20, speed 20.
  // brkRev 18 (2 Jan 2027, the difficulty pass): 85, 55, 35 and 25.
  breaker: { field: "brkRev", rev: BRK_REV_DRILL, curve: BRK_V18_BAND_CURVE, strictRev: BRK_REV_STRICT, std: BRK18_SPEC },
  // tiltRev 10 (the arcade scoring standard): the core's straight line (35 a maze, to 140); finish, speed and gold stars add up to 60 (the help says so).
  // tiltRev 11 (3 Nov 2026): no gold stars; the core's straight line (35 a maze, to 140, up to 20 of a maze for
  // progress); par 24, a clean run 12 and speed 24 add up to 60 more (the help says so).
  // tiltRev 12 (3 Nov 2026): tiltRev 11's parts and straight line (35 a maze, to 140) with bigger marbles and keys.
  // tiltRev 13 (22 Nov 2026, the scoring review's I8): Normal deals tiltRev 12's first three mazes, each part over three
  // (the core's straight line 46⅔ a maze, to 140), speed full by 55 s.
  // tiltRev 15 (pressure plates, 22 Dec 2026): mazes whole and part 170 on a straight line, par times 30 on top; tiltRev 16
  // (2 Jan 2027) 130 and 70, the par times by how quick.
  tilt: { field: "tiltRev", rev: TILT_REV_TIMED, curve: TILT_V16_BAND_CURVE, strictRev: TILT_REV_STRICT, std: TILT_V16_STD },
  // orbitRev 13 (the arcade scoring standard): planets on a straight line to 130; speed and features pay up to 70 more.
  // orbitRev 14 (the fuel meter): the same parts and straight line on the fuel bank's zigzag courses.
  // orbitRev 17 (22 Nov 2026, D5 item H4): orbitRev 16's play and parts; a lost flight ends at once.
  // orbitRev 18 (Overcharge, stage 12 O3, 4 Dec 2026): orbitRev 17's play and lines, one seeded 8 s window of double planets.
  // orbitRev 20 (22 Dec 2026): the race to the sun, Course 150 and Speed 50.
  // orbitRev 21 (24 Dec 2026, the bigger craft): orbitRev 20's race and parts.
  orbit: { field: "orbitRev", rev: ORBIT_REV_PACED, curve: ORBIT_V20_BAND_CURVE, strictRev: ORBIT_REV_STRICT, std: ORBIT_PACED_STD_SPEC },
  // beatRev 11 (the arcade scoring standard): beatRev 10's play; accuracy on a straight line to 130, four fixed features.
  // beatRev 12 (the Retro overhaul, 15 Nov 2026): beatRev 11 with a missed note scoring 0 rather than −2.
  // beatRev 13 (D5's ladder, 23 Nov 2026): beatRev 12's play at Normal; golden notes full at 5 in 9, the streak at 70 % of the notes.
  // beatRev 14 (Overcharge, stage 12 O2, 4 Dec 2026): beatRev 13's play and lines, one seeded 8 s window of double judged notes.
  // beatRev 15 (the Retro redesign, 18 Dec 2026): beatRev 14's play and lines; the Perfect streak worth 25, accuracy 120.
  // beatRev 16 (the gameplay build, 22 Dec 2026): the shared notes on a straight line to 150, five choices up to 50 more.
  // beatRev 17 (the difficulty pass, 2 Jan 2027): the same parts on its own charts, windows and worths.
  beat: { field: "beatRev", rev: BEAT_REV_DEALT, curve: BEAT_V16_BAND_CURVE, strictRev: BEAT_REV_STRICT, std: BEAT_BUILD_STD },
  // sliceRev 11 (the arcade scoring standard): the core's straight line to 120; combo, golden fruit, tickets and dodges pay up to 80 more.
  // sliceRev 12 (3 Nov 2026): bigger food; the core's straight line from half the food thrown to 120.
  slice: { field: "sliceRev", rev: SLICE_REV_LINE, curve: SLICE_V13_BAND_CURVE, strictRev: SLICE_REV_STRICT },
  // burstRev 10 (the arcade scoring standard): the core's straight line (140 at all 87 atoms); wave clears, golden atoms and lives on top (the help says so).
  // burstRev 12 (the Retro overhaul, 15 Nov 2026): burstRev 11 with the wave-clear bonus running out at 3× the quick time.
  // burstRev 13 (15 Nov 2026): bigger atoms; burstRev 14 (D5, 22 Nov 2026): the middle atoms, the same parts.
  // burstRev 15 (Overcharge, stage 12 O1, 3 Dec 2026): burstRev 14's play and lines, one seeded 8 s window of double atoms.
  // burstRev 18 (the gameplay build, 22 Dec 2026): the five waves 20/25/30/35/40; clear speed and accuracy add up to 50 more.
  burst: { field: "burstRev", rev: BURST_REV_DEALT, curve: BURST_V19_BAND_CURVE, strictRev: BURST_REV_STRICT, std: BURST_STEPS_STD },
  // swingRev 17 (the sliding hooks and the clean-swing streak, 90 s): the course's straight line to 140, full at SWING_V17_FULL
  // per mille; pars, gates and the streak pay up to 60 more (the help says so).
  // swingRev 19 (D5, 23 Nov 2026, the ladder): swingRev 18 at every level with the pterodactyl's chase as the levels'
  // lever and Normal's pars a little later; Normal's course line is unchanged (full at SWING_V17_FULL).
  // swingRev 21 (22 Dec 2026): the race through the jungle, Course 150 and Speed 50.
  // swingRev 22 (24 Dec 2026): the bigger Captain, the same race and parts.
  // swingRev 24 (2 Jan 2027): the race through the forest, Course 150 and Time 50.
  swing: { field: "swingRev", rev: SWING_REV_FOREST, curve: GR_V24_BAND_CURVE, strictRev: SWING_REV_STRICT, std: GR_STD_SPEC },
  // bullRev 9 (the arcade scoring standard, docs/arcade-standard/bullseye.md): the dart total on a straight line, plus the
  // bull streak and dead-centre darts.
  // Flightpath's comeback (bullRev 10, 18 Dec 2026): archery, 12 arrows in 4 ends; arrow total, inner tens, hoops, calm ends.
  bullseye: { field: "bullRev", rev: BULLSEYE_REV_BUILD, curve: FP13_BAND_CURVE, strictRev: BULLSEYE_REV_STRICT, std: FP13_STD_SPEC },
  // pinRev 6 (29 Oct 2026): the arcade scoring standard (table points on a straight line to 130, four features to 70).
  // pinRev 7 (the Retro overhaul, 15 Nov 2026): pinRev 6 with one J-O-U-L-Z set filling its part.
  // pinRev 9 (D5's ladder, 23 Nov 2026): pinRev 8's play, table points full at 56,000, jackpots 8 each, ramp combos 8 each.
  // pinRev 10 (Overcharge, stage 12 O2, 4 Dec 2026): pinRev 9's play and lines, one seeded 8 s window of double table points.
  // pinRev 11 (the gameplay build, 22 Dec 2026): the general table 40; the other seven objectives add up to 160 more.
  // pinRev 13 (23 Dec 2026): pinRev 11's rules and parts on pinRev 12's taller table, launched by a plunger.
  pinball: { field: "pinRev", rev: PIN_REV_BUILD, curve: PIN_V14_BAND_CURVE, strictRev: PIN_REV_STRICT, std: PIN_BUILD_STD },
  // Cards & Board (30 Oct 2026), on the arcade scoring standard from their first revision: the core's straight line
  // (Minesweeper in per mille of the safe squares beyond the opening, Mahjong in pairs) and fixed features to 200.
  // minesRev 2 (13 Nov 2026): 20 mines, the same straight core line.
  // minesRev 9 (22 Dec 2026): Normal on the accuracy score, minesRev 3's board (the curve is
  // display only: uncleared, the share pays up to 120).
  // minesRev 13 (2 Jan 2027): the blast, a mine locks the board for 3 s and costs 15 points.
  // minesRev 3 (15 Nov 2026, the Logic overhaul's levels): the gentler Normal, 16 mines; today's minesRev 2 is Hard.
  minesweeper: { field: "minesRev", rev: MINES_REV_NORMAL_BLAST, curve: MINES_V1_BAND_CURVE, std: MINES_STD_SPEC_BLAST, born: true },
  // mahjongRev 4 (Overcharge, stage 12 O4, 4 Dec 2026): mahjongRev 2's play and lines, one seeded 8 s window of double pairs.
  // mahjongRev 6 (22 Dec 2026, docs/gameplay/games/mahjong.md): pairs 160, speed 40; no Shuffle, no Overcharge.
  // mahjongRev 7 (26 Dec 2026): 24 pairs round two bridges in 75 s; pairs 144, speed 56.
  // mahjongRev 8 (2 Jan 2027): the same on a clock for each level.
  mahjong: { field: "mahjongRev", rev: MAHJONG_REV_CLOCKS, curve: MAHJONG_TWO_CURVE, std: MAHJONG_CLOCKS_SPEC, born: true },
  // Landing Lights (Dec 2026), an Attention game on the arcade engine, born on the standard (landingRev 1; landingRev 2 on 22 Dec 2026): Landings 120 on
  // a straight line to the level's goal (Normal 26), Survive 50, Clean 30.
  landing: { field: "landingRev", rev: LANDING_REV, curve: LL_BAND_CURVE, std: LL_STD_SPEC, born: true },
  // One Match (Logic) and Tight Fit (Pattern), Dec 2026, on the arcade engine and born on the standard. One Match: Blown 120,
  // a straight line over every bomb dealt, Clean sweeps 40, Match left 40. Tight Fit: Walls 120, a straight line over the
  // level's walls, No wasted turns 60, Speed 20. Both curves are in hundredths of the whole (the count differs by level).
  onematch: { field: "oneMatchRev", rev: ONE_MATCH_REV, curve: OM_BAND_CURVE, std: OM_STD_SPEC, born: true },
  tightfit: { field: "tightFitRev", rev: TIGHT_FIT_REV, curve: TF_BAND_CURVE, std: TF_STD_SPEC, born: true },
  // The Sports group (30 Oct 2026), born on the arcade scoring standard (rev 1; no earlier band revision).
  // Home Run deals homerunRev 3 since 1 Nov 2026 (the swing choice and the pitcher's tell; core full at 460 ft a pitch).
  // homerunRev 5 / freekickRev 5 since 15 Nov 2026 (the innings; the layered kick): runs 100 (straight to 18) and goals 120.
  // homerunRev 7 since 18 Dec 2026 (comebacks build 2): runs 100 (straight to 10), home runs 30, gap hits 30, balls taken 20, perfect hits 20.
  // homerunRev 10 since 26 Dec 2026 (three innings): runs 110 (straight to 11), hits and walks 45, outs left 45.
  homerun: { field: "homerunRev", rev: HOMERUN_REV_10, curve: HOMERUN_V10_BAND_CURVE, std: HOMERUN_STD_SPEC_V10, born: true },
  // freekickRev 8 since 18 Dec 2026 (comebacks build 2): goals 100 (straight to 8), top bins 40, under the wall 20, pass 25, five in a row 15.
  freekick: { field: "freekickRev", rev: FREEKICK_REV_11, curve: FREEKICK_V9_BAND_CURVE, std: FREEKICK_V11_STD_SPEC, born: true },
  // Apex deals racingRev 4 since 15 Nov 2026 (three named circuits; pace against each circuit's par).
  // D6 (23 Nov 2026): racingRev 5, rev 4's play on the realistic elite's par pace and four clean sectors.
  // 22 Dec 2026: racingRev 6, the race and its finish time (150 + 50).
  racing: { field: "racingRev", rev: RACING_REV_DEALT, curve: stdCoreCurve(RACING_V7_STD_SPEC), std: RACING_V7_STD_SPEC, born: true },
  // Cards & Board (30 Oct 2026): born on the arcade scoring standard at revision 1.
  // freecellRev 4 (3 Nov 2026): the 40-card deal (Ace to 10), cards 60 + par 50 + speed 90.
  // freecellRev 5 (7 Nov 2026): cards 105 to all 40 home + par 50 + speed 45.
  // freecellRev 8 (22 Dec 2026): cards home 130 + efficiency 50 + speed 20.
  freecell: { field: "freecellRev", rev: FC_REV_DEALT, curve: stdCoreCurve(FC_STD_SPEC_V9), std: FC_STD_SPEC_V9, born: true },
  // tripeaksRev 2 (3 Nov 2026): the stock par part, the parts re-fitted.
  // tripeaksRev 3 (7 Nov 2026): cards 105, speed 25 (half the speed moved onto the cards).
  // tripeaksRev 5 (Overcharge, stage 12 O4, 4 Dec 2026): tripeaksRev 4's play and lines, one seeded 8 s window of double cards.
  // tripeaksRev 8 (22 Dec 2026, docs/gameplay/games/tripeaks.md): cards 140, longest run 30, stock par 30; no speed, no Overcharge.
  // tripeaksRev 9 (2 Jan 2027, the difficulty pass): cards 60 (the first fifteen), long runs 80, the stock target 60.
  tripeaks: { field: "tripeaksRev", rev: TP_REV_DEALT, curve: SUMMIT9_BAND_CURVE, std: SUMMIT9_STD_SPEC, born: true },
  // pokerSquaresRev 2 (Full House, 31 Oct 2026): the core full at the elite median.
  pokersquares: { field: "pokerSquaresRev", rev: PS_REV, curve: PS_V2_BAND_CURVE, std: PS_STD_SPEC, born: true },
  // Five Hands (31 Oct 2026): born on the arcade scoring standard at revision 1.
  // fiveHandsRev 3 (3 Nov 2026): the flat hand table, the hand points summed, capped at 200 (not every deck reaches it).
  // fiveHandsRev 4 (22 Nov 2026, the scoring review's I2): rev 3's game, 200 at 112 hand points (the realistic elite's level).
  // fiveHandsRev 5 (22 Dec 2026): the draft; the complete hands' points themselves, capped at 200.
  fivehands: { field: "fiveHandsRev", rev: FH_REV_TIMED, curve: stdCoreCurve(FH_STD_SPEC_V6), std: FH_STD_SPEC_V6, born: true },
  // Ricochet (1 Nov 2026): the ninja wall-climb, born on the arcade scoring standard at ricoRev 2 (the old shaft never had a band revision).
  // Moon Climb (ricoRev 3, 3 Nov 2026): its own parts (height, flow, lantern rides, scrolls); ricoRev 4 (15 Nov 2026) the bigger ninja, ricoRev 5 (22 Nov 2026) the 30 × 60 one, the same parts.
  // ricoRev 6 (Overcharge, stage 12 O3, 4 Dec 2026): ricoRev 5's play and lines, one seeded 8 s window of double metres.
  // ricoRev 9 (22 Dec 2026): the race to the summit, Climb 150 and Speed 50.
  // ricoRev 10 (24 Dec 2026): the bigger Captain, the same race and parts.
  ricochet: { field: "ricoRev", rev: MOON_REV_TALL, curve: MOON_RACE_CURVE, std: MOON_TALL_STD_SPEC, born: true },
  // Pyramid, Golf Solitaire and Muggins (1 Nov 2026): born on the arcade scoring standard.
  // pyramidRev 5 (Overcharge, stage 12 O4, 4 Dec 2026): pyramidRev 4's play and lines, one seeded 8 s window of double cards.
  pyramid: { field: "pyramidRev", rev: PY_REV_OC, curve: PY_V2_BAND_CURVE, std: PY_OC_STD_SPEC, born: true },
  // Night Shift (Dec 2026): born on the arcade scoring standard at shiftRev 1.
  nightshift: { field: "shiftRev", rev: SHIFT_REV_DEALT, curve: stdCoreCurve(NIGHTSHIFT_STD_SPEC_PACE), std: NIGHTSHIFT_STD_SPEC_PACE, born: true },
  golfsol: { field: "golfSolRev", rev: GS_REV, curve: GS_V1_BAND_CURVE, std: GS_STD_SPEC, born: true },
  // Rummy Rush (Dec 2026): born on the arcade scoring standard at rummyRev 1.
  // rummyRev 2 (22 Dec 2026): combined cards 140 (20 each) and the deal's turn par 60.
  rummy: { field: "rummyRev", rev: RUMMY_REV_PAR, curve: stdCoreCurve(RUMMY_STD_SPEC_V2), std: RUMMY_STD_SPEC_V2, born: true },
  muggins: { field: "mugginsRev", rev: MG_REV, curve: MG_V1_BAND_CURVE, std: MG_STD_SPEC, born: true },
  // The Reactor (Action, 19 Dec 2026): born on the arcade scoring standard at reactorRev 1.
  reactor: { field: "reactorRev", rev: RC_REV_DEALT, curve: RC_V3_BAND_CURVE, std: RC_STD_SPEC_V3, born: true },
  // The Sports group (30 Oct 2026): on the arcade scoring standard from their first stamp (the core's straight line, the spec's parts).
  // golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026): the same four parts on the hole bank.
  // D6 (27 Nov 2026): golfRev 4, golfRev 3's holes on each level's own figures.
  minigolf: { field: "golfRev", rev: MINIGOLF_REV_BUILD, curve: stdCoreCurve(MINIGOLF_STD_SPEC_V8), std: MINIGOLF_STD_SPEC_V8, born: true },
  pool: { field: "poolRev", rev: POOL_REV, curve: stdCoreCurve(POOL_STD_SPEC), std: POOL_STD_SPEC, born: true },
  curling: { field: "curlRev", rev: CURLING_REV_V10, curve: stdCoreCurve(CURLING_STD_SPEC), std: CURLING_STD_SPEC, born: true },
  // Blockfall (Retro) and Alley Roll (Sports), 1 Nov 2026: born on the arcade scoring standard at revision 1.
  // Blockzone (blockfallRev 2, 3 Nov 2026): 90 s, no hold, its own parts (lines, pieces, multi-line clears, low stack).
  // blockfallRev 4 (Overcharge, stage 12 O1, 3 Dec 2026): Blockzone's play and lines at every level, with one seeded 8 s
  // window where lines count twice.
  // blockfallRev 6 (22 Dec 2026): one part, the rows cleared.
  blockfall: { field: "blockfallRev", rev: BLOCKFALL_REV_DEALT, curve: stdCoreCurve(BF_LADDER_SPEC), std: BF_LADDER_SPEC, born: true },
  // Ringer (alleyRollRev 2, 3 Nov 2026): the cup stack and the gold cup, four parts.
  // Downhill (Sports, Dec 2026): born on the arcade scoring standard at downhillRev 1 (gates 130, gold flags 30, speed 40);
  // downhillRev 2 since 22 Dec 2026 (the race: course 150, time 50); 3 since 23 Dec 2026 (the long mountain, the same parts);
  // 4 since 26 Dec 2026 (the clean run: course 100, clean gates 60, time 40); 5 since 31 Dec 2026 (the race: course 150, time 50);
  // 6 since 2 Jan 2027 (the race on levels that really differ, the same parts).
  downhill: { field: "downhillRev", rev: DOWNHILL_REV, curve: stdCoreCurve(DOWNHILL_STD_SPEC), std: DOWNHILL_STD_SPEC, born: true },
  // Slipstream (slipstreamRev 2, 22 Dec 2026; born on the standard at slipstreamRev 1): the race 150, its finish time 50.
  slipstream: { field: "slipstreamRev", rev: SLIPSTREAM_REV_DEALT, curve: stdCoreCurve(SLIPSTREAM_V4_STD_SPEC), std: SLIPSTREAM_V4_STD_SPEC, born: true },
  // Stampede (Action, 27 Dec 2026): born on the arcade scoring standard at stampedeRev 1 (gates 100, walls 50, clean passes 30, men 20); stampedeRev 2 (30 Dec 2026) scores the same.
  stampede: { field: "stampedeRev", rev: STAMPEDE_REV_DEALT, curve: stdCoreCurve(ST_STD_SPEC_V2), std: ST_STD_SPEC_V2, born: true },
  // Puck Rush (puckRev 4, 2 Jan 2027; born on the standard at puckRev 1): goals, first shots and speed at every level.
  puckrush: { field: "puckRev", rev: PUCKRUSH_REV_DEALT, curve: PR_BAND_CURVE, std: PR_STD_SPEC_V4, born: true },
  // Vertigo (Dec 2026): born on the arcade scoring standard; vertigoRev 2 (22 Dec 2026) is the race, Course 150 and Speed 50; vertigoRev 3 (23 Dec 2026) its drag from anywhere, scored the same; vertigoRev 4 (31 Dec 2026) is the rolling race, the same parts; vertigoRev 5 (2 Jan 2027) its levels made real.
  vertigo: { field: "vertigoRev", rev: VERTIGO_REV_DEALT, curve: VR_CURVE, std: VG_STD_SPEC_LEVELS, born: true },
  // Ringer's comeback (alleyRollRev 3, 18 Dec 2026): spin, speed lanes, the turning ring with a called cup, banks; four parts.
  // alleyRollRev 4 (22 Dec 2026, the agreed gameplay): the board's values summed to 200, one part.
  // alleyRollRev 5 (30 Dec 2026, the moving camera, the marks and the kinder swipe): the same one part and values.
  alleyroll: { field: "alleyRollRev", rev: ALLEYROLL_REV_FEEL, curve: AR4_BAND_CURVE, std: AR5_STD_SPEC, born: true },
  // Swerve's comeback (swerveRev 2, 18 Dec 2026): born on the arcade standard (the unstamped lane runner had no band).
  // swerveRev 4 (22 Dec 2026, the Lance's own input and the final storm): the same parts on SV4's targets. swerveRev 5 (26 Dec 2026,
  // the gun fires by itself): 80, 50, 50 and 20. swerveRev 6 (31 Dec 2026, the space race): course 150, time 50. swerveRev 7 (2 Jan 2027, the race made readable) and 8 (the same day, levels that really differ: the dealt stamp) score alike.
  swerve: { field: "swerveRev", rev: SWERVE_REV_LEVELS, curve: SVR_BAND_CURVE, std: SVR_STD_SPEC, born: true },
  // Gold Rush (Retro, Dec 2026): born on the arcade scoring standard at goldrushRev 1 (gems out 120, escape 40, lives 25, depth 15).
  // goldrushRev 2 (22 Dec 2026, the surface depot) and 3 (the deep dig): banked value only, one part of 200.
  goldrush: { field: "goldrushRev", rev: GOLDRUSH_REV_SIZE, curve: stdCoreCurve(GOLDRUSH4_STD_SPEC), std: GOLDRUSH4_STD_SPEC, born: true },
  // Touchdown (Retro, Dec 2026): born on the arcade scoring standard at touchdownRev 1 (pads 120, soft 30, centre 30, fuel 20).
  // touchdownRev 2 (22 Dec 2026): landings 100, precision 60, efficiency 20, speed 20.
  touchdown: { field: "touchdownRev", rev: TOUCHDOWN_REV2, curve: stdCoreCurve(TOUCHDOWN2_STD_SPEC), std: TOUCHDOWN2_STD_SPEC, born: true },
  // Fragile (Speed) and Bring It Down (Strategy), 27 Dec 2026: born on the arcade scoring standard at revision 1; revision 2
  // (30 Dec 2026) reads a touch more kindly and pays the same parts.
  fragile: { field: "fragileRev", rev: FRAGILE_REV_PACE2, curve: stdCoreCurve(FRAGILE4_STD_SPEC), std: FRAGILE4_STD_SPEC, born: true },
  bringdown: { field: "bringdownRev", rev: BRINGDOWN_REV_TOUCH, curve: stdCoreCurve(BRINGDOWN2_STD_SPEC), std: BRINGDOWN2_STD_SPEC, born: true },
  // Past Lives (Action, 27 Dec 2026): born on the arcade scoring standard at pastRev 1; pastRev 2 (30 Dec 2026) pays the same (cells 150, shields 20, speed 30); pastRev 3 (2 Jan 2027) pays cells 110, shields 50, speed 40.
  pastlives: { field: "pastRev", rev: PAST_REV, curve: stdCoreCurve(PAST_STD_SPEC_V3), std: PAST_STD_SPEC_V3, born: true },
  // Return to Sender (Action, 27 Dec 2026): born on the arcade scoring standard at senderRev 1; senderRev 2 (30 Dec 2026) paid the same (ships 130, to sender 50, city 20); senderRev 3 (1 Jan 2027), one at a time: to sender 100, ships 60, full houses 20, city 20.
  sender: { field: "senderRev", rev: SENDER_REV, curve: stdCoreCurve(VOLLEY_STD_SPEC), std: VOLLEY_STD_SPEC, born: true },
  // Swallow the Sun and Flail (Retro, 27 Dec 2026): born on the arcade scoring standard at rev 1 (worlds 80, skims 40, the
  // sun 50, speed 30; wrecked 130, big swings 30, shields 20, speed 20).
  // flailRev 3 (1 Jan 2027, the thrown ball): wrecked 30, big cuts 40, few throws 50, speed 60, shields 20.
  swallow: { field: "swallowRev", rev: SWALLOW_REV2, curve: stdCoreCurve(SWALLOW2_STD_SPEC), std: SWALLOW2_STD_SPEC, born: true },
  flail: { field: "flailRev", rev: FLAIL_REV_THROW, curve: stdCoreCurve(FLAIL_THROW_SPEC), std: FLAIL_THROW_SPEC, born: true },
  // Outpost: born on the arcade scoring standard (outpostRev 1); outpostRev 2 (22 Dec 2026), The Crossing, three parts;
  // outpostRev 3 (2 Jan 2027), the forked valleys: base health 100, enemies stopped 60, coins left 20, sent early 20.
  outpost: { field: "outpostRev", rev: OUTPOST_REV_VALLEYS, curve: VY_BAND_CURVE, std: VY_STD, born: true },
  // Iron Wall (id bastion) bastionRev 3 (3 Nov 2026: eased waves 4–5, a 90 ms green zone, the drones); the tank-defence
  // shooter was born on the arcade scoring standard at bastionRev 2 (the original Bastion, unstamped, never had a score band).
  // bastionRev 4 (15 Nov 2026, the difficulty levels): a gentler game at Easy, Normal and Hard (bastionRev 3's game is
  // Expert); rooms deal Normal, whose spec this is (Armour of Normal's 57 hit points, base of 4).
  // bastionRev 5 (D5's ladder, 23 Nov 2026): every level on rev 5, Normal bastionRev 4's Normal game with Weak spots full
  // at 27 hits (BT5_LEVELS); rooms deal Normal, whose spec this is.
  // bastionRev 6 (Overcharge, stage 12 O3, 4 Dec 2026): bastionRev 5's play and lines, one seeded 8 s window of double hit points.
  // The Storm (Joulz, 18 Dec 2026; docs/arcade-standard/storm.md): born on the arcade scoring standard at stormRev 1; stormRev 2 (22 Dec 2026), stormRev 3 (26 Dec 2026, three storms), then stormRev 4 (2 Jan 2027, kinder storms), the live one.
  storm: { field: "stormRev", rev: STORM_REV_KINDER, curve: stdCoreCurve(STORM_STD_SPEC_V4), std: STORM_STD_SPEC_V4, born: true },
  // Charge & Bank (Joulz, 18 Dec 2026; docs/arcade-standard/chargebank.md): born on the arcade scoring standard at bankRev 1.
  // bankRev 2 (22 Dec 2026): one part, energy secured, on a straight line to 200 at each deal's own target.
  // bankRev 4 (1 Jan 2027): the beat and the catch, on the same one measure.
  chargebank: { field: "bankRev", rev: BANK_REV_CATCH, curve: stdCoreCurve(CHARGEBANK_STD_SPEC_V4), std: CHARGEBANK_STD_SPEC_V4, born: true },
  // Circuit Duel (Joulz, 18 Dec 2026; docs/arcade-standard/circuit.md): born on the arcade scoring standard at circuitRev 1;
  // circuitRev 2 (22 Dec 2026): Fresh wire 150, no points for Overdrive; circuitRev 3 (1 Jan 2027): Fresh wire 50, Loops 90, Gold terminals 40, Sparks left 20.
  circuit: { field: "circuitRev", rev: CIRCUIT_REV_DEALT, curve: stdCoreCurve(CIRCUIT_STD_SPEC_V3), std: CIRCUIT_STD_SPEC_V3, born: true },
  // bastionRev 7 (the Action redesign review, 18 Dec 2026): bastionRev 6's play, lines and window with the far tanks larger.
  // bastionRev 8 (22 Dec 2026, Joe's agreed gameplay): River Valley; armour and the base's health, rooms' Normal here.
  bastion: { field: "bastionRev", rev: BASTION_REV_ARMOUR, curve: stdCoreCurve(BASTION_STD_SPEC_V10.normal), std: BASTION_STD_SPEC_V10.normal, born: true },
  // The Divide (Joulz, 19 Dec 2026; docs/arcade-standard/divide.md): born on the arcade scoring standard at divideRev 1.
  // divideRev 3 (1 Jan 2027): big cuts, cages, gold beacons, time and lives left.
  divide: { field: "divideRev", rev: DIVIDE_REV_CAGE, curve: stdCoreCurve(DIVIDE_STD_SPEC_V3), std: DIVIDE_STD_SPEC_V3, born: true },
  // One Bolt and Hit Me (27 Dec 2026; docs/arcade-standard/onebolt.md, hitme.md): born on the arcade scoring standard at rev 1.
  onebolt: { field: "boltRev", rev: BOLT_REV_DEALT, curve: stdCoreCurve(ONEBOLT3_STD_SPEC), std: ONEBOLT3_STD_SPEC, born: true },
  hitme: { field: "hitRev", rev: HIT_REV_DEALT, curve: stdCoreCurve(HITME_STD_SPEC_V3), std: HITME_STD_SPEC_V3, born: true },
  // All-Rounder (2 Jan 2027; docs/arcade-standard/allrounder.md): born on the arcade scoring standard at rev 1.
  allrounder: { field: "rounderRev", rev: ROUNDER_REV, curve: stdCoreCurve(ROUNDER_STD_SPEC), std: ROUNDER_STD_SPEC, born: true },
} as const satisfies Record<string, LiveBand>;

export type LiveBandGame = keyof typeof LIVE_BANDS;

/** True for a game born on the arcade scoring standard (LiveBand `born`): no score-band history behind it. */
export function liveBornOnStandard(game: string): boolean {
  return (LIVE_BANDS as Record<string, LiveBand>)[game]?.born === true;
}

/** The score-band (strict curve) revision of a game: its `strictRev` once an expansion moved rooms past it, else the dealt one. */
export function liveStrictRev(game: LiveBandGame): number {
  const live: LiveBand = LIVE_BANDS[game];
  return live.strictRev ?? live.rev;
}

/** The "?" help SCORE text for a band game, its numbers from the curve new rounds are dealt on. */
export function liveBandHelp(game: LiveBandGame, units: string, words: BandHelpWords): string {
  return bandHelp(units, LIVE_BANDS[game].curve, words, roundMaxFor(game));
}

/** The "?" help SCORE text for a game on the arcade scoring standard: every part, its maximum and how it pays, 200 in all. */
export function liveStdHelp(game: LiveBandGame, lead = ""): string {
  const live: LiveBand = LIVE_BANDS[game];
  if (!live.std) throw new Error(`liveStdHelp: ${game} is not on the arcade scoring standard`);
  if (game === "freecell" && dealPinned("freecellPreTable")) return stdHelp(FC_STD_SPEC_V6, lead);
  if (game === "freecell" && dealPinned("freecellPreCosts")) return stdHelp(FC_STD_SPEC, lead);
  if (game === "tripeaks" && (dealPinned("tripeaksPreTable") || dealPinned("tripeaksPreOvercharge"))) return stdHelp(TP_OC_STD_SPEC, lead);
  if (game === "minesweeper" && !logicDec22Live()) return stdHelp(MINES_STD_SPEC_V3, lead);
  if (game === "minesweeper" && !levelPaceLive()) return stdHelp(MINES_STD_SPEC_ACC, lead);
  if (game === "tripeaks" && dealPinned("tripeaksPrePark")) return stdHelp(TP_STOCK_SPEC, lead);
  if (game === "mahjong" && dealPinned("mahjongPreBridges")) return stdHelp(MAHJONG_TURTLE_SPEC, lead);
  if (game === "mahjong" && dealPinned("arcadePreB")) return stdHelp(MAHJONG_BRIDGE_SPEC, lead);
  if (game === "downhill" && dealPinned("downhillPreRace")) return stdHelp(DOWNHILL_STD_SPEC_V4, lead);
  if (game === "inkbridge" && dealPinned("inkPrePluck")) return stdHelp(INK_V21_STD, lead);
  if (game === "fivehands" && (dealPinned("fivehandsPreDraft") || dealPinned("fivehandsPre128"))) return stdHelp(FH_STD_SPEC, lead);
  if (game === "rummy" && dealPinned("rummyPrePar")) return stdHelp(RUMMY_STD_SPEC, lead);
  return stdHelp(live.std, lead);
}
