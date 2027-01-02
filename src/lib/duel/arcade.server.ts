import { retroDeal } from "./retroDeals.server";
import { checkOverride } from "@/lib/checkOverride";
import { dealPinned, setDealPin, type DealPin } from "./dealEra";
import { moonDeal, moonLevelOf, MOON_GESTURE_REV, MOON_BIG_REV, MOON_MID_REV, MOON_OC_REV, MOON_REV } from "@/lib/arcade/ricochetNinja";
import { MOON_REV_FLIP, MOON_REV_HERO, MOON_REV_RACE, MOON_REV_TALL, moonRaceLevelOf } from "@/lib/arcade/moonRace";
import { moonDealSeedV9 } from "./moonDealV9.server";
import { moonDealSeedV10 } from "./moonDealV10.server";
import { moon11DealSeed } from "./moonDeal11.server";
import { moon12DealSeed } from "./moonDeal12.server";
import { bastionLadderLevelOf, BASTION_REV_DEALT, BASTION_REV_IRON, BASTION_REV_LADDER, BASTION_REV_LEVELS, BASTION_REV_OC, BASTION_REV_BIG } from "@/lib/arcade/bastionTank";
import { bastionDealSeedV5 } from "./bastionDealV5.server";
import { bastionDealSeedV8 } from "./bastionDealV8.server";
import { swing23DealSeed } from "./swingDeal23.server";
import { flip18DealSeed } from "./flipDeal18.server";
import { bastion10DealSeed } from "./bastionDeal10.server";
import { bastion9DealSeed } from "./bastionDeal9.server";
import { BASTION_REV_ARMOUR, BASTION_REV_PARTS, BASTION_REV_VALLEY } from "@/lib/arcade/bastionValley";
import { VERTIGO_REV, VERTIGO_REV_DRAG, VERTIGO_REV_LEVELS, VERTIGO_REV_RACE, VERTIGO_REV_ROLL, vgLevelOf } from "@/lib/arcade/vertigo";
import { SHIFT_REV_DEALT, SHIFT_REV_HEIST } from "@/lib/arcade/nightshift";
import { nightshiftTimeMs, type NightshiftPuzzleData } from "./nightshift";
import { generateNightshift } from "./nightshiftDeal.server";
import { nightshiftDealSeedV2 } from "./nightshiftDealV2.server";
import { nightshiftDealSeedV3 } from "./nightshiftDealV3.server";
import { vertigoDealSeedV2 } from "./vertigoDealV2.server";
import { vertigoDealSeedV3 } from "./vertigoDealV3.server";
import { vertigoDealSeedV4 } from "./vertigoDealV4.server";
import { vertigoDealSeedV5 } from "./vertigoDealV5.server";
import { OUTPOST_REV, OUTPOST_REV_CROSSING } from "@/lib/arcade/outpost";
import { OUTPOST_REV_VALLEYS } from "@/lib/arcade/outpostValleys";
import { OUTPOST_DEAL_CROSSING } from "./outpostDealCrossing.server";
import { OUTPOST_DEAL_VALLEYS } from "./outpostDealValleys.server";
import type { Level } from "@/lib/levels/levels";
import { gameLevelSettings } from "@/lib/levels/gameLevels";
import { TEN_DROP_DEPTH_REV } from "@/lib/arcade/tenDrop";
import { SLICE_REV_TARGET, SLICE_REV_STRICT, SLICE_REV_LINE, sliceFoodSeedOk } from "@/lib/arcade/slice";
import { FLIP_REV_TARGET, FLIP_REV_STRICT, FLIP_REV_DEAL, FLIP_REV_GRACE, FLIP_REV_LADDER, isFlipLevel } from "@/lib/arcade/flip";
import { flipLevelDealSeed } from "./flipLevelDeals.server";
import { flipLadderDealSeed } from "./flipLadderDeals.server";
import { flipDealSeed } from "./flipDeal.server";
import { wavDealSeed } from "./wavefrontDeal.server";
import { wavDealSeedV16 } from "./wavefrontDealV16.server";
import { BURST_REV_FUSION, BURST_REV_STEPS } from "@/lib/arcade/burstFusion";
import { burstFusionDealSeed } from "./burstFusionDeals.server";
import { burstFusion19DealSeed } from "./burstFusion19Deals.server";
import { PIN_REV_BUILD, PIN_REV_CALLS, PIN_REV_PLUNGER, PIN_REV_TALL } from "@/lib/arcade/pinball";
import { pinballCallDealSeed } from "./pinballCallDeals.server";
import { pinballTallDealSeed } from "./pinballTallDeals.server";
import { pinballPlungerDealSeed } from "./pinballPlungerDeals.server";
import { burstDealSeedV14 } from "./burstLevelDeals.server";
import { flipDealSeedV13 } from "./flipDealV13.server";
import { flipDealSeedV16 } from "./flipDealV16.server";
import { flipDealSeedV17 } from "./flipDealV17.server";
import { caveLevelOf, FLIP_REV_CAVE, FLIP_REV_PAIRS, FLIP_REV_STEADY } from "@/lib/arcade/flipCave";
import { skylineDealSeedV15 } from "./skylineDealV15.server";
import { skylineDealSeedV16 } from "./skylineDealV16.server";
import { skylineDealSeedV12 } from "./skylineDealV12.server";
import { CROSS_REV_DENSE, CROSS_REV_KEEP, CROSS_REV_LIGHT, CROSS_REV_OVERCHARGE, CROSS_REV_FAST, CROSS_REV_RETRO } from "@/lib/arcade/cross";
import { crossLevelDealSeed } from "./crossLevelDeals.server";
import { INK_REV_AIM, INK_REV_ANCHORS, INK_REV_PLUCK, INK_REV_FLEX, INK_REV_RIBBON, INK_REV_SKY, INK_REV_BIG, INK_REV_CLOVER, INK_REV_D6, INK_REV_HILLS, INK_REV_STD, isInkDiff } from "@/lib/arcade/inkBridge";
import { inkAnchorSeed } from "@/lib/arcade/inkAnchors";
import { inkPluckDealSeed } from "./inkPluckDeal.server";
import { inkBigDealSeed } from "./inkBigDeal.server";
import { inkHillsDealSeed } from "./inkHillsDeal.server";
import { inkLevelDealSeed } from "./inkLevelDeals.server";
import { SNAKE_REV_TARGET, SNAKE_REV_12, SNAKE_REV_GRACE, SNAKE_REV_LADDER, SNAKE_REV_OVERCHARGE } from "@/lib/arcade/snake";
import { snakeLevelDealSeed } from "./snakeLevelDeals.server";
import { snakeLoopsDealSeed } from "./snakeDealV18.server";
import { snakeRushDealSeed } from "./snakeDealV19.server";
import { SNAKE_REV_LOOPS } from "@/lib/arcade/snakeLoops";
import { SNAKE_REV_RUSH } from "@/lib/arcade/meteorRush";
import { strategySeed, visualDeals } from "./strategyDeals.server";
import { BUB_REV_LAGOON, BUB_REV_ROOTS, BUB_REV_SHOTS, BUB_REV_ARC, BUB_REV_FAST, BUB_REV_OC, BUB_REV_STD, bubV16LevelName } from "@/lib/arcade/bubble";
import { MATCHUP_REV_D6, MATCHUP_REV_ICE2, MATCHUP_REV_LEVELS, MATCHUP_REV_OVERCHARGE, MATCHUP_REV_REFILL, MATCHUP_REV_SIX } from "@/lib/arcade/matchup";
import { minesBoard, minesGeoFor, minesSolve, MINES_REV_EASY, MINES_REV_EXPERT_D4, MINES_REV_HARD_D4, MINES_REV_LOGIC, MINES_REV_NORMAL, MINES_REV_STD, MINES_RUN_TICKS } from "@/lib/arcade/minesweeper";
import { logicOverhaul1Dealt } from "./logicOverhaul1";
import { MAHJONG_BRIDGE_RULES, mahjongBridgeLevel, MAHJONG_CLOCKS, MAHJONG_REV_BRIDGES, MAHJONG_REV_CLOCKS, MAHJONG_REV_TWO, mahjongBuildClears, MAHJONG_LEVEL_RULES_V3, MAHJONG_REV_DEALT, MAHJONG_REV_LEVELS, MAHJONG_REV_OC, MAHJONG_REV_TURTLE, MAHJONG_TURTLE_DEALS } from "@/lib/arcade/mahjong";
import { SNIP_REV_TARGET, SNIP_REV_EXPAND } from "@/lib/arcade/snip";
import { SKYLINE_REV_TARGET, SKYLINE_REV_STRICT, SKYLINE_REV_LIVES, SKYLINE_REV_COUNT, SKYLINE_REV_FLOORS, SKYLINE_REV_OVERCHARGE, SKYLINE_REV_PAIRS } from "@/lib/arcade/skyline";
import { SKYLINE_REV_THROW } from "@/lib/arcade/skylineThrow";
import { TILT_REV_BIG, TILT_REV_THREE, TILT_REV_LEAN, TILT_REV_PLATES, isTiltLevel } from "@/lib/arcade/tilt";
import { TILT_REV_TIMED } from "@/lib/arcade/tiltPlates";
import { tiltTimedDeals } from "./tiltDealTimed.server";
import { TILT_DEAL_PLATES } from "./tiltDealPlates.server";
import { TILT_DEAL_LEAN } from "./tiltDealLean.server";
import { MATCHUP_DEAL_V16 } from "./matchupDealV16.server";
import { MATCHUP_DEAL_V17 } from "./matchupDealV17.server";
import { BUBBLE_DEAL_V16 } from "./bubbleDealV16.server";
import { BUBBLE_DEAL_V17 } from "./bubbleDealV17.server";
import { TILT_DEAL_V12 } from "./tiltDealV12.server";
import { TILT_DEAL_V13 } from "./tiltDealV13.server";
import { TILT_DEAL_LEVELS } from "./tiltDealLevels.server";
import { TILT_DEAL_LEVELS_V13 } from "./tiltDealLevelsV13.server";
import { JUNC_REV_BAND } from "@/lib/arcade/junction";
import { BINTOSS_REV_TARGET, BINTOSS_REV_STRICT, BINTOSS_REV_STD } from "@/lib/arcade/binToss";
import { BINTOSS_REV_COMEBACK, BINTOSS_REV_FLICK, BINTOSS_REV_ROUTE } from "@/lib/arcade/swish10";
import { swishDealRow } from "./swishDealV11.server";
import { swish12DealRow } from "./swishDealV12.server";
import { swishDealSeedV10 } from "./swishDealV10.server";
import { SWING_REV_TALL, SWING_REV_TARGET, SWING_REV_STRICT, SWING_REV_EXPAND, SWING_REV_ASSAULT, SWING_REV_REWORK, SWING_REV_DARK, SWING_REV_SLIDE, SWING_REV_BIG, SWING_REV_LADDER, swingLadderLevel } from "@/lib/arcade/swing";
import { BRK_REV_CHARGE, BRK_REV_DRILL, BRK_REV_LAUNCH, BRK_REV_SMOOTH, BRK_REV_TARGET, BRK_REV_STRICT, BRK_REV_DEEP, BRK_REV_PHONE, BRK_REV_STD, BRK_REV_CLEAR, BRK_REV_LADDER, BRK_REV_OVERCHARGE } from "@/lib/arcade/breaker";
import { BURST_REV_TARGET, BURST_REV_STRICT, BURST_REV_AIM, BURST_REV_BIG, BURST_REV_SMALL, BURST_REV_OVERCHARGE, BURST_REV_RETRO, BURST_REV_DIRECTIONAL } from "@/lib/arcade/burst";
import { breakerLevelDealSeed } from "./breakerLevelDeals.server";
import { PIN_REV_TARGET, PIN_REV_STRICT, PIN_REV_EXPAND, PIN_REV_LONG, PIN_REV_STD, PIN_REV_SAVE, PIN_REV_LADDER, PIN_REV_OVERCHARGE } from "@/lib/arcade/pinball";
import { pinballLevelDealSeed } from "./pinballLevelDeals.server";
import { WHACK_REV_DEPTH, WHACK_REV_NOTES } from "@/lib/arcade/whack";
import { dealtNotesRev } from "./phoneNotes";
import { WAV_REV_TARGET, WAV_REV_STRICT, WAV_REV_KEEP, WAV_REV_BIG, WAV_REV_WIDE, WAV_REV_OVERCHARGE, WAV_REV_RETRO } from "@/lib/arcade/wavefront";
import { RALLY_REV_TARGET, RALLY_REV_STRICT, RALLY_REV_STD, RALLY_REV_LIVES, RALLY_REV_LADDER, RALLY_REV_OVERCHARGE, RALLY_REV_PLACE } from "@/lib/arcade/rally";
import { ORBIT_REV_PACED, ORBIT_REV_TARGET, ORBIT_REV_STRICT, ORBIT_REV_STD, ORBIT_REV_FUEL, ORBIT_REV_GRACE, ORBIT_REV_BIG, ORBIT_REV_LOST, ORBIT_REV_OC, ORBIT_REV_CHASE, ORBIT_REV_RACE, ORBIT_REV_CRAFT } from "@/lib/arcade/orbit";
import { rallyLevelDealSeed } from "./rallyLevelDeals.server";
import { rallyRedesignDealSeed } from "./rallyRedesignDeals.server";
import { BEAT_REV_BUILD, BEAT_REV_SONG } from "@/lib/arcade/beatSong";
import { SONG_KEYS, songRotation, songTrackIndex, type SongKey } from "@/lib/arcade/beatSongTuning";
import { BEAT_REV_TARGET, BEAT_REV_FLOOR, BEAT_REV_STD, BEAT_REV_LANES, BEAT_REV_OVERCHARGE, BEAT_REV_STREAK25 } from "@/lib/arcade/beat";
import { beatDealSeedV13 } from "./beatDealV13.server";
import { orbitRaceLevelOf } from "@/lib/arcade/orbitRace";
import { orbitRaceCourseForSeed } from "./orbitRaceBank.server";
import { orbitCraftCourseForSeed } from "./orbitCraftBank.server";
import { SWING_REV_FLOW, SWING_REV_HERO, SWING_REV_RACE, swingRaceLevelOf } from "@/lib/arcade/swingRace";
import { swingDealSeedV21 } from "./swingDealV21.server";
import { swingDeal24 } from "./swingDeal24.server";
import { SWING_REV_FOREST } from "@/lib/arcade/grapplerRace";
import { grLevelOf } from "@/lib/arcade/grapplerLevels";
import { swingDealSeedV22 } from "./swingDealV22.server";
import { orbitFuelCourseForSeed, orbitLadderCourseForSeed, orbitXpCourseForSeed, orbitHolesForBankSeed, orbitRev3BankEntryForSeed, orbitRev3PlanetsForSeed, encodeRev3Planets } from "./orbitRev3Course.server";
import { proveSwingSeed } from "./swingProof.server";
import { SWING_V9_BANK } from "./swingBankV9.server";
import { SWING_V13_BANK } from "./swingBankV13.server";
import { swingSlideDealSeed } from "./swingSlideDeal.server";
import { swingBigDealSeed } from "./swingBigDeal.server";
import { swingLevelDealSeed } from "./swingLevelDeal.server";
import { swingLadderDealSeed } from "./swingLadderDeal.server";
import { CLAY_REV_DEPTH } from "@/lib/arcade/clayShoot";
import { WORDFALL_REV_BANDS } from "@/lib/arcade/wordfall";
import { dealtTopupRev } from "./depthTopup";
import { CLASH_QUEUE, CLASH_REV_TALL, CLASH_REV_DEPTH, CLASH_REV_TOPUP } from "@/lib/arcade/colourClash";
/**
 * Server-only seeds for the arcade rounds. One seed per round drives the whole
 * course, so everyone in the room plays the identical run; practice draws a
 * fresh seed each time it starts a round.
 */

import { randomBelow } from "./random";
import { FC_REV, FC_REV_COSTS, FC_REV_DEALT, fcPlayLevelOf, fcV8Bank, FC_REV_PAR98, FC_REV_SHARE, FC_REV_SHORT, fcLevelBank } from "@/lib/arcade/cards/freecell";
import { TP_EXPERT_DEALS, TP_HARD_NOWRAP_DEALS } from "@/lib/arcade/cards/tripeaksExpert.data";
import { TP_EASY_DEALS } from "@/lib/arcade/cards/tripeaks";
import { FC_DEALS } from "@/lib/arcade/cards/freecellDeals.data";
import { summitLevelOf, summitSeconds, TP_REV_DEALT, TP_REV_PARK, TP_LEVEL_RULES_V4, TP_REV, TP_REV_EASE, TP_REV_OC, TP_REV_PAR, TP_REV_SHARE, TP_REV_TABLE, TP_REV_STOCK, tpV4Deals } from "@/lib/arcade/cards/tripeaks";
import { TP_DEALS } from "@/lib/arcade/cards/tripeaksDeals.data";
import { SUMMIT_PARK_DEALS } from "@/lib/arcade/cards/summitParkDeals.data";
import { SUMMIT_PLAN_DEALS } from "@/lib/arcade/cards/summitPlanDeals.data";
import { PS_REV } from "@/lib/arcade/cards/pokerSquares";
import { FH_LEVEL_RULES, FH_LEVEL_RULES_V4, FH_REV, FH_REV_128, FH_REV_FLAT } from "@/lib/arcade/cards/fiveHands";
import { FH_LEVEL_DECKS } from "./fiveHandsLevelDecks.server";
import { FH_DRAFT_SECONDS, FH_REV_DRAFT, FH_REV_TIMED, fhDraftLevelOf } from "@/lib/arcade/cards/fiveHandsDraft";
import { FH_DRAFT_DECKS } from "./fiveHandsDraftDecks.server";
import { MAHJONG_EXPERT_DEALS, MAHJONG_HARD_DEALS } from "./mahjongExpertDeals.server";
import { MAHJONG_BRIDGE_DEALS } from "./mahjongBridgeDeals.server";
import { MAHJONG_TWO_DEALS } from "./mahjongTwoDeals.server";
import { ARCADE_PHASE_SLACK_MS } from "./catalogue";
import { PY_REV, PY_REV_OC, PY_REV_ROWS, PY_REV_SHARE, PY_REV_UNDO_OUT } from "@/lib/arcade/cards/pyramid";
import { GS_REV } from "@/lib/arcade/cards/golfSol";
import { GS_DEALS } from "@/lib/arcade/cards/golfSolDeals.data";
import { MG_REV } from "@/lib/arcade/cards/muggins";
import { rcDeal, RC_REV, RC_REV_DEALT, RC_REV_PEAK } from "@/lib/arcade/reactor";
import { REACTOR_DEALS_V2 } from "./reactor2Deal.server";
import { REACTOR_DEALS_V3 } from "./reactor3Deal.server";
import { BLOCKFALL_REV_CASCADE, BLOCKFALL_REV_LADDER, BLOCKFALL_REV_CHAIN, BLOCKFALL_REV_ZONE, BLOCKFALL_REV_LEVELS, BLOCKFALL_REV_OVERCHARGE } from "@/lib/arcade/blockfall";
import { blockfallDealSeedV2 } from "./blockfallDealV2.server";
import { blockfall6DealSeed } from "./blockfallDealV6.server";
import { breaker16DealSeed } from "./breakerDealV16.server";
import { breaker17DealSeed } from "./breakerDealV17.server";
import { breaker18DealSeed } from "./breakerDealV18.server";
import { blockfallLevelDealSeed } from "./blockfallLevelDeals.server";
import { INKBRIDGE_ANCHORS_TIME_MS, MAHJONG_TWO_TIME_MS, PINBALL14_TIME_MS, VERTIGO4_TIME_MS } from "./types";
import type { BlockfallPuzzleData, FiveHandsPuzzleData, GolfSolPuzzleData, MugginsPuzzleData, PyramidPuzzleData, ReactorPuzzleData, FreecellPuzzleData, PokerSquaresPuzzleData, TripeaksPuzzleData } from "./types";
import { bullseyeWinds, BULLSEYE_REV_TARGET, BULLSEYE_REV_STRICT, BULLSEYE_REV_STD } from "@/lib/arcade/bullseye";
import { BULLSEYE_REV_BUILD, BULLSEYE_REV_COMEBACK, BULLSEYE_REV_SETS, BULLSEYE_REV_TRUE, FP_RUN_TICKS } from "@/lib/arcade/flight10";

/** Flightpath bullRev 10's round clock: its 60 s of arrows and the arcade slack. */
const FLIGHT10_TIME_MS = (FP_RUN_TICKS / 60) * 1000 + 3000;
import { CROSS_CARGO_RUN_TICKS, CROSS_REV_CARGO, CROSS_REV_DEALT, CROSS_REV_TIMETABLE, CROSS_TIMETABLE_RUN_TICKS } from "@/lib/arcade/crossCargo";
import { crossCargoDealSeed } from "./crossCargoDeals.server";
import { crossTimetableDealSeed } from "./crossTimetableDeals.server";
import { RALLY_REV_ATTACK, RALLY_REV_BUILD } from "@/lib/arcade/rallyAttack";
import { rallyAttackDealSeed } from "./rallyAttackDeals.server";
import { WAV_REV_BUILD, WAV_REV_FLEET } from "@/lib/arcade/wavefrontFleet";
import { wavefrontFleetDealSeed } from "./wavefrontFleetDeals.server";
import { wavefrontFleet20DealSeed } from "./wavefrontFleet20Deals.server";
import { flightDealSeedV10 } from "./flightDealV10.server";
import { flightDealSeed } from "./flightDealV11.server";
import { flight12DealSeed } from "./flightDealV12.server";
import { swerveDealSeedV3 } from "./swerveDealV3.server";
import { swerveDealSeedV4 } from "./swerveDealV4.server";
import { swerveDealSeedV5 } from "./swerveDealV5.server";
import { flipDealV19 } from "./flipDealV19.server";
import { FLIP_REV_RACE } from "@/lib/arcade/flipRace";
import { frLevelOf } from "@/lib/arcade/flipRaceLevels";
import { swerveDealV6 } from "./swerveDealV6.server";
import { swerveDealV7 } from "./swerveDealV7.server";
import { swerveDealV8 } from "./swerveDealV8.server";
import { SWERVE_REV_LEVELS, SWERVE_REV_RACE, SWERVE_REV_SIGHT } from "@/lib/arcade/swerveRace";
import { SWERVE_REV_AUTO, SWERVE_REV_FIELD, SWERVE_REV_LANCE } from "@/lib/arcade/swerve2";
import { MOON_TALL_TIME_MS } from "./types";
import type {
  BinTossPuzzleData,
  BullseyePuzzleData,
  MatchupPuzzleData,
  CrossPuzzleData,
  DualPuzzleData,
  RicoPuzzleData,
  SkylinePuzzleData,
  SnakePuzzleData,
  SwervePuzzleData,
  BreakerPuzzleData,
  PinballPuzzleData,
  MinesweeperPuzzleData,
  MahjongPuzzleData,
  RallyPuzzleData,
  SteadyPuzzleData,
  SlicePuzzleData,
  BubblePuzzleData,
  BeatPuzzleData,
  WhackPuzzleData,
  TenDropPuzzleData,
  WordfallPuzzleData,
  ClayShootPuzzleData,
  WavefrontPuzzleData,
  BastionPuzzleData,
  VertigoPuzzleData,
  OutpostPuzzleData,
  RooftopPuzzleData,
  FlipPuzzleData,
  JunctionPuzzleData,
  InkBridgePuzzleData,
  BurstPuzzleData,
  OrbitPuzzleData,
  SwingPuzzleData,
  SnipPuzzleData,
  TiltPuzzleData,
  HotFloorPuzzleData,
  StroopPuzzleData,
} from "./types";
import { FLIP_RACE_TIME_MS, SWERVE_RACE_TIME_MS } from "./types";

/** A fresh 32-bit seed from the platform CSPRNG. */
export function arcadeSeed(): number {
  return randomBelow(0x7fff_ffff) + 1;
}

/* Cards & Board (30 Oct 2026): the arcade scoring standard from revision 1. */

/**
 * Checks written for Free Cell freecellRev 4, Summit tripeaksRev 2 and Thirteen pyramidRev 1 (before the 7 Nov 2026
 * partial-credit stamps, docs/arcade-standard/freecell.md, tripeaks.md, pyramid.md): deal those stamps as rooms did
 * before freecellRev 5, tripeaksRev 3 and pyramidRev 2 (returns the previous setting), so they keep proving what they
 * were written for.
 */
export function pinCardsPreShare(on: boolean): boolean {
  return setDealPin("cardsPreShare", on);
}

/** FreeCell: a bank deal (its index), proved solvable with a known par; a level deal from its level's own bank. */
export function generateFreecell(level?: Level): FreecellPuzzleData {
  // freecellRev 6 (D6, 23 Nov 2026): rev 5's game, par full within an eighth over par. Checks written for rev 5 pin
  // freecellPrePar98.
  // freecellRev 8 (22 Dec 2026): the same banks at every level. Checks written for the stamps before pin freecellPreCosts
  // (or one of the older eras).
  if (!dealPinned("freecellPreCosts") && !dealPinned("freecellPreTable") && !dealPinned("freecellPrePar98") && !dealPinned("cardsPreShare") && !dealPinned("d6PreLevels"))
  {
    // freecellRev 9 (2 Jan 2027, the difficulty pass): its own deals a level apart; freecellRev 8 before it.
    const rev = dealPinned("arcadePreDifficulty") ? FC_REV_COSTS : FC_REV_DEALT;
    return { type: "freecell", seed: randomBelow(fcV8Bank(fcPlayLevelOf(level), rev).length), freecellRev: rev };
  }
  const freecellRev = dealPinned("freecellPrePar98") ? FC_REV_SHARE : dealPinned("freecellPreTable") ? FC_REV_PAR98 : FC_REV;
  if (level === "easy" || level === "hard" || level === "expert") {
    // D6's levels (23 Nov 2026): a freecellRev 6 level deal indexes its D6 bank (FC_LEVEL_RULES_V6: Hard 3 free cells on
    // 40 cards, Expert 2 on 52). Checks written for the levels before pin d6PreLevels.
    if (!dealPinned("d6PreLevels") && freecellRev >= FC_REV_PAR98) return { type: "freecell", seed: randomBelow(fcLevelBank(level, FC_REV_PAR98).length), freecellRev };
    // The difficulty levels (15 Nov 2026): the seed indexes the level's bank (the deal stamps `level` itself).
    return { type: "freecell", seed: randomBelow(fcLevelBank(level).length), freecellRev: FC_REV_SHARE };
  }
  // freecellRev 5 (7 Nov 2026): rev 4's deal and bank, the core rising to all 40 home.
  return { type: "freecell", seed: randomBelow(FC_DEALS.length), freecellRev: dealPinned("cardsPreShare") ? FC_REV_SHORT : freecellRev };
}

/** TriPeaks: a bank deal (its index), proved clearable with a run of ten. */
export function generateTripeaks(level?: Level): TripeaksPuzzleData {
  // tripeaksRev 8 (22 Dec 2026, docs/gameplay/games/tripeaks.md): the park and no Overcharge, every level on its own proved
  // deals. Checks written for the stamps before pin tripeaksPrePark (or an older Summit pin).
  if (!(["tripeaksPrePark", "tripeaksPreStock", "tripeaksPreTable", "tripeaksPreOvercharge", "tripeaksPreEase", "cardsPreShare", "d6PreLevels"] as const).some((pin) => dealPinned(pin))) {
    const name = summitLevelOf(level);
    // tripeaksRev 9 (2 Jan 2027, the difficulty pass): its own proved deals, three stock cards to read and the points where planning is.
    const rev = dealPinned("arcadePreDifficulty") ? TP_REV_PARK : TP_REV_DEALT;
    return { type: "tripeaks", seed: randomBelow((rev === TP_REV_PARK ? SUMMIT_PARK_DEALS : SUMMIT_PLAN_DEALS)[name].length), tripeaksRev: rev, timeLimitMs: summitSeconds(name, rev) * 1000 + ARCADE_PHASE_SLACK_MS } as TripeaksPuzzleData;
  }
  // tripeaksRev 4 (D6, 23 Nov 2026): rev 3's game on easier run, stock par and speed figures. Checks written for rev 3
  // pin tripeaksPreEase.
  const tripeaksRev = dealPinned("tripeaksPreEase") ? TP_REV_SHARE : TP_REV;
  // tripeaksRev 5 (Overcharge, stage 12 O4, 4 Dec 2026): tripeaksRev 4's deals and play at every level, stamped 5 with one
  // seeded 8 s window of double cards cleared (tripeaksPreOvercharge: tripeaksRev 4 as rooms dealt it before).
  const ocRev = tripeaksRev === TP_REV_EASE && !dealPinned("tripeaksPreOvercharge") ? (dealPinned("tripeaksPreTable") ? TP_REV_OC : dealPinned("tripeaksPreStock") ? TP_REV_TABLE : TP_REV_STOCK) : tripeaksRev;
  if ((level === "easy" || level === "hard" || level === "expert") && !dealPinned("d6PreLevels") && tripeaksRev === TP_REV_EASE) {
    // D6's levels (23 Nov 2026): the clock (90 / 45 / 25 s, the run plus the arcade phase's slack on the puzzle), the stock
    // cut on Hard and Expert, the Normal bank's deals within the level's stock par (TP_LEVEL_RULES_V4, tpV4Deals).
    return { type: "tripeaks", seed: randomBelow(tpV4Deals(level).length), tripeaksRev: ocRev, timeLimitMs: TP_LEVEL_RULES_V4[level].seconds! * 1000 + ARCADE_PHASE_SLACK_MS } as TripeaksPuzzleData;
  }
  // The difficulty levels (15 Nov 2026): Expert deals from its own no-wrap bank; Easy and Hard the Normal bank.
  if (level === "expert") return { type: "tripeaks", seed: randomBelow(TP_EXPERT_DEALS.length), tripeaksRev: TP_REV_SHARE };
  if (level === "easy") return { type: "tripeaks", seed: randomBelow(TP_EASY_DEALS.length), tripeaksRev: TP_REV_SHARE };
  if (level === "hard") return { type: "tripeaks", seed: randomBelow(TP_HARD_NOWRAP_DEALS.length), tripeaksRev: TP_REV_SHARE };
  // tripeaksRev 3 (7 Nov 2026): rev 2's deals and pars, half the speed moved onto the cards.
  return { type: "tripeaks", seed: randomBelow(TP_DEALS.length), tripeaksRev: dealPinned("cardsPreShare") ? TP_REV_PAR : ocRev };
}

/** Poker Squares: any seed; the sim builds the target grid and dealing order from it. */
export function generatePokerSquares(): PokerSquaresPuzzleData {
  return { type: "pokersquares", seed: arcadeSeed(), pokerSquaresRev: PS_REV };
}

/** Five Hands: any seed; the sim shuffles the deck and proves its witness (perfect play reaches 200). */
export function generateFiveHands(level?: Level): FiveHandsPuzzleData {
  // fiveHandsRev 6 (2 Jan 2027): rev 5's draft, with finishing quickly worth points.
  // fiveHandsRev 5 (22 Dec 2026): the draft, every level on its own proved decks (FH_DRAFT_DECKS). Checks written for the
  // stamps before pin fivehandsPreDraft (or fivehandsPre128 / d6PreLevels, whose stamps are older still).
  if (!dealPinned("fivehandsPreDraft") && !dealPinned("fivehandsPre128") && !dealPinned("d6PreLevels")) {
    const name = fhDraftLevelOf(level);
    const decks = FH_DRAFT_DECKS[name];
    return { type: "fivehands", seed: decks[arcadeSeed() % decks.length]!, fiveHandsRev: dealPinned("arcadePreDifficulty") ? FH_REV_DRAFT : FH_REV_TIMED, timeLimitMs: FH_DRAFT_SECONDS[name] * 1000 + ARCADE_PHASE_SLACK_MS };
  }
  // fiveHandsRev 4 (D6, 22 Nov 2026): rev 3's game, 200 at 112 hand points. Checks written for rev 3 pin fivehandsPre128.
  const fiveHandsRev = dealPinned("fivehandsPre128") ? FH_REV_FLAT : FH_REV;
  if (level === "easy" || level === "hard" || level === "expert") {
    // D6's levels (23 Nov 2026): fiveHandsRev 4 level deals play FH_LEVEL_RULES_V4 (the level's clock and table, 200 at its
    // own hand points) on a deck from its proved list (FH_LEVEL_DECKS, scripts/fivehands-level-decks.ts: the best
    // arrangement reaches 200 at a human pace through the grade). Checks written for the levels before pin d6PreLevels.
    if (!dealPinned("d6PreLevels") && fiveHandsRev === FH_REV_128) {
      const list = FH_LEVEL_DECKS[level];
      const at = arcadeSeed();
      return { type: "fivehands", seed: list[((at % list.length) + list.length) % list.length]!, fiveHandsRev, timeLimitMs: FH_LEVEL_RULES_V4[level].seconds * 1000 + ARCADE_PHASE_SLACK_MS } as FiveHandsPuzzleData;
    }
    // The difficulty levels (15 Nov 2026): a level's own clock (its run plus the arcade phase's slack) on the puzzle.
    return { type: "fivehands", seed: arcadeSeed(), fiveHandsRev: FH_REV_FLAT, timeLimitMs: FH_LEVEL_RULES[level].seconds * 1000 + ARCADE_PHASE_SLACK_MS } as FiveHandsPuzzleData;
  }
  return { type: "fivehands", seed: arcadeSeed(), fiveHandsRev };
}

/** Pyramid: any seed; the sim builds the deal with a witness line (ten pyramid pairs) and proves it. */
export function generatePyramid(level?: Level): PyramidPuzzleData {
  // pyramidRev 2 (7 Nov 2026): the same deals, half the speed moved onto the cards.
  // pyramidRev 3 (15 Nov 2026): the same deals and parts; a dead end waits for Undo or Reset. Checks written before it pin
  // the game reviews' era (preGameReviewNov15) and get pyramidRev 2.
  const before = dealPinned("cardsPreShare") ? 1 : dealPinned("preGameReviewNov15") ? PY_REV_SHARE : PY_REV_UNDO_OUT;
  // pyramidRev 4 (D6, 23 Nov 2026): Normal's Speed full by 22 s. Checks written for rev 3 pin pyramidPreSpeed22.
  const pyramidRev = before === PY_REV_UNDO_OUT && !dealPinned("pyramidPreSpeed22") ? PY_REV : before;
  // D6's levels: a level deal plays pyramidRev 4, the level's rows (PY_LEVEL_RULES_V4); checks written before D6 pin
  // d6PreLevels and get the level rounds before on pyramidRev 3.
  // pyramidRev 5 (Overcharge, stage 12 O4, 4 Dec 2026): pyramidRev 4's deals and play at every level, stamped 5 with one
  // seeded 8 s window of double pyramid cards (pyramidPreOvercharge: pyramidRev 4 as rooms dealt it before).
  const oc = (rev: number) => (rev === PY_REV_ROWS && !dealPinned("pyramidPreOvercharge") ? PY_REV_OC : rev);
  if (level === "easy" || level === "hard" || level === "expert") return { type: "pyramid", seed: arcadeSeed(), pyramidRev: oc(!dealPinned("d6PreLevels") && pyramidRev === PY_REV_ROWS ? PY_REV_ROWS : before) };
  return { type: "pyramid", seed: arcadeSeed(), pyramidRev: oc(pyramidRev) };
}

/** Golf Solitaire: a bank deal (its index), cleared by a strong human line and proved with five runs of four. */
export function generateGolfSol(): GolfSolPuzzleData {
  return { type: "golfsol", seed: randomBelow(GS_DEALS.length), golfSolRev: GS_REV };
}

/**
 * The Reactor (reactorRev 3, 26 Dec 2026): a seed from the level's proved list, on each of which a player with two thumbs
 * reaches 200 through the server's replay (scripts/reactor3-deal.ts). The drift, alarms, demand and trips come from the
 * seed; Peak Demand is at the same times in every round. The deal stamps the level itself.
 */
export function generateReactor(level?: Level): ReactorPuzzleData {
  if (dealPinned("joulzPreDec22")) {
    for (let i = 0; i < 16; i++) {
      const seed = arcadeSeed();
      if (rcDeal(seed, level ?? "normal").tries >= 0) return { type: "reactor", seed, reactorRev: RC_REV };
    }
    return { type: "reactor", seed: RC_FALLBACK_SEED, reactorRev: RC_REV };
  }
  if (dealPinned("reactorPreBet")) {
    const old = REACTOR_DEALS_V2[level ?? "normal"];
    return { type: "reactor", seed: old[randomBelow(old.length)]!, reactorRev: RC_REV_PEAK };
  }
  const seeds = REACTOR_DEALS_V3[level ?? "normal"];
  return { type: "reactor", seed: seeds[randomBelow(seeds.length)]!, reactorRev: RC_REV_DEALT };
}
/** reactorRev 1's fallback: a seed proved at every level (reactor-check). Dealt only under joulzPreDec22. */
export const RC_FALLBACK_SEED = 1;

/** Muggins: any seed; the sim shuffles the tiles and proves a witness line (perfect play reaches 200). */
export function generateMuggins(): MugginsPuzzleData {
  return { type: "muggins", seed: arcadeSeed(), mugginsRev: MG_REV };
}

/**
 * Blockzone (Blockfall's id, Retro): blockfallRev 2 (3 Nov 2026), a seed from its own proved deal (the oracle took it to
 * 200 through the server replay). blockfallRev 1 rounds keep their seeds from the first deal.
 */
export function generateBlockfall(level?: Level): BlockfallPuzzleData {
  // blockfallRev 3 (D5's ladder, 23 Nov 2026): Easy, Hard and Expert deal a seed from their own proved list (the oracle
  // held to the human limits takes it to 200 through the server replay) on the levels' new table; Normal stays
  // blockfallRev 2 from its deal. Checks written for blockfallRev 2's levels pin blockfallPreLevels.
  const room = arcadeSeed();
  // blockfallRev 6 (22 Dec 2026, the gameplay record): cascades, Hold and one score, at every level from its own proved
  // list (blockfallDealV6.server.ts); blockfallPreCascade deals blockfallRev 5 and older, with their own pins.
  const cascades = !["blockfallPreCascade", "blockfallPreChain", "blockfallPreOvercharge", "blockfallPreLevels"].some((pin) => dealPinned(pin as "blockfallPreCascade"));
  // blockfallRev 7 (2 Jan 2027, the difficulty pass): the same seeds, proved again on its own levels; arcadePreDifficulty deals blockfallRev 6.
  if (cascades) return { type: "blockfall", seed: blockfall6DealSeed(room, level ?? "normal"), blockfallRev: dealPinned("arcadePreDifficulty") ? BLOCKFALL_REV_CASCADE : BLOCKFALL_REV_LADDER };
  // blockfallRev 4 (Overcharge, stage 12 O1, 3 Dec 2026; docs/arcade-standard/blockfall.md "blockfallRev 4"): the same
  // seeds and play at every level, plus one seeded 8 s window of double lines (blockfallPreOvercharge: 2 and 3 as before).
  const oc = !dealPinned("blockfallPreOvercharge");
  const live = dealPinned("blockfallPreChain") ? BLOCKFALL_REV_OVERCHARGE : BLOCKFALL_REV_CHAIN;
  if (level && level !== "normal" && !dealPinned("blockfallPreLevels")) return { type: "blockfall", seed: blockfallLevelDealSeed(room, level), blockfallRev: oc ? live : BLOCKFALL_REV_LEVELS };
  return { type: "blockfall", seed: blockfallDealSeedV2(room), blockfallRev: oc && !(level && level !== "normal") ? live : BLOCKFALL_REV_ZONE };
}

/**
 * Checks written for blockfallRev 2's levels: deal Blockzone's Easy, Hard and Expert on blockfallRev 2 from Normal's deal
 * as rooms did before blockfallRev 3 (D5's ladder, 23 Nov 2026; returns the previous setting). Normal is unchanged either way.
 */
export function pinBlockfallPreLevels(on: boolean): boolean {
  return setDealPin("blockfallPreLevels", on);
}

export function generateSwerve(level?: unknown): SwervePuzzleData {
  if (dealPinned("swervePreComeback")) return { type: "swerve", seed: arcadeSeed() };
  // Swerve's comeback (swerveRev 2, the rock field, 18 Dec 2026; docs/arcade-standard/swerve.md "swerveRev 2"): every
  // level deals from its own proved deal (swerveDealV2.server.ts); `level` is stamped off Normal.
  const at = level === "easy" || level === "hard" || level === "expert" ? level : "normal";
  // swerveRev 3 (19 Dec 2026, Joe's review of PR 765): the busy field (smaller rocks, many more decoys), from its own
  // proved deal (swerveDealV3.server.ts). Rev 2 was never dealt to a room; its rounds would still replay on rev 2's field.
  if (dealPinned("swervePreLance")) return { type: "swerve", seed: swerveDealSeedV3(at, arcadeSeed()), swerveRev: SWERVE_REV_FIELD, ...(at === "normal" ? {} : { level: at }) };
  // swerveRev 4 (22 Dec 2026, docs/gameplay/games/swerve.md): the Lance's own input, orange rocks and the final storm, from
  // its own proved deal (swerveDealV4.server.ts).
  if (dealPinned("swervePreAuto")) return { type: "swerve", seed: swerveDealSeedV4(at, arcadeSeed()), swerveRev: SWERVE_REV_LANCE, ...(at === "normal" ? {} : { level: at }) };
  // swerveRev 5 (26 Dec 2026, docs/arcade-standard/swerve.md "swerveRev 5"): the gun fires by itself and the Lance pays by the
  // cut, from its own proved deal (swerveDealV5.server.ts).
  if (dealPinned("swervePreRace")) return { type: "swerve", seed: swerveDealSeedV5(at, arcadeSeed()), swerveRev: SWERVE_REV_AUTO, ...(at === "normal" ? {} : { level: at }) };
  // swerveRev 6 (31 Dec 2026, docs/arcade-standard/swerve.md "swerveRev 6"): the space race. Its own proved deal
  // (swerveDealV6.server.ts) gives the course and its proved best run, which the time points are measured against.
  // swerveRev 7 (2 Jan 2027, docs/arcade-standard/swerve.md "swerveRev 7"): the race made readable and tuned again, from its
  // own proved deal (swerveDealV7.server.ts).
  // swerveRev 8 (2 Jan 2027, docs/arcade-standard/swerve.md "swerveRev 8"): the same race on levels that really differ, from its
  // own proved deal (swerveDealV8.server.ts).
  const [rev, deal] = dealPinned("swervePreSight")
      ? ([SWERVE_REV_RACE, swerveDealV6] as const)
      : dealPinned("swervePreLevels")
        ? ([SWERVE_REV_SIGHT, swerveDealV7] as const)
        : ([SWERVE_REV_LEVELS, swerveDealV8] as const),
    course = deal(at, arcadeSeed());
  return { type: "swerve", seed: course.seed, swerveRev: rev, best: course.best, timeLimitMs: SWERVE_RACE_TIME_MS, ...(at === "normal" ? {} : { level: at }) };
}

/** Checks written for swerveRev 6: deal Swerve's race as it was first built, before swerveRev 7 (returns the previous setting). */
export function pinSwervePreSight(on: boolean): boolean {
  return setDealPin("swervePreSight", on);
}

/** Checks written for swerveRev 7: deal Swerve's race as it was before its levels really differed, swerveRev 8 (returns the previous setting). */
export function pinSwervePreLevels(on: boolean): boolean {
  return setDealPin("swervePreLevels", on);
}

/** Checks written for swerveRev 5: deal Swerve on the rock field as before the race, swerveRev 6 (returns the previous setting). */
export function pinSwervePreRace(on: boolean): boolean {
  return setDealPin("swervePreRace", on);
}

/** Checks written for swerveRev 4: deal Swerve with its Fire button as before swerveRev 5 (returns the previous setting). */
export function pinSwervePreAuto(on: boolean): boolean {
  return setDealPin("swervePreAuto", on);
}

/** Checks written for swerveRev 3: deal Swerve on the busy field as before swerveRev 4 (returns the previous setting). */
export function pinSwervePreLance(on: boolean): boolean {
  return setDealPin("swervePreLance", on);
}

/** Checks written for the five-lane runner: deal Swerve unstamped as before the comeback (returns the previous setting). */
export function pinSwervePreComeback(on: boolean): boolean {
  return setDealPin("swervePreComeback", on);
}

export function generateSkyline(level?: Level): SkylinePuzzleData {
  // Levels (15 Nov 2026, docs/arcade-standard/skyline.md "Levels"): the same seed and stamp at every level; the deal
  // stamps `level` and the sim reads it (skylineGameFor). No proved deal on skylineRev 11: every seed is proved at every
  // level (skyline-levels-check).
  // skylineRev 9: skylineRev 8's play on the arcade scoring standard (29 Oct 2026, docs/arcade-standard/skyline.md).
  // skylineRev 10 (Nov 2026, the scoring audit): skylineRev 9's play; perfect drops counted up to 61, so more floors never score less.
  // skylineRev 11 (15 Nov 2026, the Action overhaul): three lives (a miss costs one, the run carries on) and the wide-block
  // rescue after five trims in a row; skylineRev 10's parts and gold blocks.
  // skylineRev 12 (22–23 Nov 2026, D5): skylineRev 11's play on Normal on the refit's full lines, and the block-width ladder
  // at every other level; every level deals from its own proved deal (skylineDealV12.server.ts: seeds the oracle held to
  // the human limits takes to 200 through the server replay; the deal stamps `level` off Normal).
  if (dealPinned("skylinePreLives")) return { type: "skyline", seed: arcadeSeed(), skylineRev: SKYLINE_REV_COUNT };
  if (dealPinned("skylinePreCount")) return { type: "skyline", seed: arcadeSeed(), skylineRev: SKYLINE_REV_LIVES };
  const at = level === "easy" || level === "hard" || level === "expert" ? level : "normal";
  // skylineRev 16 (1 Jan 2027, docs/arcade-standard/skyline.md "skylineRev 16"): the thrown floor, from its own proved deal.
  const old = dealPinned("skylinePrePairs") || dealPinned("skylinePreOvercharge") || dealPinned("skylinePreGold");
  if (!old && !dealPinned("skylinePreThrow")) return { type: "skyline", seed: skylineDealSeedV16(at, arcadeSeed()), skylineRev: SKYLINE_REV_THROW };
  // skylineRev 15 (22 Dec 2026, docs/gameplay/games/skyline.md): the planned pairs, from their own proved deal.
  if (!old) return { type: "skyline", seed: skylineDealSeedV15(at, arcadeSeed()), skylineRev: SKYLINE_REV_PAIRS };
  // skylineRev 13 (Overcharge, 29 Nov 2026; docs/arcade-standard/skyline.md "skylineRev 13"): skylineRev 12's play and
  // proved deals exactly, plus one seeded 8 s window of double floors (skylinePreOvercharge: skylineRev 12 as before).
  const seed = skylineDealSeedV12(at, arcadeSeed());
  return { type: "skyline", seed, skylineRev: dealPinned("skylinePreOvercharge") ? SKYLINE_REV_FLOORS : dealPinned("skylinePreGold") ? SKYLINE_REV_OVERCHARGE : 14 };
}

export function generateBinToss(level?: unknown): BinTossPuzzleData {
  // binRev 9: binRev 8's play with exactly three hoops, scored on the arcade standard (docs/arcade-standard/bintoss.md).
  if (dealPinned("binTossPreComeback")) return { type: "bintoss", seed: arcadeSeed(), binRev: BINTOSS_REV_STD };
  // Swish's comeback (binRev 10, 18 Dec 2026; docs/arcade-standard/bintoss.md "binRev 10"): every level deals from its
  // own proved deal (swishDealV10.server.ts: seeds the oracle takes to 200 through the server's grade); the deal stamps
  // `level` off Normal and the sim's set-ups read it.
  const at = level === "easy" || level === "hard" || level === "expert" ? level : "normal";
  // The agreed gameplay (binRev 11, 22 Dec 2026): seeds proved on it, each with the calls its throws can offer.
  if (!dealPinned("sportsPreGameplay")) {
    // Natural controls (binRev 12, 23 Dec 2026): tap the objects, flick the ball, with calls proved flickable.
    const flick = !dealPinned("sportsPreControls");
    const [seed, ...swCalls] = (flick ? swish12DealRow : swishDealRow)(at, arcadeSeed());
    return { type: "bintoss", seed: seed!, binRev: flick ? BINTOSS_REV_FLICK : BINTOSS_REV_ROUTE, ...(at === "normal" ? {} : { level: at }), swCalls };
  }
  return { type: "bintoss", seed: swishDealSeedV10(at, arcadeSeed()), binRev: BINTOSS_REV_COMEBACK, ...(at === "normal" ? {} : { level: at }) };
}

/** Checks written for binRev 9: deal Swish on binRev 9 as rooms did before the comeback (returns the previous setting). */
export function pinBinTossPreComeback(on: boolean): boolean {
  return setDealPin("binTossPreComeback", on);
}

export function generateBullseye(level?: unknown): BullseyePuzzleData {
  if (dealPinned("bullseyePreComeback")) {
    const seed = arcadeSeed();
    return { type: "bullseye", seed, winds: bullseyeWinds(seed), bullRev: BULLSEYE_REV_STD };
  }
  // Flightpath's comeback (bullRev 10, archery, 18 Dec 2026; docs/arcade-standard/bullseye.md "bullRev 10"): every level
  // deals from its own proved deal (flightDealV10.server.ts); the sim deals its own winds from the seed and level, so
  // `winds` is empty; `level` is stamped off Normal.
  const at = level === "easy" || level === "hard" || level === "expert" ? level : "normal";
  // "Sports feel" (bullRev 12, 30 Dec 2026): the sight's dot is where the arrow strikes; its own proved deal. bullRev 13 (the
  // difficulty pass, 2 Jan 2027) deals the same seeds, each proved again on its own levels.
  if (!dealPinned("sportsPreGameplay") && !dealPinned("sportsPreFeel")) return { type: "bullseye", seed: flight12DealSeed(at, arcadeSeed()), winds: [], bullRev: dealPinned("arcadePreDifficulty") ? BULLSEYE_REV_TRUE : BULLSEYE_REV_BUILD, ...(at === "normal" ? {} : { level: at }), timeLimitMs: FLIGHT10_TIME_MS };
  // The agreed gameplay (bullRev 11, 22 Dec 2026): seeds proved on it.
  if (!dealPinned("sportsPreGameplay")) return { type: "bullseye", seed: flightDealSeed(at, arcadeSeed()), winds: [], bullRev: BULLSEYE_REV_SETS, ...(at === "normal" ? {} : { level: at }), timeLimitMs: FLIGHT10_TIME_MS };
  return { type: "bullseye", seed: flightDealSeedV10(at, arcadeSeed()), winds: [], bullRev: BULLSEYE_REV_COMEBACK, ...(at === "normal" ? {} : { level: at }), timeLimitMs: FLIGHT10_TIME_MS };
}

/** Checks written for bullRev 9: deal Flightpath on bullRev 9 (the darts stall) as rooms did before the comeback. */
export function pinBullseyePreComeback(on: boolean): boolean {
  return setDealPin("bullseyePreComeback", on);
}

/** One of a level's proved seeds, picked by the room's own seed. */
function bankedSeed(bank: readonly number[], roomSeed: number): number {
  return bank[(roomSeed >>> 0) % bank.length]!;
}

export function generateMatchup(level?: Level): MatchupPuzzleData {
  // matchupRev 10 (27 Oct 2026, phone-test notes): matchupRev 9's taller board with goals, ice and treasure, over 90 s,
  // with swaps into and out of ice that make a line, and the ice laid once. matchupRev 11 (the arcade scoring standard,
  // docs/arcade-standard/matchup.md): four treasures that may swap with a gem that then makes a line, four goal
  // levels, and the score as fixed parts to 200. matchupRev 12 (Nov 2026): six goals shown at once and six treasures,
  // the parts re-weighted (core 108, treasure 36, goals 36, ice 10, big lines 10).
  // matchupRev 13 (the Strategy overhaul stage 3, 15 Nov 2026): two-hit ice at every level, and the levels (the deal
  // stamps `level`; the sim reads it at init). Checks written for matchupRev 12 pin it (pinMatchupPreIce2).
  if (dealPinned("matchupPreIce2")) return { type: "matchup", seed: arcadeSeed(), matchupRev: MATCHUP_REV_SIX };
  // matchupRev 14 (D6, 23 Nov 2026): the colours lever and Normal's parts within the realistic elite's reach
  // (MATCHUP_V14_LEVELS). Checks written for matchupRev 13 pin matchupPreD6; the levels before D6, d6PreLevels.
  const isLevel = level === "easy" || level === "hard" || level === "expert";
  const before = dealPinned("matchupPreD6") || (isLevel && dealPinned("d6PreLevels"));
  // matchupRev 15 (Overcharge, 29 Nov 2026; docs/arcade-standard/matchup.md "matchupRev 15"): matchupRev 14's play and
  // deals exactly, plus one seeded 8 s window of double gems (matchupPreOvercharge: matchupRev 14 as before).
  if (before) return { type: "matchup", seed: arcadeSeed(), matchupRev: MATCHUP_REV_ICE2 };
  if (dealPinned("matchupPreOvercharge")) return { type: "matchup", seed: arcadeSeed(), matchupRev: MATCHUP_REV_D6 };
  if (dealPinned("matchupPreRefill")) return { type: "matchup", seed: arcadeSeed(), matchupRev: MATCHUP_REV_OVERCHARGE };
  // matchupRev 16 (planned refills, Stage 1, 22 Dec 2026; docs/gameplay/games/matchup.md): every level deals from its own
  // proved seeds (scripts/gemstone-queue-deal.ts).
  if (dealPinned("arcadePreDifficulty")) return { type: "matchup", seed: bankedSeed(MATCHUP_DEAL_V16[isLevel ? level : "normal"], arcadeSeed()), matchupRev: MATCHUP_REV_REFILL };
  // matchupRev 17 (the difficulty pass, 2 Jan 2027; docs/arcade-standard/matchup.md "matchupRev 17"): the same game on levels
  // of its own, every level from its own proved seeds.
  return { type: "matchup", seed: bankedSeed(MATCHUP_DEAL_V17[isLevel ? level : "normal"], arcadeSeed()), matchupRev: MATCHUP_REV_LEVELS };
}

/** Checks written for Gemstone matchupRev 12: deal it as rooms did before two-hit ice (returns the previous setting). */
export function pinMatchupPreIce2(on: boolean): boolean {
  return setDealPin("matchupPreIce2", on);
}

export function generateSnake(level?: Level): SnakePuzzleData {
  // snakeRev 10 (Joe's phone notes, 27 Oct 2026): longer gold stars, a third wormhole pair, a second vertical lane, 2 × 2 rocks.
  // snakeRev 11 (the arcade scoring standard, 29 Oct 2026): snakeRev 10's play, scored in straight-line parts to 200.
  // snakeRev 12 (1 Nov 2026): snakeRev 11 with gold stars counting 2 towards the core, full at 20.
  // snakeRev 14 (the Retro overhaul, 15 Nov 2026): snakeRev 13's wrapping edges and core full at 36, with rocks in three
  // sizes (preRetro: snakeRev 12). snakeRev 15 (stage 3, 16 Nov 2026): snakeRev 14 with the first crash forgiven.
  // snakeRev 16 (D5's ladder, 23 Nov 2026): Normal's lower feature lines and the levels' rocks on the field, each level
  // (Normal too) dealt only from seeds a human-limited player has taken to 200 (snakeLevelDeals.server.ts); checks
  // written for snakeRev 15 pin snakePreLadder.
  if (dealPinned("preRetro")) return { type: "snake", seed: arcadeSeed(), snakeRev: SNAKE_REV_12 };
  if (dealPinned("snakePreLadder")) return { type: "snake", seed: arcadeSeed(), snakeRev: SNAKE_REV_GRACE };
  // snakeRev 17 (Overcharge, stage 12 O1, 3 Dec 2026; docs/arcade-standard/snake.md "snakeRev 17"): snakeRev 16's play and
  // proved deals exactly, plus one seeded 8 s window of double core stars (snakePreOvercharge: snakeRev 16 as before).
  if (dealPinned("snakePreOvercharge")) return { type: "snake", seed: snakeLevelDealSeed(level, arcadeSeed()), snakeRev: SNAKE_REV_LADDER };
  // snakeRev 18 (22 Dec 2026; docs/gameplay/games/snake.md): the bright tail and its loops, a sim of its own with its own
  // proved seeds a level (snakeDealV18.server.ts). snakePreLoops: snakeRev 17 as rooms dealt it before.
  if (dealPinned("snakePreLoops")) return { type: "snake", seed: snakeLevelDealSeed(level, arcadeSeed()), snakeRev: SNAKE_REV_OVERCHARGE };
  // snakeRev 19 (31 Dec 2026; docs/arcade-standard/snake.md "snakeRev 19"): the rush, the original game made sharper, a sim
  // of its own with its own proved seeds a level (snakeDealV19.server.ts). snakePreRush: snakeRev 18 as before.
  if (dealPinned("snakePreRush")) return { type: "snake", seed: snakeLoopsDealSeed(level, arcadeSeed()), snakeRev: SNAKE_REV_LOOPS };
  return { type: "snake", seed: snakeRushDealSeed(level, arcadeSeed()), snakeRev: SNAKE_REV_RUSH };
}

export function generateCross(level?: Level): CrossPuzzleData {
  // crossRev 11 (3 Nov 2026): crossRev 10's courses without coins, scored with the no-stop streak and a cost a hit.
  // crossRev 12 (Nov 2026, the scoring audit): crossRev 11's play; the hit that ends the run is free, hits capped at half the core.
  // crossRev 13 (the Retro overhaul, stage 3, 16 Nov 2026): crossRev 12's rules on lighter traffic (preRetro: crossRev 12).
  // crossRev 14 (D5, 23 Nov 2026): the levels only, each crossing at exactly its level's density, dealt only on seeds
  // where every crossing is proved passable at it and the proof walker scores 200 (crossLevelDeals.server.ts). Normal
  // stays crossRev 13, dealt as before.
  // crossRev 15 (Overcharge, stage 12 O2, 4 Dec 2026): crossRev 13's Normal and crossRev 14's levels on the same deals, with
  // one seeded 8 s window of double rows and crossings (crossPreOvercharge: crossRev 13 and 14 as rooms dealt them before).
  // crossRev 18 (the gameplay build, 22 Dec 2026): the cargo run on its own 90 s clock, from its proved deal.
  // crossRev 19 (26 Dec 2026): the timetable, on a 75 s clock, from its own proved deal (crossPreTimetable: crossRev 18).
  // crossRev 20 (2 Jan 2027): the same round and deal, with a swipe made as a wait ends kept (arcadePreDifficulty: crossRev 19).
  if (!(["preRetro", "crossPreOvercharge", "crossPreRedesign", "crossPreFast", "crossPreCargo"] as const).some((pin) => dealPinned(pin)))
    return dealPinned("crossPreTimetable")
      ? { type: "cross", seed: crossCargoDealSeed(level, arcadeSeed()), crossRev: CROSS_REV_CARGO, timeLimitMs: (CROSS_CARGO_RUN_TICKS / 60) * 1000 + 3000 }
      : { type: "cross", seed: crossTimetableDealSeed(level, arcadeSeed()), crossRev: dealPinned("arcadePreDifficulty") ? CROSS_REV_TIMETABLE : CROSS_REV_DEALT, timeLimitMs: (CROSS_TIMETABLE_RUN_TICKS / 60) * 1000 + 3000 };
  if (!dealPinned("preRetro") && !dealPinned("crossPreOvercharge") && !dealPinned("crossPreRedesign"))
    return { type: "cross", seed: retroDeal("cross", level, arcadeSeed()), crossRev: dealPinned("crossPreFast") ? CROSS_REV_RETRO : CROSS_REV_FAST };
  const oc = !dealPinned("crossPreOvercharge");
  if (level && level !== "normal" && !dealPinned("preRetro")) return { type: "cross", seed: crossLevelDealSeed(level, arcadeSeed()), crossRev: oc ? CROSS_REV_OVERCHARGE : CROSS_REV_DENSE };
  return { type: "cross", seed: arcadeSeed(), crossRev: dealPinned("preRetro") ? CROSS_REV_KEEP : oc ? CROSS_REV_OVERCHARGE : CROSS_REV_LIGHT };
}

export function generateDual(): DualPuzzleData {
  return { type: "dual", seed: arcadeSeed() };
}

/** Revision 8 validates a live gesture route at the resolved difficulty before dealing. */
export function generateRicochet(level?: Level): RicoPuzzleData {
  // ricoRev 9 (22 Dec 2026, docs/gameplay/games/ricochet.md): the race to the summit, from its own proved deal (moonDealV9.server.ts).
  // ricoRev 10 (24 Dec 2026): the same race with a wider body, from its own proved deal (moonDealV10.server.ts).
  if (!dealPinned("ricoPreRace") && !["ricoPreBig", "ricoPreMid", "ricoPreOvercharge", "ricoPreVines", "ricoPreGestures"].some((p) => dealPinned(p as DealPin)))
    return dealPinned("ricoPreHero")
      ? { type: "ricochet", seed: moonDealSeedV9(moonRaceLevelOf(level), arcadeSeed()), ricoRev: MOON_REV_RACE }
      : dealPinned("actionPreFeel")
        ? { type: "ricochet", seed: moonDealSeedV10(moonRaceLevelOf(level), arcadeSeed()), ricoRev: MOON_REV_HERO }
        : dealPinned("arcadePreDifficulty")
          ? { type: "ricochet", seed: moon11DealSeed(arcadeSeed(), moonRaceLevelOf(level)), ricoRev: MOON_REV_FLIP } // 30 Dec 2026: the second jump that flips
          : { type: "ricochet", seed: moon12DealSeed(arcadeSeed(), moonRaceLevelOf(level)), ricoRev: MOON_REV_TALL, timeLimitMs: MOON_TALL_TIME_MS }; // 2 Jan 2027: the 90 second climb at the signed sizes
  const seed = arcadeSeed();
  const ricoRev = dealPinned("ricoPreBig") ? MOON_REV : dealPinned("ricoPreMid") ? MOON_BIG_REV : dealPinned("ricoPreOvercharge") ? MOON_MID_REV : dealPinned("ricoPreVines") ? MOON_OC_REV : dealPinned("ricoPreGestures") ? 7 : MOON_GESTURE_REV;
  // Verify the resolved difficulty before the room receives its seed. Only
  // the seed and stamp travel to the client, never the proof log.
  if (ricoRev === MOON_GESTURE_REV) moonDeal(seed, ricoRev, moonLevelOf(ricoRev, level));
  return { type: "ricochet", seed, ricoRev };
}

/** Checks written for ricoRev 9: deal Moon Climb as before the bigger Captain (returns the previous setting). */
export function pinRicoPreHero(on: boolean): boolean {
  return setDealPin("ricoPreHero", on);
}

/** Checks written for ricoRev 8 and before: deal Moon Climb as before the race (returns the previous setting). */
export function pinRicoPreRace(on: boolean): boolean {
  return setDealPin("ricoPreRace", on);
}

/** Checks written for ricoRev 3: deal Moon Climb as rooms did before the bigger ninja (15 Nov 2026; returns the previous setting). */
export function pinRicoPreBig(on: boolean): boolean {
  return setDealPin("ricoPreBig", on);
}

/** Checks written for ricoRev 4: deal Moon Climb as rooms did before the 30 × 60 ninja (22 Nov 2026; returns the previous setting). */
export function pinRicoPreMid(on: boolean): boolean {
  return setDealPin("ricoPreMid", on);
}

export function generateBreaker(level?: Level): BreakerPuzzleData {
  // brkRev 10 (phone notes, 27 Oct 2026): brkRev 9 with gold bricks broken by any 4 hits and a second double-ball brick.
  // brkRev 11 (the arcade scoring standard, 29 Oct 2026): brkRev 10's play scored in fixed parts to 200.
  // brkRev 12 (the Retro overhaul, 15 Nov 2026): a clearable 9-row wall, a quicker ball, a stronger multi-ball
  // (preRetro: brkRev 11).
  if (dealPinned("preRetro")) return { type: "breaker", seed: arcadeSeed(), brkRev: BRK_REV_STD };
  if (dealPinned("breakerPreLadder")) return { type: "breaker", seed: arcadeSeed(), brkRev: BRK_REV_CLEAR };
  // brkRev 13 (D5's ladder, 23 Nov 2026; docs/arcade-standard/breaker.md "brkRev 13"): Normal brkRev 12's play on the
  // refitted lines and each level its own wall, every one dealt only on the seeds whose human-limited flawless run scores
  // 200 there (breakerLevelDeals.server.ts; the deal stamps `level`). breakerPreLadder: brkRev 12 as before.
  // brkRev 14 (Overcharge, 29 Nov 2026; docs/arcade-standard/breaker.md "brkRev 14"): brkRev 13's play and deals exactly,
  // plus one seeded 8 s window of double bricks (breakerPreOvercharge: brkRev 13 as before).
  // brkRev 16 (22 Dec 2026, the gameplay record; docs/arcade-standard/breaker.md "brkRev 16"): charged returns and stored
  // powers, each level its own wall from its own proved seeds (breakerPreCharge: brkRev 15 as before).
  // brkRev 17 (26 Dec 2026, "brkRev 17"): a longer stand for a stronger charge, which is paid, and a held ball to aim at the
  // last three bricks, from its own proved seeds (breakerPreLaunch: brkRev 16 as before).
  // brkRev 18 (2 Jan 2027, "brkRev 18"): levels of their own and the last launch sooner (arcadePreDifficulty: brkRev 17 as before).
  const older = dealPinned("breakerPreCharge") || dealPinned("breakerPreOvercharge") || dealPinned("breakerPreSmooth");
  if (!older && !dealPinned("breakerPreLaunch") && !dealPinned("arcadePreDifficulty")) return { type: "breaker", seed: breaker18DealSeed(arcadeSeed(), level ?? "normal"), brkRev: BRK_REV_DRILL };
  if (!older && !dealPinned("breakerPreLaunch")) return { type: "breaker", seed: breaker17DealSeed(arcadeSeed(), level ?? "normal"), brkRev: BRK_REV_LAUNCH };
  if (!older) return { type: "breaker", seed: breaker16DealSeed(arcadeSeed(), level ?? "normal"), brkRev: BRK_REV_CHARGE };
  if (!dealPinned("breakerPreOvercharge") && !dealPinned("breakerPreSmooth")) return { type: "breaker", seed: retroDeal("breaker", level, arcadeSeed()), brkRev: BRK_REV_SMOOTH };
  const seed = breakerLevelDealSeed(level, arcadeSeed());
  return { type: "breaker", seed, brkRev: dealPinned("breakerPreOvercharge") ? BRK_REV_LADDER : BRK_REV_OVERCHARGE };
}

export function generatePinball(level?: Level): PinballPuzzleData {
  // pinRev 5 (27 Oct 2026, Joe's phone notes): pinRev 4's table for 90 s (PIN_REV_LONG).
  // pinRev 6 (29 Oct 2026): pinRev 5's play on the arcade scoring standard (docs/arcade-standard/pinball.md).
  // pinRev 7 (the Retro overhaul, 15 Nov 2026): pinRev 6's play; one J-O-U-L-Z set fills its part (preRetro: pinRev 6).
  // pinRev 8 (stage 3, 16 Nov 2026): pinRev 7's play with the outlane saves counted.
  // pinRev 11 (the gameplay build, 22 Dec 2026): the launch calls a ramp and eight objectives score, from its proved deal.
  // pinRev 12 (22 Dec 2026): pinRev 11's rules on the taller table, from its own proved deal (pinballPreTall: pinRev 11).
  // pinRev 13 (23 Dec 2026): pinRev 12 launched by a plunger, from its own proved deal (pinballPrePlunger: pinRev 12).
  // pinRev 14 (2 Jan 2027, the difficulty pass): pinRev 13's table on its own levels, points and 115 s, from pinRev 13's proved seeds.
  if (!(["preRetro", "pinballPreLadder", "pinballPreOvercharge", "pinballPreCalls"] as const).some((pin) => dealPinned(pin)))
    return dealPinned("pinballPreTall")
      ? { type: "pinball", seed: pinballCallDealSeed(level, arcadeSeed()), pinRev: PIN_REV_CALLS }
      : dealPinned("pinballPrePlunger")
        ? { type: "pinball", seed: pinballTallDealSeed(level, arcadeSeed()), pinRev: PIN_REV_TALL }
        : dealPinned("arcadePreDifficulty")
          ? { type: "pinball", seed: pinballPlungerDealSeed(level, arcadeSeed()), pinRev: PIN_REV_PLUNGER }
          : { type: "pinball", seed: pinballPlungerDealSeed(level, arcadeSeed()), pinRev: PIN_REV_BUILD, timeLimitMs: PINBALL14_TIME_MS };
  if (dealPinned("preRetro")) return { type: "pinball", seed: arcadeSeed(), pinRev: PIN_REV_STD };
  if (dealPinned("pinballPreLadder")) return { type: "pinball", seed: arcadeSeed(), pinRev: PIN_REV_SAVE };
  // pinRev 9 (D5's ladder, 23 Nov 2026; docs/arcade-standard/pinball.md "pinRev 9"): Normal pinRev 8's play on the refitted
  // lines and each level its flippers' length, every one dealt only on the seeds (the skill shot's lanes) whose
  // human-limited flawless run scores 200 there (pinballLevelDeals.server.ts). pinballPreLadder: pinRev 8 as before.
  // pinRev 10 (Overcharge, stage 12 O2, 4 Dec 2026): pinRev 9's play on the same proved seeds, with one seeded 8 s window of
  // double table points (pinballPreOvercharge: pinRev 9 as rooms dealt it before).
  return { type: "pinball", seed: pinballLevelDealSeed(level, arcadeSeed()), pinRev: dealPinned("pinballPreOvercharge") ? PIN_REV_LADDER : PIN_REV_OVERCHARGE };
}

/**
 * Cards & Board (30 Oct 2026). Minesweeper deals its board in the sim from the seed, always one the logic solver clears
 * from its opening; a seed whose tries all failed (it would fall back to MINES_FALLBACK_SEED's board) is dropped here,
 * so every dealt seed is proved by its own solve (minesweeper-check plays each proof to 200).
 */
export function generateMinesweeper(level?: Level): MinesweeperPuzzleData {
  // minesRev 2 (13 Nov 2026): Minefield as a Logic game with 20 mines. Checks written for rev 1 pin minesPreLogic, a
  // check-only switch read through checkOverride: a production build never deals rev 1.
  // The Logic overhaul's levels (15 Nov 2026; Joe, "too-hard games: today's becomes Hard"): rev 2 is Hard; Normal deals
  // the gentler minesRev 3 (unless a check pins the world before, pinPreLogicOverhaul1); Easy and Expert their own.
  const pre = checkOverride<boolean>("__DUELZ_MINES_PRE_LOGIC__") === true;
  // D4 (22 Nov 2026): Hard deals minesRev 6 (26 mines) and Expert minesRev 7 (10 × 16, 40 mines); stored rev 2 and
  // rev 5 rounds keep their own boards (each revision's geometry is its own).
  const rev = pre
    ? MINES_REV_STD
    : level === "hard"
      ? MINES_REV_HARD_D4
      : level === "easy"
        ? MINES_REV_EASY
        : level === "expert"
          ? MINES_REV_EXPERT_D4
          : logicOverhaul1Dealt()
            ? MINES_REV_NORMAL
            : MINES_REV_LOGIC;
  const g = minesGeoFor(rev);
  for (;;) {
    const seed = arcadeSeed();
    const board = minesBoard(seed, rev);
    if (board.tries >= 0 && minesSolve(board.mines, board.start, g.count, g).solved) {
      const own = g.runTicks !== MINES_RUN_TICKS ? { timeLimitMs: (g.runTicks / 60) * 1000 + 3000 } : {};
      // Earlier deal eras retain both their original keys and their original hold.
      const hold = !pre && logicOverhaul1Dealt() ? { minesHoldRev: 1 as const } : {};
      return { type: "minesweeper", seed, minesRev: rev, ...hold, ...own };
    }
  }
}

/** Checks written for Minefield minesRev 1 (25 mines, Cards & Board): deal it as rooms did before minesRev 2. */
export function pinMinesPreLogic(on: boolean): boolean {
  return setDealPin("minesPreLogic", on);
}

/**
 * Mahjong Solitaire deals its faces in the sim by building the stack backwards; the build's own order is the proof it
 * clears, checked here before the seed is dealt (mahjong-check plays it to 200).
 */
export function generateMahjong(level?: Level): MahjongPuzzleData {
  // mahjongRev 6 (22 Dec 2026, docs/gameplay/games/mahjong.md): keystones and bridges, no Shuffle and no Overcharge, every
  // level on its own proved deals. Checks written for the stamps before pin mahjongPreBridges (or an older Mahjong pin).
  if (!(["mahjongPreBridges", "mahjongPreTurtle", "mahjongPreOvercharge", "d6PreLevels"] as const).some((pin) => dealPinned(pin))) {
    const name = mahjongBridgeLevel(level);
    // mahjongRev 7 (26 Dec 2026, "Game changes, Arcade B"): 24 pairs round two bridges on a 75 s clock, on its own proved
    // deals. Checks written for mahjongRev 6 pin arcadePreB.
    if (!dealPinned("arcadePreB")) {
      const two = MAHJONG_TWO_DEALS[name];
      const seed = two[randomBelow(two.length)]!;
      // mahjongRev 8 (2 Jan 2027): the same deals on a clock for each level.
      if (!dealPinned("arcadePreDifficulty")) return { type: "mahjong", seed, mahjongRev: MAHJONG_REV_CLOCKS, timeLimitMs: MAHJONG_CLOCKS[name].seconds * 1000 + ARCADE_PHASE_SLACK_MS };
      return { type: "mahjong", seed, mahjongRev: MAHJONG_REV_TWO, timeLimitMs: MAHJONG_TWO_TIME_MS };
    }
    const deals = MAHJONG_BRIDGE_DEALS[name];
    return { type: "mahjong", seed: deals[randomBelow(deals.length)]!, mahjongRev: MAHJONG_REV_BRIDGES, timeLimitMs: MAHJONG_BRIDGE_RULES[name].seconds * 1000 + ARCADE_PHASE_SLACK_MS } as MahjongPuzzleData;
  }
  // The difficulty levels (15 Nov 2026): a level deal is built and proved on the level's layout and faces.
  // D6 (23 Nov 2026): level deals stamp mahjongRev 3 and play D6's levels (MAHJONG_LEVEL_RULES_V3: 48 / 104 / 136 tiles);
  // Normal stays mahjongRev 2. Checks written for the levels before pin d6PreLevels.
  const lv = level === "easy" || level === "hard" || level === "expert" ? level : null;
  const mahjongRev = lv && !dealPinned("d6PreLevels") ? MAHJONG_REV_LEVELS : MAHJONG_REV_DEALT;
  // mahjongRev 4 (Overcharge, stage 12 O4, 4 Dec 2026): the same boards, built and proved on the play revision above (2 for
  // Normal, 3 for a level), then stamped 4: that play with one seeded 8 s window of double pairs (mahjongPreOvercharge: the
  // stamps before). A level dealt under d6PreLevels keeps its own stamp.
  const ocRev = !dealPinned("mahjongPreOvercharge") && (!lv || mahjongRev === MAHJONG_REV_LEVELS) ? MAHJONG_REV_OC : mahjongRev;
  if (ocRev === MAHJONG_REV_OC && !dealPinned("mahjongPreTurtle")) {
    const seed = randomBelow(MAHJONG_TURTLE_DEALS);
    if (!mahjongBuildClears(seed, lv, MAHJONG_REV_TURTLE)) throw new Error("Unsolvable Turtle deal");
    const seconds = lv && MAHJONG_LEVEL_RULES_V3[lv].seconds;
    return { type: "mahjong", seed, mahjongRev: MAHJONG_REV_TURTLE, ...(seconds ? { timeLimitMs: seconds * 1000 + ARCADE_PHASE_SLACK_MS } : {}) };
  }
  // D6's Hard and Expert: a deal from its proved list (MAHJONG_HARD_DEALS / MAHJONG_EXPERT_DEALS,
  // scripts/mahjong-expert-deals.ts: boards five / seven of eight person-like lines clear without a shuffle, each build
  // order at a human pace 200 through the grade).
  if ((lv === "hard" || lv === "expert") && mahjongRev === MAHJONG_REV_LEVELS) {
    const list = lv === "hard" ? MAHJONG_HARD_DEALS : MAHJONG_EXPERT_DEALS;
    const at = arcadeSeed();
    const seconds = MAHJONG_LEVEL_RULES_V3[lv].seconds;
    return { type: "mahjong", seed: list[((at % list.length) + list.length) % list.length]!, mahjongRev: ocRev, ...(seconds ? { timeLimitMs: seconds * 1000 + ARCADE_PHASE_SLACK_MS } : {}) } as MahjongPuzzleData;
  }
  for (;;) {
    const seed = arcadeSeed();
    if (mahjongBuildClears(seed, lv, mahjongRev)) return { type: "mahjong", seed, mahjongRev: ocRev };
  }
}

export function generateRally(level?: Level): RallyPuzzleData {
  // rallyRev 13 (the Retro overhaul, 15 Nov 2026): two blue-ball lives and spin scores (checks written for rallyRev 12
  // pin preRetro). rallyRev 14 (D5's ladder, 23 Nov 2026): Normal's lower feature lines and the levels' paddles, each
  // level (Normal too) dealt only from seeds a human-limited player has taken to 200 (rallyLevelDeals.server.ts); checks
  // written for rallyRev 13 pin rallyPreLadder.
  if (dealPinned("preRetro")) return { type: "rally", seed: arcadeSeed(), rallyRev: RALLY_REV_STD };
  if (dealPinned("rallyPreLadder")) return { type: "rally", seed: arcadeSeed(), rallyRev: RALLY_REV_LIVES };
  // rallyRev 15 (Overcharge, stage 12 O2, 4 Dec 2026): rallyRev 14's play on the same proved seeds, with one seeded 8 s
  // window of double gold-ball hits (rallyPreOvercharge: rallyRev 14 as rooms dealt it before).
  // rallyRev 16 (the Retro redesign, 18 Dec 2026): placement scoring, the return streak and the bigger ball, each level
  // dealt only from seeds the placement planner held to the human limits has taken to 200 (rallyRedesignDeals.server.ts);
  // rallyPreRedesign: rallyRev 15 as rooms dealt it before.
  // rallyRev 17 (the gameplay build, 22 Dec 2026): setups and finishes, from its proved deal; rallyPreAttack: rallyRev 16.
  // rallyRev 18 (2 Jan 2027, the difficulty pass): the same proved deal on its own levels and scoring.
  if (!(["rallyPreOvercharge", "rallyPreRedesign", "rallyPreAttack"] as const).some((pin) => dealPinned(pin))) return { type: "rally", seed: rallyAttackDealSeed(level, arcadeSeed()), rallyRev: dealPinned("arcadePreDifficulty") ? RALLY_REV_ATTACK : RALLY_REV_BUILD };
  if (!dealPinned("rallyPreOvercharge") && !dealPinned("rallyPreRedesign")) return { type: "rally", seed: rallyRedesignDealSeed(level, arcadeSeed()), rallyRev: RALLY_REV_PLACE };
  return { type: "rally", seed: rallyLevelDealSeed(level, arcadeSeed()), rallyRev: dealPinned("rallyPreOvercharge") ? RALLY_REV_LADDER : RALLY_REV_OVERCHARGE };
}

export function generateSteady(): SteadyPuzzleData {
  return { type: "steady", seed: arcadeSeed() };
}

export function generateSlice(): SlicePuzzleData {
  // sliceRev 10: sliceRev 9 (expansion E5) with onions and golden fruit 1.2× the size (Joe's phone notes, 27 Oct 2026).
  // sliceRev 11: sliceRev 10's play on the arcade scoring standard (29 Oct 2026, docs/arcade-standard/slice.md).
  // sliceRev 12: sliceRev 11 with bigger, recognisable food and chillies, the core counted above half the food (3 Nov 2026).
  // Its deal re-draws a seed with too few chillies for the five dodges (sliceFoodSeedOk), so every dealt seed reaches 200.
  // sliceRev 13 (Nov 2026) keeps that deal.
  let seed = arcadeSeed();
  while (!sliceFoodSeedOk(seed)) seed = arcadeSeed();
  // sliceRev 13 (Nov 2026, the scoring audit): sliceRev 12's food and deal; core and combo on straight lines from 0.
  return { type: "slice", seed, sliceRev: SLICE_REV_LINE };
}

export function generateBubble(level?: unknown): BubblePuzzleData {
  // bubbleRev 9: bubbleRev 8's deeper reef (expansion E6) with credit for bubbles burst (no zero for a played run).
  // bubbleRev 10 (phone notes, 27 Oct 2026): bubbleRev 9 with the mine's bigger blast (two rings).
  // bubbleRev 11 (the arcade scoring standard, 29 Oct 2026): the mine pops the 4 nearest bubbles; scored on the standard.
  // bubbleRev 12 (the Strategy overhaul, 15 Nov 2026): an 86-bubble reef and the fast shot (drag further, same path).
  if (dealPinned("bubblePreFast")) return { type: "bubble", seed: arcadeSeed(), bubbleRev: BUB_REV_STD };
  // bubbleRev 13 (Overcharge, stage 12 O3, 4 Dec 2026): bubbleRev 12's play at every level on the same reefs, with one seeded
  // 8 s window of double bubbles (bubblePreOvercharge: bubbleRev 12 as rooms dealt it before).
  if (!dealPinned("bubblePreOvercharge") && !dealPinned("strategyPreRedesign")) {
    // bubbleRev 17 (the earned shots and the swinging roots, Stage 2, 2 Jan 2027; docs/gameplay/games/bubble.md): every level
    // deals from its own proved seeds (scripts/coral-shots-deal.ts). bubblePreShots: bubbleRev 16 as rooms dealt it before.
    if (!dealPinned("strategyPreVisual") && !dealPinned("bubblePreRoots") && !dealPinned("bubblePreShots"))
      return { type: "bubble", seed: bankedSeed(BUBBLE_DEAL_V17[bubV16LevelName(level)], arcadeSeed()), bubbleRev: BUB_REV_SHOTS };
    // bubbleRev 16 (coral roots, Stage 1, 22 Dec 2026; docs/gameplay/games/bubble.md): every level deals from its own proved
    // seeds (scripts/coral-roots-deal.ts). bubblePreRoots: bubbleRev 15 as rooms dealt it before.
    if (!dealPinned("strategyPreVisual") && !dealPinned("bubblePreRoots"))
      return { type: "bubble", seed: bankedSeed(BUBBLE_DEAL_V16[bubV16LevelName(level)], arcadeSeed()), bubbleRev: BUB_REV_ROOTS };
    if (!dealPinned("strategyPreVisual"))
      return { type: "bubble", seed: strategySeed("bubble", level, arcadeSeed(), visualDeals), bubbleRev: BUB_REV_LAGOON };
    return { type: "bubble", seed: strategySeed("bubble", level, arcadeSeed()), bubbleRev: BUB_REV_ARC };
  }
  return { type: "bubble", seed: arcadeSeed(), bubbleRev: dealPinned("bubblePreOvercharge") ? BUB_REV_FAST : BUB_REV_OC };
}

/** Which track a deal plays: the day's shared one, one the player picked in Practice, or (left out) whichever the seed names. */
export type BeatTrackPick = "rotation" | SongKey;

export function generateBeat(level?: Level, track?: BeatTrackPick): BeatPuzzleData {
  // beatRev 10 (phone notes, 27 Oct 2026): beatRev 9's song with wider windows and a lighter chart, easiest from the fifth lane.
  // beatRev 11 (the arcade scoring standard, 29 Oct 2026): beatRev 10's play scored on the standard (docs/arcade-standard/beat.md).
  // beatRev 12 (the Retro overhaul, 15 Nov 2026): beatRev 11's play; a missed note scores 0 rather than −2. Checks
  // written for beatRev 11 pin preRetro.
  // beatRev 13 (D5's ladder, 23 Nov 2026): Normal beatRev 12's play on lower golden-note and streak lines, the levels on
  // their own lanes; each level deals a seed from its own proved list (beatDealV13.server.ts: two-thumb playable, the
  // flawless player held to the human limits at exactly 200). Checks written for beatRev 12 pin beatPreLanes.
  if (dealPinned("preRetro")) return { type: "beat", seed: arcadeSeed(), beatRev: BEAT_REV_STD };
  if (dealPinned("beatPreLanes")) return { type: "beat", seed: arcadeSeed(), beatRev: BEAT_REV_FLOOR };
  // beatRev 14 (Overcharge, stage 12 O2, 4 Dec 2026): beatRev 13's play on the same proved seeds, with one seeded 8 s window
  // in which judged notes count twice towards accuracy (beatPreOvercharge: beatRev 13 as rooms dealt it before).
  // beatRev 15 (the Retro redesign, 18 Dec 2026): beatRev 14's play on the same proved seeds, the Perfect streak worth 25
  // and Accuracy 120 (beatPreRedesign: beatRev 14 as rooms dealt it before).
  // beatRev 16 (22 Dec 2026): the original tracks and their choices. The seed only names the track (every chart is proved at
  // 200, beat16-check); beatPreSong deals beatRev 15 as rooms dealt it before.
  if (!dealPinned("beatPreOvercharge") && !dealPinned("beatPreRedesign") && !dealPinned("beatPreSong")) {
    const seed = arcadeSeed();
    // beatRev 17 (2 Jan 2027, the difficulty pass): its own charts and windows; arcadePreDifficulty deals beatRev 16.
    const beatRev = dealPinned("arcadePreDifficulty") ? BEAT_REV_SONG : BEAT_REV_BUILD;
    if (!track) return { type: "beat", seed, beatRev };
    const want = track === "rotation" ? songRotation(Date.now()) : SONG_KEYS.indexOf(track);
    return { type: "beat", seed: seed - songTrackIndex(seed) + SONG_KEYS.length + want, beatRev };
  }
  if (!dealPinned("beatPreOvercharge") && !dealPinned("beatPreRedesign")) return { type: "beat", seed: beatDealSeedV13(arcadeSeed(), level), beatRev: BEAT_REV_STREAK25 };
  return { type: "beat", seed: beatDealSeedV13(arcadeSeed(), level), beatRev: dealPinned("beatPreOvercharge") ? BEAT_REV_LANES : BEAT_REV_OVERCHARGE };
}

/**
 * Checks written for beatRev 12: deal Tempo on beatRev 12 (any seed, Normal and every level) as rooms did before beatRev
 * 13's lanes and lower full lines (D5's ladder, 23 Nov 2026; returns the previous setting).
 */
export function pinBeatPreLanes(on: boolean): boolean {
  return setDealPin("beatPreLanes", on);
}

/** Checks written before the Retro overhaul (15 Nov 2026): deal Tempo beatRev 11 as rooms did before it. */
export function pinPreRetro(on: boolean): boolean {
  return setDealPin("preRetro", on);
}

export function generateTenDrop(): TenDropPuzzleData {
  return { type: "tendrop", seed: arcadeSeed(), tenRev: TEN_DROP_DEPTH_REV };
}

/** Letterfall: the seed draws the letter queue and drop columns; stamped WORDFALL_REV_BANDS (3: rev-2 play on the score bands) and speed-par 1. */
export function generateWordfall(): WordfallPuzzleData {
  return { type: "wordfall", seed: arcadeSeed(), wordfallRev: WORDFALL_REV_BANDS, speedPar: 1 };
}

export function generateClayShoot(): ClayShootPuzzleData {
  return { type: "clayshoot", seed: arcadeSeed(), clayRev: CLAY_REV_DEPTH };
}

export function generateWhack(): WhackPuzzleData {
  // Joe's phone notes (27 Oct 2026): whackRev 4, whackRev 3 with the diamond up 450 ms instead of 300 ms.
  return { type: "whack", seed: arcadeSeed(), whackRev: dealtNotesRev(WHACK_REV_NOTES, WHACK_REV_DEPTH) };
}

export function generateWavefront(level?: Level): WavefrontPuzzleData {
  // wavRev 11 (Joe's phone notes, 27 Oct 2026): power-ups from carrier ships and saucers, no streak, the mothership after wave 5.
  // wavRev 12 (the arcade scoring standard, 29 Oct 2026): wavRev 11 play scored in fixed parts that total 200.
  // wavRev 13 (Nov 2026, the scoring audit): wavRev 12's play; the life that ends the run is free, lives capped at half the core.
  // wavRev 14 (the Retro overhaul, 15 Nov 2026): the charged shot (preRetro: wavRev 13).
  // wavRev 15 (stage 3, 16 Nov 2026): larger hit cells, dealt only on the seeds proved to reach 200 at every level
  // (wavefrontDeal.server.ts).
  // wavRev 16 (D5, 22 Nov 2026): the wider formation, dealt only on the seeds whose human-limited flawless witness
  // reaches 200 at every level (wavefrontDealV16.server.ts); wavPreWide: wavRev 15 from its own deal, as before.
  // wavRev 16's levels and Normal scoring (D5, 23 Nov 2026, folded into the unshipped stamp): each level deals from its
  // own proved list (the seeds whose human-limited flawless witness reaches 200 at that level); Normal from Normal's.
  if (dealPinned("preRetro")) return { type: "wavefront", seed: arcadeSeed(), wavRev: WAV_REV_KEEP };
  if (dealPinned("wavPreWide")) return { type: "wavefront", seed: wavDealSeed(arcadeSeed()), wavRev: WAV_REV_BIG };
  // wavRev 19 (the gameplay build, 22 Dec 2026): leaders, telegraphed attacks and boss parts, from its proved deal.
  if (!(["wavPreOvercharge", "wavPreRedesign", "wavPreFleet"] as const).some((pin) => dealPinned(pin)))
    return dealPinned("arcadePreDifficulty")
      ? { type: "wavefront", seed: wavefrontFleetDealSeed(level, arcadeSeed()), wavRev: WAV_REV_FLEET }
      : { type: "wavefront", seed: wavefrontFleet20DealSeed(level, arcadeSeed()), wavRev: WAV_REV_BUILD };
  if (!dealPinned("preRetro") && !dealPinned("wavPreOvercharge") && !dealPinned("wavPreRedesign"))
    return { type: "wavefront", seed: retroDeal("wavefront", level, arcadeSeed()), wavRev: WAV_REV_RETRO };
  // wavRev 17 (Overcharge, stage 12 O1, 3 Dec 2026): wavRev 16's play on the same proved deals, with one seeded 8 s window
  // of double core units (wavPreOvercharge: wavRev 16 as rooms dealt it before).
  return { type: "wavefront", seed: wavDealSeedV16(arcadeSeed(), level), wavRev: dealPinned("wavPreOvercharge") ? WAV_REV_WIDE : WAV_REV_OVERCHARGE };
}

/** Checks written for wavRev 15: deal Wavefront as rooms did before the wider formation (wavRev 15 from WAV_DEAL). */
export function pinWavPreWide(on: boolean): boolean {
  return setDealPin("wavPreWide", on);
}

export function generateNightshiftDealt(roomSeed: number, level: Level = "normal"): NightshiftPuzzleData {
  // shiftRev 2 (22 Dec 2026, docs/gameplay/games/nightshift.md): the bank heist, from its own proved deal; shiftRev 3 (2 Jan 2027), its speed paid against the floors' fastest way, from its own too.
  if (dealPinned("shiftPreHeist")) return generateNightshift(roomSeed, level);
  return { type: "nightshift", ...(dealPinned("arcadePreDifficulty") ? { seed: nightshiftDealSeedV2(level, roomSeed), shiftRev: SHIFT_REV_HEIST } : { seed: nightshiftDealSeedV3(level, roomSeed), shiftRev: SHIFT_REV_DEALT }), ...(level !== "normal" ? { level } : {}), timeLimitMs: nightshiftTimeMs(level) };
}

/** Checks written for shiftRev 1: deal Night Shift as before the heist (returns the previous setting). */
export function pinShiftPreHeist(on: boolean): boolean {
  return setDealPin("shiftPreHeist", on);
}

export function generateVertigo(level?: unknown): VertigoPuzzleData {
  // vertigoRev 5 (2 Jan 2027, docs/arcade-standard/vertigo.md "vertigoRev 5"): the rolling race on levels that really differ, from its own proved deal.
  if (!dealPinned("vertigoPreRace") && !dealPinned("vertigoPreDrag") && !dealPinned("vertigoPreRoll") && !dealPinned("vertigoPreLevels")) return { type: "vertigo", seed: vertigoDealSeedV5(vgLevelOf(level), arcadeSeed()), vertigoRev: VERTIGO_REV_LEVELS, timeLimitMs: VERTIGO4_TIME_MS };
  // vertigoRev 4 (31 Dec 2026, docs/build-dec-2026/races-final-dec31.md): the rolling race, from its own proved deal.
  if (!dealPinned("vertigoPreRace") && !dealPinned("vertigoPreDrag") && !dealPinned("vertigoPreRoll")) return { type: "vertigo", seed: vertigoDealSeedV4(vgLevelOf(level), arcadeSeed()), vertigoRev: VERTIGO_REV_ROLL, timeLimitMs: VERTIGO4_TIME_MS };
  // vertigoRev 3 (23 Dec 2026, docs/gameplay/games/vertigo.md): drag from anywhere, on the race's courses proved for drag and tilt.
  if (!dealPinned("vertigoPreRace") && !dealPinned("vertigoPreDrag")) return { type: "vertigo", seed: vertigoDealSeedV3(vgLevelOf(level), arcadeSeed()), vertigoRev: VERTIGO_REV_DRAG };
  // vertigoRev 2 (22 Dec 2026): the race, from its own proved deal (vertigoDealV2.server.ts).
  if (!dealPinned("vertigoPreRace")) return { type: "vertigo", seed: vertigoDealSeedV2(vgLevelOf(level), arcadeSeed()), vertigoRev: VERTIGO_REV_RACE };
  // Vertigo (vertigoRev 1, Dec 2026): any seed. The deal (src/lib/arcade/vertigo.ts vgDeal) draws the level's course
  // again until the oracle takes every gem and reaches the gate on it, so every seed's run reaches 200 (the oracle's run
  // plays through the server's replay; vertigo-check). The level is stamped by the deal itself.
  return { type: "vertigo", seed: arcadeSeed(), vertigoRev: VERTIGO_REV };
}

/** Checks written for vertigoRev 1: deal Vertigo as before the race (returns the previous setting). */
export function pinVertigoPreRace(on: boolean): boolean {
  return setDealPin("vertigoPreRace", on);
}
/** Checks written for vertigoRev 2: deal Vertigo as before drag from anywhere (returns the previous setting). */
export function pinVertigoPreDrag(on: boolean): boolean {
  return setDealPin("vertigoPreDrag", on);
}
/** Checks written for vertigoRev 3: deal Vertigo as before the rolling race (returns the previous setting). */
export function pinVertigoPreRoll(on: boolean): boolean {
  return setDealPin("vertigoPreRoll", on);
}

export function generateOutpost(level?: Level): OutpostPuzzleData {
  // outpostRev 3 (2 Jan 2027): the forked valleys. Every level deals from its own 120 proved seeds
  // (scripts/outpost-valleys-deal.ts). outpostPreValleys: outpostRev 2 as rooms dealt it before.
  if (!dealPinned("outpostPreValleys") && !dealPinned("outpostPreCrossing"))
    return { type: "outpost", seed: bankedSeed(OUTPOST_DEAL_VALLEYS[level ?? "normal"], arcadeSeed()), outpostRev: OUTPOST_REV_VALLEYS };
  // outpostRev 2 (22 Dec 2026): The Crossing. Normal and every level deal from their own 120 proved seeds
  // (scripts/outpost-crossing-deal.ts). outpostPreCrossing: outpostRev 1 as rooms dealt it before.
  if (!dealPinned("outpostPreCrossing"))
    return { type: "outpost", seed: bankedSeed(OUTPOST_DEAL_CROSSING[level && level !== "normal" ? level : "normal"], arcadeSeed()), outpostRev: OUTPOST_REV_CROSSING };
  // Outpost (outpostRev 1, Dec 2026): any seed at any level. The deal (src/lib/arcade/outpost.ts opDeal) draws the waves
  // again until the oracle holds every wave with all four hearts, every wave called early and its coins at par, so every
  // seed's run reaches 200 (the oracle's run plays through the server's replay; outpost-check). The level is stamped by the deal itself.
  return { type: "outpost", seed: arcadeSeed(), outpostRev: OUTPOST_REV };
}

export function generateBastion(level?: Level): BastionPuzzleData {
  // bastionRev 2 (1 Nov 2026): the tank-defence shooter; any seed deals its five waves (the oracle proves 200 on each).
  // bastionRev 4 (15 Nov 2026, the difficulty levels; docs/arcade-standard/bastion.md "bastionRev 4: levels"): Normal,
  // Easy and Hard deal rev 4 (the deal stamps `level`, the sim reads it); Expert deals bastionRev 3's game exactly, the
  // game every room dealt before the levels. Checks written for rev 3 pin `bastionPreLevels`: rev 3 at every level.
  // bastionRev 5 (D5's ladder, 23 Nov 2026; docs/arcade-standard/bastion.md "Levels (D5, 23 Nov 2026)"): every level,
  // Expert included, deals rev 5 from its own proved list (bastionDealV5.server.ts: seeds the paced oracle, held to the
  // human limits, takes to 200 at that level); the deal stamps `level` off Normal. Checks written for rev 4 pin
  // `bastionPreLadder`: rev 4 at Easy, Normal and Hard and rev 3 at Expert, on any seed, as rooms dealt before.
  if (dealPinned("bastionPreLevels")) return { type: "bastion", seed: arcadeSeed(), bastionRev: BASTION_REV_IRON };
  if (dealPinned("bastionPreLadder")) return { type: "bastion", seed: arcadeSeed(), bastionRev: level === "expert" ? BASTION_REV_IRON : BASTION_REV_LEVELS };
  // bastionRev 8 (22 Dec 2026, Joe's agreed gameplay; docs/arcade-standard/bastion.md "bastionRev 8"): River Valley, on its
  // own proved seeds at every level. bastionPreValley (or any older pin): bastionRev 7 and before, as rooms dealt them.
  if (!dealPinned("bastionPreValley") && !dealPinned("bastionPreBig") && !dealPinned("bastionPreOvercharge"))
    return !dealPinned("actionPreFeel") && !dealPinned("arcadePreDifficulty")
      ? { type: "bastion", seed: bastion10DealSeed(arcadeSeed(), bastionLadderLevelOf(level)), bastionRev: BASTION_REV_ARMOUR } // 2 Jan 2027: the weak spots are the way to win
      : !dealPinned("actionPreFeel")
      ? { type: "bastion", seed: bastion9DealSeed(arcadeSeed(), bastionLadderLevelOf(level)), bastionRev: BASTION_REV_PARTS } // 30 Dec 2026: weak spots that read
      : { type: "bastion", seed: bastionDealSeedV8(bastionLadderLevelOf(level), arcadeSeed()), bastionRev: BASTION_REV_VALLEY };
  const rev = BASTION_REV_DEALT;
  // bastionRev 6 (Overcharge, stage 12 O3, 4 Dec 2026): bastionRev 5's play at every level on the same proved seeds, with one
  // seeded 8 s window of double hit points (bastionPreOvercharge: bastionRev 5 as rooms dealt it before).
  const oc = rev === BASTION_REV_LADDER && !dealPinned("bastionPreOvercharge");
  // bastionRev 7 (the Action redesign review, 18 Dec 2026): bastionRev 6's play with the far tanks larger, on the same
  // seeds (every one proved to 200 at its level on bastionRev 7, bastion-big-check). bastionPreBig: bastionRev 6.
  const big = oc && !dealPinned("bastionPreBig");
  return { type: "bastion", seed: bastionDealSeedV5(arcadeSeed(), bastionLadderLevelOf(level)), bastionRev: big ? BASTION_REV_BIG : oc ? BASTION_REV_OC : rev };
}

/**
 * Checks written for bastionRev 4: deal Iron Wall as rooms did before the ladder (bastionRev 4 at Easy, Normal and Hard,
 * bastionRev 3 at Expert, on any seed; D5, 23 Nov 2026; returns the previous setting).
 */
export function pinBastionPreLadder(on: boolean): boolean {
  return setDealPin("bastionPreLadder", on);
}

/**
 * Checks written for bastionRev 3: deal Iron Wall on bastionRev 3 as rooms did before the levels (the Action overhaul,
 * 15 Nov 2026; returns the previous setting).
 */
export function pinBastionPreLevels(on: boolean): boolean {
  return setDealPin("bastionPreLevels", on);
}

export function generateRooftop(): RooftopPuzzleData {
  return { type: "rooftop", seed: arcadeSeed() };
}

export function generateColourClash(): StroopPuzzleData {
  return { type: "stroop", seed: arcadeSeed(), queue: CLASH_QUEUE, clashRev: dealtTopupRev(CLASH_REV_TOPUP, CLASH_REV_DEPTH) };
}

export function generateFlip(level?: Level): FlipPuzzleData {
  // flipRev 9: flipRev 8's taller cave, features and sweet spots (expansion E7, docs/expansions/x200-flip.md), scored to 200
  // on the lifted curves (Joe's phone notes, 27 Oct 2026). flipRev 10 (29 Oct 2026): the same play on the arcade scoring
  // standard (time survived 150, gold stars 15, star trails 15, sweet landings 10, double flips 10; docs/arcade-standard/flip.md).
  // flipRev 11 (3 Nov 2026): no star pickups and the flow streak; clean time 100, perfect landings 60, double flips 20,
  // flow streak 20 (docs/arcade-standard/flip.md "flipRev 11").
  // flipRev 12 (3 Nov 2026): flipRev 11's game, dealt only on the courses proved to reach 200 (flipDeal.server.ts).
  // flipRev 13 (15 Nov 2026, the Action overhaul): grace, dealt from its own proved courses (flipDealV13.server.ts).
  // Checks written for flipRev 12 pin it (pinFlipPreGrace).
  // flipRev 16 (22 Dec 2026, docs/gameplay/games/flip.md): the cave of forty gates, from its own proved deal (flipDealV16.server.ts).
  // flipRev 17 (26 Dec 2026): the paired gates (a gold landing turns the next gate), from its own proved deal (flipDealV17.server.ts).
  // flipRev 19 (1 Jan 2027, docs/arcade-standard/flip.md "flipRev 19"): the lava sprint. Its own proved deal (flipDealV19.server.ts)
  // gives the cave and its proved best run, which the time points are measured against. Any older pin deals as it did.
  if (!(["flipPreRace", "flipPrePairs", "flipPreCave", "flipPreCorridor", "flipPreLadder", "flipPreGrace", "actionPreFeel"] as const).some((p) => dealPinned(p))) {
    const cave = flipDealV19(frLevelOf(level), arcadeSeed());
    return { type: "flip", seed: cave.seed, flipRev: FLIP_REV_RACE, best: cave.best, timeLimitMs: FLIP_RACE_TIME_MS };
  }
  if (!(["flipPreCave", "flipPreCorridor", "flipPreLadder", "flipPreGrace"] as const).some((p) => dealPinned(p)))
    // flipRev 18 (30 Dec 2026): the cave that stands still, from its own proved deal.
    return !dealPinned("actionPreFeel") && !dealPinned("flipPrePairs")
      ? { type: "flip", seed: flip18DealSeed(arcadeSeed(), caveLevelOf(level)), flipRev: FLIP_REV_STEADY }
      : !dealPinned("flipPrePairs")
      ? { type: "flip", seed: flipDealSeedV17(caveLevelOf(level), arcadeSeed()), flipRev: FLIP_REV_PAIRS }
      : { type: "flip", seed: flipDealSeedV16(caveLevelOf(level), arcadeSeed()), flipRev: FLIP_REV_CAVE };
  if (dealPinned("flipPreGrace")) return { type: "flip", seed: flipDealSeed(arcadeSeed()), flipRev: FLIP_REV_DEAL };
  // Levels (15 Nov 2026, docs/arcade-standard/flip.md "Levels"): Easy, Hard and Expert dealt flipRev 13 from their own
  // proved deals (flipLevelDeals.server.ts; the deal stamps `level`); Normal exactly as before.
  // D5 (23 Nov 2026, docs/arcade-standard/flip.md "Levels (D5, 23 Nov 2026)"): Easy, Hard and Expert deal flipRev 14, the
  // running-speed ladder, from its own proved deals (flipLadderDeals.server.ts: courses whose witness held to the human
  // limits scores exactly 200); Normal stays flipRev 13. Checks written for flipRev 13's levels pin flipPreLadder.
  if (isFlipLevel(level) && dealPinned("flipPreLadder")) return { type: "flip", seed: flipLevelDealSeed(level, arcadeSeed()), flipRev: FLIP_REV_GRACE };
  if (!dealPinned("flipPreCorridor") && !dealPinned("flipPreLadder")) return { type: "flip", seed: arcadeSeed(), flipRev: 15 };
  if (isFlipLevel(level)) return { type: "flip", seed: flipLadderDealSeed(level, arcadeSeed()), flipRev: FLIP_REV_LADDER };
  return { type: "flip", seed: flipDealSeedV13(arcadeSeed()), flipRev: FLIP_REV_GRACE };
}

/** Checks written for flipRev 18: deal the cave of gates as before the lava sprint (returns the previous setting). */
export function pinFlipPreRace(on: boolean): boolean {
  return setDealPin("flipPreRace", on);
}

/** Checks written for flipRev 16: deal the cave of forty gates as before the paired gates (returns the previous setting). */
export function pinFlipPrePairs(on: boolean): boolean {
  return setDealPin("flipPrePairs", on);
}

/** Checks written for flipRev 15 and before: deal Roofbound as before the cave of forty gates (returns the previous setting). */
export function pinFlipPreCave(on: boolean): boolean {
  return setDealPin("flipPreCave", on);
}

/** Checks written for flipRev 12 (before the Action overhaul's grace, 15 Nov 2026) pin it; returns the previous setting. */
export function pinFlipPreGrace(on: boolean): boolean {
  return setDealPin("flipPreGrace", on);
}

/** Checks written for flipRev 13's levels (before D5's running-speed ladder, 23 Nov 2026) pin it; returns the previous setting. */
export function pinFlipPreLadder(on: boolean): boolean {
  return setDealPin("flipPreLadder", on);
}

export function generateJunction(): JunctionPuzzleData {
  return { type: "junction", seed: arcadeSeed(), junctionRev: JUNC_REV_BAND };
}

/**
 * Checks written for inkRev 12 (the arcade scoring standard) and earlier: deal inkRev 12 as rooms did before inkRev 13
 * (returns the previous setting), so they keep proving what they were written for.
 */
export function pinInkPreClover(on: boolean): boolean {
  return setDealPin("inkPreClover", on);
}

/**
 * Checks written for inkRev 13 (clovers, ink par, more birds): deal inkRev 13 on any seed as rooms did before inkRev 14
 * (returns the previous setting), so they keep proving what they were written for. pinInkPreClover wins over it.
 */
export function pinInkPreBig(on: boolean): boolean {
  return setDealPin("inkPreBig", on);
}

/** Checks written for inkRev 14: deal it from its own deal as rooms did before inkRev 15 (returns the previous setting). */
export function pinInkPreHills(on: boolean): boolean {
  return setDealPin("inkPreHills", on);
}

/** Checks written for Coral Pop bubbleRev 11: deal it as rooms did before bubbleRev 12 (returns the previous setting). */
export function pinBubblePreFast(on: boolean): boolean {
  return setDealPin("bubblePreFast", on);
}

/**
 * Rainbow Bridge's deal. `level` (the Strategy overhaul's stage 3; the deal's GenerateContext level, already resolved
 * against gameLevels.ts) deals inkRev 15 at that level from the level's own proved deal (inkLevelDeals.server.ts); the
 * deal then stamps `level` on the puzzle. Normal (no level) deals exactly as before.
 */
export function generateInkBridge(level?: string): InkBridgePuzzleData {
  // inkRev 11 (phone notes, 27 Oct 2026): no wind zones, fewer silver coins, the pickups spread out.
  // inkRev 12 (the arcade scoring standard, 29 Oct 2026): inkRev 11's play scored on straight lines and fixed shares.
  // inkRev 13 (Nov 2026, docs/arcade-standard/inkbridge.md): clovers, ink par and more birds; no stars or silver coins.
  // inkRev 14 (3 Nov 2026, "inkRev 14"): inkRev 13's rules and parts with a bigger coin, clovers and birds, dealt from its
  // proved deal (every level proved and the perfect run 200 through the server replay on each seed; inkBigDeal.server.ts).
  if (dealPinned("inkPreClover")) return { type: "inkbridge", seed: arcadeSeed(), inkRev: INK_REV_STD };
  if (dealPinned("inkPreBig")) return { type: "inkbridge", seed: arcadeSeed(), inkRev: INK_REV_CLOVER };
  // inkRev 15 (the Strategy overhaul, 15 Nov 2026): inkRev 14 with the pot and hill placed level by level, from its own
  // proved deal (inkHillsDeal.server.ts: every level proved and the perfect run 200 through the server replay).
  if (dealPinned("inkPreHills")) return { type: "inkbridge", seed: inkBigDealSeed(arcadeSeed()), inkRev: INK_REV_BIG };
  // inkRev 16 (D6, 27 Nov 2026): inkRev 15's world and deals exactly, each part full at the level's own figure
  // (INK_D6_FIGURES). Checks written for inkRev 15 pin inkPreD6; the levels before D6, d6PreLevels.
  const before = dealPinned("inkPreD6");
  if (!before && !dealPinned("d6PreLevels") && !dealPinned("strategyPreRedesign")) {
    // inkRev 19 (flexible ink, Stage 1, 22 Dec 2026; docs/gameplay/games/inkbridge.md): every seed plays one of its level's
    // 120 proved deals (inkFlex.ts, scripts/ink-flex-courses.ts). inkPreFlex: inkRev 18 as rooms dealt it before.
    // inkRev 20 (six anchor puzzles, 26 Dec 2026; inkAnchors.ts): 80 proved deals a level, one a seed, on a 75 s run.
    // inkRev 21 (30 Dec 2026): the same proved deals; a coin on the pot's rim tips in and its way is shown (action-feel-check).
    // arcadePreB: inkRev 19 as rooms dealt it before.
    // inkRev 22 (the pluck, 1 Jan 2027; inkPluck.ts): firm ink, six drops, 120 proved deals a level. inkPrePluck: inkRev 21.
    if (!(["strategyPreVisual", "inkPreFlex", "arcadePreB", "actionPreFeel", "inkPrePluck"] as const).some((pin) => dealPinned(pin)))
      return { type: "inkbridge", seed: inkPluckDealSeed(arcadeSeed(), isInkDiff(level) ? level : "normal"), inkRev: INK_REV_PLUCK, timeLimitMs: INKBRIDGE_ANCHORS_TIME_MS };
    if (!dealPinned("strategyPreVisual") && !dealPinned("inkPreFlex") && !dealPinned("arcadePreB"))
      return { type: "inkbridge", seed: inkAnchorSeed(arcadeSeed()), inkRev: dealPinned("actionPreFeel") ? INK_REV_ANCHORS : INK_REV_AIM, timeLimitMs: INKBRIDGE_ANCHORS_TIME_MS };
    if (!dealPinned("strategyPreVisual") && !dealPinned("inkPreFlex")) return { type: "inkbridge", seed: arcadeSeed(), inkRev: INK_REV_FLEX };
    if (!dealPinned("strategyPreVisual"))
      return { type: "inkbridge", seed: strategySeed("inkbridge", level, arcadeSeed(), visualDeals), inkRev: INK_REV_RIBBON };
    return { type: "inkbridge", seed: strategySeed("inkbridge", level, arcadeSeed()), inkRev: INK_REV_SKY };
  }
  if (isInkDiff(level)) return { type: "inkbridge", seed: inkLevelDealSeed(level, arcadeSeed()), inkRev: before || dealPinned("d6PreLevels") ? INK_REV_HILLS : INK_REV_D6 };
  return { type: "inkbridge", seed: inkHillsDealSeed(arcadeSeed()), inkRev: before ? INK_REV_HILLS : INK_REV_D6 };
}

export function generateBurst(level?: Level): BurstPuzzleData {
  // burstRev 9 (phone-test notes, docs/phone-notes-oct-2026/fission.md): power-ups carried by seeded atoms, a bouncing golden atom, BURST shots, the wave-clear bonus.
  // burstRev 10 (the arcade scoring standard, docs/arcade-standard/burst.md): five waves, the golden atom hurts, straight-line parts to 200.
  // burstRev 11 (the scoring audit, Nov 2026): burstRev 10's play; the last life not charged, wasted beams beyond one an atom cost.
  // burstRev 12 (the Retro overhaul, 15 Nov 2026): burstRev 11's play; the wave-clear bonus runs out at three times the
  // quick time; burstRev 13 adds bigger atoms (checks written for burstRev 11 pin preRetro).
  // burstRev 14 (D5, Joe, 20 Nov 2026): burstRev 13 with the middle atoms, 35 / 24 / 15 / 9 px (checks written for
  // burstRev 13 pin burstPreSmall).
  // burstRev 14's levels and Normal scoring (D5, 23 Nov 2026, folded into the unshipped stamp): Normal and each level
  // deal from their own proved list (burstLevelDeals.server.ts: the seeds whose human-limited flawless witness reaches 200
  // at that level), the room seed picking the entry; burstPreSmall deals burstRev 13 on the room seed, as before.
  // burstRev 18 (the gameplay build, 22 Dec 2026): splits by aim, fusions and a boss, from its proved deal.
  if (!(["preRetro", "burstPreSmall", "burstPreOvercharge", "burstPreRedesign", "burstPreDirectional", "burstPreFusion"] as const).some((pin) => dealPinned(pin)))
    return dealPinned("arcadePreDifficulty")
      ? { type: "burst", seed: burstFusionDealSeed(level, arcadeSeed()), burstRev: BURST_REV_FUSION }
      : { type: "burst", seed: burstFusion19DealSeed(level, arcadeSeed()), burstRev: BURST_REV_STEPS };
  if (dealPinned("preRetro")) return { type: "burst", seed: arcadeSeed(), burstRev: BURST_REV_AIM };
  if (dealPinned("burstPreSmall")) return { type: "burst", seed: arcadeSeed(), burstRev: BURST_REV_BIG };
  if (!dealPinned("preRetro") && !dealPinned("burstPreOvercharge") && !dealPinned("burstPreRedesign"))
    return { type: "burst", seed: retroDeal("burst", level, arcadeSeed()), burstRev: dealPinned("burstPreDirectional") ? BURST_REV_RETRO : BURST_REV_DIRECTIONAL };
  // burstRev 15 (Overcharge, stage 12 O1, 3 Dec 2026): burstRev 14's play on the same proved deals, with one seeded 8 s
  // window of double atoms (burstPreOvercharge: burstRev 14 as rooms dealt it before).
  return { type: "burst", seed: burstDealSeedV14(arcadeSeed(), level), burstRev: dealPinned("burstPreOvercharge") ? BURST_REV_SMALL : BURST_REV_OVERCHARGE };
}

/** Checks written for orbitRev 20: deal Orbit as before the bigger craft (returns the previous setting). */
export function pinOrbitPreCraft(on: boolean): boolean {
  return setDealPin("orbitPreCraft", on);
}

/** Checks written for orbitRev 19 and before: deal Orbit as before the race to the sun (returns the previous setting). */
export function pinOrbitPreRace(on: boolean): boolean {
  return setDealPin("orbitPreRace", on);
}

/**
 * Checks written for orbitRev 13 (the arcade scoring standard) and earlier: deal the feature-bank course on orbitRev 13
 * as rooms did before the fuel meter (returns the previous setting), so they keep proving what they were written for.
 */
export function pinOrbitPreFuel(on: boolean): boolean {
  return setDealPin("orbitPreFuel", on);
}

/** Checks written for bastionRev 7: deal Iron Wall as before River Valley (returns the previous setting). */
export function pinBastionPreValley(on: boolean): boolean {
  return setDealPin("bastionPreValley", on);
}

/** Checks written for skylineRev 15: deal High Rise's planned pairs, as before the thrown floor (returns the previous setting). */
export function pinSkylinePreThrow(on: boolean): boolean {
  return setDealPin("skylinePreThrow", on);
}

/** Checks written for skylineRev 14: deal High Rise as before the pairs (returns the previous setting). */
export function pinSkylinePrePairs(on: boolean): boolean {
  return setDealPin("skylinePrePairs", on);
}

/**
 * Checks written for skylineRev 10: deal High Rise on skylineRev 10 as rooms did before lives (the Action overhaul,
 * 15 Nov 2026; returns the previous setting).
 */
export function pinSkylinePreLives(on: boolean): boolean {
  return setDealPin("skylinePreLives", on);
}

/**
 * Checks written for skylineRev 11: deal High Rise on skylineRev 11 as rooms did before skylineRev 12's lower full lines
 * (D5 item I5, 22 Nov 2026; returns the previous setting).
 */
export function pinSkylinePreCount(on: boolean): boolean {
  return setDealPin("skylinePreCount", on);
}

/**
 * Checks written for orbitRev 14 (the fuel meter): deal the fuel-bank course on orbitRev 14 as rooms did before grace
 * (the Action overhaul, 15 Nov 2026; returns the previous setting).
 */
export function pinOrbitPreGrace(on: boolean): boolean {
  return setDealPin("orbitPreGrace", on);
}

/**
 * Checks written for orbitRev 15 (grace): deal the fuel-bank course on orbitRev 15 as rooms did before the bigger planets
 * (the Action overhaul's stage 3, 15 Nov 2026; returns the previous setting).
 */
export function pinOrbitPreBig(on: boolean): boolean {
  return setDealPin("orbitPreBig", on);
}

/**
 * Checks written for orbitRev 16 (bigger planets): deal the course on orbitRev 16 at every level, as rooms did before
 * the lost flight (D5 item H4, 22 Nov 2026; returns the previous setting).
 */
export function pinOrbitPreLost(on: boolean): boolean {
  return setDealPin("orbitPreLost", on);
}

export function generateOrbit(level?: Level): OrbitPuzzleData {
  // orbitRev 20 (22 Dec 2026, docs/gameplay/games/orbit.md): the race to the sun, from its own proved courses (orbitRaceBank.server.ts).
  if (!(["orbitPreRace", "orbitPreChase", "orbitPreOvercharge", "orbitPreLost", "orbitPreBig", "orbitPreGrace", "orbitPreFuel"] as const).some((p) => dealPinned(p))) {
    const seed = arcadeSeed();
    // orbitRev 21 (24 Dec 2026): the same course with the bigger craft (orbitCraftBank.server.ts); orbitPreCraft: orbitRev 20.
    const craft = !dealPinned("orbitPreCraft");
    const course = (craft ? orbitCraftCourseForSeed : orbitRaceCourseForSeed)(seed, orbitRaceLevelOf(level));
    return { type: "orbit", seed, orbitRev: craft ? (dealPinned("arcadePreDifficulty") ? ORBIT_REV_CRAFT : ORBIT_REV_PACED) : ORBIT_REV_RACE, planets: course.p, holes: course.h, extras: course.x };
  }
  const seed = arcadeSeed();
  // Levels (docs/arcade-standard/orbit.md "Levels"): Easy, Hard and Expert deal orbitRev 16 on a course from the
  // level's own proved bank, picked by the seed as Normal's; the deal stamps `level` and the sim reads its rules.
  // Normal (no level) deals exactly as before.
  const levelName = level === "easy" || level === "hard" || level === "expert" ? level : null;
  // orbitRev 17 (the lost flight, 22 Nov 2026, D5 item H4): orbitRev 16's play on the same courses at every level; a flight
  // that can no longer reach anything ends at once. The era pin orbitPreLost deals orbitRev 16 as before.
  // orbitRev 18 (Overcharge, stage 12 O3, 4 Dec 2026): orbitRev 17's play on the same courses at every level, with one
  // seeded 8 s window of double planets (orbitPreOvercharge: orbitRev 17 as rooms dealt it before).
  // orbitRev 19 (the Action redesign build, 18 Dec 2026): orbitRev 18's play on the same courses and window, with no
  // SET CHECKPOINT (orbitPreChase: orbitRev 18 as rooms dealt it before).
  const lostRev = dealPinned("orbitPreLost") ? ORBIT_REV_BIG : dealPinned("orbitPreOvercharge") ? ORBIT_REV_LOST : dealPinned("orbitPreChase") ? ORBIT_REV_OC : ORBIT_REV_CHASE;
  // orbitRev 17's lines, belts and levels (D5, 23 Nov 2026; docs/arcade-standard/orbit.md "orbitRev 17: lines, belts and
  // levels"): Normal and every level deal from their own ladder bank (scripts/orbit-ladder-bank.ts: the level's belts,
  // every witness held to the human limits); orbitPreLost deals orbitRev 16 from the fuel banks below exactly as before.
  if (lostRev !== ORBIT_REV_BIG && !dealPinned("orbitPreFuel") && !dealPinned("orbitPreGrace") && !dealPinned("orbitPreBig")) {
    const course = orbitLadderCourseForSeed(seed, levelName ?? undefined);
    if (course) return { type: "orbit", seed, orbitRev: lostRev, planets: course.planets, holes: course.holes, extras: course.extras };
  }
  if (levelName && !dealPinned("orbitPreFuel") && !dealPinned("orbitPreGrace") && !dealPinned("orbitPreBig")) {
    const course = orbitFuelCourseForSeed(seed, levelName);
    if (course) return { type: "orbit", seed, orbitRev: lostRev, planets: course.planets, holes: course.holes, extras: course.extras };
  }
  // Rev 14 (the fuel meter, 1 Nov 2026, docs/arcade-standard/orbit.md): a course from the fuel bank (zigzag,
  // proved on rev 14's rules: scripts/orbit-fuel-bank.ts), picked by the seed, with its holes and features.
  const fuel = dealPinned("orbitPreFuel") ? null : orbitFuelCourseForSeed(seed);
  // Rev 15 (grace, the Action overhaul, 15 Nov 2026): the same fuel-bank course; a slip respawns instead of ending the run.
  // Rev 16 (bigger planets, stage 3, 15 Nov 2026): rev 15's play on the same course, the planets drawn bigger.
  if (fuel) return { type: "orbit", seed, orbitRev: dealPinned("orbitPreGrace") ? ORBIT_REV_FUEL : dealPinned("orbitPreBig") ? ORBIT_REV_GRACE : lostRev, planets: fuel.planets, holes: fuel.holes, extras: fuel.extras };
  // Rev 12 (the expansion to 200, 26 Oct 2026): one of the bank courses with proved holes and features
  // (scripts/orbit-xp-bank.ts), picked by the seed, in the bigger view. Every room deals it while the bank has courses.
  const xp = orbitXpCourseForSeed(seed);
  // Rev 13 (the arcade scoring standard, 29 Oct 2026): rev 12's course, features and play, scored on the standard.
  if (xp) return { type: "orbit", seed, orbitRev: ORBIT_REV_STD, planets: xp.planets, holes: xp.holes, extras: xp.extras };
  // Rev 3 only from the proved bank: live proof is too slow for a room start, so an empty bank keeps rev 2.
  const bankPlanets = orbitRev3PlanetsForSeed(seed);
  if (!bankPlanets) return { type: "orbit", seed };
  // Rev 6 (Tuning A): the rev-5 band rules with the course's proved black holes
  // (scripts/orbit-hole-bank.ts), or none, plus the 1 s fly-in after a hole and a quicker end to a miss.
  // Rev 7 (Tuning F): the same with swept black holes (every hole ahead swallows the rocket's whole body).
  // Rev 8 (taller worlds, batch 3): rev-7 play framed in a taller 390 × 650 view.
  const bankSeed = orbitRev3BankEntryForSeed(seed)?.seed;
  const holes = bankSeed === undefined ? null : orbitHolesForBankSeed(bankSeed);
  return { type: "orbit", seed, orbitRev: ORBIT_REV_STRICT, planets: encodeRev3Planets(bankPlanets), holes: holes ?? [] };
}

export function generateSnip(): SnipPuzzleData {
  return { type: "snip", seed: arcadeSeed(), snipRev: SNIP_REV_EXPAND };
}

/**
 * swingRev 15 (29 Oct 2026, the swinging course) and swingRev 14 (27 Oct 2026, the assault course) need no bank: its sim builds every section from the seed and proves it
 * as it goes. Before it (pinSwingPreAssault): room/practice generation picks a proved course from the bank by the room
 * seed; on-the-spot proving is only a fallback if the bank is empty or unlucky.
 * swingRev 8 (Tuning F) only moves the touch stars, which never steer or end a run, so any input log plays a course the same on rev 7 and rev 8 (swing-rev8-check).
 */
/**
 * Checks written for swingRev 13 (the 200 expansion) and earlier: deal the bank courses rooms dealt before the
 * assault course (returns the previous setting), so they keep proving what they were written for.
 */
export function pinSwingPreAssault(on: boolean): boolean {
  return setDealPin("swingPreAssault", on);
}

/**
 * Checks written for swingRev 14 (the assault course): deal it as rooms did before the swinging course (returns the
 * previous setting), so they keep proving what they were written for.
 */
export function pinSwingPreRework(on: boolean): boolean {
  return setDealPin("swingPreRework", on);
}

/**
 * Checks written for swingRev 15 (the swinging course): deal it as rooms did before the dark ledge runs (swingRev 16,
 * 1 Nov 2026; returns the previous setting), so they keep proving what they were written for.
 */
export function pinSwingPreDark(on: boolean): boolean {
  return setDealPin("swingPreDark", on);
}

/**
 * Checks written for swingRev 16 (the dark ledge runs): deal it as rooms did before the sliding hooks and the streak
 * (swingRev 17, 3 Nov 2026; returns the previous setting), so they keep proving what they were written for.
 */
export function pinSwingPreSlide(on: boolean): boolean {
  return setDealPin("swingPreSlide", on);
}

/**
 * Checks written for swingRev 17 (the sliding hooks): deal it as rooms did before the bigger hero (swingRev 18, the
 * Action overhaul's stage 2, 15 Nov 2026; returns the previous setting), so they keep proving what they were written for.
 */
export function pinSwingPreBig(on: boolean): boolean {
  return setDealPin("swingPreBig", on);
}

/**
 * Checks written for swingRev 18 at its levels: deal it as rooms did before the ladder (swingRev 19, D5, 23 Nov 2026;
 * returns the previous setting), so they keep proving what they were written for.
 */
export function pinSwingPreLadder(on: boolean): boolean {
  return setDealPin("swingPreLadder", on);
}

/** Checks written for swingRev 23: deal Grappler in the jungle as before the race through the forest, swingRev 24 (returns the previous setting). */
export function pinSwingPreForest(on: boolean): boolean {
  return setDealPin("swingPreForest", on);
}

/** Checks written for swingRev 21: deal Grappler as before the bigger Captain (returns the previous setting). */
export function pinSwingPreHero(on: boolean): boolean {
  return setDealPin("swingPreHero", on);
}

/** Checks written for swingRev 20 and before: deal Grappler as before the race through the jungle (returns the previous setting). */
export function pinSwingPreRace(on: boolean): boolean {
  return setDealPin("swingPreRace", on);
}

export function generateSwing(level?: Level): SwingPuzzleData {
  // swingRev 24 (2 Jan 2027, docs/arcade-standard/swing.md "swingRev 24"): the race through the forest. Its own proved deal
  // (swingDeal24.server.ts) gives the course and its proved best run, which the time points are measured against.
  if (!(["swingPreForest", "swingPreHero", "actionPreFeel", "swingPreRace", "swingPreAssault", "swingPreRework", "swingPreDark", "swingPreSlide", "swingPreBig", "swingPreLadder", "swingPreLight"] as const).some((p) => dealPinned(p))) {
    const course = swingDeal24(grLevelOf(level), arcadeSeed());
    return { type: "swing", seed: course.seed, swingRev: SWING_REV_FOREST, best: course.best };
  }
  // swingRev 21 (22 Dec 2026, docs/gameplay/games/swing.md): the race through the jungle, from its own proved deal (swingDealV21.server.ts).
  if (!(["swingPreRace", "swingPreAssault", "swingPreRework", "swingPreDark", "swingPreSlide", "swingPreBig", "swingPreLadder", "swingPreLight"] as const).some((p) => dealPinned(p)))
    // swingRev 22 (24 Dec 2026): the same race with a bigger body, on the same courses proved again (swingDealV22.server.ts).
    return dealPinned("swingPreHero")
      ? { type: "swing", seed: swingDealSeedV21(swingRaceLevelOf(level), arcadeSeed()), swingRev: SWING_REV_RACE }
      : !dealPinned("actionPreFeel")
        ? { type: "swing", seed: swing23DealSeed(arcadeSeed(), swingRaceLevelOf(level)), swingRev: SWING_REV_FLOW } // 30 Dec 2026: the swing that flows
        : { type: "swing", seed: swingDealSeedV22(swingRaceLevelOf(level), arcadeSeed()), swingRev: SWING_REV_HERO };
  const roomSeed = arcadeSeed();
  // swingRev 19 (the ladder, D5 23 Nov 2026): every level, Normal included, from the level's own proved deal
  // (swingLadderDeal.server.ts: courses on which the proof player held to Joe's human limits scores exactly 200 through
  // the server replay; the deal stamps `level` off Normal). The era pin swingPreLadder deals swingRev 18 as before.
  if (!dealPinned("swingPreAssault") && !dealPinned("swingPreRework") && !dealPinned("swingPreDark") && !dealPinned("swingPreSlide") && !dealPinned("swingPreBig") && !dealPinned("swingPreLadder")) return { type: "swing", seed: swingLadderDealSeed(swingLadderLevel(level), roomSeed), swingRev: dealPinned("swingPreLight") ? SWING_REV_LADDER : 20 };
  // swingRev 18's difficulty levels (15 Nov 2026): a course from the level's own proved deal (swingLevelDeal.server.ts;
  // the deal stamps `level`). Normal (no level) deals exactly as before.
  if (level && level !== "normal" && !dealPinned("swingPreAssault") && !dealPinned("swingPreRework") && !dealPinned("swingPreDark") && !dealPinned("swingPreSlide") && !dealPinned("swingPreBig")) return { type: "swing", seed: swingLevelDealSeed(level, roomSeed), swingRev: SWING_REV_BIG };
  // swingRev 18 (the bigger hero, 15 Nov 2026): from its own deal, courses built on the 14 px body whose oracle run
  // replays to exactly 200 (scripts/swing-slide-deal.ts --rev=18).
  if (!dealPinned("swingPreAssault") && !dealPinned("swingPreRework") && !dealPinned("swingPreDark") && !dealPinned("swingPreSlide") && !dealPinned("swingPreBig")) return { type: "swing", seed: swingBigDealSeed(roomSeed), swingRev: SWING_REV_BIG };
  // swingRev 17 (the sliding hooks and the streak): from its deal, courses whose oracle run replays to exactly 200
  // (scripts/swing-slide-deal.ts, as Apex's). 16 (the dark ledge runs, 90 s), 15 (the swinging course) and 14 (the
  // assault course): any seed; the course is built and proved from it in the sim.
  if (!dealPinned("swingPreAssault") && !dealPinned("swingPreRework") && !dealPinned("swingPreDark") && !dealPinned("swingPreSlide")) return { type: "swing", seed: swingSlideDealSeed(roomSeed), swingRev: SWING_REV_SLIDE };
  if (!dealPinned("swingPreAssault") && !dealPinned("swingPreRework") && !dealPinned("swingPreDark")) return { type: "swing", seed: roomSeed, swingRev: SWING_REV_DARK };
  if (!dealPinned("swingPreAssault") && !dealPinned("swingPreRework")) return { type: "swing", seed: roomSeed, swingRev: SWING_REV_REWORK };
  if (!dealPinned("swingPreAssault")) return { type: "swing", seed: roomSeed, swingRev: SWING_REV_ASSAULT };
  // swingRev 13 (the 200 expansion): from the bank courses re-proved with every feature (scripts/swing-bank.ts --expand).
  if (SWING_V13_BANK.length > 0) {
    const index = ((roomSeed % SWING_V13_BANK.length) + SWING_V13_BANK.length) % SWING_V13_BANK.length;
    return { type: "swing", seed: SWING_V13_BANK[index]!.seed, swingRev: SWING_REV_EXPAND };
  }
  // swingRev 9 (taller worlds, batch 3): from the bank courses re-proved on the taller cavern (scripts/swing-bank.ts --tall).
  if (SWING_V9_BANK.length > 0) {
    const index = ((roomSeed % SWING_V9_BANK.length) + SWING_V9_BANK.length) % SWING_V9_BANK.length;
    return { type: "swing", seed: SWING_V9_BANK[index]!.seed, swingRev: SWING_REV_STRICT };
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const seed = attempt === 0 ? roomSeed : arcadeSeed();
    if (proveSwingSeed(seed, SWING_REV_TALL)) return { type: "swing", seed, swingRev: SWING_REV_STRICT };
  }
  throw new Error("Couldn’t build the course. Try again.");
}

export function generateTilt(level?: Level): TiltPuzzleData {
  // tiltRev 16 (2 Jan 2027): tiltRev 15's mazes with times that pay by the second, on the deals proved for them.
  if (!dealPinned("arcadePreDifficulty") && !dealPinned("tiltPrePlates") && !dealPinned("tiltPreLean") && !dealPinned("tiltPreThree") && !dealPinned("d6PreLevels")) {
    return { type: "tilt", seed: bankedSeed(tiltTimedDeals(level && isTiltLevel(level) ? level : "normal"), arcadeSeed()), tiltRev: TILT_REV_TIMED };
  }
  // tiltRev 15 (22 Dec 2026): pressure plates; Normal and every level deal from their own proved lists
  // (scripts/tilt-plates-deal.ts). Checks written for tiltRev 14 pin tiltPrePlates.
  if (!dealPinned("tiltPrePlates") && !dealPinned("tiltPreLean") && !dealPinned("tiltPreThree") && !dealPinned("d6PreLevels")) {
    return { type: "tilt", seed: bankedSeed(TILT_DEAL_PLATES[level && isTiltLevel(level) ? level : "normal"], arcadeSeed()), tiltRev: TILT_REV_PLATES };
  }
  // tiltRev 14 (the Strategy redesign build, 18 Dec 2026): the pad leans the disc; Normal and every level deal from their
  // own proved lists (TILT_DEAL_LEAN, scripts/tilt-lean-deal.ts). Checks written for tiltRev 13 pin tiltPreLean.
  if (!dealPinned("tiltPreLean") && !dealPinned("tiltPreThree") && !dealPinned("d6PreLevels")) {
    const lv = level && isTiltLevel(level) ? level : undefined;
    const list = TILT_DEAL_LEAN[lv ?? "normal"];
    const at = arcadeSeed();
    return { type: "tilt", seed: list[((at % list.length) + list.length) % list.length]!, tiltRev: TILT_REV_LEAN };
  }
  // Levels (stage 3, 15 Nov 2026): easy, hard and expert deal tiltRev 12 from their own proved deals
  // (tiltDealLevels.server.ts, scripts/tilt-deal.ts --level: seeds the oracle played to exactly 200 through the server's
  // replay at that level); the deal stamps the level itself. Normal (no level) deals below exactly as before.
  // D6's levels (23 Nov 2026): on tiltRev 13 a level deals from its own list (TILT_LEVELS_V13, tiltDealLevelsV13.server.ts,
  // scripts/tilt-level-deal-v13.ts). Checks written for the levels before pin d6PreLevels (or tiltPreThree).
  if (level && isTiltLevel(level) && !dealPinned("d6PreLevels") && !dealPinned("tiltPreThree")) {
    const list = TILT_DEAL_LEVELS_V13[level];
    const at = arcadeSeed();
    return { type: "tilt", seed: list[((at % list.length) + list.length) % list.length]!, tiltRev: TILT_REV_THREE };
  }
  if (level && isTiltLevel(level)) {
    const list = TILT_DEAL_LEVELS[level];
    const at = arcadeSeed();
    return { type: "tilt", seed: list[((at % list.length) + list.length) % list.length]!, tiltRev: TILT_REV_BIG };
  }
  // tiltRev 9: tiltRev 8's play (the expansion) on the lifted curves (Joe's phone notes, 27 Oct 2026). A seed from the
  // bank (TILT_BANK, scripts/tilt-bank.ts): every maze fully dealt (tiltDealableX) and played to 200 by the oracle
  // through the server's replay (tilt-expand-check replays each).
  // tiltRev 10 (the arcade scoring standard, 29 Oct 2026): the same bank; mazes 1–3 are tiltRev 9's less the quick stars,
  // and the fourth maze is carved from the seed in the sim (a spanning tree, so always passable; tilt-standard-check).
  // tiltRev 11 (3 Nov 2026): the same bank and mazes, no gold stars, scored on par times and a clean run.
  // tiltRev 12 (3 Nov 2026): tiltRev 11's rules with bigger marbles and keys, dealt from its own proved deal
  // (TILT_DEAL_V12, scripts/tilt-deal.ts: bank seeds the oracle played to exactly 200 through the server's replay on 12).
  const pick = arcadeSeed();
  // tiltRev 13 (D6, 22 Nov 2026, the scoring review's I8): tiltRev 12's first three mazes, dealt from its own proved deal
  // (TILT_DEAL_V13, scripts/tilt-deal.ts --rev=13). Checks written for tiltRev 12 pin tiltPreThree.
  if (!dealPinned("tiltPreThree")) {
    const three = TILT_DEAL_V13[((pick % TILT_DEAL_V13.length) + TILT_DEAL_V13.length) % TILT_DEAL_V13.length]!;
    return { type: "tilt", seed: three, tiltRev: TILT_REV_THREE };
  }
  const seed = TILT_DEAL_V12[((pick % TILT_DEAL_V12.length) + TILT_DEAL_V12.length) % TILT_DEAL_V12.length]!;
  return { type: "tilt", seed, tiltRev: TILT_REV_BIG };
}

export function generateHotFloor(): HotFloorPuzzleData {
  return { type: "hotfloor", seed: arcadeSeed() };
}
