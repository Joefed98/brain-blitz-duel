/**
 * Honest runs as a phone sends them, for every engine game a rated match deals (rated-honest-log-check). Each row names
 * the game's own stage and the checkpoint, interval and encoder that stage uses; the check fails if a stage no longer
 * names them. A run is played one tick at a time from its own recorded log, exactly as the stages do
 * (ArcadeCanvasStage.tsx and the stages with a loop of their own), and encoded the way they encode it.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AR_CHECKPOINT_INTERVAL, arCheckpoint } from "@/lib/arcade/alleyroll";
import { VALLEY_CHECKPOINT_INTERVAL, valleyCheckpoint } from "@/lib/arcade/bastionValley";
import { BEAT_CHECKPOINT_INTERVAL, beatCheckpoint } from "@/lib/arcade/beat";
import { BINTOSS_CHECKPOINT_INTERVAL, binTossCheckpoint } from "@/lib/arcade/binToss";
import { BF_CHECKPOINT_INTERVAL, bfCheckpoint } from "@/lib/arcade/blockfall";
import { BRK_CHECKPOINT_INTERVAL, brkCheckpoint } from "@/lib/arcade/breaker";
import { BUB_CHECKPOINT_INTERVAL, bubCheckpoint } from "@/lib/arcade/bubble";
import { BURST_CHECKPOINT_INTERVAL, burstCheckpoint } from "@/lib/arcade/burst";
import { FH_CHECKPOINT_INTERVAL, fhCheckpoint } from "@/lib/arcade/cards/fiveHands";
import { FC_CHECKPOINT_INTERVAL, fcCheckpoint } from "@/lib/arcade/cards/freecell";
import { RUMMY_CHECKPOINT_INTERVAL, rummyCheckpoint } from "@/lib/arcade/cards/rummy";
import { TP_CHECKPOINT_INTERVAL, tpCheckpoint } from "@/lib/arcade/cards/tripeaks";
import { CB_CHECKPOINT_INTERVAL } from "@/lib/arcade/chargebank";
import { chargebankCheckpointOf } from "@/lib/arcade/chargebank2";
import { CT_CHECKPOINT_INTERVAL, ctCheckpoint } from "@/lib/arcade/circuit";
import { CLAY_CHECKPOINT_INTERVAL, clayCheckpoint } from "@/lib/arcade/clayShoot";
import { CROSS_CHECKPOINT_INTERVAL, crossCheckpoint } from "@/lib/arcade/cross";
import { curlingCheckpoint } from "@/lib/arcade/curling";
import { DIVIDE_CHECKPOINT_INTERVAL, divideCheckpoint } from "@/lib/arcade/divide";
import { HM_CHECKPOINT_INTERVAL, hitmeCheckpoint } from "@/lib/arcade/hitme";
import { AR_CHECKPOINT_INTERVAL as ROUNDER_INTERVAL, rounderCheckpoint } from "@/lib/arcade/allrounder";
import { OB_CHECKPOINT_INTERVAL, oneboltCheckpoint } from "@/lib/arcade/onebolt";
import { DH_CHECKPOINT_INTERVAL, downhillCheckpoint } from "@/lib/arcade/downhill";
import { FP_CHECKPOINT_INTERVAL, fpCheckpoint } from "@/lib/arcade/flight10";
import { FR_CHECKPOINT_INTERVAL as FR_RACE, frCheckpoint } from "@/lib/arcade/flipRace";
import { FREEKICK_CHECKPOINT_INTERVAL, freekickCheckpoint } from "@/lib/arcade/freekick";
import { GR2_CHECKPOINT_INTERVAL, goldrush2Checkpoint } from "@/lib/arcade/goldrush2";
import { HOMERUN_CHECKPOINT_INTERVAL, homerunCheckpoint } from "@/lib/arcade/homerun";
import { HK_CHECKPOINT_INTERVAL, hoverSkimCheckpoint } from "@/lib/arcade/hoverSkim";
import { INK_CHECKPOINT_INTERVAL, inkCheckpoint } from "@/lib/arcade/inkBridge";
import { OM_CHECKPOINT_INTERVAL, oneMatchCheckpoint } from "@/lib/arcade/onematch";
import { TF_CHECKPOINT_INTERVAL, tightFitCheckpoint } from "@/lib/arcade/tightfit";
import { LL_CHECKPOINT_INTERVAL, landingCheckpoint } from "@/lib/arcade/landing";
import { MAHJONG_CHECKPOINT_INTERVAL, mahjongCheckpoint } from "@/lib/arcade/mahjong";
import { MATCHUP_CHECKPOINT_INTERVAL, matchupCheckpoint } from "@/lib/arcade/matchup";
import { MINES_CHECKPOINT_INTERVAL, minesCheckpoint } from "@/lib/arcade/minesweeper";
import { minigolfCheckpoint } from "@/lib/arcade/minigolf";
import { NS_CHECKPOINT_INTERVAL, nsCheckpoint } from "@/lib/arcade/nightshift";
import { ORBIT_CHECKPOINT_INTERVAL, orbitCheckpoint } from "@/lib/arcade/orbit";
import { vyCheckpoint } from "@/lib/arcade/outpostValleys";
import { PIN_CHECKPOINT_INTERVAL } from "@/lib/arcade/pinball";
import { pinCheckpointAny } from "@/lib/arcade/pinball4";
import { poolCheckpoint } from "@/lib/arcade/pool";
import { PR_CHECKPOINT_INTERVAL, prCheckpoint } from "@/lib/arcade/puckrush";
import { RACING_CHECKPOINT_INTERVAL, racingCheckpoint } from "@/lib/arcade/racing";
import { RALLY_CHECKPOINT_INTERVAL, rallyCheckpoint } from "@/lib/arcade/rally";
import { RC_CHECKPOINT_INTERVAL, rcCheckpoint } from "@/lib/arcade/reactor";
import { NINJA_CHECKPOINT_INTERVAL, moonCheckpoint } from "@/lib/arcade/ricochetNinja";
import { SKYLINE_CHECKPOINT_INTERVAL, skylineCheckpoint } from "@/lib/arcade/skyline";
import { SS_CHECKPOINT_INTERVAL, slipstreamCheckpoint } from "@/lib/arcade/slipstream";
import { ST_CHECKPOINT_INTERVAL, stCheckpoint } from "@/lib/arcade/stampede";
import { SNAKE_CHECKPOINT_INTERVAL, snakeCheckpoint } from "@/lib/arcade/snake";
import { SPORTS_CHECKPOINT_INTERVAL } from "@/lib/arcade/sportsKit";
import { STORM_CHECKPOINT_INTERVAL, stormCheckpoint } from "@/lib/arcade/storm";
import { SVR_CHECKPOINT_INTERVAL, svrCheckpoint } from "@/lib/arcade/swerveRace";
import { GR_CHECKPOINT_INTERVAL, grCheckpoint } from "@/lib/arcade/grapplerRace";
import { TD_CHECKPOINT_INTERVAL as TD_TEN, tenDropCheckpoint } from "@/lib/arcade/tenDrop";
import { TILT_CHECKPOINT_INTERVAL, tiltCheckpoint } from "@/lib/arcade/tilt";
import { TD_CHECKPOINT_INTERVAL as TD_TOUCH, touchdownCheckpoint } from "@/lib/arcade/touchdown";
import { BD_CHECKPOINT_INTERVAL, bringdownCheckpoint } from "@/lib/arcade/bringdown";
import { FR_CHECKPOINT_INTERVAL, fragileCheckpoint } from "@/lib/arcade/fragile";
import { SWALLOW_CHECKPOINT_INTERVAL, swallowCheckpoint } from "@/lib/arcade/swallow";
import { FLAIL_CHECKPOINT_INTERVAL } from "@/lib/arcade/flail";
import { flailAnyCheckpoint } from "@/lib/arcade/flailGame";
import { VG_CHECKPOINT_INTERVAL } from "@/lib/arcade/vertigo";
import { vrCheckpoint } from "@/lib/arcade/vertigoRoll";
import { WAV_CHECKPOINT_INTERVAL, wavCheckpoint } from "@/lib/arcade/wavefront";
import { WHACK_CHECKPOINT_INTERVAL, whackCheckpoint } from "@/lib/arcade/whack";
import { encodeAlleyRollRun } from "@/lib/duel/alleyroll";
import { encodeBastionValleyRun } from "@/lib/duel/bastion";
import { encodeBeatRun } from "@/lib/duel/beat";
import { encodeBinTossRun } from "@/lib/duel/binToss";
import { encodeBlockfallRun } from "@/lib/duel/blockfall";
import { encodeBreakerRun } from "@/lib/duel/breaker";
import { encodeBubbleRun } from "@/lib/duel/bubble";
import { encodeBurstRun } from "@/lib/duel/burst";
import { encodeFiveHandsRun, encodeFreecellRun, encodeTripeaksRun } from "@/lib/duel/cards";
import { encodeChargebankRun } from "@/lib/duel/chargebank";
import { encodeCircuitRun } from "@/lib/duel/circuit";
import { encodeClayRun } from "@/lib/duel/clayShoot";
import { encodeCrossRun } from "@/lib/duel/cross";
import { encodeCurlingRun } from "@/lib/duel/curling";
import { encodeDivideRun } from "@/lib/duel/divide";
import { encodeHitmeRun } from "@/lib/duel/hitme";
import { encodeRounderRun } from "@/lib/duel/allrounder";
import { encodeOneboltRun } from "@/lib/duel/onebolt";
import { encodeDownhillRun } from "@/lib/duel/downhill";
import { encodeFlight10Run } from "@/lib/duel/flight10";
import { encodeFlipRaceRun } from "@/lib/duel/flipRace";
import { encodeFreekickRun } from "@/lib/duel/freekick";
import { encodeGoldrush2Run } from "@/lib/duel/goldrush2";
import { encodeHomerunRun } from "@/lib/duel/homerun";
import { encodeHoverSkimRun } from "@/lib/duel/hoverSkim";
import { encodeInkBridgeRun } from "@/lib/duel/inkBridge";
import { encodeOneMatchRun } from "@/lib/duel/onematch";
import { encodeTightFitRun } from "@/lib/duel/tightfit";
import { encodeLandingRun } from "@/lib/duel/landing";
import { encodeMahjongRun } from "@/lib/duel/mahjong";
import { encodeMatchupRun } from "@/lib/duel/matchup";
import { encodeMinesweeperRun } from "@/lib/duel/minesweeper";
import { encodeMinigolfRun } from "@/lib/duel/minigolf";
import { encodeNightshiftRun } from "@/lib/duel/nightshift";
import { encodeOrbitRun } from "@/lib/duel/orbit";
import { encodeValleysRun, VY_CHECKPOINT_INTERVAL } from "@/lib/duel/outpostValleys";
import { encodePinballRun } from "@/lib/duel/pinball";
import { encodePoolRun } from "@/lib/duel/pool";
import { encodePuckRushRun } from "@/lib/duel/puckrush";
import { encodeRacingRun } from "@/lib/duel/racing";
import { encodeRallyRun } from "@/lib/duel/rally";
import { encodeReactorRun } from "@/lib/duel/reactor";
import { encodeMoonRun } from "@/lib/duel/ricochet";
import { encodeRummyRunAt } from "@/lib/duel/rummy";
import { encodeSkylineRun } from "@/lib/duel/skyline";
import { encodeSlipstreamRun } from "@/lib/duel/slipstream";
import { encodeStampedeRun } from "@/lib/duel/stampede";
import { encodeSnakeRun } from "@/lib/duel/snake";
import { encodeStormRun } from "@/lib/duel/storm";
import { encodeSwerveRaceRun } from "@/lib/duel/swerveRace";
import { encodeGrapplerRun } from "@/lib/duel/grapplerRace";
import { encodeTenDropRun } from "@/lib/duel/tenDrop";
import { encodeTiltRun } from "@/lib/duel/tilt";
import { encodeTouchdownRun } from "@/lib/duel/touchdown";
import { encodeBringdownRun } from "@/lib/duel/bringdown";
import { encodeFragileRun } from "@/lib/duel/fragile";
import { PAST_CHECKPOINT_INTERVAL, pastCheckpoint } from "@/lib/arcade/pastlives";
import { encodePastRun } from "@/lib/duel/pastlives";
import { SENDER_CHECKPOINT_INTERVAL, senderCheckpoint } from "@/lib/arcade/sender";
import { encodeSenderRun } from "@/lib/duel/sender";
import { encodeSwallowRun } from "@/lib/duel/swallow";
import { encodeFlailRun } from "@/lib/duel/flail";
import { encodeVertigoRun } from "@/lib/duel/vertigo";
import { encodeWavefrontRun } from "@/lib/duel/wavefront";
import { encodeWhackRun } from "@/lib/duel/whack";
import { burstControls } from "@/lib/arcade/burstControls";
import { appendClientCounters, arcadeCounters } from "@/lib/arcade/diagnostics";
import { decodeInputEvents, inputAt, recordInput, recordTap, tapAt, type ArcadeInputEvent, type InputRange } from "@/lib/arcade/engine";
import type { PuzzleData } from "@/lib/duel/types";
import { followSourceFor } from "@/lib/replay/steppers";

interface PhoneLog {
  /** src/puzzles/<stage>.tsx, and the names it must use. */
  stage: string;
  names: readonly string[];
  checkpoint: (state: any) => unknown;
  interval: number;
  /** One argument, unless the stage gives its encoder the puzzle's stamp or level too. */
  encode: (run: any, puzzle: any) => string;
}

export const PHONE_LOGS: Readonly<Record<string, PhoneLog>> = {
  hover: { stage: "hoverSkim", names: ["hoverSkimCheckpoint", "HK_CHECKPOINT_INTERVAL", "encodeHoverSkimRun"], checkpoint: hoverSkimCheckpoint, interval: HK_CHECKPOINT_INTERVAL, encode: (run) => encodeHoverSkimRun(run) },
  swerve: { stage: "swerveRace", names: ["svrCheckpoint", "SVR_CHECKPOINT_INTERVAL", "encodeSwerveRaceRun"], checkpoint: svrCheckpoint, interval: SVR_CHECKPOINT_INTERVAL, encode: (run) => encodeSwerveRaceRun(run) },
  skyline: { stage: "skyline", names: ["skylineCheckpoint", "SKYLINE_CHECKPOINT_INTERVAL", "encodeSkylineRun"], checkpoint: skylineCheckpoint, interval: SKYLINE_CHECKPOINT_INTERVAL, encode: (run) => encodeSkylineRun(run) },
  bintoss: { stage: "binToss", names: ["binTossCheckpoint", "BINTOSS_CHECKPOINT_INTERVAL", "encodeBinTossRun"], checkpoint: binTossCheckpoint, interval: BINTOSS_CHECKPOINT_INTERVAL, encode: (run) => encodeBinTossRun(run) },
  bullseye: { stage: "bullseye", names: ["fpCheckpoint", "FP_CHECKPOINT_INTERVAL", "encodeFlight10Run"], checkpoint: fpCheckpoint, interval: FP_CHECKPOINT_INTERVAL, encode: (run) => encodeFlight10Run(run) },
  matchup: { stage: "matchup", names: ["matchupCheckpoint", "MATCHUP_CHECKPOINT_INTERVAL", "encodeMatchupRun"], checkpoint: matchupCheckpoint, interval: MATCHUP_CHECKPOINT_INTERVAL, encode: (run) => encodeMatchupRun(run) },
  breaker: { stage: "breaker", names: ["brkCheckpoint", "BRK_CHECKPOINT_INTERVAL", "encodeBreakerRun"], checkpoint: brkCheckpoint, interval: BRK_CHECKPOINT_INTERVAL, encode: (run) => encodeBreakerRun(run) },
  pinball: { stage: "pinball", names: ["pinCheckpointAny", "PIN_CHECKPOINT_INTERVAL", "encodePinballRun"], checkpoint: pinCheckpointAny, interval: PIN_CHECKPOINT_INTERVAL, encode: (run) => encodePinballRun(run) },
  minesweeper: { stage: "minesweeper", names: ["minesCheckpoint", "MINES_CHECKPOINT_INTERVAL", "encodeMinesweeperRun"], checkpoint: minesCheckpoint, interval: MINES_CHECKPOINT_INTERVAL, encode: (run) => encodeMinesweeperRun(run) },
  mahjong: { stage: "mahjong", names: ["mahjongCheckpoint", "MAHJONG_CHECKPOINT_INTERVAL", "encodeMahjongRun"], checkpoint: mahjongCheckpoint, interval: MAHJONG_CHECKPOINT_INTERVAL, encode: (run) => encodeMahjongRun(run) },
  homerun: { stage: "homerun", names: ["homerunCheckpoint", "HOMERUN_CHECKPOINT_INTERVAL", "encodeHomerunRun"], checkpoint: homerunCheckpoint, interval: HOMERUN_CHECKPOINT_INTERVAL, encode: (run) => encodeHomerunRun(run) },
  freekick: { stage: "freekickV8Stage", names: ["freekickCheckpoint", "FREEKICK_CHECKPOINT_INTERVAL", "encodeFreekickRun"], checkpoint: freekickCheckpoint, interval: FREEKICK_CHECKPOINT_INTERVAL, encode: (run) => encodeFreekickRun(run) },
  racing: { stage: "racing", names: ["racingCheckpoint", "RACING_CHECKPOINT_INTERVAL", "encodeRacingRun"], checkpoint: racingCheckpoint, interval: RACING_CHECKPOINT_INTERVAL, encode: (run) => encodeRacingRun(run) },
  freecell: { stage: "freecell", names: ["fcCheckpoint", "FC_CHECKPOINT_INTERVAL", "encodeFreecellRun"], checkpoint: fcCheckpoint, interval: FC_CHECKPOINT_INTERVAL, encode: (run) => encodeFreecellRun(run) },
  tripeaks: { stage: "tripeaks", names: ["tpCheckpoint", "TP_CHECKPOINT_INTERVAL", "encodeTripeaksRun"], checkpoint: tpCheckpoint, interval: TP_CHECKPOINT_INTERVAL, encode: (run) => encodeTripeaksRun(run) },
  fivehands: { stage: "fiveHands", names: ["fhCheckpoint", "FH_CHECKPOINT_INTERVAL", "encodeFiveHandsRun"], checkpoint: fhCheckpoint, interval: FH_CHECKPOINT_INTERVAL, encode: (run) => encodeFiveHandsRun(run) },
  minigolf: { stage: "minigolf", names: ["minigolfCheckpoint", "SPORTS_CHECKPOINT_INTERVAL", "encodeMinigolfRun"], checkpoint: minigolfCheckpoint, interval: SPORTS_CHECKPOINT_INTERVAL, encode: (run) => encodeMinigolfRun(run) },
  pool: { stage: "pool", names: ["poolCheckpoint", "SPORTS_CHECKPOINT_INTERVAL", "encodePoolRun"], checkpoint: poolCheckpoint, interval: SPORTS_CHECKPOINT_INTERVAL, encode: (run) => encodePoolRun(run) },
  curling: { stage: "curling", names: ["curlingCheckpoint", "SPORTS_CHECKPOINT_INTERVAL", "encodeCurlingRun"], checkpoint: curlingCheckpoint, interval: SPORTS_CHECKPOINT_INTERVAL, encode: (run) => encodeCurlingRun(run) },
  blockfall: { stage: "blockfall", names: ["bfCheckpoint", "BF_CHECKPOINT_INTERVAL", "encodeBlockfallRun"], checkpoint: bfCheckpoint, interval: BF_CHECKPOINT_INTERVAL, encode: (run) => encodeBlockfallRun(run) },
  alleyroll: { stage: "alleyroll", names: ["arCheckpoint", "AR_CHECKPOINT_INTERVAL", "encodeAlleyRollRun"], checkpoint: arCheckpoint, interval: AR_CHECKPOINT_INTERVAL, encode: (run) => encodeAlleyRollRun(run) },
  puckrush: { stage: "puckrush", names: ["prCheckpoint", "PR_CHECKPOINT_INTERVAL", "encodePuckRushRun"], checkpoint: prCheckpoint, interval: PR_CHECKPOINT_INTERVAL, encode: (run) => encodePuckRushRun(run) },
  vertigo: { stage: "vertigo", names: ["vrCheckpoint", "VG_CHECKPOINT_INTERVAL", "encodeVertigoRun"], checkpoint: vrCheckpoint, interval: VG_CHECKPOINT_INTERVAL, encode: (run) => encodeVertigoRun(run) },
  fragile: { stage: "fragile", names: ["fragileCheckpoint", "FR_CHECKPOINT_INTERVAL", "encodeFragileRun"], checkpoint: fragileCheckpoint, interval: FR_CHECKPOINT_INTERVAL, encode: (run) => encodeFragileRun(run) },
  bringdown: { stage: "bringdown", names: ["bringdownCheckpoint", "BD_CHECKPOINT_INTERVAL", "encodeBringdownRun"], checkpoint: bringdownCheckpoint, interval: BD_CHECKPOINT_INTERVAL, encode: (run) => encodeBringdownRun(run) },
  touchdown: { stage: "touchdown", names: ["touchdownCheckpoint", "TD_CHECKPOINT_INTERVAL", "encodeTouchdownRun"], checkpoint: touchdownCheckpoint, interval: TD_TOUCH, encode: (run) => encodeTouchdownRun(run) },
  pastlives: { stage: "pastlives", names: ["pastCheckpoint", "PAST_CHECKPOINT_INTERVAL", "encodePastRun"], checkpoint: pastCheckpoint, interval: PAST_CHECKPOINT_INTERVAL, encode: (run) => encodePastRun(run) },
  sender: { stage: "sender", names: ["senderCheckpoint", "SENDER_CHECKPOINT_INTERVAL", "encodeSenderRun"], checkpoint: senderCheckpoint, interval: SENDER_CHECKPOINT_INTERVAL, encode: (run) => encodeSenderRun(run) },
  swallow: { stage: "swallow", names: ["swallowCheckpoint", "SWALLOW_CHECKPOINT_INTERVAL", "encodeSwallowRun"], checkpoint: swallowCheckpoint, interval: SWALLOW_CHECKPOINT_INTERVAL, encode: (run) => encodeSwallowRun(run) },
  flail: { stage: "flail", names: ["flailAnyCheckpoint", "FLAIL_CHECKPOINT_INTERVAL", "encodeFlailRun"], checkpoint: flailAnyCheckpoint, interval: FLAIL_CHECKPOINT_INTERVAL, encode: (run) => encodeFlailRun(run) },
  reactor: { stage: "reactor", names: ["rcCheckpoint", "RC_CHECKPOINT_INTERVAL", "encodeReactorRun"], checkpoint: rcCheckpoint, interval: RC_CHECKPOINT_INTERVAL, encode: (run) => encodeReactorRun(run) },
  // outpostRev 3 (2 Jan 2027, the forked valleys): its own stage file.
  outpost: { stage: "outpostValleysStage", names: ["vyCheckpoint", "VY_CHECKPOINT_INTERVAL", "encodeValleysRun"], checkpoint: vyCheckpoint, interval: VY_CHECKPOINT_INTERVAL, encode: (run) => encodeValleysRun(run) },
  rally: { stage: "rally", names: ["rallyCheckpoint", "RALLY_CHECKPOINT_INTERVAL", "encodeRallyRun"], checkpoint: rallyCheckpoint, interval: RALLY_CHECKPOINT_INTERVAL, encode: (run) => encodeRallyRun(run) },
  bubble: { stage: "bubble", names: ["bubCheckpoint", "BUB_CHECKPOINT_INTERVAL", "encodeBubbleRun"], checkpoint: bubCheckpoint, interval: BUB_CHECKPOINT_INTERVAL, encode: (run) => encodeBubbleRun(run) },
  beat: { stage: "beat", names: ["beatCheckpoint", "BEAT_CHECKPOINT_INTERVAL", "encodeBeatRun"], checkpoint: beatCheckpoint, interval: BEAT_CHECKPOINT_INTERVAL, encode: (run) => encodeBeatRun(run) },
  snake: { stage: "snake", names: ["snakeCheckpoint", "SNAKE_CHECKPOINT_INTERVAL", "encodeSnakeRun"], checkpoint: snakeCheckpoint, interval: SNAKE_CHECKPOINT_INTERVAL, encode: (run) => encodeSnakeRun(run) },
  cross: { stage: "cross", names: ["crossCheckpoint", "CROSS_CHECKPOINT_INTERVAL", "encodeCrossRun"], checkpoint: crossCheckpoint, interval: CROSS_CHECKPOINT_INTERVAL, encode: (run) => encodeCrossRun(run) },
  ricochet: { stage: "ricochet", names: ["moonCheckpoint", "NINJA_CHECKPOINT_INTERVAL", "encodeMoonRun"], checkpoint: moonCheckpoint, interval: NINJA_CHECKPOINT_INTERVAL, encode: (run) => encodeMoonRun(run) },
  whack: { stage: "whack", names: ["whackCheckpoint", "WHACK_CHECKPOINT_INTERVAL", "encodeWhackRun"], checkpoint: whackCheckpoint, interval: WHACK_CHECKPOINT_INTERVAL, encode: (run) => encodeWhackRun(run) },
  wavefront: { stage: "wavefront", names: ["wavCheckpoint", "WAV_CHECKPOINT_INTERVAL", "encodeWavefrontRun"], checkpoint: wavCheckpoint, interval: WAV_CHECKPOINT_INTERVAL, encode: (run) => encodeWavefrontRun(run) },
  bastion: { stage: "bastion", names: ["valleyCheckpoint", "VALLEY_CHECKPOINT_INTERVAL", "encodeBastionValleyRun"], checkpoint: valleyCheckpoint, interval: VALLEY_CHECKPOINT_INTERVAL, encode: (run) => encodeBastionValleyRun(run) },
  flip: { stage: "flipRace", names: ["frCheckpoint", "FR_CHECKPOINT_INTERVAL", "encodeFlipRaceRun"], checkpoint: frCheckpoint, interval: FR_RACE, encode: (run) => encodeFlipRaceRun(run) },
  inkbridge: { stage: "inkBridge", names: ["inkCheckpoint", "INK_CHECKPOINT_INTERVAL", "encodeInkBridgeRun"], checkpoint: inkCheckpoint, interval: INK_CHECKPOINT_INTERVAL, encode: (run) => encodeInkBridgeRun(run) },
  burst: { stage: "burst", names: ["burstCheckpoint", "BURST_CHECKPOINT_INTERVAL", "encodeBurstRun"], checkpoint: burstCheckpoint, interval: BURST_CHECKPOINT_INTERVAL, encode: (run) => encodeBurstRun(run) },
  orbit: { stage: "orbit", names: ["orbitCheckpoint", "ORBIT_CHECKPOINT_INTERVAL", "encodeOrbitRun"], checkpoint: orbitCheckpoint, interval: ORBIT_CHECKPOINT_INTERVAL, encode: (run) => encodeOrbitRun(run) },
  swing: { stage: "grapplerRace", names: ["grCheckpoint", "GR_CHECKPOINT_INTERVAL", "encodeGrapplerRun"], checkpoint: grCheckpoint, interval: GR_CHECKPOINT_INTERVAL, encode: (run) => encodeGrapplerRun(run) },
  tilt: { stage: "tilt", names: ["tiltCheckpoint", "TILT_CHECKPOINT_INTERVAL", "encodeTiltRun"], checkpoint: tiltCheckpoint, interval: TILT_CHECKPOINT_INTERVAL, encode: (run) => encodeTiltRun(run) },
  tendrop: { stage: "tenDrop", names: ["tenDropCheckpoint", "TD_CHECKPOINT_INTERVAL", "encodeTenDropRun"], checkpoint: tenDropCheckpoint, interval: TD_TEN, encode: (run) => encodeTenDropRun(run) },
  clayshoot: { stage: "clayShoot", names: ["clayCheckpoint", "CLAY_CHECKPOINT_INTERVAL", "encodeClayRun"], checkpoint: clayCheckpoint, interval: CLAY_CHECKPOINT_INTERVAL, encode: (run, p) => encodeClayRun(run, p.clayRev) },
  downhill: { stage: "downhill", names: ["downhillCheckpoint", "DH_CHECKPOINT_INTERVAL", "encodeDownhillRun"], checkpoint: downhillCheckpoint, interval: DH_CHECKPOINT_INTERVAL, encode: (run) => encodeDownhillRun(run) },
  slipstream: { stage: "slipstream", names: ["slipstreamCheckpoint", "SS_CHECKPOINT_INTERVAL", "encodeSlipstreamRun"], checkpoint: slipstreamCheckpoint, interval: SS_CHECKPOINT_INTERVAL, encode: (run) => encodeSlipstreamRun(run) },
  stampede: { stage: "stampede", names: ["stCheckpoint", "ST_CHECKPOINT_INTERVAL", "encodeStampedeRun"], checkpoint: stCheckpoint, interval: ST_CHECKPOINT_INTERVAL, encode: (run) => encodeStampedeRun(run) },
  goldrush: { stage: "goldrush2", names: ["goldrush2Checkpoint", "GR2_CHECKPOINT_INTERVAL", "encodeGoldrush2Run"], checkpoint: goldrush2Checkpoint, interval: GR2_CHECKPOINT_INTERVAL, encode: (run) => encodeGoldrush2Run(run) },
  rummy: { stage: "rummy", names: ["rummyCheckpoint", "RUMMY_CHECKPOINT_INTERVAL", "encodeRummyRunAt"], checkpoint: rummyCheckpoint, interval: RUMMY_CHECKPOINT_INTERVAL, encode: (run, p) => encodeRummyRunAt(p.level ?? "normal", p.rummyRev)(run) },
  nightshift: { stage: "nightshift", names: ["nsCheckpoint", "NS_CHECKPOINT_INTERVAL", "encodeNightshiftRun"], checkpoint: nsCheckpoint, interval: NS_CHECKPOINT_INTERVAL, encode: (run) => encodeNightshiftRun(run) },
  storm: { stage: "storm", names: ["stormCheckpoint", "STORM_CHECKPOINT_INTERVAL", "encodeStormRun"], checkpoint: stormCheckpoint, interval: STORM_CHECKPOINT_INTERVAL, encode: (run) => encodeStormRun(run) },
  chargebank: { stage: "chargebank", names: ["chargebankCheckpointOf", "CB_CHECKPOINT_INTERVAL", "encodeChargebankRun"], checkpoint: chargebankCheckpointOf, interval: CB_CHECKPOINT_INTERVAL, encode: (run) => encodeChargebankRun(run) },
  circuit: { stage: "circuit", names: ["ctCheckpoint", "CT_CHECKPOINT_INTERVAL", "encodeCircuitRun"], checkpoint: ctCheckpoint, interval: CT_CHECKPOINT_INTERVAL, encode: (run) => encodeCircuitRun(run) },
  landing: { stage: "landing", names: ["landingCheckpoint", "LL_CHECKPOINT_INTERVAL", "encodeLandingRun"], checkpoint: landingCheckpoint, interval: LL_CHECKPOINT_INTERVAL, encode: (run) => encodeLandingRun(run) },
  onematch: { stage: "onematch", names: ["oneMatchCheckpoint", "OM_CHECKPOINT_INTERVAL", "encodeOneMatchRun"], checkpoint: oneMatchCheckpoint, interval: OM_CHECKPOINT_INTERVAL, encode: (run) => encodeOneMatchRun(run) },
  tightfit: { stage: "tightfit", names: ["tightFitCheckpoint", "TF_CHECKPOINT_INTERVAL", "encodeTightFitRun"], checkpoint: tightFitCheckpoint, interval: TF_CHECKPOINT_INTERVAL, encode: (run) => encodeTightFitRun(run) },
  divide: { stage: "divide", names: ["divideCheckpoint", "DIVIDE_CHECKPOINT_INTERVAL", "encodeDivideRun"], checkpoint: divideCheckpoint, interval: DIVIDE_CHECKPOINT_INTERVAL, encode: (run) => encodeDivideRun(run) },
  onebolt: { stage: "onebolt", names: ["oneboltCheckpoint", "OB_CHECKPOINT_INTERVAL", "encodeOneboltRun"], checkpoint: oneboltCheckpoint, interval: OB_CHECKPOINT_INTERVAL, encode: (run) => encodeOneboltRun(run) },
  hitme: { stage: "hitme", names: ["hitmeCheckpoint", "HM_CHECKPOINT_INTERVAL", "encodeHitmeRun"], checkpoint: hitmeCheckpoint, interval: HM_CHECKPOINT_INTERVAL, encode: (run) => encodeHitmeRun(run) },
  allrounder: { stage: "allrounder", names: ["rounderCheckpoint", "AR_CHECKPOINT_INTERVAL", "encodeRounderRun"], checkpoint: rounderCheckpoint, interval: ROUNDER_INTERVAL, encode: (run) => encodeRounderRun(run) },
};

/** A finger's next input: any the game takes, its values a little past the edge now and then. */
function finger(ranges: readonly InputRange[], t: number, rand: (n: number) => number): ArcadeInputEvent {
  const range = ranges[rand(ranges.length)]!;
  const pick = ([lo, hi]: readonly [number, number]) => {
    const over = Math.ceil((hi - lo) / 8) + 1;
    return lo - over + rand(hi - lo + 2 * over + 1);
  };
  return { t, k: range.k, a: pick(range.a), b: pick(range.b), c: pick(range.c), d: pick(range.d) };
}

export interface HonestLog {
  answer: string;
  /** The score the phone had on screen as it sent the log. */
  score: number;
  tick: number;
  /** The run was over (the stage's own submit); else the draft a time-out sends. */
  ended: boolean;
}

/** What the player does on tick `t` (the tick the sim is about to step), from the running state. */
export type Player = (t: number, state: any) => ArcadeInputEvent | boolean | null;

/** A player who touches the screen at random, `rate` times in 1,000 ticks (0: one who does nothing). */
export function randomPlayer(puzzle: PuzzleData, rate: number, rand: (n: number) => number): Player {
  const { game, taps } = followSourceFor(puzzle)!;
  const ranges: readonly InputRange[] = game.inputRanges ?? [];
  // Fission sends only what its own holds and taps allow, and its server takes nothing else.
  if (puzzle.type === "burst") {
    const hands = burstControls();
    return (_t, state) => {
      if (rand(1000) < rate) [() => hands.press("touch:1", rand(2) ? 1 : -1), () => hands.release("touch:1"), () => hands.shoot("tap")][rand(3)]!();
      return hands.tick(state);
    };
  }
  return (t) => rand(1000) < rate && (taps || finger(ranges, t, rand));
}

/** A player who makes a stored run's inputs again. */
export function samePlayer(puzzle: PuzzleData, stored: string): Player {
  const inputs = (stored.split("~")[0] ?? "").split("|")[2] ?? "";
  if (followSourceFor(puzzle)!.taps) {
    const taps = new Set(inputs.split(",").map(Number));
    return (t) => taps.has(t);
  }
  const events = new Map(decodeInputEvents(inputs).map((e) => [e.t, e]));
  return (t) => events.get(t) ?? null;
}

/** One honest run by `player`: its log at each of `cuts` (a tick, the draft a time-out takes there) and at its end. */
export function honestRun(puzzle: PuzzleData, player: Player, cuts: readonly number[]): HonestLog[] {
  const phone = PHONE_LOGS[puzzle.type]!;
  const { game, taps } = followSourceFor(puzzle)!;
  const seed = (puzzle as unknown as { seed: number }).seed;
  const ranges: readonly InputRange[] = game.inputRanges ?? [];
  const at = new Set(cuts);
  const events: ArcadeInputEvent[] = [];
  const tapped: number[] = [];
  const checkpoints: unknown[] = [];
  const out: HonestLog[] = [];
  let state = game.init(seed);
  const send = (ended: boolean) => {
    const score = game.score(state);
    const run = { seed, claimedScore: score, events, inputs: tapped, endTick: state.tick, checkpoints };
    out.push({ answer: appendClientCounters(phone.encode(run, puzzle), arcadeCounters(puzzle.type, state, score)), score, tick: state.tick, ended });
  };
  if (at.has(0)) send(false);
  while (!game.isOver(state) && state.tick < game.runTicks) {
    const t = state.tick + 1;
    const input = player(t, state);
    if (taps) {
      if (input) recordTap(tapped, t);
      state = game.step(state, tapAt(tapped, t) as never);
    } else {
      if (input && input !== true) recordInput(events, input, ranges);
      state = game.step(state, inputAt(events, t));
    }
    if (state.tick % phone.interval === 0) checkpoints.push(phone.checkpoint(state));
    if (at.has(state.tick) && !game.isOver(state)) send(false);
  }
  send(true);
  return out;
}
