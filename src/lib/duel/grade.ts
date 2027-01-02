import { roomFor } from "./longRound";
import { puzzleLevel } from "@/lib/levels/levels";
import { decodeCodebreakerLog, replayCodebreaker } from "./codebreaker";
import { decodeBlueprintLog, replayBlueprint } from "./blueprint";
import { decodeUntangleLog, replayUntangle, untangleCount } from "./untangle";
import { equationVerdict } from "./operatorGaps";
import { buildArcadeReveal } from "@/lib/arcade/reveal";
import { pairCardsOf, pairsOf, tallyTrays } from "./attentionLevels";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { puzzleUsesTieRev } from "./tieBreak";
import { isRemovedType } from "./removedGames";
import { ACTION_LOG_ANSWER_CAP, usesActionLog, type ActionLogDiag } from "./actionLog";
import { replayLaserLog } from "./laserLog";
import { ARCADE_DIAG_KEYS, buildArcadeDiag, type ArcadeDiag } from "@/lib/arcade/diagnostics";
import {
  STAGE_COUNT,
  equationStageCorrect,
  parseCount,
  parseSelection,
  scanStageResult,
  scoreCountUpStages,
  scoreEquationStages,
  scoreSymbolScanStages,
  splitStages,
} from "./stagedRounds";
import { joinState, poseFits } from "./blockJoins";
import { usesPatternDec22 } from "./patternDec22";
import { decodePipesLog, PIPES_CLOCK_SLACK_MS, runPipes, sealedPipes } from "./pipesValve";
import { blockGeometry, decodePlacements, encodePlacements, verifyPlacements } from "./blockParty";
import { isDepth4 } from "./depth4/stamps";
import { decodePipesTurns, pipesAfterTurns } from "./depth4/pipesTaps";
import { usesPatternNov15 } from "./patternNov15";
import { replayGems } from "./depth4/iceGems";
import { gemMinMoves } from "./depth4/gems.server";
import { activeLightPresses, decodePresses, decodeSides, lightsAllOff, lightsOnCount, pipesDims, replayLights } from "./logic";
import { gradePipesBoard, gradeSudokuGrid } from "./logic.server";
import { decodeFlowPaths, flowCellCount, flowGrid, flowSquares, verifyFlow } from "./flow";
import { countedSlides, decodeSlideMoves, replaySlide, slideBoard, slideDistance } from "./slide";
import { cratesOnTargets, decodePushMoves, replayPush } from "./push";
import { pushUndoCosts, replayPushAnswer } from "./pushAnswer";
import { decodeLaserAnswer, isSplitter, verifyLaser } from "./laser";
import { decodeTowerMoves, replayTower } from "./tower";
import { decodeMazePath, mazeColsOf, verifyMazePath } from "./maze";
import { decodeMazeTrail, mazeStarsTaken, mazeTrailBacktracks, mazeTrailRoute, mazeTrailWalk, usesMazeDepth } from "./depth/labyrinth";
import { mazeKeysOf, mazeKeysTaken, mazeKeysWalk } from "./mazeKeys";
import { decodeTubeLog, decodeTubeMoves, replayTubeLog, replayTubes } from "./tubes";
import { isSafeSlips, replaySlips } from "./logicDec22/safeRules";
import { dialsCorrect, decodeSafePending, decodeSafeTries, safeOpenedOn, safeShapeOf } from "./safe";
import { checkBombPlan, decodeBombActions, decodeBombConstraints } from "./bomb";
import { BOMB_RESTORE_SLACK_MS, bombPlay, replayBombPlay } from "./attentionPlay/bombDefusal";
import { decodeGravityTilts, replayGravity } from "./gravity";
import { blockingCars } from "./unblock.server";
import { chainRecovers, chainTimeLimitMs, decodeChainAnswer, replayChain } from "./chain";
import { decodeNonoCells, nonoCellsOf, nonoSizeOf, replayNonogram } from "./nonogram";
import { decodePairFlips, replayPairs } from "./pairmatch";
import { decodeCupsLog, replayCups } from "./cups";
import { cupsSettledTo } from "./attentionPlay/threeCups";
import { decodeFloodMoves, floodColoursOf, floodColsOf, replayFlood } from "./flood";
import { decodeTileMoves, replayTiles, tilesLayout } from "./tiles";
import { decodeRingTaps, replayRings } from "./rings";
import { decodeHoverRun, replayHoverRun } from "./hover";
import { decodeSwerveRun, replaySwerveRun } from "./swerve";
import { decodeSwerve2Run, replaySwerve2Run } from "./swerve2";
import { SWERVE_REV_COMEBACK } from "@/lib/arcade/swerve2";
import { decodeFlipRaceRun, replayFlipRaceRun } from "./flipRace";
import { FLIP_REV_RACE } from "@/lib/arcade/flipRace";
import { decodeSwerveRaceRun, replaySwerveRaceRun } from "./swerveRace";
import { SWERVE_REV_RACE } from "@/lib/arcade/swerveRace";
import { decodeGrapplerRun, replayGrapplerRun } from "./grapplerRace";
import { grPermille, SWING_REV_FOREST } from "@/lib/arcade/grapplerRace";
import { decodeSkylineRun, replaySkylineRun } from "./skyline";
import { SKYLINE_REV_COUNT, SKYLINE_REV_EXPAND, SKYLINE_REV_FLOORS, SKYLINE_REV_LIFT, SKYLINE_REV_LIVES, SKYLINE_REV_OVERCHARGE, SKYLINE_REV_PAIRS, SKYLINE_REV_STD } from "@/lib/arcade/skyline";
import { SKYLINE_REV_THROW } from "@/lib/arcade/skylineThrow";
import { pinIsExpanded, PIN_REV_JOULZ, PIN_REV_LADDER, PIN_REV_OVERCHARGE, PIN_REV_SAVE, PIN_REV_STD } from "@/lib/arcade/pinball";
import { decodeSnakeRun, replaySnakeRun } from "./snake";
import { snakeStdParts } from "@/lib/arcade/snake";
import { isSnakeLoops, snakeLoopsParts } from "@/lib/arcade/snakeLoops";
import { isMeteorRush, meteorRushParts } from "@/lib/arcade/meteorRush";
import { decodeBreakerRun, replayBreakerRun } from "./breaker";
import { breakerStdParts, brk16Bricks, brkArcParts, brkGoldDealt, brkSkillPaid, brkWallSize } from "@/lib/arcade/breaker";
import { hoverFeatureBonus, hoverStandardParts } from "@/lib/arcade/hover";
import { decodePinballRun, replayPinballRun } from "./pinball";
import { decodeMinesweeperRun, replayMinesweeperRun } from "./minesweeper";
import { decodeLandingRun, replayLandingRun } from "./landing";
import { decodeOneMatchRun, replayOneMatchRun } from "./onematch";
import { decodeTightFitRun, replayTightFitRun } from "./tightfit";
import { WIN_SCORE } from "@/lib/roundEnd/types";
import { decodeMahjongRun, replayMahjongRun } from "./mahjong";
import { mahjongBridgesLeft } from "@/lib/arcade/mahjong";
import { minesSafeFor } from "@/lib/arcade/minesweeper";
import { decodeHomerunRun, homerunCounts, replayHomerunRun } from "./homerun";
import { HOMERUN_REV_8, type HomerunState } from "@/lib/arcade/homerun";
import { FREEKICK_REV_9, type Fk8State } from "@/lib/arcade/freekickV8";
import { decodeFreekickRun, replayFreekickRun, type FreekickResult } from "./freekick";
import { decodeRacingRun, replayRacingRun } from "./racing";
import { racingPace10, RACING_REV_4, RACING_REV_5, type RacingState } from "@/lib/arcade/racing";
import type { StdPart } from "@/lib/arcade/arcadeStandard";
import { replayMinigolfPuzzle } from "./minigolf";
import { replayPoolRun } from "./pool";
import { replayCurlingRun } from "./curling";
import { minigolfStdParts } from "@/lib/arcade/minigolf";
import { poolStdParts } from "@/lib/arcade/pool";
import { curlingStdParts } from "@/lib/arcade/curling";
import { decodeRallyRun, replayRallyRun } from "./rally";
import { rallyBonusCount, rallyBonusPartPoints } from "@/lib/arcade/rally";
import { decodeSteadyRun, replaySteadyRun } from "./steady";
import { decodeSliceRun, replaySliceRun } from "./slice";
import { decodeBubbleRun, replayBubbleRun } from "./bubble";
import { decodeBeatRun, replayBeatRun } from "./beat";
import { beatAccuracy, beatFeatureCounts } from "@/lib/arcade/beat";
import { SONG_GOLD, SONG_LET_GO, beatSongPoints } from "@/lib/arcade/beatSong";
import { decodeWhackRun, replayWhackRun, whackAgreedDetail, whackDepthDetail } from "./whack";
import { decodeTenDropRun, replayTenDropRun, tenStagesOf } from "./tenDrop";
import { tdTargetsOf } from "@/lib/arcade/tenDrop";
import { decodeWordfallRun, replayWordfallRun } from "./wordfall";
import { ensureWordfallDict } from "./wordfallDict.server";
import { clayAgreedDetail, clayDepthDetail, decodeClayRun, replayClayRun } from "./clayShoot";
import { clayChargesEmptyShots, clayDoublesHit, clayEmptyShotCost, clayEmptyShots, clayOffShots } from "@/lib/arcade/clayShoot";
import { decodeWavefrontRun, replayWavefrontRun } from "./wavefront";
import { decodeBastionRun, decodeBastionTankRun, decodeBastionValleyRun, isBastionTank, isBastionValley, replayBastionRun, replayBastionTankRun, replayBastionValleyRun } from "./bastion";
import { decodeRooftopRun, replayRooftopRun } from "./rooftop";
import { SLICE_V9_GOLDS } from "@/lib/arcade/slice";
import { decodeFlipRun, replayFlipRun } from "./flip";
import {
  decodeFiveHandsRun, decodeFreecellRun, fiveHandsBestColumnPoints, decodePokerSquaresRun, decodeTripeaksRun, replayFiveHandsRun, replayFreecellRun, replayPokerSquaresRun, replayTripeaksRun,
  decodeGolfSolRun, decodeMugginsRun, decodePyramidRun, replayGolfSolRun, replayMugginsRun, replayPyramidRun,
} from "./cards";
import type { Graded } from "./resultShape";
import { gradeRummyAnswer, replayRummyRun } from "./rummy";
import { gradeNightshiftAnswer, replayNightshiftRun } from "./nightshift";
import { decodeBlockfallRun, replayBlockfallRun } from "./blockfall";
import { decodeAlleyRollRun, replayAlleyRollRun } from "./alleyroll";
import { decodeDownhillRun, replayDownhillRun } from "./downhill";
import { decodeSlipstreamRun, replaySlipstreamRun } from "./slipstream";
import { decodeStormRun, replayStormRun } from "./storm";
import { decodeChargebankRun, replayChargebankRun } from "./chargebank";
import { isCb2 } from "@/lib/arcade/chargebank2";
import { isCb4 } from "@/lib/arcade/chargebank4";
import { decodeCircuitRun, replayCircuitRun } from "./circuit";
import { decodePuckRushRun, replayPuckRushRun } from "./puckrush";
import { decodeVertigoRun, replayVertigoRun } from "./vertigo";
import { raceStoredMs } from "./raceTime";
import { decodeGoldrushRun, replayGoldrushRun } from "./goldrush";
import { decodeStampedeRun, replayStampedeRun } from "./stampede";
import { decodeGoldrush2Run, goldrushDepotReplay } from "./goldrush2";
import { decodeHoverRaceRun, replayHoverRaceRun } from "./hoverRace";
import { HOVER_REV_RACE } from "@/lib/arcade/hoverRace";
import { decodeHoverSkimRun, replayHoverSkimRun } from "./hoverSkim";
import { isHoverSkimRev } from "@/lib/arcade/hoverSkim";
import { decodeTouchdownRun, replayTouchdownRun } from "./touchdown";
import { decodeBringdownRun, replayBringdownRun } from "./bringdown";
import { decodeFragileRun, replayFragileRun } from "./fragile";
import { decodePastRun, replayPastRun } from "./pastlives";
import { decodeSenderRun, replaySenderRun } from "./sender";
import { decodeFlailRun, replayFlailRun } from "./flail";
import { decodeSwallowRun, replaySwallowRun } from "./swallow";
import { decodeDivideRun, replayDivideRun } from "./divide";
import { decodeHitmeRun, replayHitmeRun } from "./hitme";
import { decodeOneboltRun, replayOneboltRun } from "./onebolt";
import { decodeRounderRun, replayRounderRun } from "./allrounder";
import { decodeReactorRun, replayReactorRun } from "./reactor";
import { decodeOutpostRun, replayOutpostRun } from "./outpost";
import { decodeValleysRun, replayValleysRun } from "./outpostValleys";
import { OUTPOST_REV_VALLEYS } from "@/lib/arcade/outpostValleys";
import { decodeJunctionRun, replayJunctionRun } from "./junction";
import { decodeInkBridgeRun, replayInkBridgeRun } from "./inkBridge";
import { decodeBurstRun, replayBurstRun } from "./burst";
import { burstFusionParts } from "@/lib/arcade/burstFusion";
import { burstCarryBonus, burstCleanBonus, burstGoldenCount, burstStdParts, BURST_V10_GOLDENS } from "@/lib/arcade/burst";
import { decodeOrbitRun, replayOrbitRun } from "./orbit";
import { decodeSwingRun, replaySwingRun } from "./swing";
import { SWING_REV, SWING_REV_BAND, SWING_REV_TUNED, SWING_REV_TUNEC, SWING_REV_SPREAD, SWING_REV_TALL, SWING_REV_TARGET, SWING_REV_STRICT, SWING_REV_EXPAND, swingFeaturePoints, swingAssaultCounts, swingBandPartsV14, swingReworkParts, swingSlideParts } from "@/lib/arcade/swing";
import { decodeSnipRun, replaySnipRun } from "./snip";
import { snipFeatureBonus, SNIP_REV_EXPAND, SNIP_X_MAX } from "@/lib/arcade/snip";
import { decodeTiltRun, replayTiltRun } from "./tilt";
import { tiltIsExpand } from "@/lib/arcade/tilt";
import { decodeHotFloorRun, replayHotFloorRun } from "./hotFloor";
import { replayColourClashRun } from "./colourClash";
import { clashRev4Finished, clashVariantOf, CLASH_REV, CLASH_REV_TALL, CLASH_REV_BANDS, CLASH_REV_GREAT } from "@/lib/arcade/colourClash";
import { decodeTents, scoreTents, tentsHeightOf, tentsLayoutValid } from "./tents";
import { gradeGridPuzzle } from "./gridPuzzles";
import { acceptedRects, decodeShikaku, scoreShikaku, shikakuCovered, shikakuHeightOf } from "./shikaku";
import { decodeBulbs, lightUpStatus, scoreLightUp } from "./lightUp";
import { decodeBallTrackRun, replayBallTrackRun } from "./ballTrack";
import { btlDealOf, replayBtl } from "./ballTrackLogic";
import { gearDealOf, gearPar, gearTrainOf, gearTurnsRules, replayGear } from "./ringsGear";
import { scoreTrail, trComplete, trCorrectPrefix, trCorrectTiles, trDecode } from "./trail";
import { npComplete, npCorrectCells, npDecode, npDecodeRound, scoreNumberPyramid } from "./numberPyramid";
import { gradeMeasureBoards, scoreMeasure } from "./measure";
import { measureBoardOut } from "./gameReviewNov15";
import { gradeCheckoutStages, scoreCheckout } from "./checkout";
import { pyramidPairsDealt, pyramidPairsRight, replayPyramidPairs } from "./pyramidPairs";
import { balanceSharedDealt, balanceSharedLevel, replayBalanceShared } from "./balanceShared";
import { checkoutWedgesDealt, replayCheckoutLog } from "./checkoutWedges";
import { checkoutBust } from "./numberOverhaul";
import { gradeNumlineItems, numlineAccuracy, numlineFullError, scoreNumline } from "./numline";
import { digCleanCollected, digDecode, digReplay, scoreDig } from "./dig";
import { scoreWordSearch, wsDecode, wsGrade, wsRowsOf, wsSplitBonus } from "./wordSearch";
import { LW_FREE_MISSES, lwDecode, lwDecodeLog, lwFreeMissesOf, lwGrade, lwTallyLog, lwUsesLog, scoreLetterWheel, scoreLetterWheelLog } from "./letterWheel";
import { cargoScore } from "@/lib/arcade/crossCargo";
import { decodeCrossRun, replayCrossRun } from "./cross";
import { decodeDualRun, replayDualRun } from "./dual";
import { decodeMoonRun, decodeNinjaRun, decodeRicoRun, isMoonRev, isNinjaRev, replayMoonRun, replayNinjaRun, replayRicoRun } from "./ricochet";
import { moonFullM, moonSkyCount, NINJA_CORE_FULL_M } from "@/lib/arcade/ricochetNinja";
import { isMoonRace } from "@/lib/arcade/moonRace";
import { decodeBinTossRun, replayBinTossRun } from "./binToss";
import { decodeBullseyeRun, replayBullseyeRun } from "./bullseye";
import { decodeFlight10Run, replayFlight10Run } from "./flight10";
import { BULLSEYE_REV_COMEBACK } from "@/lib/arcade/flight10";
import { bullseyeDeadPoints, bullseyeStreakPoints } from "@/lib/arcade/bullseye";
import { decodeMatchupRun, replayMatchupRun } from "./matchup";

import { decodeTileGrid, scoreTileGrid, tileGridSize, tileGridTiles } from "./tileGrid";
import { judgeTileGrid } from "./tileGrid.server";
import { balanceRoundScore, balanceScaleCount, balanceScalesSolved, balanceSolvedCount, decodeBalance } from "./balance";
import { decodeSlideTokens, markedRowWord, wordSlideSize, wsRows } from "./wordSlide";
import { checkWordSlideRow, markedRowsSolved, replayWordSlideFor } from "./wordSlide.server";
import { checkAnswer } from "./puzzles";
import {
  TAP_LOG_ANSWER_CAP,
  decodeNumberTaps,
  decodeTapTimes,
  replayAscend,
  replayBangOn,
  replayFlash,
  usesTapLog,
  tapRevOf,
  type TapLogDiag,
} from "./tapLog";
import { countedMoves, decodeMoves, replayUnblock } from "./unblock";
import {
  COUNT_REV2_TRAYS,
  countUpStageTruth,
  scanRev1StageResult,
  scanStageMatches,
  scoreCountRev2,
  scoreScanRev1,
  scoreSpotTwo,
  spotTwoResult,
  usesCountRev2,
  usesScanRev1,
  usesSpotRev1,
  parseSpotTaps,
  SPOT_REV1_SCENES,
} from "./attentionRev";
import { scanCorrections, usesScanDepth } from "./depth/eagleEye";
import { spotBonusFound, usesSpotDepth } from "./depth/doubleTake";
import { puzzleTimeLimitMs } from "./catalogue";
import { PUZZLE_SCORE_REV, puzzleScoreRevOf, recordParts, scoreRev1, takeScoreParts, wasteFactor, withPuzzleScoreRev } from "./puzzleScoreRev";
import { isTopsy, replayTopsyPuzzle, scoreTopsy, topsyTotalBalls } from "./topsy";
import { isJumbledGradient, replayGradientAnswer, scoreJumbled } from "./jumbled";
import { sortedTubeCount } from "./tubes";
import { madeDistance } from "./target";
import { isWord } from "./dictionary.server";
import { STRIKEOUT_REV2, decodeStrikeout, decodeStrikeout2, encodeStrikeout, encodeStrikeout2, replayStrikeout, replayStrikeout2, scoreStrikeout, scoreStrikeout2, so2Rules, so2Tally, soTally, strikeoutRevOf, so2RulesFor } from "./strikeout";
import { codewordTally, decodeCodeword, replayCodeword, scoreCodeword } from "./codeword";
import { decodeSwapwordFor, replaySwapword, scoreSwapword } from "./swapword";
import {
  blockPartyCounts,
  flowRouteCounts,
  lightUpBulbCounts,
  shikakuAreas,
  swapwordCounts,
  tilesCounts,
  wordSlideMadeRows,
} from "./progressFigures";
import { splitTargetRounds, targetRoundsDone, targetRoundsOf, usesTargetRounds } from "./targetRounds";
import { decodeSteps, formatStep, replayTargetSteps } from "./target";
import { balancePlaceLimits, equationTryLimit, floodMoveLimit, gravityTiltLimit, measureMoveLimits, splitCountSuffix, tubesPourLimit, tubesRefundsUndo, tubesSendsUndo, GRAVITY_PROGRESS_REV, TUBES_PROGRESS_REV } from "./moveLimits";
import { gravitySolverProgress, tubesSolverProgress } from "./solverProgress.server";
import { towerMovesLeft, towerScatterMovesLeft } from "./puzzleProgress";
import { towerScatter } from "./towerScatter";
import { sprintSlips } from "./sprint";
import { gradeSprintLog, sprintFacts } from "./standard/sprintGrade";
import {
  scoreWordSlide,
  wordSpeedBonus,
  scoreNumberHunt,
  scoreReaction,
  reactionFalseStartCost,
  STOPWATCH_REV2_KNEE_MS,
  STOPWATCH_REV2_ZERO_MS,
  scoreRound,
  scoreSpotDifference,
  SPOT_REV1_WRONG_LIMIT,
  scoreStopWatch,
  scoreBlockParty,
  scoreUnblock,
  scoreTargetNumber,
  scoreLightsOut,
  scorePipes,
  scoreSudoku,
  scoreFlow,
  scoreIceSlide,
  scorePush,
  scoreLaser,
  scoreTower,
  scoreMaze,
  scoreTubes,
  scoreSafe,
  scoreBomb,
  scoreGravity,
  scoreChain,
  scoreNonogram,
  scorePairMatch,
  scoreFlood,
  scoreTiles,
  scoreRings,
} from "./scoring";
import {
  BOMB_V2,
  NUMHUNT_COUNT,
  REACTION_MISS_MS,
  ROUND_MS,
  SPOT_DIFFERENCES,
  STOPWATCH_ATTEMPTS,
  STOPWATCH_MISS_MS,
  FLOW_PAIRS,
  CHAIN_TIME_MS,
  CHAIN_TIME_REV,
  unblockLot,
  type PuzzleData,
} from "./types";

/** The difficulty levels (15 Nov 2026): a level deal's level ("easy" | "hard" | "expert"), or null for Normal (every
 *  deal before levels), so Normal grades exactly as before. */
function levelOfDeal(puzzle: PuzzleData): "easy" | "hard" | "expert" | null {
  const level = puzzleLevel(puzzle);
  return level === "normal" ? null : level;
}

export interface SubmitExtra {
  reactionAvgMs?: number | undefined;
  correctCount?: number | undefined;
  errors?: number | undefined;
}

export type { Graded };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Network allowance between a player's tap and the server receiving it. */
export const TIME_CLAIM_TOLERANCE_MS = 1_500;

/**
 * The phone times its own tap against the shared round start, which is the only
 * fair measure. The server keeps that figure unless it is impossible — more
 * time left than the server's own receipt time allows, network grace included.
 */
export function trustedMsRemaining(
  claimedMs: number,
  serverMsRemaining: number,
  timeLimitMs: number,
): { ms: number; clamped: boolean } {
  const claim = Number(claimedMs);
  const bounded = Number.isFinite(claim) ? clamp(claim, 0, timeLimitMs) : 0;
  const ceiling = clamp(serverMsRemaining, 0, timeLimitMs) + TIME_CLAIM_TOLERANCE_MS;
  if (bounded > ceiling) return { ms: clamp(serverMsRemaining, 0, timeLimitMs), clamped: true };
  return { ms: bounded, clamped: false };
}

/**
 * The last round-clock ms a tap-log tap may carry: the end of the round, or,
 * in a room, the moment the server received the log plus the same network
 * allowance as the time-left check. A tap the phone claims after that never
 * happened before the answer was sent.
 */
export function latestTapMs(timeLimitMs: number, receivedMsRemaining?: number): number {
  if (receivedMsRemaining === undefined || !Number.isFinite(receivedMsRemaining)) return timeLimitMs;
  return Math.min(timeLimitMs, Math.round(timeLimitMs - receivedMsRemaining) + TIME_CLAIM_TOLERANCE_MS);
}

function actionLogDetail(diag: ActionLogDiag): Record<string, unknown> {
  return {
    actions: diag.received,
    repaired: diag.clamped + diag.dropped,
    clamped: diag.clamped,
    dropped: diag.dropped,
    ...(diag.first ? { reason: diag.first } : {}),
  };
}

function tapLogDetail(diag: TapLogDiag): Record<string, unknown> {
  return {
    taps: diag.received,
    repaired: diag.clamped + diag.dropped,
    clamped: diag.clamped,
    dropped: diag.dropped,
    ...(diag.first ? { reason: diag.first } : {}),
  };
}

/**
 * The single place an answer is checked and scored. Runs on the server only —
 * for real rooms (submit_answer) and for practice mode alike.
 * `receivedMsRemaining` is the server's own time left when the answer arrived
 * (rooms only); tap logs may not carry taps after it, network grace included.
 */
export function gradeSubmission(
  puzzle: PuzzleData,
  rawAnswer: string,
  msRemaining: number,
  rawExtra?: SubmitExtra,
  receivedMsRemaining?: number,
): Graded {
  // A deleted game (removedGames.ts) has no grader left: nothing is scored for it.
  if (isRemovedType(puzzle.type)) return gradeRemoved(rawAnswer);
  // The score shape follows the stored stamp (puzzleScoreRev.ts); unstamped rounds grade as they always did.
  const rev = puzzleScoreRevOf(puzzle);
  return withPuzzleScoreRev(rev, () => {
    takeScoreParts();
    const graded = gradeUnderRev(puzzle, rawAnswer, msRemaining, rawExtra, receivedMsRemaining);
    const parts = takeScoreParts();
    if (rev >= PUZZLE_SCORE_REV && parts) graded.extra = { ...(graded.extra ?? {}), parts };
    return graded;
  });
}

/**
 * A submission that still arrives for a deleted game (a room dealt before the
 * deletion) is stored as an unscored answer, so the room can move on. Stored
 * rounds of these games are never graded again (`scoreStoredRound`).
 */
export function gradeRemoved(rawAnswer: string): Graded {
  const answer = typeof rawAnswer === "string" ? rawAnswer.slice(0, 4_000) : "";
  return { answer, isCorrect: false, score: 0, reactionAvgMs: null, correctCount: null, errors: null, extra: { removed: true }, storedMs: 0 };
}

/**
 * The longest answer a puzzle's grade reads (arcade and engine run logs 400,000, tap logs and action logs their own
 * caps, everything else 4,000). gradeAnswer cuts a standard puzzle's answer body here before the standard grader
 * sees it, as this file's own path always has.
 */
export function answerCapFor(puzzle: PuzzleData): number {
  return roomFor(ARCADE_DIAG_KEYS.has(puzzle.type) || puzzle.type === "stroop" ? 400_000 : usesTapLog(puzzle) || puzzle.type === "sprint" || (puzzle.type === "chain" && chainRecovers(puzzle)) ? TAP_LOG_ANSWER_CAP : usesActionLog(puzzle) ? ACTION_LOG_ANSWER_CAP : 4_000);
}

function gradeUnderRev(
  puzzle: PuzzleData,
  rawAnswer: string,
  msRemaining: number,
  rawExtra?: SubmitExtra,
  receivedMsRemaining?: number,
): Graded {
  const extra = rawExtra ?? {};
  const tapLog = usesTapLog(puzzle);
  const actionLog = usesActionLog(puzzle);
  // Arcade runs carry a full input log (one event a tick at most), so they get a
  // far larger allowance; cutting a log short silently changes the replay.
  // Mixed Signals is an engine run too (fixed 19 Oct 2026): at 4,000 characters a busy run lost its last inputs, and a cut
  // inside its end tick replayed only a few ticks (close to 0). Stored answers were already cut there, so none regrades.
  const answerCap = ARCADE_DIAG_KEYS.has(puzzle.type) || puzzle.type === "stroop" ? 400_000 : tapLog || puzzle.type === "sprint" || (puzzle.type === "chain" && chainRecovers(puzzle)) ? TAP_LOG_ANSWER_CAP : actionLog ? ACTION_LOG_ANSWER_CAP : 4_000;
  // `roomFor`: the cap itself, except inside a no-clock round (longRound.ts).
  const answer = typeof rawAnswer === "string" ? rawAnswer.slice(0, roomFor(answerCap)) : "";
  let arcadeDiag: ArcadeDiag | null = null;
  /** The server replay result, for the stored arcade reveal summary. */
  let revealRun: unknown = null;
  const timeLimitMs = puzzleTimeLimitMs(puzzle);
  const ms = clamp(msRemaining, 0, timeLimitMs);

  let isCorrect = false;
  let score = 0;
  let reactionAvgMs: number | null = null;
  let correctCount: number | null = null;
  let errors: number | null = null;
  let extraDetail: Record<string, unknown> | null = null;
  let storedMs = ms;
  /** Strikeout stores its canonical action list (rejected solves dropped) so the reveal replays it exactly. */
  let storedAnswer: string | null = null;

  switch (puzzle.type) {
    case "tilegrid": {
      // The placed grid is re-checked against the tray and the dictionary here.
      // Levels (D1, 21 Nov 2026): a level board's stored side and tile count (tileGridRev 5); Normal's 7 and 15.
      const verdict = judgeTileGrid(decodeTileGrid(answer, tileGridSize(puzzle)), puzzle.tray);
      // puzzleScoreRev 3: a finish needs every tile of the tray in the grid (a short valid grid is progress).
      isCorrect = verdict.valid && (puzzleScoreRevOf(puzzle) < 3 || verdict.placed === puzzle.tray.length);
      correctCount = verdict.placed;
      score = scoreTileGrid(verdict.valid, verdict.placed, verdict.wordTiles, wordSpeedBonus(ms, timeLimitMs, scoreRev1() ? 30 : 20), tileGridTiles(puzzle));
      extraDetail = { placed: verdict.placed, valid: verdict.valid, wordTiles: verdict.wordTiles };
      break;
    }
    case "balance": {
      // The server recomputes every torque; any balanced arrangement counts.
      if (balanceSharedDealt(puzzle)) {
        // balanceRev 6 (balanceShared.ts): the round's log replayed, its hangs counted here; the scoring standard scores it.
        const run = replayBalanceShared(puzzle, answer);
        isCorrect = run.secured === puzzle.groups.length;
        correctCount = balanceSharedLevel(run);
        score = 0;
        extraDetail = { solved: correctCount, scales: run.level.flat(), groupsSecured: run.secured, groups: puzzle.groups.length, hangs: run.hangs, balanceRev: puzzle.balanceRev };
        break;
      }
      // balanceRev 1: the answer ends "#h1,h2,h3", the phone's hang count per scale; a scale hung more
      // often than its stored limit does not count (the counts are the phone's word: moveLimits.ts).
      const placeLimits = balancePlaceLimits(puzzle);
      const { body, counts: hangs } = placeLimits ? splitCountSuffix(answer) : { body: answer, counts: [] };
      const placements = decodeBalance(body, puzzle.scales);
      const withinLimit = (s: number) => !placeLimits || (hangs[s] ?? 0) <= (placeLimits[s] ?? 0);
      const verdicts = balanceScalesSolved(puzzle.scales, placements).map((ok, s) => ok && withinLimit(s));
      // balanceRev 2 deals four scales (the fourth with 10 notches, 120 s on the puzzle); stored rounds three.
      const total = balanceScaleCount(puzzle);
      const firstOpen = verdicts.indexOf(false);
      const solved = placeLimits ? (firstOpen < 0 ? total : firstOpen) : balanceSolvedCount(puzzle.scales, placements);
      // Rev 1 credits every balanced scale in any order.
      const scales = scoreRev1() ? verdicts : undefined;
      correctCount = scales ? scales.filter(Boolean).length : solved;
      isCorrect = scales ? correctCount === total : solved === total;
      score = balanceRoundScore(solved, ms, timeLimitMs, scales);
      extraDetail = scales ? { solved, scales, ...(placeLimits ? { hangs: puzzle.scales.map((_, s) => hangs[s] ?? 0), placeLimits } : {}) } : { solved };
      break;
    }
    case "wordslide": {
      // Every swipe, Undo and Reset is replayed on the stored grid.
      // wordSlideRev 7 (D1, level deals): the stored grid size; Normal and every older round are 5 × 5 as before.
      const size = wordSlideSize(puzzle);
      const sizedRows = wsRows(size);
      const replay = replayWordSlideFor(puzzle, decodeSlideTokens(answer, size));
      const rows = markedRowsSolved(replay.grid, size);
      isCorrect = rows === sizedRows.length;
      correctCount = rows;
      // Rev 1: an unfinished grid earns only the word rows the player made (a row still as it started is not counted).
      const validRows = sizedRows.filter((r) => checkWordSlideRow(markedRowWord(replay.grid, r, size), size).valid);
      const madeRows = scoreRev1() && !isCorrect ? wordSlideMadeRows(puzzle.grid, replay.grid, validRows, size) : rows;
      score = scoreWordSlide(madeRows, sizedRows.length, ms, timeLimitMs, replay.moves, puzzle.par);
      extraDetail = { solved: isCorrect, moves: replay.moves, par: puzzle.par, rows, validRows };
      break;
    }
    case "reaction": {
      if (tapLog) {
        // Every reaction and false start is worked out from the raw taps against
        // the stored flash schedule.
        const { times, diag } = decodeTapTimes(answer, latestTapMs(timeLimitMs, receivedMsRemaining));
        const replay = replayFlash(puzzle, times, timeLimitMs);
        const flashCount = puzzle.flashes.length;
        const total = replay.times.map((v) => (v === null ? REACTION_MISS_MS : clamp(v, 1, REACTION_MISS_MS)));
        const falseStarts = clamp(replay.falseStarts, 0, 99);
        reactionAvgMs = Math.round(total.reduce((sum, v) => sum + v, 0) / Math.max(1, flashCount));
        isCorrect = true;
        errors = falseStarts;
        const tapRev = tapRevOf(puzzle);
        score = scoreReaction(reactionAvgMs, falseStarts, tapRev);
        storedMs = 0;
        extraDetail = {
          times: total,
          falseStarts,
          misses: total.filter((v) => v >= REACTION_MISS_MS).length,
          // tapRev 2: the stored false-start cost, so the reveal never recomputes it.
          ...(tapRev >= 2 ? { falseStartCost: reactionFalseStartCost(falseStarts, tapRev) } : {}),
          ...tapLogDetail(diag),
        };
        break;
      }
      const [timesPart = "", falsePart = "0"] = answer.split("|");
      const flashCount = puzzle.flashes.length;
      const attempts = timesPart.split(",").slice(0, flashCount).map((value) => Number.parseInt(value, 10));
      const total = Array.from({ length: flashCount }, (_, index) => {
        const attempt = attempts[index];
        return attempt === undefined || !Number.isFinite(attempt)
          ? REACTION_MISS_MS
          : clamp(attempt, 1, REACTION_MISS_MS);
      });
      const parsedFalse = Number.parseInt(falsePart, 10);
      const falseStarts = Number.isFinite(parsedFalse) ? clamp(parsedFalse, 0, 99) : 0;
      reactionAvgMs = Math.round(total.reduce((sum, attempt) => sum + attempt, 0) / Math.max(1, flashCount));
      isCorrect = true;
      errors = falseStarts;
      score = scoreReaction(reactionAvgMs, falseStarts);
      storedMs = 0;
      break;
    }
    case "stroop": {
      const replay = replayColourClashRun(puzzle.seed, answer, clashVariantOf(puzzle));
      revealRun = replay;
      correctCount = replay.correct;
      // clashRev 4–7: a finish allows up to CLASH_REV4_MAX_WRONG wrong gates; older rounds need every word right.
      // clashRev 8 (depth to 200): its own finish (one more wrong word allowed for the "don't sort" words).
      isCorrect = replay.depth ? replay.depth.finished : puzzle.clashRev === CLASH_REV || puzzle.clashRev === CLASH_REV_TALL || puzzle.clashRev === CLASH_REV_BANDS || puzzle.clashRev === CLASH_REV_GREAT
        ? clashRev4Finished(replay.correct, replay.wrong, replay.total, replay.state.finishTick)
        : replay.correct >= replay.total;
      score = replay.score;
      // Tie-break rooms store the real finishing time, from the sim's finishing
      // tick (held to the time left the receipt check allows); an unfinished run
      // used the whole run. Older rounds stored 0.
      const finishTick = replay.state.finishTick;
      storedMs =
        puzzleUsesTieRev(puzzle) && replay.finished && finishTick > 0
          ? Math.min(ms, clamp(timeLimitMs - (finishTick * 1000) / TICKS_PER_SECOND, 0, timeLimitMs))
          : 0;
      extraDetail = { wrong: replay.wrong, missed: replay.missed, total: replay.total };
      // clashRev 8: the score's parts and the streak / gold / "don't sort" counts, for the reveal.
      if (replay.depth) {
        const d = replay.depth;
        // clashRev 10 (the scoring standard): `standard` marks the standard's parts (base 150 or the share, stretch = speed).
        extraDetail = { ...extraDetail, depth: { base: d.base, gold: d.gold, streak: d.streak, stretch: d.stretch, best: d.best, golds: d.golds, goldWords: d.goldWords, touched: d.touched, passed: d.passed, skips: d.skips, ...(d.standard ? { standard: 1 } : {}) } };
      }
      break;
    }
    case "spotdiff": {
      if (usesSpotRev1(puzzle)) {
        // spotRev 1: two pictures, "cells|cells"; a finish needs all twelve and at most 5 wrong taps in each picture.
        const result = spotTwoResult(puzzle, answer);
        correctCount = result.found.reduce((a, b) => a + b, 0);
        errors = result.wrong.reduce((a, b) => a + b, 0);
        isCorrect = result.finished;
        score = scoreSpotTwo(result, ms, timeLimitMs);
        extraDetail = { found: result.found, wrong: result.wrong };
        // spotRev 2: whether the hidden seventh difference was tapped (scored by depth/doubleTake.server.ts).
        if (usesSpotDepth(puzzle)) extraDetail["hiddenFound"] = spotBonusFound(puzzle, parseSpotTaps(answer, SPOT_REV1_SCENES));
        break;
      }
      // The phone sends every cell it tapped; the six differences live
      // server-side, so only the stored answers decide the score.
      const tapped = answer
        .split(",")
        .map((v) => Number.parseInt(v, 10))
        .filter((v) => Number.isFinite(v));
      const differences = puzzle.differences ?? [];
      correctCount = differences.filter((d) => d.cells.some((c) => tapped.includes(c))).length;
      const diffCells = new Set(differences.flatMap((d) => d.cells));
      const wrongTaps = new Set(tapped.filter((c) => !diffCells.has(c))).size;
      score = scoreSpotDifference(correctCount, ms, timeLimitMs, wrongTaps);
      // Rev 1: all six with more than SPOT_REV1_WRONG_LIMIT wrong taps is not a finish.
      isCorrect = correctCount >= SPOT_DIFFERENCES && (!scoreRev1() || wrongTaps <= SPOT_REV1_WRONG_LIMIT);
      if (scoreRev1()) errors = wrongTaps;
      break;
    }
    case "symscan": {
      if (usesScanRev1(puzzle)) {
        // scanRev 1: grid 3 counts eagles facing either target; truth comes from the stored cells.
        const parts = splitStages(answer);
        const results = puzzle.stages.map((stage, i) => scanRev1StageResult(i, parseSelection(parts[i] ?? ""), scanStageMatches(stage)));
        correctCount = results.filter((r) => r.perfect).length;
        errors = results.reduce((sum, r) => sum + r.wrong, 0);
        isCorrect = correctCount === STAGE_COUNT;
        score = scoreScanRev1(results, ms, timeLimitMs);
        // scanRev 2: taps taken back, the phone's count (scored by depth/eagleEye.server.ts).
        if (usesScanDepth(puzzle)) extraDetail = { corrections: scanCorrections(answer) };
        break;
      }
      const parts = splitStages(answer);
      const results = puzzle.stages.map((_, i) =>
        scanStageResult(i, parseSelection(parts[i] ?? ""), puzzle.targets?.[i] ?? []),
      );
      correctCount = results.filter((r) => r.perfect).length;
      errors = results.reduce((sum, r) => sum + r.wrong, 0);
      isCorrect = correctCount === STAGE_COUNT;
      score = scoreSymbolScanStages(results, ms, timeLimitMs);
      break;
    }
    case "stopwatch": {
      if (tapLog) {
        // The server places the marker and the target at every tap from the
        // stored watch specs on the fixed schedule.
        const { times, diag } = decodeTapTimes(answer, latestTapMs(timeLimitMs, receivedMsRemaining));
        const replay = replayBangOn(puzzle.watches, times, timeLimitMs);
        const total = Array.from({ length: STOPWATCH_ATTEMPTS }, (_, index) => {
          const distance = replay.results[index]?.distance;
          return distance === undefined || distance === null ? STOPWATCH_MISS_MS : clamp(distance, 0, STOPWATCH_MISS_MS);
        });
        reactionAvgMs = Math.round(total.reduce((a, b) => a + b, 0) / STOPWATCH_ATTEMPTS);
        isCorrect = true;
        const tapRev = tapRevOf(puzzle);
        score = scoreStopWatch(reactionAvgMs, tapRev);
        storedMs = 0;
        extraDetail = {
          distances: total,
          signed: replay.results.map((r) => r.signed),
          // tapRev 2: the curve this round was scored on, for the reveal.
          ...(tapRev >= 2 ? { averageMs: reactionAvgMs, kneeMs: STOPWATCH_REV2_KNEE_MS, zeroMs: STOPWATCH_REV2_ZERO_MS } : {}),
          ...tapLogDetail(diag),
        };
        break;
      }
      const distances = answer.split(",").slice(0, STOPWATCH_ATTEMPTS).map((v) => Number.parseInt(v, 10));
      const total = Array.from({ length: STOPWATCH_ATTEMPTS }, (_, index) => {
        const distance = distances[index];
        return distance === undefined || !Number.isFinite(distance)
          ? STOPWATCH_MISS_MS
          : clamp(distance, 0, STOPWATCH_MISS_MS);
      });
      reactionAvgMs = Math.round(total.reduce((a, b) => a + b, 0) / STOPWATCH_ATTEMPTS);
      isCorrect = true;
      score = scoreStopWatch(reactionAvgMs);
      storedMs = 0;
      break;
    }
    case "numhunt": {
      if (tapLog) {
        // Every tap is checked against the layout on screen at its time; the
        // count reached, the wrong taps and the finish time all come from the log.
        const { taps, diag } = decodeNumberTaps(answer, latestTapMs(timeLimitMs, receivedMsRemaining), puzzle);
        const replay = replayAscend(puzzle, taps);
        // The board's own count (24 on every round before the levels; 16 or 30 at Easy, Hard and Expert).
        const total = puzzle.spots.length || NUMHUNT_COUNT;
        const reached = clamp(replay.reached, 0, total);
        errors = clamp(replay.errors, 0, 99);
        const finished = reached >= total && replay.finishedAt !== null;
        // Time left is the phone's claim (already held to the receipt check), but
        // never more than the log's own finishing tap allows. An unfinished run
        // has no time left.
        storedMs = finished ? Math.min(ms, clamp(timeLimitMs - replay.finishedAt!, 0, timeLimitMs)) : 0;
        isCorrect = finished;
        correctCount = reached;
        score = scoreNumberHunt(finished, storedMs, errors, reached, total, timeLimitMs);
        extraDetail = {
          reached,
          finishedAtMs: finished ? replay.finishedAt : null,
          ...tapLogDetail(diag),
        };
        break;
      }
      const parts = answer.split(",");
      const parsed = Number.parseInt(parts[0] ?? "0", 10);
      const reached = Number.isFinite(parsed) ? clamp(parsed, 0, NUMHUNT_COUNT) : 0;
      const parsedErrors = Number.parseInt(parts[1] ?? "0", 10);
      errors = Number.isFinite(parsedErrors) ? clamp(parsedErrors, 0, 99) : 0;
      const finished = reached >= NUMHUNT_COUNT;
      isCorrect = finished;
      correctCount = reached;
      score = scoreNumberHunt(finished, ms, errors, reached, NUMHUNT_COUNT, timeLimitMs);
      break;
    }
    case "target": {
      // D2 (22 Nov 2026, targetRounds.ts): targets in a row, each replayed from its own steps on its own rack; the round
      // is right when every target is hit. The standard (standard/number.server.ts) scores it.
      if (usesTargetRounds(puzzle)) {
        const rounds = targetRoundsOf(puzzle);
        const parts = splitTargetRounds(answer, rounds.length);
        const replays = rounds.map((r, i) => replayTargetSteps(r.tiles, r.target, decodeSteps(parts[i] ?? "")));
        const done = targetRoundsDone(puzzle, answer);
        isCorrect = done === rounds.length;
        const current = replays[Math.min(done, rounds.length - 1)]!;
        score = scoreTargetNumber(isCorrect ? 0 : (current.distance ?? Number.MAX_SAFE_INTEGER), ms, timeLimitMs);
        extraDetail = {
          value: current.value,
          steps: current.steps.map(formatStep),
          targetsDone: done,
          targets: replays.map((r) => ({ value: r.value, steps: r.steps.map(formatStep) })),
        };
        break;
      }
      // The client sends its steps; every one is replayed and re-checked here
      // and the final value is worked out from the tiles, never trusted.
      const replay = replayTargetSteps(puzzle.tiles, puzzle.target, decodeSteps(answer));
      // Rev 1: only numbers the player made count (no step, no credit).
      const distance = scoreRev1() ? madeDistance(puzzle.tiles, puzzle.target, replay) : replay.distance ?? Number.MAX_SAFE_INTEGER;
      isCorrect = distance === 0;
      score = scoreTargetNumber(distance, ms, timeLimitMs);
      extraDetail = {
        value: replay.value,
        steps: replay.steps.map(formatStep),
      };
      break;
    }
    case "unblock": {
      // The phone sends its slides; every one is replayed on the stored layout.
      const played = decodeMoves(answer);
      // The lot (the difficulty levels: Easy's 6×6; absent = 7×7, every older deal; unblockRev 5's tall lots their
      // rows and exit row).
      const lot = unblockLot(puzzle);
      const replay = replayUnblock(puzzle.vehicles, played, lot);
      const min = puzzle.minMoves ?? 0;
      isCorrect = replay.solved;
      let progress = 0;
      let fewerBlockers = false;
      if (!replay.solved) {
        // Progress is the share of the gold car's blockers cleared from its
        // lane — a cheap count, so no solver ever runs during a room.
        const before = blockingCars(puzzle.vehicles, lot);
        const after = blockingCars(replay.vehicles, lot);
        if (before > 0) progress = Math.max(0, (before - after) / before) * (scoreRev1() ? 1 : 0.9);
        fewerBlockers = after < before;
      }
      // unblockRev 4 (the Pattern overhaul, patternNov15.ts): Undo and Reset give the move back, so the moves counted
      // (the par bonus, the stored figure) are the slides still on the board; older stamps count every slide played.
      const counted = countedMoves(replay, usesPatternNov15(puzzle, "unblock"));
      score = scoreUnblock(replay.solved, ms, counted, min, progress, fewerBlockers, timeLimitMs);
      extraDetail = { solved: replay.solved, moves: counted, minMoves: min, ...(isDepth4(puzzle) ? { par: puzzle.par ?? min } : {}) };
      break;
    }
    case "blockparty": {
      // Only placements that are legal together count towards the coverage.
      // blockRev 1 (depth batch 4): the 7×7 board and its twelve pieces.
      const geo = blockGeometry(puzzle);
      const joins = usesPatternDec22(puzzle, "blockparty") ? (puzzle.connectors ?? []) : null;
      const sent = decodePlacements(answer);
      // blockRev 5 (22 Dec 2026): each piece in the pose it claims, and every stud in its socket.
      const verdict = verifyPlacements(puzzle.blockers, joins ? sent.filter((p) => poseFits(p, geo)) : sent, geo);
      const state = joins ? joinState(joins, verdict.legal, puzzle.blockers, geo) : null;
      isCorrect = verdict.solved && (!state || (state.clashing.size === 0 && state.matched === joins!.length / 2));
      // Rev 1: an unfinished board earns only pieces placed where the stored solution has a piece of that shape.
      const credited = scoreRev1() && puzzle.solution?.length
        ? blockPartyCounts(puzzle.solution, verdict.legal).inSpot
        : verdict.legal.length;
      // Rev 1: legal pieces off the solution count against, so dropping pieces at random earns about 0.
      score = scoreBlockParty(verdict.solved, ms, scoreRev1() ? 2 * credited - verdict.legal.length : credited, timeLimitMs);
      extraDetail = {
        solved: isCorrect,
        covered: verdict.covered,
        placements: encodePlacements(verdict.legal),
        // The bigger board's unfinished progress: its own pieces in the solution's spots (11 of 12 = one short).
        ...(isDepth4(puzzle) ? { d4Progress: Math.max(0, 2 * credited - verdict.legal.length) / (geo.pieces.length - 1) } : {}),
      };
      break;
    }
    case "lightsout": {
      // The phone sends its presses; they are replayed on the stored pattern.
      const actions = decodePresses(answer);
      const presses = activeLightPresses(actions);
      const finalState = replayLights(puzzle.lights, actions);
      const startOn = lightsOnCount(puzzle.lights);
      const leftOn = lightsOnCount(finalState);
      const min = puzzle.minPresses ?? 0;
      isCorrect = presses.length > 0 && lightsAllOff(finalState);
      correctCount = presses.length;
      // A tap counts when it belongs to the stored solution and was made an
      // odd number of times, so it still stands at the end.
      const counts = new Map<number, number>();
      for (const cell of presses) counts.set(cell, (counts.get(cell) ?? 0) + 1);
      const correctTaps = (puzzle.solution ?? []).filter(
        (cell) => (counts.get(cell) ?? 0) % 2 === 1,
      ).length;
      const solutionSet = new Set(puzzle.solution ?? []);
      const wrongStanding = [...counts].filter(([cell, n]) => n % 2 === 1 && !solutionSet.has(cell)).length;
      score = scoreLightsOut(isCorrect, actions.filter((cell) => cell >= 0).length, min, ms, leftOn, correctTaps, timeLimitMs, wrongStanding);
      extraDetail = {
        presses: actions.filter((cell) => cell >= 0).length,
        minPresses: min,
        lightsLeft: leftOn,
        lightsAtStart: startOn,
      };
      break;
    }
    case "pipes": {
      if (usesPatternDec22(puzzle, "pipes")) {
        // pipesRev 6 (22 Dec 2026): the log is run again, water and all, no further than the time that has really passed.
        const until = Math.min(timeLimitMs, timeLimitMs - ms + PIPES_CLOCK_SLACK_MS);
        const run = runPipes(puzzle, decodePipesLog(answer, puzzle.tiles.length), until);
        const { cols, rows } = pipesDims(puzzle);
        const { joined, sealed } = sealedPipes(run.sides, puzzle.source, cols, rows);
        isCorrect = run.filledAt !== null;
        correctCount = sealed;
        score = scorePipes(isCorrect, joined.size, ms, timeLimitMs, 0);
        extraDetail = { solved: isCorrect, connected: joined.size, sealed, wet: run.wet.size, spills: run.spills, turns: run.counted, par: puzzle.par ?? 0, openedAt: run.openedAt };
        break;
      }
      // Connectivity and leaks are worked out here, so any valid layout counts.
      // pipesRev 1 (depth batch 4): the board comes from the tap log alone; the taps up to the solve are counted.
      // pipesRev 5 (the Pattern overhaul, patternNov15.ts): "-cell" in the log is an anticlockwise turn.
      // Difficulty levels: a level board's width from the stored puzzle (pipesDims; 7 on every board before levels).
      const cols = pipesDims(puzzle).cols;
      const taps = isDepth4(puzzle) ? decodePipesTurns(answer, puzzle.tiles.length, usesPatternNov15(puzzle, "pipes")) : null;
      let turns = 0;
      if (taps) {
        for (let k = 0; k <= taps.length; k++) {
          turns = k;
          if (gradePipesBoard(puzzle.source, pipesAfterTurns(puzzle.tiles, taps.slice(0, k)), cols).solved) break;
        }
      }
      const board = taps ? pipesAfterTurns(puzzle.tiles, taps.slice(0, turns)) : decodeSides(puzzle.tiles, answer);
      const verdict = gradePipesBoard(puzzle.source, board, cols);
      isCorrect = verdict.solved;
      correctCount = verdict.connected;
      const startConnected = scoreRev1() ? gradePipesBoard(puzzle.source, decodeSides(puzzle.tiles, ""), cols).connected : 0;
      score = scorePipes(verdict.solved, verdict.connected, ms, timeLimitMs, startConnected);
      extraDetail = { solved: verdict.solved, connected: verdict.connected, ...(taps ? { turns, par: puzzle.par ?? 0 } : {}) };
      break;
    }
    case "sudoku": {
      // Checked against the rules themselves, not just the stored grid.
      const verdict = gradeSudokuGrid(puzzle.givens, puzzle.solution ?? [], answer);
      isCorrect = verdict.solved;
      correctCount = verdict.correct;
      score = scoreSudoku(verdict.solved, verdict.correct, verdict.total, ms, timeLimitMs, verdict.wrong);
      if (scoreRev1()) errors = verdict.wrong;
      extraDetail = { solved: verdict.solved, correct: verdict.correct, total: verdict.total };
      break;
    }
    case "flow": {
      // Every path the phone sends is re-walked here: contiguous, ending on the
      // right dots, and sharing no cell with another colour.
      // Levels (16 Nov 2026): the board's own grid (9 × 9 for every puzzle without `cols` / `rows`).
      const grid = flowGrid(puzzle);
      const paths = decodeFlowPaths(answer, puzzle.pairs.length || FLOW_PAIRS, flowCellCount(grid));
      const verdict = verifyFlow(puzzle.pairs, paths, puzzle.walls ?? [], grid, flowSquares(puzzle));
      isCorrect = verdict.solved;
      correctCount = verdict.pairsJoined;
      // Rev 1: an unfinished board earns only pairs joined along their (unique) solution route.
      // Pairs joined off their route count against, so random lines earn about 0.
      const { onRoute } = flowRouteCounts(puzzle.solution, paths, verdict.joined);
      const credited = scoreRev1() && puzzle.solution?.length ? 2 * onRoute - verdict.pairsJoined : verdict.pairsJoined;
      score = scoreFlow(verdict.solved, credited, ms, puzzle.pairs.length, timeLimitMs);
      extraDetail = {
        solved: verdict.solved,
        pairsJoined: verdict.pairsJoined,
        pairs: puzzle.pairs.length,
        filled: verdict.filled,
      };
      break;
    }
    case "iceslide": {
      // The phone sends its slides; they are replayed on the stored layout,
      // thin ice breaking exactly as it did on the phone.
      const board = slideBoard(puzzle);
      const replay = replaySlide(board, decodeSlideMoves(answer, puzzle.patternTimingRev));
      const min = puzzle.minMoves ?? 0;
      const away = replay.solved ? null : slideDistance(board, replay);
      // Credit follows the closest state the ball ever reached.
      let progress = 0;
      if (!replay.solved) {
        const startDistance = slideDistance(board, { cell: puzzle.start, mask: 0 });
        const best = replay.visited
          .map((state) => slideDistance(board, state))
          .filter((value): value is number => value !== null);
        if (startDistance && startDistance > 0 && best.length > 0) {
          progress = scoreRev1()
            ? Math.max(0, (startDistance - Math.min(...best)) / Math.max(1, startDistance - 1))
            : Math.max(0, 1 - Math.min(...best) / startDistance);
        }
      }
      isCorrect = replay.solved;
      // slideRev 5 (the Pattern overhaul, patternNov15.ts): Undo and Reset give the slide back, so the slides counted
      // (the par bonus, the stored figure) are the slides still standing; older stamps count every slide played.
      const overhaul = usesPatternNov15(puzzle, "iceslide");
      const counted = countedSlides(replay, overhaul);
      correctCount = counted;
      // slideRev 1 (depth batch 4): the gems collected; the slides they need are not wasted moves, so a finish is
      // measured against the fewest slides that collect those gems (gemRouteLength), not the bare minimum.
      const gems = isDepth4(puzzle) ? (puzzle.gems ?? []) : [];
      const gemReplay = gems.length ? replayGems(board, gems, decodeSlideMoves(answer, puzzle.patternTimingRev)) : null;
      const gemMin = gemReplay && replay.solved && gemReplay.collected > 0 ? gemMinMoves(puzzle, gems.filter((_g, i) => gemReplay.mask & (1 << i))) : null;
      score = scoreIceSlide(replay.solved, counted, gemMin ?? min, ms, progress, timeLimitMs);
      extraDetail = {
        solved: replay.solved,
        moves: counted,
        // slideRev 5: every slide played (undone ones included) stays on record for the unfinished waste rule.
        ...(overhaul ? { slidesPlayed: replay.moves } : {}),
        minMoves: min,
        movesFromExit: away,
        falls: replay.falls,
        // slideRev 1 (depth batch 4): the ice gems the standing slides collected.
        ...(isDepth4(puzzle) ? { gems: gems.length, gemsCollected: gemReplay?.collected ?? 0, ...(gemMin !== null ? { gemMinMoves: gemMin } : {}) } : {}),
      };
      break;
    }

    case "push": {
      // Every step is replayed on the stored warehouse, so only legal pushes count.
      // pushRev 4 (the Pattern redesign, 14 Dec 2026): the answer is a log whose Undos each cost a move.
      if (pushUndoCosts(puzzle)) {
        const log = replayPushAnswer(puzzle, answer);
        const min = puzzle.minPushes ?? 0;
        const home = log.solved ? puzzle.targets.length : log.cratesOnTargets;
        isCorrect = log.solved;
        correctCount = log.counted;
        score = scorePush(log.solved, log.counted, min, ms, home, puzzle.targets.length, timeLimitMs, cratesOnTargets(puzzle.crates, puzzle.targets));
        extraDetail = {
          solved: log.solved,
          pushes: log.pushes,
          undos: log.undos,
          // Round 2 (14 Dec 2026): Resets keep the count; stored only when the log has one (a log without stays as it was).
          ...(log.resets ? { resets: log.resets } : {}),
          movesCounted: log.counted,
          moves: log.moves,
          minPushes: min,
          cratesHome: home,
          crates: puzzle.targets.length,
          ...(isDepth4(puzzle) && puzzle.gold ? { goldHome: log.solved && log.state.crates[puzzle.gold.crate] === puzzle.gold.target } : {}),
        };
        break;
      }
      const moves = decodePushMoves(answer);
      const replay = replayPush(puzzle.walls, puzzle.targets, puzzle.pusher, puzzle.crates, moves);
      const min = puzzle.minPushes ?? 0;
      const home = replay.solved
        ? puzzle.targets.length
        : cratesOnTargets(replay.state.crates, puzzle.targets);
      isCorrect = replay.solved;
      correctCount = replay.pushes;
      score = scorePush(replay.solved, replay.pushes, min, ms, home, puzzle.targets.length, timeLimitMs, cratesOnTargets(puzzle.crates, puzzle.targets));
      extraDetail = {
        solved: replay.solved,
        pushes: replay.pushes,
        moves: replay.moves,
        minPushes: min,
        cratesHome: home,
        crates: puzzle.targets.length,
        // pushRev 1 (depth batch 4): the gold crate ended on its gold mark (crates keep their index through every push).
        ...(isDepth4(puzzle) && puzzle.gold ? { goldHome: replay.solved && replay.state.crates[puzzle.gold.crate] === puzzle.gold.target } : {}),
      };
      break;
    }
    case "laser": {
      if (actionLog) {
        // The action log is replayed on the stored board: the server counts the
        // shots and takes the layout at each one from the log. Only a FIRE that
        // lights every gem without a bomb solves; otherwise the final layout's
        // gems earn the unfinished credit (as the old timeout draft did, which
        // always claimed at least one shot).
        const replay = replayLaserLog(puzzle, answer, latestTapMs(timeLimitMs, receivedMsRemaining));
        const solveMs = replay.solvedAt === null ? ms : Math.min(ms, clamp(timeLimitMs - replay.solvedAt, 0, timeLimitMs));
        storedMs = replay.solved ? solveMs : ms;
        isCorrect = replay.solved;
        correctCount = replay.gemsLit;
        score = scoreLaser(replay.solved, replay.gemsLit, replay.solved ? replay.solvedShot! : Math.max(1, replay.shots), storedMs, timeLimitMs);
        extraDetail = {
          solved: replay.solved,
          gemsLit: replay.gemsLit,
          fires: replay.solved ? replay.solvedShot : replay.shots,
          hitBomb: replay.hitBomb,
          shots: replay.shotLog.map((shot) => ({ t: shot.t, gems: shot.gemsLit, bomb: shot.hitBomb })),
          mirrorsPlaced: replay.layout.filter((piece) => !isSplitter(piece.kind)).length,
          // laserRev 1 (depth batch 4): the mirrors in the solving shot's layout, against the par.
          ...(isDepth4(puzzle) ? { solveMirrors: replay.solved ? replay.layout.filter((piece) => !isSplitter(piece.kind)).length : null, par: puzzle.par ?? 0 } : {}),
          ...actionLogDetail(replay.diag),
        };
        break;
      }
      // The beam is re-traced here from the placement the phone sent, so the
      // client's own claim about the shot is never trusted.
      const shot = decodeLaserAnswer(answer, puzzle.mirrors + (puzzle.splitterPieces ?? 0));
      const verdict = verifyLaser(puzzle, shot.mirrors, shot.fires);
      isCorrect = verdict.solved;
      correctCount = verdict.gemsLit;
      score = scoreLaser(verdict.solved, verdict.gemsLit, verdict.fires, ms, timeLimitMs);
      extraDetail = {
        solved: verdict.solved,
        gemsLit: verdict.gemsLit,
        fires: verdict.fires,
        hitBomb: verdict.trace.hitBomb,
        mirrorsPlaced: verdict.mirrorsPlaced,
      };
      break;
    }

    case "tower": {
      // Every move is replayed on the stored spread, so illegal moves never count.
      const moves = decodeTowerMoves(answer);
      const replay = replayTower(puzzle.start ?? [], puzzle.targetPeg, puzzle.discs, moves);

      isCorrect = replay.solved;
      correctCount = replay.moves;
      score = scoreTower(
        replay.solved,
        replay.moves,
        puzzle.minMoves,
        ms,
        timeLimitMs,
        replay.correctFromBottom,
        puzzle.discs,
        scoreRev1() ? replayTower(puzzle.start ?? [], puzzle.targetPeg, puzzle.discs, []).correctFromBottom : 0,
      );
      extraDetail = {
        solved: replay.solved,
        moves: replay.moves,
        minMoves: puzzle.minMoves,
        discs: puzzle.discs,
        discsHome: replay.correctFromBottom,
        // The Logic overhaul's levels (towerRev 1): how far from done the board was left (display data only).
        // towerRev 2 (the scattered start, towerScatter.ts): the same figure on its own exact distances.
        ...(towerScatter(puzzle) ? { movesLeft: replay.solved ? 0 : (towerScatterMovesLeft(puzzle.start ?? [], puzzle.targetPeg, puzzle.discs, moves) ?? undefined) } : puzzle.towerRev ? { movesLeft: replay.solved ? 0 : (towerMovesLeft(puzzle.start ?? [], puzzle.targetPeg, puzzle.discs, moves) ?? undefined) } : {}),
      };
      break;
    }
    case "maze": {
      // mazeRev 1 (depth/labyrinth.ts): the answer is the whole trail; the route is the trail with its backtracks
      // folded away, graded exactly as the older path answer, and the stars are the ones the trail rolled over.
      const depth = usesMazeDepth(puzzle);
      const cols = mazeColsOf(puzzle);
      // D3 (levelRev 2's Hard and Expert, mazeKeys.ts): with gold keys the walk goes on through the exit until every key
      // is taken, and a finish needs them all; a maze without keys walks exactly as before.
      const keys = mazeKeysOf(puzzle);
      const trail = depth ? decodeMazeTrail(answer, puzzle.start, cols, puzzle.cells.length) : null;
      const walk = trail ? (keys.length ? mazeKeysWalk(puzzle.cells, puzzle.start, puzzle.exit, trail, cols, keys) : mazeTrailWalk(puzzle.cells, puzzle.start, puzzle.exit, trail, cols)) : null;
      // The drawn route is re-walked through the stored corridors.
      const path = walk ? mazeTrailRoute(walk) : decodeMazePath(answer);
      const verdict = verifyMazePath(
        puzzle.cells,
        puzzle.start,
        puzzle.exit,
        puzzle.solution ?? [],
        path,
        cols,
      );
      // A keyed maze finishes at the exit with every key taken.
      const keysTaken = walk && keys.length ? mazeKeysTaken(walk, keys).length : 0;
      isCorrect = verdict.solved && (keys.length === 0 || (keysTaken === keys.length && walk![walk!.length - 1] === puzzle.exit));
      correctCount = verdict.walked;
      // Rev 1: progress counts route steps beyond the start cell, so standing still is 0.
      const routeLength = Math.max(2, (puzzle.solution ?? []).length);
      // Cells walked beyond the route discount it as in the moves games (0 at 4× the route), so scribbling earns about 0.
      const progress = scoreRev1()
        ? Math.max(0, (verdict.progress * routeLength - 1) / (routeLength - 1)) * wasteFactor(verdict.walked, routeLength)
        : verdict.progress;
      score = scoreMaze(isCorrect, progress, ms, timeLimitMs);
      extraDetail = {
        solved: isCorrect,
        progress: Math.round(verdict.progress * 100),
        wasted: verdict.wasted,
        ...(walk ? { stars: mazeStarsTaken(walk, puzzle.stars ?? []), backtracks: mazeTrailBacktracks(walk) } : {}),
        ...(keys.length ? { keysTaken, keys: keys.length } : {}),
      };
      break;
    }
    case "tubes": {
      // Every pour is replayed on the stored board, so illegal pours never count.
      // tubesRev 1: the log carries Undo and Reset, every pour counts and nothing past the pour limit does.
      const pourLimit = tubesPourLimit(puzzle);
      // The boards the player stood on, start first (tubesRev 2: a dead board keeps the best before it).
      const tubeBoards = [puzzle.tubes];
      const replay = tubesSendsUndo(puzzle)
        ? replayTubeLog(puzzle.tubes, decodeTubeLog(answer, puzzle.tubes.length), pourLimit, (b) => tubeBoards.push(b), tubesRefundsUndo(puzzle))
        : replayTubes(puzzle.tubes, decodeTubeMoves(answer, puzzle.tubes.length));
      isCorrect = replay.solved;
      correctCount = replay.moves;
      const colours = new Set(puzzle.tubes.flat()).size;
      // tubesRev 2: an unfinished board's progress is the solver distance closed, net of waste.
      const tubesShare = !replay.solved && (puzzle.tubesRev ?? 0) >= TUBES_PROGRESS_REV ? tubesSolverProgress(puzzle, tubeBoards, replay.moves) : undefined;
      score = scoreTubes(replay.solved, replay.moves, puzzle.minMoves ?? 0, ms, replay.sorted, timeLimitMs, colours, sortedTubeCount(puzzle.tubes), tubesShare);
      extraDetail = {
        solved: replay.solved,
        moves: replay.moves,
        minMoves: puzzle.minMoves ?? 0,
        sorted: replay.sorted,
        ...(tubesShare !== undefined ? { progress: Math.round(tubesShare * 100) } : {}),
        ...(pourLimit !== null ? { pourLimit, outOfPours: "outOfPours" in replay && replay.outOfPours } : {}),
      };
      break;
    }
    case "safe": {
      // Each try is checked here against the stored combination.
      const combination = puzzle.combination ?? [];
      if (isSafeSlips(puzzle)) {
        // safeRev 1 (logicDec22/safeRules.ts): the log of keys and tries, replayed; the score is the standard's.
        const slips = replaySlips(puzzle, answer);
        const right = slips.settled ? dialsCorrect(slips.dials ?? slips.tries.at(-1) ?? [], combination) : 0;
        isCorrect = slips.solved;
        correctCount = slips.solved ? combination.length : right;
        extraDetail = {
          opened: slips.solved,
          openedOn: slips.solved ? slips.tries.length : 0,
          tries: slips.tries.length,
          dialsRight: correctCount,
          cluesOpened: slips.opened.length,
          extraKeys: slips.extraKeys,
        };
        break;
      }
      // A level's card has its own dials, range and tries (safe.ts safeShapeOf; today's otherwise).
      const shape = safeShapeOf(puzzle);
      const tries = decodeSafeTries(answer, shape);
      const openedOn = safeOpenedOn(tries, combination);
      const last = tries[tries.length - 1] ?? [];
      // puzzleScoreRev 2 (score bands): an unopened safe keeps its best try's dials, not only the last try's.
      const right = !combination.length ? 0
        : puzzleScoreRevOf(puzzle) >= 2 ? Math.max(0, ...[...tries, ...(openedOn > 0 || tries.length >= shape.tries ? [] : [decodeSafePending(answer, shape) ?? []])].map((t) => dialsCorrect(t, combination)))
        : dialsCorrect(last, combination);
      isCorrect = openedOn > 0;
      correctCount = openedOn > 0 ? combination.length : right;
      score = scoreSafe(openedOn, ms, right, timeLimitMs);
      extraDetail = {
        opened: openedOn > 0,
        openedOn,
        tries: tries.length,
        dialsRight: openedOn > 0 ? combination.length : right,
      };
      break;
    }
    case "bomb": {
      const rules = bombPlay(puzzle);
      if (rules) {
        // bombVersion 4 (attentionPlay/bombDefusal.ts): a log of attempts against the changing panel. Each failure held
        // the case for its restore, so a log with more of them than the clock allows is not a defuse.
        const run = replayBombPlay(puzzle, answer, decodeBombActions(puzzle.sequence ?? ""));
        isCorrect = run.defused && run.fails * rules.restoreMs <= timeLimitMs - ms + BOMB_RESTORE_SLACK_MS;
        correctCount = run.best;
        extraDetail = { defused: isCorrect, fails: run.fails, correctPrefix: run.best, required: puzzle.stepCount };
        break;
      }
      // Any order that carries out the required actions and respects every
      // ordering constraint defuses the bomb.
      const required = decodeBombActions(puzzle.required ?? puzzle.sequence ?? "");
      const constraints = decodeBombConstraints(puzzle.constraints ?? "");
      const replay = checkBombPlan(required, constraints, decodeBombActions(answer));
      isCorrect = replay.defused;
      correctCount = replay.correctPrefix;
      // Versions 2 and 3 (six steps) score partial credit as a share of the plan; stored four-step rounds keep 25 per step.
      score = scoreBomb(
        replay.defused,
        ms,
        replay.correctPrefix,
        timeLimitMs,
        (puzzle.bombVersion ?? 1) >= BOMB_V2 ? required.length : undefined,
      );
      extraDetail = {
        defused: replay.defused,
        exploded: replay.exploded,
        correctPrefix: replay.correctPrefix,
        firstWrong: replay.firstWrong,
        required: required.length,
      };
      break;
    }
    case "gravity": {
      // gravityRev 3 (the remodel, topsy.ts): three boards, six balls with holes, stars; scored to 200 here.
      if (isTopsy(puzzle)) {
        const replay = replayTopsyPuzzle(puzzle, decodeGravityTilts(answer, puzzle.patternTimingRev));
        // The elite stretch's efficiency: the boards' all-stars minimums ÷ the tilts made (server-only minimums).
        const graded = scoreTopsy(replay, ms, timeLimitMs, topsyTotalBalls(puzzle), (puzzle.boardStarMins ?? []).reduce((n, m) => n + m, 0) || undefined);
        isCorrect = replay.solved;
        correctCount = replay.home;
        score = graded.score;
        recordParts(graded.parts);
        extraDetail = {
          solved: replay.solved,
          tilts: replay.tilts,
          minMoves: puzzle.minMoves ?? 0,
          home: replay.home,
          stars: replay.stars,
          cleared: replay.cleared,
          boardTilts: replay.boards.map((b) => b.tilts),
          outOfTilts: replay.boards.filter((b) => b.outOfTilts).length,
        };
        break;
      }
      // Every tilt is replayed on the stored board, all four balls at once.
      // gravityRev 1: nothing past the stored tilt limit counts.
      const tiltLimit = gravityTiltLimit(puzzle);
      // The boards the player stood on, start first (gravityRev 2: a dead board keeps the best before it).
      const gravityBoards = [puzzle.starts];
      const replay = replayGravity(puzzle.walls, puzzle.starts, puzzle.targets, decodeGravityTilts(answer, puzzle.patternTimingRev), tiltLimit, (b) => gravityBoards.push(b));
      isCorrect = replay.solved;
      correctCount = replay.tilts;
      const lockedAtStart = scoreRev1() ? replayGravity(puzzle.walls, puzzle.starts, puzzle.targets, []).locked : 0;
      // gravityRev 2: an unfinished board's progress is the solver distance closed, net of waste.
      const gravityShare = !replay.solved && (puzzle.gravityRev ?? 0) >= GRAVITY_PROGRESS_REV ? gravitySolverProgress(puzzle, gravityBoards, replay.tilts) : undefined;
      score = scoreGravity(replay.solved, replay.tilts, puzzle.minMoves ?? 0, ms, replay.locked, timeLimitMs, lockedAtStart, puzzle.starts.length, gravityShare);
      extraDetail = {
        solved: replay.solved,
        tilts: replay.tilts,
        minMoves: puzzle.minMoves ?? 0,
        locked: replay.locked,
        ...(gravityShare !== undefined ? { progress: Math.round(gravityShare * 100) } : {}),
        ...(tiltLimit !== null ? { tiltLimit, outOfTilts: replay.outOfTilts } : {}),
      };
      break;
    }
    case "chain": {
      // The timed tap list is re-walked: rule, board and momentum window all checked here.
      const answerData = decodeChainAnswer(answer, puzzle);
      const replay = replayChain(puzzle, answerData);
      isCorrect = replay.reason === "complete";
      correctCount = replay.links;
      errors = replay.recover ? replay.recover.snaps.length : replay.reason === "wrong" ? 1 : 0;
      // chainTimeRev 1: time left is the claim (already held to the receipt
      // check), but never more than the replayed last tap allows.
      if (puzzle.chainTimeRev === CHAIN_TIME_REV && isCorrect && replay.lastT !== null)
        storedMs = Math.min(ms, clamp(chainTimeLimitMs(puzzle) - replay.lastT, 0, chainTimeLimitMs(puzzle)));
      score = scoreChain(replay.links, storedMs, puzzle);
      extraDetail = {
        links: replay.links,
        reason: replay.reason,
        claimedReason: answerData.reason,
        // chainDepthRev 5: the breaks by kind and the longest uninterrupted chain.
        ...(replay.recover ? { wrongCharms: replay.recover.wrong, lapses: replay.recover.lapses, bestRun: replay.recover.best } : {}),
      };
      break;
    }
    case "nonogram": {
      // The submitted cells are checked against the stored picture, never a client verdict.
      const replay = replayNonogram(puzzle.pattern ?? [], decodeNonoCells(answer, nonoSizeOf(puzzle), nonoCellsOf(puzzle)));
      isCorrect = replay.solved;
      correctCount = replay.correct;
      errors = replay.wrong;
      score = scoreNonogram(replay.solved, replay.correct, replay.total, replay.wrong, ms, timeLimitMs);
      extraDetail = {
        solved: replay.solved,
        correct: replay.correct,
        wrong: replay.wrong,
        total: replay.total,
      };
      break;
    }
    case "pairmatch": {
      // The flip list is re-walked on the stored board to count the pairs found.
      const replay = replayPairs(puzzle.cards, decodePairFlips(answer, pairCardsOf(puzzle)), pairsOf(puzzle));
      isCorrect = replay.solved;
      correctCount = replay.pairs;
      score = scorePairMatch(replay.solved, replay.pairs, ms, timeLimitMs, replay.tries);
      extraDetail = {
        solved: replay.solved,
        pairs: replay.pairs,
        flips: replay.flips,
        tries: replay.tries,
      };
      break;
    }
    case "flood": {
      // Every tapped colour is replayed on the stored grid.
      // floodRev 1: taps beyond the stored move limit are ignored, so running out ends the board unfinished.
      const moveLimit = floodMoveLimit(puzzle);
      // A level's board has its own width and colours (flood.ts floodColsOf / floodColoursOf; today's otherwise).
      const replay = replayFlood(puzzle.grid, decodeFloodMoves(answer, floodColoursOf(puzzle)), floodColsOf(puzzle), moveLimit, floodColoursOf(puzzle));
      isCorrect = replay.solved;
      correctCount = replay.region;
      score = scoreFlood(replay.solved, replay.moves, puzzle.par, replay.region, ms, timeLimitMs, scoreRev1() ? replayFlood(puzzle.grid, []).region : 0, moveLimit);
      extraDetail = {
        solved: replay.solved,
        moves: replay.moves,
        par: puzzle.par,
        region: replay.region,
        ...(moveLimit !== null ? { moveLimit, outOfMoves: replay.outOfMoves } : {}),
      };
      break;
    }
    case "tiles": {
      // tilesRev 3 (the remodel, jumbled.ts): the 5×5 gradient with row and column slides; scored to 200 here.
      if (isJumbledGradient(puzzle)) {
        // tilesRev 4 (Gradient, Joe's phone notes): swaps with locked tiles, scored the same way.
        const replay = replayGradientAnswer(puzzle, answer);
        const graded = scoreJumbled(puzzle.frame, replay, puzzle.par ?? 0, ms, timeLimitMs, puzzle.minMoves);
        isCorrect = replay.solved;
        correctCount = replay.inPlace;
        score = graded.score;
        recordParts(graded.parts);
        extraDetail = {
          solved: replay.solved,
          moves: replay.moves,
          minMoves: puzzle.minMoves ?? 0,
          par: puzzle.par ?? 0,
          inPlace: replay.inPlace,
          ...(graded.progress !== undefined ? { progress: Math.round(graded.progress * 100) } : {}),
        };
        break;
      }
      // Every tapped tile is replayed on the stored frame, Undo and Reset too.
      // tilesRev 1: the extra-cell board (ten cells, tiles 1–9); stored rounds keep the 3×3 frame.
      const layout = tilesLayout(puzzle);
      const replay = replayTiles(puzzle.frame, decodeTileMoves(answer, layout.count), layout);
      isCorrect = replay.solved;
      correctCount = replay.inPlace;
      if (scoreRev1()) {
        // Rev 1: only tiles the player put in place, not ones that started there.
        // Tiles that started in place and were moved out count against, so random slides earn about 0.
        const { startIn, placed } = tilesCounts(puzzle.frame, replay.frame, layout.goal);
        score = scoreTiles(replay.solved, replay.moves, puzzle.minMoves ?? 0, placed, ms, timeLimitMs, startIn, layout.count);
      } else score = scoreTiles(replay.solved, replay.moves, puzzle.minMoves ?? 0, replay.inPlace, ms, timeLimitMs);
      extraDetail = {
        solved: replay.solved,
        moves: replay.moves,
        minMoves: puzzle.minMoves ?? 0,
        inPlace: replay.inPlace,
      };
      break;
    }
    case "rings": {
      // ringsRev 5 (comebacks build 2, 18 Dec 2026): the gear train. The turns, Undo and Reset are replayed against the
      // stored deal (ringsGear.ts); the standard grader (pattern.server.ts) turns these facts into the score. The
      // concentric rings (ringsRev 4 and before) below are unchanged.
      const gear = gearDealOf(puzzle);
      if (gear) {
        const r = replayGear(gear, answer, latestTapMs(timeLimitMs, receivedMsRemaining));
        const rings = gearTrainOf(gear).rings.length;
        isCorrect = r.solved;
        correctCount = r.onMarks;
        // Speed counts from the solving turn's own time (the finish never costs time), held to the receipt.
        storedMs = r.solvedAtMs !== null ? Math.min(ms, clamp(timeLimitMs - r.solvedAtMs, 0, timeLimitMs)) : ms;
        score = r.solved ? 150 : 0;
        extraDetail = {
          gears: 1,
          solved: r.solved,
          moves: r.turns,
          par: gear.par,
          onMarks: r.onMarks,
          dealOnMarks: r.dealOnMarks,
          rings,
          landedAt: r.landedAt,
          ...(gearTurnsRules(puzzle) ? { turnsLeft: gearPar(gearTrainOf(gear), r.pos) } : {}),
        };
        break;
      }
      // Turns are replayed with the same middle-to-outer link the player saw.
      const replay = replayRings(puzzle.segments, puzzle.pattern, decodeRingTaps(answer));
      isCorrect = replay.solved;
      correctCount = replay.aligned;
      const alignedAtStart = scoreRev1() ? replayRings(puzzle.segments, puzzle.pattern, []).aligned : 0;
      score = scoreRings(replay.solved, replay.moves, puzzle.minMoves ?? 0, replay.aligned, ms, timeLimitMs, alignedAtStart);
      extraDetail = {
        solved: replay.solved,
        moves: replay.moves,
        minMoves: puzzle.minMoves ?? 0,
        aligned: replay.aligned,
        ...(isDepth4(puzzle) ? { par: puzzle.par ?? puzzle.minMoves ?? 0 } : {}),
      };
      break;
    }
    case "hover": {
      // The run is replayed from the stored seed; the phone's own score is
      // never trusted, only recorded as a claim on the stored result.
      const replayStart = performance.now();
      if (isHoverSkimRev(puzzle.hoverRev)) {
        // hoverRev 17 and 18 (31 Dec 2026, the skimming race): the distance flown, and a finish's time against the course's best run.
        const run = replayHoverSkimRun(puzzle.seed, answer, puzzleLevel(puzzle), puzzle.raceBest, undefined, puzzle.hoverRev);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        isCorrect = run.finished;
        correctCount = run.state.skips;
        score = run.score;
        extraDetail = {
          hoverRev: puzzle.hoverRev,
          finished: run.finished,
          raceSeconds: run.raceSeconds,
          flown: run.flown,
          skips: run.state.skips,
          powerSkips: run.state.powers,
          rolls: run.state.rolls,
          bestChain: run.state.bestChain,
          scrapes: run.state.scrapes,
          crashes: run.state.crashes,
          flyingStart: run.state.flying,
          ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeHoverSkimRun(answer).events.length,
        };
        break;
      }
      if (puzzle.hoverRev === HOVER_REV_RACE) {
        // hoverRev 16 (22 Dec 2026, the flight race): the distance flown, and the time of a finish.
        const run = replayHoverRaceRun(puzzle.seed, answer, puzzleLevel(puzzle));
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        isCorrect = run.finished;
        correctCount = run.state.right;
        score = run.score;
        extraDetail = {
          hoverRev: puzzle.hoverRev,
          finished: run.finished,
          raceSeconds: run.raceSeconds,
          flown: run.flown,
          right: run.state.right,
          wrong: run.state.wrong,
          bestRun: run.state.best,
          narrows: run.state.narrows,
          boosts: run.state.boosts,
          shieldsUsed: run.state.used,
          wrecks: run.state.wrecks,
          flyingStart: run.state.flying,
          ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeHoverRaceRun(answer).events.length,
          claimedScore: decodeHoverRaceRun(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      const run = replayHoverRun(puzzle.seed, answer, puzzle.hoverRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.gates;
      score = run.score;
      extraDetail = {
        gates: run.gates,
        totalGates: run.totalGates,
        ...(puzzle.hoverRev ? { hoverRev: puzzle.hoverRev, stars: run.stars, totalStars: run.totalStars } : {}),
        // hoverRev 9 (the 200 expansion): the features and the skill points paid for them.
        ...(run.state.xp ? { tightGates: run.state.tight ?? 0, starChains: run.state.chainsDone ?? 0, centrePts: run.state.ctrPts ?? 0, centreLines: run.state.ctrLog?.length ?? 0, shieldBreaks: run.state.shieldBreaks ?? 0, skill: hoverFeatureBonus(run.state) } : {}),
        // hoverRev 10 (the arcade scoring standard): each part's points; `skill` is then everything beyond the core.
        ...(run.state.std ? (({ core, chains, gold, tight, centre }) => ({ corePts: core, chainPts: chains, goldPts: gold, tightPts: tight, centreLinePts: centre, skill: chains + gold + tight + centre }))(hoverStandardParts(run.state)) : {}),
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeHoverRun(answer).inputs,
        claimedScore: decodeHoverRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "swerve": {
      if ((puzzle.swerveRev ?? 0) >= SWERVE_REV_RACE) {
        // swerveRev 6 (31 Dec 2026, the space race): the stored course at the stored level; only the server's replay scores.
        const replayStart = performance.now();
        const run = replaySwerveRaceRun(puzzle.seed, answer, puzzleLevel(puzzle), puzzle.best, puzzle.swerveRev ?? 6);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        if (arcadeDiag.replayMs > 500)
          console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
        const s = run.state;
        isCorrect = run.finished;
        correctCount = run.flown;
        score = run.score;
        extraDetail = {
          swerveRev: puzzle.swerveRev,
          finished: run.finished,
          raceSeconds: run.raceSeconds,
          flown: run.flown,
          crashes: s.crashes,
          burns: s.burns,
          rolls: s.rolls,
          flips: s.flips,
          boosts: s.boosts,
          passes: s.passes,
          coursePts: run.coursePts,
          timePts: run.timePts,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeSwerveRaceRun(answer).events.length,
          claimedScore: decodeSwerveRaceRun(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      if ((puzzle.swerveRev ?? 0) >= SWERVE_REV_COMEBACK) {
        // swerveRev 2 (Swerve's comeback, 18 Dec 2026): the rock field at the deal's level; only the server's replay scores.
        const replayStart = performance.now();
        const run = replaySwerve2Run(puzzle.seed, answer, puzzleLevel(puzzle), puzzle.swerveRev);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        if (arcadeDiag.replayMs > 500)
          console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
        isCorrect = run.survived;
        correctCount = run.shards;
        score = run.score;
        extraDetail = {
          shards: run.shards,
          near: run.near,
          lanceBreaks: run.lanceBreaks,
          ...(run.fullCuts !== undefined ? { fullCuts: run.fullCuts } : {}),
          hits: run.hits,
          shieldsKept: run.shieldsKept,
          survived: run.survived,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeSwerve2Run(answer).events.length,
          claimedScore: decodeSwerve2Run(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      // Same rule as Hover: only the server's replay of the stored seed scores.
      const replayStart = performance.now();
      const run = replaySwerveRun(puzzle.seed, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.coins;
      score = run.score;
      extraDetail = {
        coins: run.coins,
        totalCoins: run.totalCoins,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSwerveRun(answer).taps.length,
        claimedScore: decodeSwerveRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "skyline": {
      const replayStart = performance.now();
      const run = replaySkylineRun(puzzle.seed, answer, puzzle.skylineRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.blocks;
      score = run.score;
      extraDetail = {
        blocks: run.blocks,
        perfects: run.perfects,
        ...(puzzle.skylineRev ? { skylineRev: puzzle.skylineRev, bestStreak: run.bestStreak, streakPoints: run.streakPoints } : {}),
        // skylineRev 7+ (the expansion; 8 is its play on a gentler curve): gold blocks landed perfectly, the best streak multiplier, height milestones.
        ...(puzzle.skylineRev === SKYLINE_REV_EXPAND || puzzle.skylineRev === SKYLINE_REV_LIFT ? { golds: run.golds, bestMult: run.bestMult, milestones: run.milestones } : {}),
        // skylineRev 9 (the arcade scoring standard): gold blocks landed perfectly (of 5) and height milestones (no multiplier).
        // skylineRev 10 (the scoring audit): the same fields (rev 9's play; perfect drops counted, not shared).
        // skylineRev 12 (D5 item I5): skylineRev 11's play and fields (only the full lines changed).
        ...(puzzle.skylineRev === SKYLINE_REV_STD || puzzle.skylineRev === SKYLINE_REV_COUNT || puzzle.skylineRev === SKYLINE_REV_LIVES || puzzle.skylineRev === SKYLINE_REV_FLOORS || puzzle.skylineRev === 14 || puzzle.skylineRev === SKYLINE_REV_OVERCHARGE ? { golds: run.golds, milestones: run.milestones } : {}),
        // skylineRev 11 (lives): lives lost (display only; the score never reads it).
        ...(puzzle.skylineRev === SKYLINE_REV_LIVES || puzzle.skylineRev === SKYLINE_REV_FLOORS || puzzle.skylineRev === 14 || puzzle.skylineRev === SKYLINE_REV_OVERCHARGE ? { livesLost: run.livesLost } : {}),
        // skylineRev 15 (the pairs): lives lost and the narrow floors landed flush.
        ...(puzzle.skylineRev === SKYLINE_REV_PAIRS ? { livesLost: run.livesLost, flush: run.flush } : {}),
        // skylineRev 16 (the thrown floor): lives lost, the floors laid flush, the pairs balanced and the overhangs snapped.
        ...(puzzle.skylineRev === SKYLINE_REV_THROW ? { livesLost: run.livesLost, flush: run.flush, pairs: run.pairs, snaps: run.snaps } : {}),
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSkylineRun(answer).inputs.length,
        claimedScore: decodeSkylineRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "snake": {
      // As with every arcade game, only the server's own replay scores.
      const replayStart = performance.now();
      const run = replaySnakeRun(puzzle.seed, answer, puzzle.snakeRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.pellets;
      score = run.score;
      extraDetail = {
        pellets: run.pellets,
        ...(puzzle.snakeRev ? { snakeRev: puzzle.snakeRev, rocks: run.rocks, rocksDodged: run.rocksDodged, rockHit: run.rockHit } : {}),
        // snakeRev 11 (the arcade scoring standard): each part's points (core, gold, combo, lane, warp).
        ...(run.state.std ? { meteorParts: snakeStdParts(run.state) } : {}),
        // snakeRev 18 (22 Dec 2026, the bright tail and its loops): the parts' points and what the loops did.
        ...(isSnakeLoops(run.state)
          ? {
              ...Object.fromEntries((snakeLoopsParts(run.state) ?? []).map((p) => [`part_${p.key}`, p.points])),
              goldStars: run.state.goldsEaten ?? 0,
              enclosed: run.state.lp.enclosed,
              loops: run.state.lp.captures,
              emptyLoops: run.state.lp.empties,
              allIn: run.state.lp.done === 1,
              recoveriesUsed: run.state.graceUsed ?? 0,
            }
          : {}),
        // snakeRev 19 (31 Dec 2026, the rush): the two parts' points, the skims and what else the run did.
        ...(isMeteorRush(run.state)
          ? {
              ...Object.fromEntries((meteorRushParts(run.state) ?? []).map((p) => [`part_${p.key}`, p.points])),
              goldStars: run.state.goldsEaten ?? 0,
              skims: run.state.ru.skims,
              warps: run.state.warpsUsed ?? 0,
              allIn: run.state.ru.done === 1,
              recoveriesUsed: run.state.graceUsed ?? 0,
            }
          : {}),
        // Practice challenges (wave 2 C1b, display data only): gold stars eaten against gold stars dealt (snakeRev 12).
        ...(run.state.gold2 ? { goldStars: run.state.goldsEaten ?? 0, goldStarsDealt: (run.state.golds ?? []).length } : {}),
        length: run.length,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSnakeRun(answer).events.length,
        claimedScore: decodeSnakeRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "cross": {
      const replayStart = performance.now();
      const run = replayCrossRun(puzzle.seed, answer, puzzle.crossRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.crossings;
      score = run.score;
      extraDetail = {
        crossings: run.crossings,
        clean: run.clean,
        livesLost: run.livesLost,
        lanes: run.lanes,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeCrossRun(answer).events.length,
        claimedScore: decodeCrossRun(answer).claimedScore,
        // crossRev 9 (x200): coins and streak points (older rounds keep exactly their old fields).
        // crossRev 11: no coins; the no-stop streak's points (noStop: the streak's no-stop crossings in a row at the end).
        // crossRev 18: the cargo run's parts (order: each delivered bay + 1, base 6). crossRev 19: cargoes docked at open bays.
        ...(run.state.cargo ? { firstDecks: run.state.cargo.first, cargoDecks: run.state.cargo.second, order: run.state.cargo.order, speed: cargoScore(run.state).features["speed"] ?? 0, ...(run.state.cargo.open !== undefined ? { openBays: run.state.cargo.open } : {}) } : run.state.retro ? { noStop: run.state.streak ?? 0, streakPts: Math.min(30,run.state.streakPts ?? 0), fast: run.state.fast ?? 0 } : run.state.flow ? { noStop: run.state.streak ?? 0, streakPts: run.state.streakPts ?? 0, closeCalls: run.state.closeCalls ?? 0 } : run.state.wide ? { coins: run.state.coinTotal ?? 0, streakPts: run.state.streakPts ?? 0, closeCalls: run.state.closeCalls ?? 0 } : {}),
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "dual": {
      const replayStart = performance.now();
      const run = replayDualRun(puzzle.seed, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.passed;
      score = run.score;
      extraDetail = {
        passed: run.passed,
        jumps: run.jumps,
        survived: run.survived,
        crashedSide: run.crashedSide,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeDualRun(answer).events.length,
        claimedScore: decodeDualRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "ricochet": {
      if (isMoonRev(puzzle.ricoRev)) {
        // ricoRev 3 and 4, Moon Climb: the tower dealt from the stored seed and stamp, the move log replayed; only that scores.
        const replayStart = performance.now();
        // (ricoRev 4's levels: the stored level's tower, rules and full height; Normal exactly as before.)
        const run = replayMoonRun(puzzle.seed, answer, puzzle.ricoRev, puzzleLevel(puzzle));
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        // (ricoRev 9, the race: right at the summit, and its verified finish time places it.)
        const moonRace = isMoonRace(puzzle.ricoRev);
        isCorrect = moonRace ? (run.finishTick ?? null) !== null : run.metres >= moonFullM(run.state);
        correctCount = run.metres;
        score = run.score;
        if (moonRace) storedMs = raceStoredMs(timeLimitMs, run.finishTick ?? null);
        extraDetail = {
          ricoRev: puzzle.ricoRev,
          metres: run.metres,
          rides: run.rides,
          ...(moonRace ? { finishTick: run.finishTick ?? 0, summitM: moonFullM(run.state) } : { flow: run.flow, bestFlow: run.bestFlow, scrolls: run.scrolls }),
          hits: run.hits,
          leaps: run.leaps,
          djs: run.djs,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeMoonRun(answer).events.length,
          claimedScore: decodeMoonRun(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
          // A level's own lantern count and full height (display only; absent at Normal, so Normal's extra is unchanged).
          ...(run.state.lvl && !moonRace ? { rideTotal: moonSkyCount(run.state), fullM: moonFullM(run.state) } : {}),
        };
        break;
      }
      if (isNinjaRev(puzzle.ricoRev)) {
        // ricoRev 2, the ninja wall-climb: the tower dealt from the stored seed, the move log replayed; only that scores.
        const replayStart = performance.now();
        const run = replayNinjaRun(puzzle.seed, answer);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        isCorrect = run.metres >= NINJA_CORE_FULL_M;
        correctCount = run.metres;
        score = run.score;
        extraDetail = {
          ricoRev: puzzle.ricoRev,
          metres: run.metres,
          coins: run.coins,
          lanterns: run.lanterns,
          scrolls: run.scrolls,
          hits: run.hits,
          leaps: run.leaps,
          djs: run.djs,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeNinjaRun(answer).events.length,
          claimedScore: decodeNinjaRun(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      const replayStart = performance.now();
      const run = replayRicoRun(puzzle.seed, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.heightPx;
      score = run.score;
      extraDetail = {
        heightPx: run.heightPx,
        leaps: run.leaps,
        survived: run.survived,
        spiked: run.spiked,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeRicoRun(answer).inputs.length,
        claimedScore: decodeRicoRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "breaker": {
      // As with every arcade game, only the server's own replay scores.
      const replayStart = performance.now();
      const run = replayBreakerRun(puzzle.seed, answer, puzzle.brkRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.cleared;
      correctCount = run.hits;
      score = run.score;
      extraDetail = {
        hits: run.hits,
        bricksLeft: run.bricksLeft,
        destroyed: run.destroyed,
        totalHits: run.totalHits,
        losses: run.losses,
        powerUps: run.powerUps,
        ...(puzzle.brkRev ? { brkRev: puzzle.brkRev, fireballs: run.fireballs } : {}),
        // brkRev 9 (the expansion): its wall size and skill points, for the reveal.
        ...(run.state.deep && !run.state.std ? { wall: brkWallSize(run.state), goldBroken: run.state.goldBroken ?? 0, comboPts: run.state.comboPts ?? 0, bestChain: run.state.bestChain ?? 0, skill: brkSkillPaid(run.state) } : {}),
        // brkRev 11 (the arcade scoring standard): the four parts instead of the skill points (combos pay nothing).
        ...(run.state.arc
          ? { arc: 1, wall: brk16Bricks(run.state).dealt, destroyed: brk16Bricks(run.state).broken, bricks: brk16Bricks(run.state).broken, bricksAll: brk16Bricks(run.state).dealt, bricksLeft: brk16Bricks(run.state).dealt - brk16Bricks(run.state).broken, goldBroken: run.state.goldBroken ?? 0, goldDealt: brkGoldDealt(run.state), charged: run.state.charged ?? 0, bestChain: run.state.bestChain ?? 0, ...(run.state.fin ? { rode: run.state.rode ?? 0, shots: run.state.shots ?? 0 } : {}), ...Object.fromEntries(brkArcParts(run.state).map((p) => [`part_${p.key}`, p.points])) }
          : run.state.std
          ? (({ bricks, ocBricks, all, core, clear, speed, goldBroken, goldDealt, gold }) => ({ std: 1, wall: brkWallSize(run.state), bricks, bricksAll: all, core, clearPts: clear, speedPts: speed, goldBroken, goldDealt, goldPts: gold, bestChain: run.state.bestChain ?? 0, ...(run.state.oc ? { ocBricks } : {}) }))(breakerStdParts(run.state))
          : {}),
        cleared: run.cleared,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBreakerRun(answer).events.length,
        claimedScore: decodeBreakerRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "minigolf":
    case "pool":
    case "curling": {
      // Sports (30 Oct 2026): as with every arcade game, only the server's own replay scores (sportsKit.ts); the
      // stored extras name what each part of the arcade standard paid.
      const replayStart = performance.now();
      const common = (run: { endedSeconds: number; flagged: boolean; clientLag: boolean; clientTick: number; desyncTick: number | null; inputs: number; claimedScore: number; reason?: string }) => ({
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: run.inputs,
        claimedScore: run.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      });
      const pts = (parts: { key: string; points: number }[] | null, key: string) => parts?.find((p) => p.key === key)?.points ?? 0;
      if (puzzle.type === "minigolf") {
        const run = replayMinigolfPuzzle(puzzle, answer);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        const parts = minigolfStdParts(run.state);
        isCorrect = run.perfect;
        correctCount = run.holed;
        score = run.score;
        extraDetail = {
          golfRev: puzzle.golfRev ?? 1,
          ...((puzzle.golfRev ?? 1) >= 3 ? { chips: run.state.chips, lips: run.state.lips, level: run.state.level } : {}),
          // golfRev 5: the landing pads the run landed on (display only; the parts are the server's counts as before).
          ...((puzzle.golfRev ?? 1) >= 5 ? { pads: run.state.pads ?? 0 } : {}),
          // golfRev 6: when the fifth hole dropped (seconds; 0 if not all holed): it no longer scores, a practice challenge reads it.
          ...((puzzle.golfRev ?? 1) >= 6 ? { finishS: Math.ceil(run.state.finishTick / 60) } : {}),
          holed: run.holed,
          strokes: run.strokes,
          atPar: run.pars,
          birdies: run.birdies,
          waters: run.waters,
          taken: run.state.taken,
          pars: run.state.pars,
          corePts: pts(parts, "core"),
          parPts: pts(parts, "par"),
          underPts: pts(parts, "under"),
          speedPts: pts(parts, "speed"),
          ...common(run),
        };
      } else if (puzzle.type === "pool") {
        const run = replayPoolRun(puzzle.seed, answer, puzzle.poolRev, (puzzle as { level?: unknown }).level);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        const parts = poolStdParts(run.state);
        isCorrect = run.perfect;
        correctCount = run.spots;
        score = run.score;
        extraDetail = {
          poolRev: puzzle.poolRev ?? 1,
          spots: run.spots,
          black: run.black ? 1 : 0,
          fouls: run.fouls,
          streakBest: run.streakBest,
          // poolRev 8: pots that left a clear next pot, and pots straight after another (no longer scored; a practice challenge reads it).
          ...((puzzle.poolRev ?? 1) >= 8 ? { positions: run.state.positions ?? 0, positionPts: pts(parts, "position"), follows: run.state.follows } : {}),
          corePts: pts(parts, "core"),
          blackPts: pts(parts, "black"),
          streakPts: pts(parts, "streak"),
          speedPts: pts(parts, "speed"),
          ...common(run),
        };
      } else if (puzzle.type === "curling") {
        const run = replayCurlingRun(puzzle.seed, answer, puzzle.curlRev, puzzle.level);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        const parts = curlingStdParts(run.state);
        isCorrect = run.perfect;
        correctCount = run.onButton;
        score = run.score;
        extraDetail = {
          curlRev: puzzle.curlRev ?? 1,
          onButton: run.onButton,
          inFourFoot: run.inFourFoot,
          takeouts: run.takeouts,
          opponents: run.opponents,
          holding: run.holding ? 1 : 0,
          corePts: pts(parts, "core"),
          takeoutPts: pts(parts, "takeouts"),
          ringPts: pts(parts, "redring"),
          holdPts: pts(parts, "hold"),
          // curlRev 4: the stones that counted (older rounds' details are unchanged).
          ...((puzzle.curlRev ?? 1) >= 4 ? { counted: run.counted } : {}),
          // curlRev 5: the red team's stones thrown (its two parts are core and takeouts; ring and hold read 0).
          ...((puzzle.curlRev ?? 1) >= 5 ? { redsThrown: run.redsThrown } : {}),
          // curlRev 6: the final house (its two parts are core and house).
          ...((puzzle.curlRev ?? 1) >= 6 ? { house: run.house, housePts: pts(parts, "house") } : {}),
          ...common(run),
        };
      }
      if (arcadeDiag && arcadeDiag.replayMs > 500) console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      break;
    }
    case "homerun":
    case "freekick":
    case "racing": {
      // The Sports group (30 Oct 2026): as with every arcade game, only the server's own replay scores. Each is born
      // on the arcade scoring standard; the stored extra carries each part's points (numbers only) for the reveal.
      const replayStart = performance.now();
      const field = puzzle.type === "homerun" ? "homerunRev" : puzzle.type === "freekick" ? "freekickRev" : "racingRev";
      const rev = (puzzle as { homerunRev?: number; freekickRev?: number; racingRev?: number })[field] ?? 1;
      const run: { score: number; flagged: boolean; clientLag: boolean; clientTick: number; desyncTick: number | null; endedSeconds: number; reason?: string; parts: StdPart[]; state: { acted?: number } } =
        puzzle.type === "homerun"
          ? replayHomerunRun(puzzle.seed, answer, rev, puzzle.level)
          : puzzle.type === "freekick"
            ? replayFreekickRun(puzzle.seed, answer, rev, puzzle.level)
            : replayRacingRun(puzzle.seed, answer, rev, (puzzle as { racingLevel?: unknown }).racingLevel);
      const decoded = puzzle.type === "homerun" ? decodeHomerunRun(answer) : puzzle.type === "freekick" ? decodeFreekickRun(answer) : decodeRacingRun(answer);
      revealRun = run as unknown as typeof revealRun;
      arcadeDiag = buildArcadeDiag(puzzle.type, run as unknown as Parameters<typeof buildArcadeDiag>[1], answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500) console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      const core = run.parts.find((part) => part.key === "core")?.points ?? 0;
      isCorrect = run.score > 0;
      correctCount = core;
      score = run.score;
      extraDetail = {
        [field]: rev,
        std: true,
        ...Object.fromEntries(run.parts.map((part) => [`part_${part.key}`, part.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decoded.events.length,
        claimedScore: decoded.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
        // Apex racingRev 4 (the Sports overhaul, 15 Nov 2026; display data only, nothing scores or ranks from it): the
        // run's average speed in tenths of a km/h, so "Average 200 km/h" means 200 km/h on all three circuits.
        // Home Run homerunRev 8 (22 Dec 2026; display data only): home runs, lit-gap hits and balls taken no longer score, so a
        // practice challenge reads their counts here.
        ...(puzzle.type === "homerun" && rev >= HOMERUN_REV_8 ? homerunCounts((run as unknown as { state: HomerunState }).state) : {}),
        ...(puzzle.type === "racing" && rev >= RACING_REV_4 ? { pace10: racingPace10((run as unknown as { state: RacingState }).state) } : {}),
        // D6 (23 Nov 2026; display data only): racingRev 5's clean sectors counted (the part is full at fewer than all
        // eight, so a practice challenge reads the count itself).
        // freekickRev 9 (22 Dec 2026; display data only): the plain counts, for the practice challenges.
        ...(puzzle.type === "freekick" && rev >= FREEKICK_REV_9 ? { goals: (run as unknown as FreekickResult).goals, corners: (run as unknown as FreekickResult).targets, bestRun: (run as unknown as FreekickResult).best, passGoals: (run as unknown as { state: Fk8State }).state.passGoals } : {}),
        ...(puzzle.type === "racing" && rev >= RACING_REV_5 ? { clean: (run as unknown as { state: RacingState }).state.clean } : {}),
      };
      break;
    }
    case "pinball": {
      // As with every arcade game, only the server's own replay scores.
      const replayStart = performance.now();
      const run = replayPinballRun(puzzle.seed, answer, puzzle.pinRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.calls ? run.calls.done : run.ballsLeft > 0;
      correctCount = run.bumps + run.drops;
      score = run.score;
      extraDetail = {
        pinRev: puzzle.pinRev ?? 1,
        points: run.points,
        mult: run.mult,
        bumps: run.bumps,
        drops: run.drops,
        banks: run.banks,
        spins: run.spins,
        laneSets: run.laneSets,
        // pinRev 4 (the expansion): ramps, the best combo, multiballs, jackpots and skill shots.
        ...(pinIsExpanded(puzzle.pinRev) ? { ramps: run.ramps, bestCombo: run.bestCombo, multiballs: run.multiballs, jackpots: run.jackpots, skills: run.skills } : {}),
        // pinRev 6 (the arcade scoring standard): back-to-back ramp shots, one of its features.
        ...(puzzle.pinRev === PIN_REV_STD || puzzle.pinRev === PIN_REV_JOULZ || puzzle.pinRev === PIN_REV_SAVE || puzzle.pinRev === PIN_REV_LADDER || puzzle.pinRev === PIN_REV_OVERCHARGE ? { combos: run.combos } : {}),
        // pinRev 11 (the calls): called ramps, combinations and the objectives made.
        ...(run.calls ? { calledRamps: run.calls.called, combinations: run.calls.combinations, letters: run.calls.letters, dropTargets: run.calls.dropTargets, tableLit: run.calls.done ? 1 : 0 } : {}),
        lost: run.lost,
        ballsLeft: run.ballsLeft,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodePinballRun(answer).events.length,
        claimedScore: decodePinballRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Cards & Board (30 Oct 2026): the server's own replay of the move log on the stored deal.
    case "freecell": {
      const replayStart = performance.now();
      const level = levelOfDeal(puzzle);
      const run = replayFreecellRun(puzzle.seed, answer, puzzle.freecellRev, level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.home;
      score = run.score;
      extraDetail = {
        freecellRev: puzzle.freecellRev ?? 1,
        home: run.home,
        sorted: run.sorted,
        moves: run.moves,
        par: run.par,
        ...((puzzle.freecellRev ?? 1) >= 2 ? { undos: run.undos, resets: run.resets } : {}),
        ...(level ? { level, hints: run.hints } : {}),
        finished: run.finished,
        finishSeconds: run.finishSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeFreecellRun(answer).events.length,
        claimedScore: decodeFreecellRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      // The replay result carries no stamp: the reveal reads freecellRev (its deal size) from these fields.
      revealRun = { ...run, ...extraDetail };
      break;
    }
    case "tripeaks": {
      const replayStart = performance.now();
      const tpLevel = levelOfDeal(puzzle);
      const run = replayTripeaksRun(puzzle.seed, answer, puzzle.tripeaksRev, tpLevel);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.cleared;
      score = run.score;
      extraDetail = {
        tripeaksRev: puzzle.tripeaksRev ?? 1,
        cleared: run.cleared,
        peaks: run.peaks,
        bestRun: run.bestRun,
        stockLeft: run.stockLeft,
        // tripeaksRev 2: stock cards turned and the deal's stock par (the reveal's Stock par tile).
        ...((puzzle.tripeaksRev ?? 1) >= 2 ? { stockTurns: run.stockTurns, stockPar: run.stockPar } : {}),
        // tripeaksRev 8: 0 the park unused, 1 the parked card played, 2 it is still parked.
        ...(run.parked === undefined ? {} : { parked: run.parked }),
        ...(tpLevel ? { level: tpLevel, hints: run.hints, undos: run.undos } : {}),
        finished: run.finished,
        finishSeconds: run.finishSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeTripeaksRun(answer).events.length,
        claimedScore: decodeTripeaksRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      // The replay result carries no stamp: the reveal reads tripeaksRev and the stock par from these fields.
      revealRun = { ...run, ...extraDetail };
      break;
    }
    case "pokersquares": {
      const replayStart = performance.now();
      const run = replayPokerSquaresRun(puzzle.seed, answer, puzzle.pokerSquaresRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.placed === 25;
      correctCount = run.made;
      score = run.score;
      extraDetail = {
        pokerSquaresRev: puzzle.pokerSquaresRev ?? 1,
        total: run.total,
        target: run.target,
        made: run.made,
        placed: run.placed,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodePokerSquaresRun(answer).events.length,
        claimedScore: decodePokerSquaresRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Blockfall (1 Nov 2026): the piece order comes from the stored seed and the run is replayed; only that scores.
    case "blockfall": {
      const replayStart = performance.now();
      const run = replayBlockfallRun(puzzle.seed, answer, puzzle.blockfallRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = !run.toppedOut && run.state.ended === 1;
      correctCount = run.lines;
      score = run.score;
      extraDetail = {
        blockfallRev: puzzle.blockfallRev ?? 1,
        lines: run.lines,
        doubles: run.doubles,
        triples: run.triples,
        quads: run.quads,
        height: run.height,
        toppedOut: run.toppedOut,
        pieces: run.pieces,
        ...((puzzle.blockfallRev ?? 1) >= 6 ? { chained: run.chained } : {}),
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBlockfallRun(answer).events.length,
        claimedScore: decodeBlockfallRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // The Storm (stormRev 1 to 3, Joulz, Dec 2026): the target log replayed on the stored seed at the stored level.
    case "storm": {
      const replayStart = performance.now();
      const run = replayStormRun(puzzle.seed, answer, puzzleLevel(puzzle), undefined, puzzle.stormRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.outlasted;
      correctCount = run.cells;
      score = run.score;
      extraDetail = {
        stormRev: puzzle.stormRev,
        survived: run.survived,
        outlasted: run.outlasted,
        ...(run.storms !== undefined ? { storms: run.storms } : {}),
        hits: run.hits,
        cells: run.cells,
        closes: run.closes,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeStormRun(answer).events.length,
        claimedScore: decodeStormRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // One Bolt (boltRev 1 to 3, Action, Dec 2026): the steering log replayed on the stored seed at the stored level.
    case "onebolt": {
      const replayStart = performance.now();
      const run = replayOneboltRun(puzzle.seed, answer, puzzleLevel(puzzle), undefined, puzzle.boltRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.cleared;
      correctCount = run.robots;
      score = run.score;
      extraDetail = {
        boltRev: puzzle.boltRev,
        cleared: run.cleared,
        robots: run.robots,
        total: run.total,
        halls: run.halls,
        hallCount: run.hallCount,
        first: run.first,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeOneboltRun(answer).events.length,
        claimedScore: decodeOneboltRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // All-Rounder (rounderRev 1, Sports, 2 Jan 2027): the thumb's log replayed on the stored seed at the stored level.
    case "allrounder": {
      const replayStart = performance.now();
      const run = replayRounderRun(puzzle.seed, answer, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished && run.marked === run.marks.length;
      correctCount = run.marked;
      score = run.score;
      extraDetail = {
        rounderRev: puzzle.rounderRev,
        finished: run.finished,
        events: run.events,
        marked: run.marked,
        full: run.full,
        sprint: run.marks[0]!,
        long: run.marks[1]!,
        high: run.marks[2]!,
        hammer: run.marks[3]!,
        vault: run.marks[4]!,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeRounderRun(answer).events.length,
        claimedScore: decodeRounderRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Hit Me (hitRev 1, Cards & Board, 27 Dec 2026): the deals and shots replayed on the stored seed at the stored level.
    case "hitme": {
      const replayStart = performance.now();
      const run = replayHitmeRun(puzzle.seed, answer, puzzleLevel(puzzle), undefined, puzzle.hitRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.cleared;
      correctCount = run.killed;
      score = run.score;
      extraDetail = {
        hitRev: puzzle.hitRev,
        cleared: run.cleared,
        killed: run.killed,
        total: run.total,
        goals: run.goals,
        busts: run.busts,
        lives: run.lives,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeHitmeRun(answer).events.length,
        claimedScore: decodeHitmeRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // The Divide (divideRev 1 to 3, Joulz): the swipe log replayed on the stored seed at the stored level.
    case "divide": {
      const replayStart = performance.now();
      const run = replayDivideRun(puzzle.seed, answer, puzzleLevel(puzzle), undefined, puzzle.divideRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.won;
      correctCount = run.beacons;
      score = run.score;
      extraDetail = {
        divideRev: puzzle.divideRev,
        land: run.land,
        pct: run.pct,
        won: run.won,
        cuts: run.cuts,
        beacons: run.beacons,
        chainPts: run.chainPts,
        loops: run.loops.length,
        ...(puzzle.divideRev === 2 ? { deep: run.loops.filter((l) => l.chain > 0).length } : {}),
        ...(puzzle.divideRev >= 3 ? { cages: run.cages, saves: run.saves, biggest: run.biggest } : {}),
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeDivideRun(answer).events.length,
        claimedScore: decodeDivideRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Vertigo (Dec 2026; vertigoRev 2, a race, 22 Dec 2026; 3 the same race; 4 the rolling race, 31 Dec 2026): the steering, hops, boosts and spins are replayed on the stored seed and level; only that scores.
    case "vertigo": {
      const replayStart = performance.now();
      const run = replayVertigoRun(puzzle.seed, answer, puzzle.vertigoRev, puzzle.level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.gems;
      score = run.score;
      const vertigoRace = (puzzle.vertigoRev ?? 1) >= 2;
      if (vertigoRace) storedMs = raceStoredMs(timeLimitMs, run.finishTick);
      extraDetail = {
        vertigoRev: puzzle.vertigoRev ?? 1,
        ...(vertigoRace ? { falls: run.falls, finishTick: run.finishTick ?? 0 } : { gems: run.gems, gemsTotal: run.gemsTotal }),
        coursePct: run.coursePct,
        hops: run.hops,
        // vertigoRev 4 has no boost: its spins, kerb shots and time underneath instead.
        ...(run.roll ? { spins: run.roll.spins, shots: run.roll.shots, unders: run.roll.unders } : { boosts: run.boosts }),
        finished: run.finished,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeVertigoRun(answer).events.length,
        claimedScore: decodeVertigoRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Outpost (outpostRev 1 and 2, Dec 2026): the builds, upgrades, specials and early calls are replayed on the stored seed and level; only that scores.
    case "outpost": {
      const replayStart = performance.now();
      // outpostRev 3 (2 Jan 2027, the forked valleys): the builds, upgrades, sales, Go and the bridge, replayed the same way.
      if (puzzle.outpostRev === OUTPOST_REV_VALLEYS) {
        const run = replayValleysRun(puzzle.seed, answer, puzzle.level);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        isCorrect = run.finished;
        correctCount = run.held;
        score = run.score;
        const sent = decodeValleysRun(answer);
        extraDetail = {
          outpostRev: puzzle.outpostRev,
          held: run.held,
          waves: run.waves,
          clean: run.clean,
          health: run.health,
          coins: run.coins,
          earlyHeld: run.earlyHeld,
          raises: run.raises,
          built: run.built,
          upgrades: run.upgrades,
          finished: run.finished,
          ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: sent.events.length,
          claimedScore: sent.claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      const run = replayOutpostRun(puzzle.seed, answer, puzzle.outpostRev, puzzle.level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.held;
      score = run.score;
      extraDetail = {
        outpostRev: puzzle.outpostRev ?? 1,
        held: run.held,
        waves: run.waves,
        hearts: run.hearts,
        coins: run.coins,
        par: run.par,
        earlyHeld: run.earlyHeld,
        specials: run.specials,
        upgrades: run.upgrades,
        chainHits: run.chainHits,
        freezeHeld: run.freezeHeld,
        finished: run.finished,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeOutpostRun(answer).events.length,
        claimedScore: decodeOutpostRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Circuit Duel (circuitRev 1 to 3, Joulz, Dec 2026): the turn and overdrive log replayed on the stored seed and level.
    case "circuit": {
      const replayStart = performance.now();
      const run = replayCircuitRun(puzzle.seed, answer, puzzleLevel(puzzle), undefined, puzzle.circuitRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = !run.dead && run.state.ended === 1;
      correctCount = run.fresh;
      score = run.score;
      extraDetail = {
        circuitRev: puzzle.circuitRev,
        fresh: run.fresh,
        odFresh: run.odFresh,
        loops: run.loops,
        best: run.best,
        burns: run.burns,
        dead: run.dead,
        ...run.split,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeCircuitRun(answer).events.length,
        claimedScore: decodeCircuitRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Charge & Bank (bankRev 1, Joulz, 18 Dec 2026): the tap log replayed on the stored seed at the stored level.
    case "chargebank": {
      const replayStart = performance.now();
      const run = replayChargebankRun(puzzle.seed, answer, puzzleLevel(puzzle), undefined, puzzle.bankRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.wipes === 0 && run.banked > 0;
      correctCount = run.deposits;
      score = run.score;
      extraDetail = {
        bankRev: puzzle.bankRev,
        banked: run.banked,
        deposits: run.deposits,
        clutches: run.clutches,
        surges: run.surges,
        pressured: run.pressured,
        ...(isCb2(run.state) ? { target: run.state.target, pulsesOn: run.state.on, pulsesNear: run.state.near, pulsesMissed: run.state.missed } : {}),
        ...(isCb4(run.state)
          ? { target: run.state.target, perfects: run.state.perfects, goods: run.state.goods, beatsMissed: run.state.misses, catches: run.state.catches, catchesTried: run.state.tries, topMult: run.state.topMult }
          : {}),
        biggest: run.biggest,
        wipes: run.wipes,
        lostWiped: run.lostWiped,
        lostEnd: run.lostEnd,
        taps: run.taps,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeChargebankRun(answer).events.length,
        claimedScore: decodeChargebankRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Alley Roll (1 Nov 2026) / Ringer (alleyRollRev 2; rev 3, the comeback, at the deal's level): the rolls are replayed
    // on the one lane; only that scores.
    // Alley Roll (1 Nov 2026) / Ringer (alleyRollRev 2): the rolls are replayed on the one lane; only that scores.
    case "alleyroll": {
      const replayStart = performance.now();
      const run = replayAlleyRollRun(puzzle.seed, answer, puzzle.alleyRollRev, (puzzle.alleyRollRev ?? 1) >= 3 ? puzzleLevel(puzzle) : null);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.balls;
      score = run.score;
      extraDetail = {
        alleyRollRev: puzzle.alleyRollRev ?? 1,
        rings: run.rings,
        ...((puzzle.alleyRollRev ?? 1) === 2 ? { gold: run.gold } : {}),
        ...((puzzle.alleyRollRev ?? 1) >= 3 ? { called: run.called, banks: run.banks } : {}),
        pockets: run.pockets,
        streak: run.streak,
        balls: run.balls,
        finished: run.finished,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeAlleyRollRun(answer).events.length,
        claimedScore: decodeAlleyRollRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Downhill (Sports, Dec 2026, downhillRev 1): the lean / push / tuck log replayed on the stored seed and level.
    case "downhill": {
      const replayStart = performance.now();
      const run = replayDownhillRun(puzzle.seed, answer, puzzle.level ?? null, puzzle.downhillRev, puzzle.parAt);
      // downhillRev 2 (22 Dec 2026, the agreed gameplay) on: a race on the adjusted time (a second for each gate missed, two on downhillRev 3 on), which
      // orders the players who finished; short of the finish the score is the way down.
      const race = puzzle.downhillRev >= 2;
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished && (race || run.gates === run.gatesDealt);
      correctCount = run.gates;
      errors = race ? run.missed : run.gatesDealt - run.gates;
      if (race) storedMs = run.finished ? clamp(timeLimitMs - Math.round((run.raceTime * 1000) / 60), 0, timeLimitMs) : 0;
      score = run.score;
      extraDetail = {
        downhillRev: puzzle.downhillRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        gates: run.gates,
        gatesDealt: run.gatesDealt,
        gold: run.gold,
        goldDealt: run.goldDealt,
        poles: run.poles,
        pushes: run.pushes,
        halfPushes: run.halfPushes,
        finished: run.finished,
        time: run.time,
        par: run.par,
        ...(puzzle.downhillRev === 4 ? { clean: run.clean } : {}),
        ...(puzzle.downhillRev >= 5 ? { falls: run.falls, skids: run.skids, lows: run.lows } : {}),
        ...(race ? { missed: run.missed, raceTime: run.raceTime, splits: [...run.splits] } : {}),
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeDownhillRun(answer).events.length,
        claimedScore: decodeDownhillRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Stampede (Action, 27 Dec 2026): the steering log replayed on the stored seed, level and stamp; only that scores.
    case "stampede": {
      const replayStart = performance.now();
      const run = replayStampedeRun(puzzle.seed, answer, puzzle.level ?? null, puzzle.stampedeRev);
      const st = run.state;
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = st.ended === 1;
      correctCount = st.walls;
      errors = st.traps - st.clean;
      score = run.score;
      const log = decodeStampedeRun(answer);
      extraDetail = {
        stampedeRev: puzzle.stampedeRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        won: st.ended === 1,
        why: st.ended,
        walls: st.walls,
        squad: st.n,
        top: st.top,
        gates: st.passed,
        clean: st.clean,
        traps: st.traps,
        men: st.men,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: Math.round((st.endTick || st.tick) / 6) / 10,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: log.events.length,
        claimedScore: log.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Gold Rush (Retro, Dec 2026): the move log replayed on the stored seed and level, by the round's own sim.
    case "goldrush": {
      const replayStart = performance.now();
      if (puzzle.goldrushRev >= 2) {
        // goldrushRev 2 (22 Dec 2026, the surface depot) 3 (23 Dec 2026, the deep dig) and 4 (2 Jan 2027, the signed size): only banked value scores.
        const run = goldrushDepotReplay(puzzle.goldrushRev)(puzzle.seed, answer, puzzle.level ?? null);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        isCorrect = run.complete;
        correctCount = run.gems;
        score = run.score;
        extraDetail = {
          goldrushRev: puzzle.goldrushRev,
          ...(puzzle.level ? { level: puzzle.level } : {}),
          complete: run.complete,
          banked: run.banked,
          trips: run.trips,
          gems: run.gems,
          aboard: run.aboard,
          lostValue: run.lostValue,
          lost: run.lost,
          recoveries: run.recoveries,
          blasts: run.blasts,
          deepest: run.deepest,
          ...(puzzle.goldrushRev >= 3 ? { rows: run.state.rows } : {}),
          ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeGoldrush2Run(answer).events.length,
          claimedScore: decodeGoldrush2Run(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      const run = replayGoldrushRun(puzzle.seed, answer, puzzle.level ?? null);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.escaped;
      correctCount = run.gemsOut;
      score = run.score;
      extraDetail = {
        goldrushRev: puzzle.goldrushRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        escaped: run.escaped,
        why: run.why,
        gemsOut: run.gemsOut,
        valueOut: run.valueOut,
        fullValue: run.fullValue,
        pack: run.pack,
        reached: run.reached,
        lives: run.lives,
        lampLeft: run.lampLeft,
        propsUsed: run.propsUsed,
        blasts: run.blasts,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeGoldrushRun(answer).events.length,
        claimedScore: decodeGoldrushRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Fragile (Speed, fragileRev 1, 27 Dec 2026; 2, 30 Dec): the touch log replayed on the stored seed and level.
    case "fragile": {
      const replayStart = performance.now();
      const run = replayFragileRun(puzzle.seed, answer, puzzle.level ?? null, undefined, puzzle.fragileRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.won;
      correctCount = run.banked;
      errors = run.broken;
      score = run.score;
      const sent = decodeFragileRun(answer);
      extraDetail = {
        fragileRev: puzzle.fragileRev,
        banked: run.banked,
        globes: run.globes,
        broken: run.broken,
        juggled: run.juggled,
        most: run.most,
        why: run.why,
        won: run.won,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: sent.events.length,
        claimedScore: sent.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Bring It Down (Strategy, bringdownRev 1, 27 Dec 2026; 2, 30 Dec): the swipe log replayed on the stored seed and level.
    case "bringdown": {
      const replayStart = performance.now();
      const run = replayBringdownRun(puzzle.seed, answer, puzzle.level ?? null, undefined, puzzle.bringdownRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.won;
      correctCount = run.down;
      errors = run.homesHit;
      score = run.score;
      const sent = decodeBringdownRun(answer);
      extraDetail = {
        bringdownRev: puzzle.bringdownRev,
        down: run.down,
        towers: run.towers,
        charges: run.charges,
        oneCharge: run.oneCharge,
        homesHit: run.homesHit,
        best: run.best,
        why: run.why,
        won: run.won,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: sent.events.length,
        claimedScore: sent.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Touchdown (Retro, Dec 2026, touchdownRev 1 and 2): the slider and thrust log replayed on the stored seed and level.
    case "touchdown": {
      const replayStart = performance.now();
      const run = replayTouchdownRun(puzzle.seed, answer, puzzle.level ?? null, undefined, puzzle.touchdownRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.landedAll;
      correctCount = run.landed;
      score = run.score;
      extraDetail = {
        touchdownRev: puzzle.touchdownRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        landedAll: run.landedAll,
        why: run.why,
        pads: run.pads,
        landed: run.landed,
        fuelPct: run.fuelPct,
        lastVy: run.lastVy,
        lastTilt: run.lastTilt,
        lastOff: run.lastOff,
        crashVy: run.crashVy,
        crashTilt: run.crashTilt,
        ...(puzzle.touchdownRev === 2 ? { perfects: run.perfects, crashes: run.crashes, burntPct: run.burntPct } : {}),
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeTouchdownRun(answer).events.length,
        claimedScore: decodeTouchdownRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Past Lives (Action, pastRev 2, 30 Dec 2026): the target log replayed on the stored seed, level and stamp.
    case "pastlives": {
      const replayStart = performance.now();
      const run = replayPastRun(puzzle.seed, answer, puzzle.level ?? null, undefined, puzzle.pastRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.cells;
      score = run.score;
      extraDetail = {
        pastRev: puzzle.pastRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        finished: run.finished,
        livesDone: run.livesDone,
        lives: run.lives,
        cells: run.cells,
        cellsDealt: run.cellsDealt,
        shields: run.shields,
        shieldsDealt: run.shieldsDealt,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodePastRun(answer).events.length,
        claimedScore: decodePastRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Return to Sender (Action, senderRev 3, 1 Jan 2027): the well's log replayed on the stored seed, level and stamp.
    case "sender": {
      const replayStart = performance.now();
      const run = replaySenderRun(puzzle.seed, answer, puzzle.level ?? null, undefined, puzzle.senderRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.cleared;
      correctCount = run.sunk;
      score = run.score;
      extraDetail = {
        senderRev: puzzle.senderRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        cleared: run.cleared,
        waves: run.waves,
        sunk: run.sunk,
        returned: run.returned,
        ships: run.ships,
        domes: run.domes,
        ...(run.full === undefined ? {} : { full: run.full, best: run.best, blinks: run.blinks, lifts: run.lifts }),
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSenderRun(answer).events.length,
        claimedScore: decodeSenderRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Swallow the Sun (Retro, Dec 2026, swallowRev 1 and 2): the stick's log replayed on the stored seed and level.
    case "swallow": {
      const replayStart = performance.now();
      const run = replaySwallowRun(puzzle.seed, answer, puzzle.level ?? null, undefined, puzzle.swallowRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.sun;
      correctCount = run.eaten;
      score = run.score;
      extraDetail = {
        swallowRev: puzzle.swallowRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        sun: run.sun,
        eaten: run.eaten,
        worlds: run.worlds,
        skims: run.skims,
        bumps: run.bumps,
        cause: run.cause,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSwallowRun(answer).events.length,
        claimedScore: decodeSwallowRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Flail (Retro, Dec 2026, flailRev 1 to 3): the thumb's log replayed on the stored seed, level and stamp.
    case "flail": {
      const replayStart = performance.now();
      const run = replayFlailRun(puzzle.seed, answer, puzzle.level ?? null, undefined, puzzle.flailRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.cleared;
      correctCount = run.killed;
      score = run.score;
      extraDetail = {
        flailRev: puzzle.flailRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        cleared: run.cleared,
        killed: run.killed,
        total: run.total,
        bigs: run.bigs,
        bestSwing: run.bestSwing,
        ...(run.throws ? { throws: run.throws } : {}),
        shields: run.shields,
        maxShields: run.maxShields,
        wave: run.wave,
        cause: run.cause,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeFlailRun(answer).events.length,
        claimedScore: decodeFlailRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Puck Rush (puckRev 1 to 3, Dec 2026): the shots, or the stick's path on puckRev 3, are replayed on the stored seed and level; only that scores.
    case "puckrush": {
      const replayStart = performance.now();
      const run = replayPuckRushRun(puzzle.seed, answer, puzzle.puckRev, puzzle.level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.goals;
      score = run.score;
      extraDetail = {
        puckRev: puzzle.puckRev ?? 1,
        goals: run.goals,
        beats: run.beats,
        shots: run.shots,
        saves: run.saves,
        target: run.target,
        finished: run.finished,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodePuckRushRun(answer).events.length,
        claimedScore: decodePuckRushRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // The Reactor (19 Dec 2026): the deal is rebuilt from the stored seed and level and the run replayed; only that scores.
    case "reactor": {
      const replayStart = performance.now();
      const run = replayReactorRun(puzzle.seed, answer, puzzle.reactorRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.cleanAlarms;
      score = run.score;
      extraDetail = {
        reactorRev: puzzle.reactorRev ?? 1,
        out: run.out,
        od: run.od,
        inBand: run.inBand,
        systems: run.systems,
        alarms: run.alarms,
        cleanAlarms: run.cleanAlarms,
        meltdown: run.meltdown,
        finished: run.finished,
        ...((puzzle.reactorRev ?? 1) >= 3 ? { cuts: run.cuts } : {}),
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeReactorRun(answer).events.length,
        claimedScore: decodeReactorRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Slipstream (Sports, Dec 2026): the ride log replayed on the stored seed, level and slipstreamRev.
    case "slipstream": {
      const replayStart = performance.now();
      const run = replaySlipstreamRun(puzzle.seed, answer, puzzle.level ?? null, puzzle.slipstreamRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished && run.beaten === run.rivals;
      correctCount = run.beaten;
      errors = run.rivals - run.beaten;
      score = run.score;
      extraDetail = {
        slipstreamRev: puzzle.slipstreamRev,
        ...(puzzle.level ? { level: puzzle.level } : {}),
        place: run.place,
        beaten: run.beaten,
        rivals: run.rivals,
        draftTicks: run.draftTicks,
        slingshots: run.slingshots,
        swoops: run.swoops,
        covers: run.covers,
        finished: run.finished,
        time: run.time,
        par: run.par,
        ...Object.fromEntries(run.parts.map((p) => [`part_${p.key}`, p.points])),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSlipstreamRun(answer).events.length,
        claimedScore: decodeSlipstreamRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Five Hands (31 Oct 2026): the deck is shuffled from the stored seed and the run replayed; only that scores.
    case "fivehands": {
      const replayStart = performance.now();
      const fhLevel = levelOfDeal(puzzle);
      const run = replayFiveHandsRun(puzzle.seed, answer, puzzle.fiveHandsRev, fhLevel);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.made;
      score = run.score;
      extraDetail = {
        fiveHandsRev: puzzle.fiveHandsRev ?? 1,
        total: run.total,
        made: run.made,
        placed: run.placed,
        // fiveHandsRev 3: the bonus column picked (−1 none) and its hand; total includes its points.
        ...((puzzle.fiveHandsRev ?? 1) >= 3 ? { column: run.column, columnPoints: run.columnPoints, columnHand: run.columnHand } : {}),
        // Practice challenges (wave 2 C1b, display data only): the best column on the run's table (null until every row is complete).
        ...((puzzle.fiveHandsRev ?? 1) >= 3 ? { bestColumnPoints: fiveHandsBestColumnPoints(run.state) } : {}),
        ...(fhLevel ? { level: fhLevel, hints: run.state.hints ?? 0 } : {}),
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeFiveHandsRun(answer).events.length,
        claimedScore: decodeFiveHandsRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      // The replay result carries no stamp: the reveal reads the stored fiveHandsRev and column from these fields.
      revealRun = { ...run, ...extraDetail };
      break;
    }
    // Pyramid (1 Nov 2026): the deal is built from the stored seed and the run replayed; only that scores.
    case "pyramid": {
      const replayStart = performance.now();
      const pyLevel = levelOfDeal(puzzle);
      const run = replayPyramidRun(puzzle.seed, answer, puzzle.pyramidRev, pyLevel);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.removed;
      score = run.score;
      extraDetail = {
        pyramidRev: puzzle.pyramidRev ?? 1,
        removed: run.removed,
        ...(pyLevel ? { level: pyLevel, hints: run.state.hints ?? 0 } : {}),
        ppPairs: run.ppPairs,
        kings: run.kings,
        finished: run.finished,
        finishSeconds: run.finishSeconds,
        undos: run.undos,
        resets: run.resets,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodePyramidRun(answer).events.length,
        claimedScore: decodePyramidRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Golf Solitaire (1 Nov 2026): the bank deal is the stored seed; the run is replayed and only that scores.
    case "golfsol": {
      const replayStart = performance.now();
      const run = replayGolfSolRun(puzzle.seed, answer, puzzle.golfSolRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.cleared;
      score = run.score;
      extraDetail = {
        golfSolRev: puzzle.golfSolRev ?? 1,
        cleared: run.cleared,
        runs: run.runs,
        bestRun: run.bestRun,
        stockLeft: run.stockLeft,
        finished: run.finished,
        finishSeconds: run.finishSeconds,
        undos: run.undos,
        resets: run.resets,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeGolfSolRun(answer).events.length,
        claimedScore: decodeGolfSolRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Rummy Rush (Dec 2026, rummyRev 1): the level's bank deal from the stored seed; the move log is replayed and only that scores.
    case "rummy": {
      const replayStart = performance.now();
      const run = replayRummyRun(puzzle.seed, answer, puzzle.rummyRev, puzzle.level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      const graded = gradeRummyAnswer(puzzle, answer, run);
      isCorrect = graded.isCorrect;
      correctCount = graded.correctCount;
      score = graded.score;
      extraDetail = graded.extra;
      break;
    }
    // Night Shift (Dec 2026, shiftRev 1): the floors are built from the stored seed and the run replayed; only that scores.
    case "nightshift": {
      const replayStart = performance.now();
      const run = replayNightshiftRun(puzzle.seed, answer, puzzle.level, undefined, puzzle.shiftRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      const graded = gradeNightshiftAnswer(puzzle, answer, run);
      isCorrect = graded.isCorrect;
      correctCount = graded.correctCount;
      score = graded.score;
      extraDetail = graded.extra;
      break;
    }
    // Muggins (1 Nov 2026): the tiles are dealt from the stored seed and the run replayed; only that scores.
    case "muggins": {
      const replayStart = performance.now();
      const run = replayMugginsRun(puzzle.seed, answer, puzzle.mugginsRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.finished;
      correctCount = run.plays;
      score = run.score;
      extraDetail = {
        mugginsRev: puzzle.mugginsRev ?? 1,
        points: run.points,
        bigs: run.bigs,
        plays: run.plays,
        handLeft: run.handLeft,
        finished: run.finished,
        finishSeconds: run.finishSeconds,
        undos: run.undos,
        resets: run.resets,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeMugginsRun(answer).events.length,
        claimedScore: decodeMugginsRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Cards & Board (30 Oct 2026): the board is dealt from the stored seed and the run replayed; only that scores.
    case "minesweeper": {
      const replayStart = performance.now();
      const run = replayMinesweeperRun(puzzle.seed, answer, puzzle.minesRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.cleared;
      correctCount = run.revealed - run.opening;
      score = run.score;
      extraDetail = {
        minesRev: puzzle.minesRev ?? 1,
        revealed: run.revealed,
        opening: run.opening,
        safe: minesSafeFor(puzzle.minesRev),
        hits: run.hits,
        flags: run.flags,
        chords: run.chords,
        cleared: run.cleared,
        clearedSeconds: run.clearedSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeMinesweeperRun(answer).events.length,
        claimedScore: decodeMinesweeperRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "mahjong": {
      const replayStart = performance.now();
      const mjLevel = levelOfDeal(puzzle);
      const run = replayMahjongRun(puzzle.seed, answer, puzzle.mahjongRev, mjLevel);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.cleared;
      correctCount = run.pairs;
      score = run.score;
      extraDetail = {
        mahjongRev: puzzle.mahjongRev ?? 1,
        pairs: run.pairs,
        ...(mjLevel ? { level: mjLevel, hints: run.state.hints ?? 0, of: run.state.face.length / 2 } : {}),
        // mahjongRev 6 and 7: no Shuffle; the bridges lifted of the deal's, and the undos.
        ...(run.state.bridges ? { of: run.state.face.length / 2, bridges: run.state.bridges.length, bridgesLifted: run.state.bridges.length - mahjongBridgesLeft(run.state), undos: run.state.undos ?? 0 } : { shuffles: run.shuffles }),
        misses: run.misses,
        cleared: run.cleared,
        clearedSeconds: run.clearedSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeMahjongRun(answer).events.length,
        claimedScore: decodeMahjongRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "rally": {
      const replayStart = performance.now();
      const run = replayRallyRun(puzzle.seed, answer, puzzle.rallyRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived;
      correctCount = run.hits;
      score = run.score;
      extraDetail = {
        hits: run.hits,
        goldHits: run.goldHits,
        targetHits: run.targetHits,
        rallyRev: run.rallyRev,
        // rallyRev 10 (expansion E9): the gold bonus targets struck, for the reveal.
        // rallyRev 12 (the arcade scoring standard): 5 a target (6 before).
        // rallyRev 14 (D5's ladder): the targets part's own points (rallyBonusPartPoints; per target as before on every older stamp).
        ...(run.state.exp && !run.state.atk ? { bonusHits: rallyBonusCount(run.state), bonusPts: rallyBonusPartPoints(run.state) } : {}),
        // rallyRev 16 (the Retro redesign's placement scoring): the placements, their points and the best streak.
        ...(run.state.place && !run.state.atk ? { corners: run.state.corners ?? 0, placePts: run.state.placePts ?? 0, bestStreak: run.state.bestStreak ?? 0 } : {}),
        // rallyRev 17 (setups and finishes): the attack's counts and the blue balls left.
        ...(run.state.atk ? { setups: run.state.atk.setups, standards: run.state.atk.standards, difficults: run.state.atk.difficults, missedFinishes: run.state.atk.missed, lives: run.state.lives ?? 0 } : {}),
        paddleWidth: run.paddleWidth,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeRallyRun(answer).events.length,
        claimedScore: decodeRallyRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "steady": {
      const replayStart = performance.now();
      const run = replaySteadyRun(puzzle.seed, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.clean;
      correctCount = run.points;
      score = run.score;
      extraDetail = {
        distance: run.distance,
        metres: run.metres,
        points: run.points,
        touches: run.touches,
        width: run.width,
        clean: run.clean,
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSteadyRun(answer).events.length,
        claimedScore: decodeSteadyRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "slice": {
      const replayStart = performance.now();
      const run = replaySliceRun(puzzle.seed, answer, puzzle.sliceRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.bombsHit === 0;
      correctCount = run.slices;
      score = run.score;
      extraDetail = {
        slices: run.slices,
        totalDiscs: run.totalDiscs,
        bestMult: run.bestMult,
        bonuses: run.bonuses,
        bombsHit: run.bombsHit,
        ...(run.mayoOn ? { mayo: run.mayo } : {}),
        // Practice challenges (wave 2 C1b, display data only): golden fruit sliced against golden fruit dealt (sliceRev 11+).
        ...(run.state.v11 ? { goldenSliced: run.state.golds ?? 0, goldenDealt: run.state.goldDealt ?? SLICE_V9_GOLDS } : {}),
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSliceRun(answer).events.length,
        claimedScore: decodeSliceRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "bubble": {
      const replayStart = performance.now();
      const run = replayBubbleRun(puzzle.seed, answer, puzzle.bubbleRev, (puzzle as { level?: unknown }).level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.cleared;
      correctCount = run.popped + run.dropped;
      score = run.score;
      extraDetail = {
        popped: run.popped,
        dropped: run.dropped,
        shots: run.shots,
        bubblesLeft: run.bubblesLeft,
        ...(puzzle.bubbleRev ? { bubbleRev: puzzle.bubbleRev, jokers: run.jokers, bombs: run.bombs, lines: run.lines } : {}),
        // bubbleRev 11 (the arcade scoring standard): the scored features' counts.
        ...(run.state.std && !run.state.roots ? { chests: run.state.chests ?? 0, banks: run.state.banks ?? 0, combos: run.state.combos ?? 0 } : {}),
        // bubbleRev 16 (coral roots): the chests, the swaps and the reef's own bubbles still up.
        ...(run.state.roots ? { chests: run.state.chests ?? 0, swaps: run.state.swaps ?? 0, reefLeft: (run.state.origTotal ?? 0) - (run.state.origCleared ?? 0) } : {}),
        startCount: run.state.startCount,
        cleared: run.cleared,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBubbleRun(answer).events.length,
        claimedScore: decodeBubbleRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "beat": {
      const replayStart = performance.now();
      const run = replayBeatRun(puzzle.seed, answer, puzzle.beatRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.clean;
      correctCount = run.hits;
      score = run.score;
      extraDetail = {
        hits: run.hits,
        noteCount: run.noteCount,
        perfect: run.perfect,
        good: run.good,
        ok: run.ok,
        misses: run.misses,
        strays: run.strays,
        maxCombo: run.maxCombo,
        holds: run.holds,
        holdsDone: run.holdsDone,
        swipes: run.swipes,
        swipesHit: run.swipesHit,
        clean: run.clean,
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        // beatRev 11 (the arcade scoring standard): the core measure and each feature against the song's own count.
        // beatRev 16: the track and each choice (1 Standard, 2 Advanced, 3 let go by), and the notes of the taken branches hit Perfect.
        ...(run.state.song ? { beatRev: puzzle.beatRev, track: run.state.song.track, advanced: run.state.song.picks.filter((p) => p === SONG_GOLD).length, choicesMissed: run.state.song.picks.filter((p) => p === SONG_LET_GO).length, choicePoints: beatSongPoints(run.state).choices, fevers: run.state.fevers ?? 0, maxStreak: run.state.maxStreak ?? 0 } : {}),
        ...(run.state.std && !run.state.song ? { beatRev: puzzle.beatRev, accuracy: beatAccuracy(run.state), fevers: run.state.fevers ?? 0, goldsHit: run.state.goldsHit ?? 0, golds: beatFeatureCounts(run.state).golds, doublesDone: run.state.doublesDone ?? 0, doubles: beatFeatureCounts(run.state).doubles, maxStreak: run.state.maxStreak ?? 0 } : {}),
        inputs: decodeBeatRun(answer).events.length,
        claimedScore: decodeBeatRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "whack": {
      const replayStart = performance.now();
      const run = replayWhackRun(puzzle.seed, answer, puzzle.whackRev, puzzle.bonkLevel);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.perfect;
      correctCount = run.hits;
      errors = run.wrong;
      score = run.score;
      extraDetail = {
        hits: run.hits,
        totalTargets: run.totalTargets,
        wrong: run.wrong,
        bombs: run.bombs,
        empty: run.empty,
        taps: run.taps,
        perfect: run.perfect,
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeWhackRun(answer).events.length,
        claimedScore: decodeWhackRun(answer).claimedScore,
        // whackRev 3 (depth to 200): the base, the gold combo and the diamonds, stored for the reveal.
        ...(run.state.dp ? { depth: whackDepthDetail(run.state) } : {}),
        ...(run.state.ag ? { agreed: whackAgreedDetail(run.state) } : {}),
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "tendrop": {
      const replayStart = performance.now();
      const run = replayTenDropRun(puzzle.seed, answer, puzzle.tenRev, tenStagesOf(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.perfect;
      correctCount = run.cleared;
      errors = run.resets;
      score = run.score;
      extraDetail = {
        cleared: run.cleared,
        resets: run.resets,
        refused: run.refused,
        taps: run.taps,
        perfect: run.perfect,
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeTenDropRun(answer).events.length,
        claimedScore: decodeTenDropRun(answer).claimedScore,
        // tenRev 4: tens made by the gold tile (absent on older revisions).
        ...(run.goldTens !== undefined ? { goldTens: run.goldTens } : {}),
        // tenRev 9: the actions, their par and the two bonus parts.
        ...(run.actions !== undefined
          ? { targets: tdTargetsOf(run.state), actions: run.actions, clears: run.clears, parTiles: run.parTiles, speedPoints: run.speedPoints, efficiencyPoints: run.efficiencyPoints }
          : {}),
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "wordfall": {
      ensureWordfallDict();
      const replayStart = performance.now();
      const run = replayWordfallRun(puzzle.seed, answer, puzzle.wordfallRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.finished;
      correctCount = run.words;
      errors = run.invalid;
      score = run.score;
      const sent = decodeWordfallRun(answer, puzzle.wordfallRev);
      extraDetail = {
        points: run.points,
        par: run.par,
        words: run.words,
        cleared: run.cleared,
        invalid: run.invalid,
        submits: run.submits,
        taps: run.taps,
        longest: run.longest,
        best: run.best,
        overflow: run.overflow,
        survived: run.survived,
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        wordfallRev: puzzle.wordfallRev ?? 1,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: sent.events.length,
        claimedScore: sent.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Landing Lights (landingRev 1, Dec 2026): the drag log replayed on the sim against the stored arrival schedule; the
    // landings, close calls, diversions and any touch are the replay's own, scored on the arcade standard.
    case "landing": {
      const replayStart = performance.now();
      const run = replayLandingRun(puzzle, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.survived && run.pts >= run.goal;
      correctCount = run.landed;
      errors = run.close + run.diverted + (run.crashed ? 1 : 0);
      score = run.score;
      const sent = decodeLandingRun(answer);
      extraDetail = {
        landingRev: puzzle.landingRev,
        level: puzzle.level,
        landed: run.landed,
        pts: run.pts,
        goal: run.goal,
        fuelLanded: run.fuelLanded,
        close: run.close,
        diverted: run.diverted,
        crashed: run.crashed,
        survived: run.survived,
        parts: run.parts,
        // landingRev 2: the most planes in the air, the seconds with seven or more, and each near miss.
        ...(run.traffic ? { traffic: run.traffic } : {}),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: sent.events.length,
        claimedScore: sent.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // One Match (oneMatchRev 1 to 3): the match and the loose bomb replayed against the stored boards; a win is 150 or more
    // (docs/arcade-standard/onematch.md).
    case "onematch": {
      const replayStart = performance.now();
      const run = replayOneMatchRun(puzzle, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.score >= WIN_SCORE;
      correctCount = run.blown;
      errors = run.of - run.blown;
      score = run.score;
      const sent = decodeOneMatchRun(answer);
      extraDetail = {
        oneMatchRev: puzzle.oneMatchRev,
        level: puzzle.level,
        blown: run.blown,
        of: run.of,
        sweeps: run.sweeps,
        boardCount: run.boardCount,
        board: run.board,
        parts: run.parts,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: sent.events.length,
        claimedScore: sent.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    // Tight Fit (tightFitRev 1 to 3): the turns and charges replayed against the stored walls; a win is the end of the
    // tunnel with a shield left (docs/arcade-standard/tightfit.md).
    case "tightfit": {
      const replayStart = performance.now();
      const run = replayTightFitRun(puzzle, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.won;
      correctCount = run.passed;
      errors = run.met.length - run.passed;
      score = run.score;
      const sent = decodeTightFitRun(answer);
      extraDetail = {
        tightFitRev: puzzle.tightFitRev,
        level: puzzle.level,
        passed: run.passed,
        neat: run.neat,
        wallCount: run.wallCount,
        shields: run.shields,
        won: run.won,
        met: run.met,
        parts: run.parts,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: sent.events.length,
        claimedScore: sent.claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "clayshoot": {
      const replayStart = performance.now();
      const run = replayClayRun(puzzle.seed, answer, puzzle.clayRev, puzzle.pullLevel);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.perfect;
      correctCount = run.hits;
      errors = run.missed;
      score = run.score;
      extraDetail = {
        hits: run.hits,
        orangeHits: run.orangeHits,
        goldHits: run.goldHits,
        birdHits: run.birdHits,
        birdTotal: run.birdTotal,
        missed: run.missed,
        shots: run.shots,
        total: run.total,
        perfect: run.perfect,
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        // clayRev 4: the stored empty-shot cost, so the reveal never recomputes it.
        ...(clayChargesEmptyShots(puzzle.clayRev)
          ? (() => {
              const emptyShots = clayEmptyShots(run.shots, run.hits, run.birdHits);
              return { emptyShots, emptyShotCost: clayEmptyShotCost(emptyShots, puzzle.clayRev) };
            })()
          : {}),
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeClayRun(answer).events.length,
        claimedScore: decodeClayRun(answer).claimedScore,
        // clayRev 9 (depth to 200): the base, the doubles and the hit streak, stored for the reveal.
        ...(run.state.dp ? { depth: clayDepthDetail(run.state) } : {}),
        // clayRev 14 (the agreed gameplay): the three parts, the wasted shots, and the pairs and triples hit whole (worth
        // nothing in themselves; a practice challenge reads them).
        ...(run.state.ag
          ? {
              emptyShots: clayOffShots(run.state),
              agreed: clayAgreedDetail(run.state),
              depth: { doublesHit: clayDoublesHit(run.state), doublesTotal: run.state.ag.groups.filter((g) => g.length > 1).length },
            }
          : {}),
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "wavefront": {
      const replayStart = performance.now();
      const run = replayWavefrontRun(puzzle.seed, answer, puzzle.wavRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.state.ended === 1;
      correctCount = run.shapesDown;
      score = run.score;
      extraDetail = {
        wave: run.wave,
        shapesDown: run.shapesDown,
        saucers: run.saucers,
        armourHits: run.armourHits,
        wavesCleared: run.wavesCleared,
        ...(puzzle.wavRev ? { wavRev: puzzle.wavRev, bossHits: run.bossHits, bossKilled: run.bossKilled, rammed: run.rammed } : {}),
        // wavRev 19: each boss's hits dealt, and how the run ended.
        ...(run.state.fleet ? { gunship: run.state.fleet.dmg[3], gunshipOf: run.state.fleet.tot[3], mothership: run.state.fleet.dmg[6], mothershipOf: run.state.fleet.tot[6], breached: run.state.fleet.breached, turned: run.state.fleet.turned } : {}),
        // wavRev 20: lives lost (its levels start with different numbers of them).
        ...(run.state.fleet?.lost ? { livesLost: run.state.fleet.lost.reduce((a, b) => a + b, 0) } : {}),
        lives: run.lives,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeWavefrontRun(answer).events.length,
        claimedScore: decodeWavefrontRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "bastion": {
      if (isBastionValley(puzzle.bastionRev)) {
        // bastionRev 8 (22 Dec 2026, River Valley): armour destroyed and the base's health, from the server's replay alone.
        const replayStart = performance.now();
        const run = replayBastionValleyRun(puzzle.seed, answer, puzzleLevel(puzzle), puzzle.bastionRev);
        const decoded = decodeBastionValleyRun(answer);
        revealRun = run as unknown as typeof revealRun;
        arcadeDiag = buildArcadeDiag(puzzle.type, run as unknown as Parameters<typeof buildArcadeDiag>[1], answer, performance.now() - replayStart);
        if (arcadeDiag.replayMs > 500) console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
        isCorrect = run.score > 0;
        correctCount = run.kills;
        score = run.score;
        extraDetail = {
          bastionRev: puzzle.bastionRev,
          std: true,
          ...Object.fromEntries(run.parts.map((part) => [`part_${part.key}`, part.points])),
          destroyedHp: run.destroyedHp,
          armour: run.armour,
          kills: run.kills,
          tanks: run.tanks,
          cut: run.cut,
          silenced: run.silenced,
          fast: run.fast,
          shots: run.shots,
          hits: run.hits,
          health: run.health,
          wave: run.wave,
          fell: run.fell,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decoded.events.length,
          claimedScore: decoded.claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      if (isBastionTank(puzzle.bastionRev)) {
        // bastionRev 2 (1 Nov 2026): the tank-defence shooter on the arcade scoring standard; the server's replay alone
        // scores, and the stored extra carries each part's points (numbers only) for the reveal.
        const replayStart = performance.now();
        const run = replayBastionTankRun(puzzle.seed, answer, puzzle.bastionRev, puzzleLevel(puzzle));
        const decoded = decodeBastionTankRun(answer);
        revealRun = run as unknown as typeof revealRun;
        arcadeDiag = buildArcadeDiag(puzzle.type, run as unknown as Parameters<typeof buildArcadeDiag>[1], answer, performance.now() - replayStart);
        if (arcadeDiag.replayMs > 500) console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
        isCorrect = run.score > 0;
        correctCount = run.kills;
        score = run.score;
        extraDetail = {
          bastionRev: puzzle.bastionRev,
          std: true,
          ...Object.fromEntries(run.parts.map((part) => [`part_${part.key}`, part.points])),
          destroyedHp: run.destroyedHp,
          kills: run.kills,
          weak: run.weak,
          fast: run.fast,
          ...(run.drones ? { drones: run.drones } : {}),
          jams: run.jams,
          shots: run.shots,
          hits: run.hits,
          base: run.base,
          wave: run.wave,
          fell: run.fell,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decoded.events.length,
          claimedScore: decoded.claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      const replayStart = performance.now();
      const run = replayBastionRun(puzzle.seed, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.state.ended === 1;
      correctCount = run.destroyed;
      score = run.score;
      extraDetail = {
        destroyed: run.destroyed,
        health: run.health,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBastionRun(answer).events.length,
        claimedScore: decodeBastionRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "rooftop": {
      const replayStart = performance.now();
      const run = replayRooftopRun(puzzle.seed, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.state.ended === 1;
      correctCount = Math.floor(run.survivedSeconds);
      score = run.score;
      extraDetail = {
        survivedSeconds: run.survivedSeconds,
        survived: run.survived,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeRooftopRun(answer).events.length,
        claimedScore: decodeRooftopRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "flip": {
      if ((puzzle.flipRev ?? 0) >= FLIP_REV_RACE) {
        // flipRev 19 (1 Jan 2027, the lava sprint): the stored cave at the stored level; only the server's replay scores.
        const replayStart = performance.now();
        const run = replayFlipRaceRun(puzzle.seed, answer, puzzleLevel(puzzle), puzzle.best);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        if (arcadeDiag.replayMs > 500)
          console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
        const s = run.state;
        isCorrect = run.finished;
        correctCount = run.way;
        score = run.score;
        extraDetail = {
          flipRev: puzzle.flipRev,
          finished: run.finished,
          raceSeconds: run.raceSeconds,
          way: run.way,
          hits: s.hits,
          lates: s.lates,
          slides: s.slides,
          smashes: s.smashes,
          coursePts: run.coursePts,
          timePts: run.timePts,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeFlipRaceRun(answer).events.length,
          claimedScore: decodeFlipRaceRun(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      const replayStart = performance.now();
      const run = replayFlipRun(puzzle.seed, answer, puzzle.flipRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.state.ended === 1;
      correctCount = Math.floor(run.survivedSeconds);
      score = run.score;
      extraDetail = {
        survivedSeconds: run.survivedSeconds,
        survived: run.survived,
        ...(run.starsTotal > 0 ? { stars: run.stars, starsTotal: run.starsTotal } : {}),
        // flipRev 8 (the expansion): the features' counts and the skill points paid.
        ...(run.sweetsTotal > 0 ? { trailStars: run.trailStars, trailTotal: run.trailTotal, combos: run.combos, saves: run.saves, sweets: run.sweets, sweetsTotal: run.sweetsTotal, skill: run.skill } : {}),
        // flipRev 16 (the cave of gates): the clean gates, the gold landings and the longest run of clean gates.
        ...(run.cave ? { clean: run.clean, golds: run.golds, streak: run.streak, ...(run.runs !== undefined ? { runs: run.runs } : {}) } : {}),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeFlipRun(answer).events.length,
        claimedScore: decodeFlipRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "junction": {
      const replayStart = performance.now();
      const run = replayJunctionRun(puzzle.seed, answer, puzzle.junctionRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.state.ended === 1;
      correctCount = run.cleared;
      score = run.score;
      extraDetail = {
        cleared: run.cleared,
        gaveUp: run.gaveUp,
        ambThrough: run.ambThrough,
        ambStopped: run.ambStopped,
        total: run.total,
        ...(puzzle.junctionRev ? { junctionRev: puzzle.junctionRev, busCleared: run.busCleared, diagCleared: run.diagCleared } : {}),
        survived: run.survived,
        survivedSeconds: run.survivedSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeJunctionRun(answer).events.length,
        claimedScore: decodeJunctionRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "inkbridge": {
      const replayStart = performance.now();
      const run = replayInkBridgeRun(puzzle.seed, answer, puzzle.inkRev, (puzzle as { level?: unknown }).level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.levels >= run.total;
      correctCount = run.levels;
      score = run.score;
      extraDetail = {
        levels: run.levels,
        total: run.total,
        fails: run.fails,
        stars: run.stars,
        starLevels: run.starLevels,
        // inkRev 10 (x200): trick shots, silver coins and the shamrock (older rounds store none of these).
        ...(run.cloudLevels ? { tricks: run.tricks, cloudLevels: run.cloudLevels, silver: run.silver, silverTotal: run.silverTotal, shamrock: run.shamrock } : {}),
        // inkRev 13: the clovers on offer (the potted ones are `shamrock`) and the levels potted within their ink par.
        ...(run.cloverTotal ? { cloverTotal: run.cloverTotal, parLevels: run.parLevels } : {}),
        // inkRev 19 and 20 (flexible ink): no clovers; the levels potted within their ink par.
        ...(run.state.flex ? { inkRev: run.rev, parLevels: run.parLevels } : {}),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeInkBridgeRun(answer).events.length,
        claimedScore: decodeInkBridgeRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "burst": {
      const replayStart = performance.now();
      const run = replayBurstRun(puzzle.seed, answer, puzzle.burstRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.state.ended === 1;
      correctCount = run.cleared;
      score = run.score;
      extraDetail = {
        wave: run.wave,
        hits: run.hits,
        cleared: run.cleared,
        lives: run.lives,
        livesLost: run.livesLost,
        ...(puzzle.burstRev ? { burstRev: puzzle.burstRev, freezes: run.freezes } : {}),
        // burstRev 8 (expansion E9): clean waves, golden atoms and the features' points, for the reveal.
        // burstRev 9 (phone-test notes): waves cleared with a time bonus, golden atoms and the features' points.
        // burstRev 10 (the arcade scoring standard): each part's points, golden atoms of the five dealt, and whether all five waves were cleared.
        // burstRev 18 (splits and fusions): each part's points, the fusions and shields, and the beams.
        ...(run.state.fu ? (() => { const fu = run.state.fu, [core, speed, accuracy, kept] = burstFusionParts(run.state)!; const sum = (list: number[]) => list.reduce((a, b) => a + b, 0); return { core: core!.points, speedPts: speed!.points, accuracyPts: accuracy!.points, ...(kept ? { livesPts: kept.points } : {}), fusions: fu.fusions, shields: fu.shields, beamsHit: sum(fu.landed), beamsMissed: sum(fu.missed), done: run.state.done ?? 0 }; })() :
        run.state.std ? (() => { const p = burstStdParts(run.state); return { quickWaves: run.state.quickWaves ?? 0, goldens: burstGoldenCount(run.state), goldensDealt: BURST_V10_GOLDENS, atoms: p.atoms, core: p.core, clearPts: p.clear, goldPts: p.gold, lifeCost: p.lives, ...(run.state.aim ? { missCost: p.misses, wastedBeams: run.state.whiffs ?? 0 } : {}), done: run.state.done ?? 0, skill: p.clear + p.gold }; })() : run.state.carry ? { quickWaves: run.state.quickWaves ?? 0, goldens: burstGoldenCount(run.state), skill: burstCarryBonus(run.state).total } : run.state.exp ? { cleanWaves: run.state.cleanWaves ?? 0, goldens: burstGoldenCount(run.state), skill: burstCleanBonus(run.state).total } : {}),
        survived: run.survived,
        survivedSeconds: run.survivedSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBurstRun(answer).events.length,
        claimedScore: decodeBurstRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "orbit": {
      const replayStart = performance.now();
      const run = replayOrbitRun(puzzle.seed, answer, puzzle.orbitRev, puzzle.planets, puzzle.holes, puzzle.extras, undefined, puzzle.level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      // orbitRev 20 (the race to the sun): finished is the sun, ranked by the tick it was reached on.
      isCorrect = run.race ? run.race.finishTick !== null : run.state.ended === 1;
      if (run.race) storedMs = raceStoredMs(timeLimitMs, run.race.finishTick);
      correctCount = run.passed;
      score = run.score;
      extraDetail = {
        passed: run.passed,
        captured: run.captured,
        jumps: "jumps" in run ? run.jumps : 0,
        skipped: "skipped" in run ? run.skipped : 0,
        finished: run.finished,
        secondsLeft: run.secondsLeft,
        total: run.total,
        survived: run.survived,
        survivedSeconds: run.survivedSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeOrbitRun(answer).events.length,
        claimedScore: decodeOrbitRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
        // orbitRev 12 (the expansion to 200): the features the run took, as flat numbers.
        ...(run.xp ? { dust: run.xp.dust, dustTotal: run.xp.dustTotal, slings: run.xp.slings, slingsTotal: run.xp.slingsTotal, threads: run.xp.threads, threadsTotal: run.xp.threadsTotal, perfect: run.xp.perfect } : {}),
        ...(run.race ? { finishTick: run.race.finishTick ?? 0, crashes: run.race.crashes, misses: run.race.misses, passedBy: run.race.passedBy } : {}),
        // orbitRev 17 (the lost flight): how many flights ended as lost (display only; the score never reads it).
        ...((run.state as { lost?: number }).lost ? { lostFlights: (run.state as { lostFlights?: number }).lostFlights ?? 0 } : {}),
      };
      break;
    }
    case "snip": {
      const replayStart = performance.now();
      const run = replaySnipRun(puzzle.seed, answer, puzzle.snipRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      // snipRev 11 (the 200-point expansion) scores to 200: a perfect run is 200; older revisions keep 150.
      isCorrect = run.score >= (puzzle.snipRev === SNIP_REV_EXPAND ? SNIP_X_MAX : 150);
      correctCount = run.eaten;
      score = run.score;
      extraDetail = {
        eaten: run.eaten,
        stars: run.stars,
        levels: run.levels,
        cuts: run.cuts,
        // snipRev 11: the courses' fruit, levels fed, golden apples, par levels, par-time levels and credit, second leaves, skill paid.
        ...(run.state.course
          ? {
              snipRev: puzzle.snipRev,
              fruits: run.state.fruitsDealt ?? 0,
              cleared: run.state.cleared ?? 0,
              golden: run.state.golden ?? 0,
              parLevels: run.state.parLevels ?? 0,
              quickLevels: run.state.quickLevels ?? 0,
              quickTicks: run.state.quickTicks ?? 0,
              stars2: run.state.stars2 ?? 0,
              strokes: run.state.strokes ?? 0,
              skill: snipFeatureBonus(run.state),
            }
          : {}),
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSnipRun(answer).events.length,
        claimedScore: decodeSnipRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "swing": {
      if ((puzzle.swingRev ?? 0) >= SWING_REV_FOREST) {
        // swingRev 24 (2 Jan 2027, the race through the forest): the stored course at the stored level; only the server's replay scores.
        const replayStart = performance.now();
        const run = replayGrapplerRun(puzzle.seed, answer, puzzleLevel(puzzle), puzzle.best), s = run.state;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        if (arcadeDiag.replayMs > 500)
          console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
        isCorrect = run.finished;
        storedMs = raceStoredMs(timeLimitMs, run.finished ? s.done : null);
        correctCount = run.share;
        score = run.score;
        const log = decodeGrapplerRun(answer);
        extraDetail = {
          swingRev: puzzle.swingRev,
          finishTick: s.done,
          permille: grPermille(s),
          falls: s.falls,
          caught: s.birds,
          restarts: s.falls,
          bestStreak: run.bestStreak,
          // (streakBlocks: whole runs of eight catches without a fall, as the older stamps' results count them.)
          streakBlocks: Math.trunc(run.bestStreak / 8),
          catches: s.catches,
          high: s.high,
          overs: s.overs,
          kicks: s.kicks,
          leaps: s.leaps,
          coursePts: run.coursePts,
          timePts: run.timePts,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: log.events.length,
          claimedScore: log.claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        // The reveal reads its counts from these fields.
        revealRun = { ...run, ...extraDetail };
        break;
      }
      const replayStart = performance.now();
      // (swingRev 18's levels: the stored level's course and rules; Normal exactly as before.)
      const run = replaySwingRun(puzzle.seed, answer, puzzle.swingRev, undefined, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      // swingRev 21 (the race through the jungle): finished is over the line, ranked by the tick it was crossed on.
      isCorrect = run.race ? run.race.finishTick !== null : run.state.ended === 1;
      if (run.race) storedMs = raceStoredMs(timeLimitMs, run.race.finishTick);
      correctCount = run.metres;
      score = run.score;
      extraDetail = {
        metres: run.metres,
        survived: run.survived,
        survivedSeconds: run.survivedSeconds,
        // (streakBlocks: whole runs of eight clean grabs in the best streak, as swingRev 17's results count them.)
        ...(run.race ? { swingRev: puzzle.swingRev, ...run.race, finishTick: run.race.finishTick ?? 0, restarts: run.state.restarts ?? 0, streakBlocks: Math.trunc(run.race.bestStreak / 8) } : {}),
        // swingRev 4: stars taken (of starTotal) and what ended the run (1 dragon, 2 stalactite, 3 lava jet).
        ...(puzzle.swingRev === SWING_REV || puzzle.swingRev === SWING_REV_BAND || puzzle.swingRev === SWING_REV_TUNED || puzzle.swingRev === SWING_REV_TUNEC || puzzle.swingRev === SWING_REV_SPREAD || puzzle.swingRev === SWING_REV_TALL || puzzle.swingRev === SWING_REV_TARGET || puzzle.swingRev === SWING_REV_STRICT || puzzle.swingRev === SWING_REV_EXPAND ? { swingRev: puzzle.swingRev, stars: run.stars ?? 0, starTotal: run.starTotal ?? 0, cause: run.cause ?? 0 } : {}),
        // swingRev 13 (the 200 expansion): the features and their payout (raw skill points and what they paid).
        ...(run.state.expand ? (({ comboPts, bestChain, gems, gemTotal, gates, gateTotal, ledges, ledgeTotal, sections, sectionTotal, parsBeaten, parBeat, parPts, raw, total }) => ({ comboPts, bestChain, gems, gemTotal, gates, gateTotal, ledges, ledgeTotal, sections, sectionTotal, parsBeaten, parBeat, parPts, skillRaw: raw, skill: total }))(swingFeaturePoints(run.state)) : {}),
        // swingRev 14 (the assault course): sections, restarts, pars and the pickups banked, with the parts that add up to the score.
        // swingRev 15 (the swinging course): the same counts, the course's share reached and the three parts (core, pars, pickups).
        // swingRev 17 (the sliding hooks and the streak): the same counts with its four parts (core, pars, gates, streak).
        ...(run.state.slide && !run.race ? (({ sections, sectionTotal, restarts, caught, parsBeaten, gates, gateTotal }, parts) => ({ swingRev: puzzle.swingRev, sections, sectionTotal, restarts, caught, parsBeaten, gates, gateTotal, sliders: (run.state.sliders ?? []).length, streakBlocks: run.state.streakPaid ?? 0, permille: parts.permille, basePts: parts.core, parPts: parts.par, gatePts: parts.gates, streakPts: parts.streak, bonusPts: parts.par + parts.gates + parts.streak }))(swingAssaultCounts(run.state), swingSlideParts(run.state)) : run.state.rework ? (({ sections, sectionTotal, restarts, caught, parsBeaten, gems, gemTotal, gates, gateTotal, starsBanked, starTotal }, parts) => ({ swingRev: puzzle.swingRev, sections, sectionTotal, restarts, caught, parsBeaten, gems, gemTotal, gates, gateTotal, stars: starsBanked, starTotal, permille: parts.permille, basePts: parts.core, parPts: parts.par, pickupPts: parts.pickups, bonusPts: parts.par + parts.pickups }))(swingAssaultCounts(run.state), swingReworkParts(run.state)) : run.state.assault ? (({ sections, sectionTotal, restarts, caught, parsBeaten, gems, gemTotal, gates, gateTotal, starsBanked, starTotal }, parts) => ({ swingRev: puzzle.swingRev, sections, sectionTotal, restarts, caught, parsBeaten, gems, gemTotal, gates, gateTotal, stars: starsBanked, starTotal, basePts: parts.points, bonusPts: parts.bonus }))(swingAssaultCounts(run.state), swingBandPartsV14(run.state)) : {}),
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeSwingRun(answer).events.length,
        claimedScore: decodeSwingRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      // The replay result carries no stamp: the reveal reads swingRev, permille and the parts from these fields.
      revealRun = { ...run, ...extraDetail };
      break;
    }
    case "tilt": {
      const replayStart = performance.now();
      const run = replayTiltRun(puzzle.seed, answer, puzzle.tiltRev, puzzle.level);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.state.ended === 1;
      correctCount = run.mazes;
      score = run.score;
      extraDetail = {
        mazes: run.mazes,
        ...(puzzle.tiltRev ? { tiltRev: puzzle.tiltRev, stars: run.stars, totalStars: run.totalStars } : {}),
        // tiltRev 8 (the expansion): quick stars, falls and the paid skill points.
        ...(tiltIsExpand(puzzle.tiltRev) ? { quickStars: run.quickStars, totalQuick: run.totalQuick, falls: run.falls, skillPoints: run.skillPoints } : {}),
        // tiltRev 11: mazes within par and mazes finished before the first fall.
        ...(run.parsMet !== undefined ? { parsMet: run.parsMet, cleanMazes: run.cleanMazes } : {}),
        // Levels (stage 3): a level's run stores its level and maze count (absent on every Normal round).
        ...(run.state.lvl ? { level: run.state.lvl, totalMazes: run.state.list.length } : {}),
        // tiltRev 15: every run stores its maze count.
        ...(run.state.plate ? { totalMazes: run.state.list.length } : {}),
        survived: run.survived,
        survivedSeconds: run.survivedSeconds,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeTiltRun(answer).events.length,
        claimedScore: decodeTiltRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "hotfloor": {
      const replayStart = performance.now();
      const run = replayHotFloorRun(puzzle.seed, answer);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.stages >= 10;
      correctCount = run.stages;
      score = run.score;
      extraDetail = {
        stages: run.stages,
        livesLost: run.livesLost,
        completedSeconds: run.completedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeHotFloorRun(answer).events.length,
        claimedScore: decodeHotFloorRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "shikaku": {
      // Rectangles are re-checked against the clues; overlaps and wrong areas don't count.
      // The depth revision's grid is 10 × 11 (`height`); older boards are square.
      const shikakuRows = shikakuHeightOf(puzzle);
      const rects = decodeShikaku(answer, puzzle.size, shikakuRows);
      const covered = shikakuCovered(rects, puzzle.clues, puzzle.size);
      const solved = covered === puzzle.size * shikakuRows;
      isCorrect = solved;
      correctCount = covered;
      if (scoreRev1() && !solved && puzzle.solution?.length) {
        // Rev 1: area of rectangles on the (unique) solution, less the area of other accepted rectangles.
        const { right, wrong: wrongArea } = shikakuAreas(puzzle.solution, acceptedRects(rects, puzzle.clues, puzzle.size));
        score = scoreShikaku(false, ms, timeLimitMs, right - wrongArea, puzzle.size * shikakuRows);
      } else score = scoreShikaku(solved, ms, timeLimitMs, covered, puzzle.size * shikakuRows);
      extraDetail = { solved, covered, rects: rects.length };
      break;
    }
    case "dig": {
      // The dig log is replayed against the stored board; the water result is the server's own.
      const run = digReplay(puzzle, digDecode(answer, puzzle.cols * puzzle.rows));
      const s = run.state;
      isCorrect = s.completeStep > 0;
      correctCount = digCleanCollected(s);
      errors = s.lost + s.settledUnits;
      score = scoreDig(s, puzzle.minDigs);
      extraDetail = {
        collected: digCleanCollected(s),
        drained: s.drained,
        targets: s.targets,
        lost: s.lost,
        settled: s.settledUnits,
        toxic: s.toxicIn,
        pool: s.pool,
        completeStep: s.completeStep,
        dug: run.dug,
        budget: puzzle.budget,
        minDigs: puzzle.minDigs,
        steps: s.step,
      };
      break;
    }
    case "trail": {
      // The path is checked against the stored givens and solution; no score comes from the client.
      const path = trDecode(answer, puzzle.givens.length);
      const prefix = trCorrectPrefix(path, puzzle.solution ?? []);
      const complete = trComplete(puzzle.givens, path) && prefix === puzzle.givens.length;
      isCorrect = complete;
      correctCount = trCorrectTiles(puzzle.givens, path, puzzle.solution ?? []);
      const placedTiles = path.filter((cell, i) => cell >= 0 && puzzle.givens[cell] === null && i < puzzle.givens.length).length;
      score = scoreTrail(complete, ms, timeLimitMs, correctCount, puzzle.givens.filter((g) => g === null).length, placedTiles - correctCount);
      extraDetail = { complete, prefix, correctTiles: correctCount, drawn: path.filter((cell) => cell >= 0).length };
      break;
    }
    case "measure": {
      // Each board's action list is replayed on the stored jugs; the minimums are the server's own.
      // measureRev 2: a board stops at its stored move limit (and so ends the run unfinished).
      const results = gradeMeasureBoards(puzzle.boards, puzzle.minMoves ?? [], answer, measureMoveLimits(puzzle), measureBoardOut(puzzle));
      const solved = results.filter((r) => r.solved).length;
      isCorrect = solved === puzzle.boards.length;
      correctCount = solved;
      score = scoreMeasure(results, ms, timeLimitMs);
      extraDetail = { solved, measureRev: puzzle.measureRev, boards: results };
      break;
    }
    case "checkout": {
      // Every stage's darts are re-added against the stored board, target and finishing ring.
      if (checkoutWedgesDealt(puzzle)) {
        // checkoutRev 5 (checkoutWedges.ts): the round's log replayed on one board; the scoring standard scores it.
        const run = replayCheckoutLog(puzzle, answer);
        isCorrect = run.done === puzzle.stages.length;
        correctCount = run.best;
        score = 0;
        extraDetail = { solved: run.best, targets: puzzle.stages.length, checkoutRev: puzzle.checkoutRev, darts: run.thrown, busts: run.busts, resets: run.resets };
        break;
      }
      // checkoutRev 3 (numberOverhaul.ts): no dart on a board's way to its checkout may bust.
      const results = gradeCheckoutStages(puzzle.stages, puzzle.minDarts ?? [], answer, checkoutBust(puzzle));
      const solved = results.filter((r) => r.solved).length;
      isCorrect = solved === puzzle.stages.length;
      correctCount = solved;
      score = scoreCheckout(results, ms, timeLimitMs);
      extraDetail = { solved, fewest: results.filter((r) => r.fewest).length, checkoutRev: puzzle.checkoutRev, stages: results };
      break;
    }
    case "numline": {
      // Placements are measured against the stored exact values; the client sends positions only.
      // numlineRev 2: the tighter item curve (and the 90 s clock stored on the puzzle).
      const results = gradeNumlineItems(puzzle.stages, puzzle.values ?? [], answer, puzzle.numlineRev, puzzle.numberClockRev);
      const placed = results.filter((r) => r.placed).length;
      // Finished = every number placed; accuracy decides the score.
      isCorrect = placed === results.length;
      correctCount = placed;
      score = scoreNumline(results, ms, timeLimitMs, puzzle.numlineRev);
      extraDetail = {
        placed,
        withinFull: results.filter((r) => r.error !== null && r.error <= numlineFullError(puzzle.numlineRev)).length,
        accuracy: Math.round(numlineAccuracy(results) * 10) / 10,
        numlineRev: puzzle.numlineRev,
        errors: results.map((r) => (r.error === null ? null : Math.round(r.error * 10_000) / 10_000)),
      };
      break;
    }
    case "cups": {
      // Three Cups (Dec 2026, cupsRev 1), born on the scoring standard: the pick log walked against the stored run
      // (replayCups), cut at the receipt. The standard's grader (standard/cups.server.ts) scores these facts; the score
      // here is its fallback only (right picks less wrong ones, as the standard's unfinished credit).
      const latest = latestTapMs(timeLimitMs, receivedMsRemaining);
      const { picks, diag } = decodeCupsLog(answer, latest);
      const r = replayCups(puzzle, picks, cupsSettledTo(puzzle, { limitMs: timeLimitMs, msRemaining: ms, graceMs: TIME_CLAIM_TOLERANCE_MS, latestMs: latest, lastPickMs: picks.at(-1)?.t ?? 0 }));
      isCorrect = r.complete && r.wrong + r.missed <= puzzle.allowedErrors;
      correctCount = r.correct;
      errors = r.wrong + r.missed;
      score = Math.round((130 * Math.max(0, r.correct - r.wrong)) / Math.max(1, puzzle.rounds.length));
      storedMs = isCorrect && r.endMs !== null ? clamp(timeLimitMs - r.endMs, 0, timeLimitMs) : 0;
      extraDetail = { correct: r.correct, wrong: r.wrong, missed: r.missed, stray: r.stray, played: r.rounds.length, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped } };
      break;
    }
    // Hundred Metres (Dec 2026, sprintRev 1): the input log replayed against the stored race (standard/sprintGrade.ts);
    // the standard's grader (standard/sprint.server.ts) reshapes the same grade.
    case "sprint": {
      const g = gradeSprintLog(puzzle, answer, latestTapMs(timeLimitMs, receivedMsRemaining));
      const r = g.replay;
      isCorrect = g.finished;
      score = g.score;
      correctCount = r.cleared;
      errors = sprintSlips(puzzle, r);
      extraDetail = { standard: 1, parts: g.parts, ...sprintFacts(puzzle, g) };
      storedMs = r.raceMs !== null ? Math.max(0, timeLimitMs - (puzzle.goMs + r.raceMs)) : 0;
      break;
    }
    case "untangle": {
      // Untangle (Dec 2026, untangleRev 1), born on the scoring standard: the drop log replayed (replayUntangle), cut at the
      // receipt. The standard's grader (standard/untangle.server.ts) scores these facts; the score here is its fallback only
      // (the best share of the starting crossings cleared, of 130).
      const latest = latestTapMs(timeLimitMs, receivedMsRemaining);
      const { events, diag } = decodeUntangleLog(answer, latest);
      const r = replayUntangle(puzzle, events);
      const start = untangleCount(puzzle.dots, puzzle.edges);
      isCorrect = r.finished;
      correctCount = r.moves;
      errors = r.crossings;
      score = r.finished ? 150 : start > 0 ? Math.round((130 * (start - r.least)) / start) : 0;
      storedMs = r.finished && r.finishMs !== null ? clamp(timeLimitMs - r.finishMs, 0, timeLimitMs) : 0;
      extraDetail = { untangled: r.finished, moves: r.moves, par: puzzle.par, start, left: r.crossings, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped } };
      break;
    }
    case "blueprint": {
      // Blueprint (Dec 2026, blueprintRev 1), born on the scoring standard: the move log replayed (replayBlueprint), cut
      // at the receipt. The standard's grader (standard/blueprint.server.ts) scores these facts; the score here is its
      // fallback only (the best share of the shadows' squares, of 130).
      const latest = latestTapMs(timeLimitMs, receivedMsRemaining);
      const { events, diag } = decodeBlueprintLog(answer, puzzle, latest);
      const r = replayBlueprint(puzzle, events);
      const cubes = r.heights.reduce((a, b) => a + b, 0);
      isCorrect = r.finished;
      correctCount = r.finished ? puzzle.views : 0;
      errors = r.missed;
      score = r.finished ? 150 : Math.round(130 * r.bestShare);
      // blueprintRev 3 keeps matches: the time stored is the scoring match's (`finishMs` is the first one's, for speed).
      const doneMs = "kept" in r && r.kept ? (r.kept as { t: number }).t : r.finishMs;
      storedMs = r.finished && doneMs !== null ? clamp(timeLimitMs - doneMs, 0, timeLimitMs) : 0;
      extraDetail = { matched: r.finished, cubes, par: puzzle.par, checks: r.checks.length, missed: r.missed, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped } };
      break;
    }
    case "codebreaker": {
      // Codebreaker (Dec 2026, codebreakerRev 1), born on the scoring standard: the try log walked against the stored code
      // (replayCodebreaker), cut at the receipt. The standard's grader (standard/codebreaker.server.ts) scores these facts;
      // the score here is its fallback only (the best row's share of 130).
      const latest = latestTapMs(timeLimitMs, receivedMsRemaining);
      const { tries, diag } = decodeCodebreakerLog(answer, puzzle, latest);
      const r = replayCodebreaker(puzzle.code ?? [], tries, puzzle.tries);
      isCorrect = r.cracked;
      correctCount = r.rows.length ? Math.max(...r.rows.map((x) => x.beads)) : 0;
      errors = r.cracked ? (r.crackedOn ?? 1) - 1 : r.rows.length;
      score = r.cracked ? 150 : Math.round(130 * Math.max(0, ...r.rows.map((x) => (x.beads + x.rings / 2) / puzzle.pegs)));
      storedMs = r.cracked && r.crackMs !== null ? clamp(timeLimitMs - r.crackMs, 0, timeLimitMs) : 0;
      extraDetail = { cracked: r.cracked, crackedOn: r.crackedOn, tries: r.rows.length, par: puzzle.par, inputs: { received: diag.received, clamped: diag.clamped, dropped: diag.dropped } };
      break;
    }
    case "fences":
    case "fillomino":
    case "bridges":
    case "kakuro":
    case "queens": {
      // New grid puzzles (1 Nov 2026), born on the scoring standard: the verdict is the rules (the solution is unique,
      // so a board that keeps them is the solution) and the progress counts items against the stored solution. The
      // standard's grader (standard/grid.server.ts) turns these facts into the score; this one is its fallback only.
      const grid = gradeGridPuzzle(puzzle, answer);
      isCorrect = grid.solved;
      correctCount = grid.right;
      errors = grid.wrong;
      score = grid.solved ? 150 : Math.round((120 * Math.max(0, grid.right - grid.wrong)) / Math.max(1, grid.total));
      extraDetail = { solved: grid.solved, right: grid.right, wrong: grid.wrong, total: grid.total };
      break;
    }
    case "numpyramid": {
      if (pyramidPairsDealt(puzzle)) {
        // depthRev 4 (pyramidPairs.ts): the round's log replayed, its Checks counted here; the scoring standard scores it.
        const run = replayPyramidPairs(puzzle, answer);
        const { right, total } = pyramidPairsRight(puzzle, run);
        isCorrect = run.passed === puzzle.pairs.length;
        correctCount = right;
        errors = run.failed.reduce((a, b) => a + b, 0);
        score = 0;
        extraDetail = { completed: run.passed * 2, pairs: run.passed, failedChecks: errors, right, stones: total, ...(puzzle.pairs.length === 1 ? { pairsOf: 1 } : {}) };
        break;
      }
      // Each placement map is checked against its stored tray and private solution.
      const decoded = npDecodeRound(answer);
      const boards = puzzle.pyramids.map((board, index) => {
        const placements = npDecode(decoded.boards[index] ?? "", board.givens, board.tray.length);
        const solution = puzzle.solutions?.[index] ?? [];
        const emptyCells = board.givens.filter((g) => g == null).length;
        const correctCells = npCorrectCells(board.givens, board.tray, solution, placements);
        const complete = npComplete(board.givens, board.tray, placements, board.rows);
        return { complete, correctCells, emptyCells, placed: Object.keys(placements).length };
      });
      const completed = boards.filter((board) => board.complete).length;
      // Rev 1: partial credit goes to the first unfinished pyramid (they are played in order); the phone's `active` is not read.
      const active = scoreRev1() ? boards.find((b) => !b.complete) : boards[decoded.active];
      isCorrect = completed === puzzle.pyramids.length;
      correctCount = boards.reduce((sum, board) => sum + board.correctCells, 0);
      score = scoreNumberPyramid(completed, isCorrect, ms, active && !active.complete ? active.correctCells : 0, active?.emptyCells ?? 0, timeLimitMs);
      extraDetail = { completed, active: decoded.active, boards };
      break;
    }
    case "balltrack": {
      // btRev 11 (comebacks build 2, 18 Dec 2026): the Logic puzzle. The taps, Undo, Reset and Go presses are replayed
      // against the stored deal (ballTrackLogic.ts); the standard grader (logic.server.ts) turns these facts into the
      // score. The arcade run (btRev 10 and before) below is unchanged.
      const btl = btlDealOf(puzzle);
      if (btl || !puzzle.course) {
        const deal = btl ?? { level: "normal" as const, colours: [], start: [], par: 1 };
        const latest = latestTapMs(timeLimitMs, receivedMsRemaining);
        const r = replayBtl(deal, answer, latest);
        const solved = r.solvedAt >= 0 && deal.colours.length > 0;
        const solveGo = solved ? r.goes[r.solvedAt]! : null;
        isCorrect = solved;
        correctCount = solved ? deal.colours.length : r.bestHome;
        errors = Math.max(0, (solved ? r.solvedAt : r.goes.length));
        // Speed counts from the solving Go's own press (the run's animation never costs time), held to the receipt.
        storedMs = solveGo ? Math.min(ms, clamp(timeLimitMs - solveGo.t, 0, timeLimitMs)) : ms;
        score = solved ? 150 : 0;
        extraDetail = {
          btl: 1,
          goes: r.goes.length,
          solvedAt: solved ? r.solvedAt + 1 : null,
          changes: r.changes,
          par: deal.par,
          home: solved ? deal.colours.length : r.bestHome,
          bestHome: r.bestHome,
          bestAt: r.bestAt,
          dealHome: r.dealHome,
          marbles: deal.colours.length,
          goHomes: r.goes.map((g) => g.home),
        };
        break;
      }
      // The full input log is replayed against the stored course.
      const replayStart = performance.now();
      const run = replayBallTrackRun(puzzle.course, puzzle.seed, answer, puzzle.btRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      isCorrect = run.perfect;
      correctCount = run.home;
      errors = run.wrong;
      score = run.score;
      extraDetail = {
        home: run.home,
        wrong: run.wrong,
        lost: run.lost,
        released: run.released,
        actions: run.actions,
        par: puzzle.par ?? null,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBallTrackRun(puzzle.course, answer).events.length,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "wordsearch": {
      // Selections are matched against the stored placements; the client's word list is never read.
      // wordSearchRev 3: drags on the private bonus word are set aside (never a wrong pick); the depth grader adds its points.
      const split = wsSplitBonus(puzzle.bonus, wsDecode(answer, puzzle.size, wsRowsOf(puzzle)));
      const selections = split.rest;
      const verdict = wsGrade(puzzle.placements ?? [], selections);
      const total = puzzle.placements?.length ?? puzzle.wordCount;
      isCorrect = verdict.found.length === total;
      correctCount = verdict.found.length;
      errors = verdict.wrong;
      score = scoreWordSearch(verdict.found.length, total, verdict.wrong, ms, timeLimitMs);
      extraDetail = { found: verdict.found.length, total, wrong: verdict.wrong, ...(puzzle.bonus ? { bonusFound: split.bonusFound } : {}) };
      break;
    }
    case "letterwheel": {
      if (lwUsesLog(puzzle)) {
        // wheelRev 1: the answer is every submitted trace; slot words are found in the log itself and misses cost.
        const tally = lwTallyLog(puzzle.words ?? [], puzzle.letters, lwDecodeLog(answer), isWord);
        const total = puzzle.slots.length;
        const cells = lwGrade(puzzle.words ?? [], puzzle.slots, puzzle.cols, tally.slots.map((i) => puzzle.words![i]!));
        isCorrect = total > 0 && tally.slots.length >= total;
        correctCount = tally.slots.length;
        errors = tally.misses;
        score = scoreLetterWheelLog(tally.slots.length, total, tally.misses, ms, timeLimitMs);
        extraDetail = {
          slots: tally.slots.length,
          total,
          cells: cells.cells,
          totalCells: cells.totalCells,
          traces: tally.traces,
          misses: tally.misses,
          freeMisses: lwFreeMissesOf(puzzle),
          neutral: tally.neutral,
        };
        break;
      }
      // Each submitted word is matched against the stored crossword.
      const words = lwDecode(answer);
      const v = lwGrade(puzzle.words ?? [], puzzle.slots, puzzle.cols, words);
      // Rev 1: correct means every word slot found, the same measure the score uses.
      isCorrect = scoreRev1() ? puzzle.slots.length > 0 && v.slots.length >= puzzle.slots.length : v.totalCells > 0 && v.cells >= v.totalCells;
      correctCount = v.slots.length;
      errors = v.wrong;
      score = scoreLetterWheel(v.slots.length, puzzle.slots.length, ms, timeLimitMs);
      extraDetail = { slots: v.slots.length, total: puzzle.slots.length, cells: v.cells, totalCells: v.totalCells };
      break;
    }
    case "strikeout": {
      if (strikeoutRevOf(puzzle) >= STRIKEOUT_REV2) {
        // Rev 2: one word at a time, givens public, two vowel guesses per word, five strikes shared.
        // Rev 3: the same with three vowel guesses, ten strikes and 1.5 per strike left (so2Rules).
        const rules2 = so2RulesFor(puzzle);
        const state2 = replayStrikeout2(
          puzzle.words ?? [],
          puzzle.givens ?? [],
          decodeStrikeout2(answer),
          isWord,
          rules2,
        );
        const tally2 = so2Tally(state2);
        isCorrect = tally2.done;
        correctCount = tally2.solvedWords;
        errors = tally2.strikes;
        score = scoreStrikeout2(tally2, ms, timeLimitMs, rules2);
        storedAnswer = encodeStrikeout2(state2.effective);
        extraDetail = {
          solvedRows: tally2.solvedWords,
          foundTiles: tally2.foundTiles,
          strikes: tally2.strikes,
          done: tally2.done,
          over: state2.over,
          strikeoutRev: puzzle.strikeoutRev,
        };
        break;
      }
      // Every guess and solve is replayed on the stored words; solves are checked against the dictionary.
      const state = replayStrikeout(puzzle.words ?? [], decodeStrikeout(answer), isWord);
      const tally = soTally(state);
      isCorrect = tally.done;
      correctCount = tally.solvedRows;
      errors = tally.strikes;
      score = scoreStrikeout(tally, ms, timeLimitMs);
      storedAnswer = encodeStrikeout(state.effective);
      extraDetail = {
        solvedRows: tally.solvedRows,
        partialTiles: tally.partialTiles,
        strikes: tally.strikes,
        done: tally.done,
        over: state.over,
        strikeoutRev: puzzle.strikeoutRev,
      };
      break;
    }
    case "codeword": {
      // The final letter code is rebuilt from every assignment and compared with the stored one.
      const letters = replayCodeword(puzzle.numbers, puzzle.givens, decodeCodeword(answer, puzzle.numbers));
      const tally = codewordTally(letters, puzzle.solution ?? "", puzzle.givens);
      const given = new Set(puzzle.givens.map((g) => g.n));
      isCorrect = tally.solved;
      correctCount = tally.correct;
      errors = letters.filter((l, i) => l && !given.has(i + 1) && l !== puzzle.solution?.[i]).length;
      score = scoreCodeword(tally, ms, timeLimitMs);
      extraDetail = { solved: tally.solved, correct: tally.correct, hidden: tally.hidden, codewordRev: puzzle.codewordRev };
      break;
    }
    case "swapword": {
      // Every swap is replayed on the stored scramble, within the swap budget.
      const run = replaySwapword(puzzle.start, decodeSwapwordFor(puzzle, answer), puzzle.maxSwaps, puzzle.solution);
      const solution = puzzle.solution ?? "";
      const { placed, toPlace, displaced } = swapwordCounts(puzzle.start, run.board, solution);
      const left = [...run.board].filter((ch, t) => ch !== solution[t]).length;
      isCorrect = run.solved;
      correctCount = placed;
      score = scoreSwapword(run.solved, run.swaps, puzzle.minSwaps, scoreRev1() ? placed - displaced : placed, ms, timeLimitMs, toPlace);
      extraDetail = { solved: run.solved, swaps: run.swaps, minSwaps: puzzle.minSwaps, placed, tilesLeft: left, swapwordRev: puzzle.swapwordRev };
      break;
    }
    case "lightup": {
      // The bulb layout is re-lit against the stored walls and numbers.
      const bulbs = decodeBulbs(answer, puzzle);
      const status = lightUpStatus(puzzle, bulbs);
      const solved = status.clashing.size === 0 && status.numbersOk && status.lit.size === status.whites;
      isCorrect = solved;
      correctCount = status.lit.size;
      errors = status.clashing.size;
      if (scoreRev1() && !solved && puzzle.solution?.length) {
        // Rev 1: credit for bulbs on the (unique) solution, less 5 per other bulb, so lighting everything at random earns nothing.
        const { right, other } = lightUpBulbCounts(puzzle.solution, bulbs);
        score = scoreLightUp(false, ms, timeLimitMs, right, Math.max(1, new Set(puzzle.solution).size - 1), other);
      } else score = scoreLightUp(solved, ms, timeLimitMs, status.lit.size, status.whites, status.clashing.size);
      extraDetail = { solved, lit: status.lit.size, whites: status.whites, clashing: status.clashing.size, bulbs: bulbs.length };
      break;
    }
    case "tents": {
      // The layout is re-checked against the rules and the stored solution.
      const treeSet = new Set(puzzle.trees);
      const tents = decodeTents(answer, puzzle.size, tentsHeightOf(puzzle)).filter((cell) => !treeSet.has(cell));
      const solution = new Set(puzzle.solution ?? []);
      const solved = tentsLayoutValid(puzzle, tents);
      const correct = tents.filter((cell) => solution.has(cell)).length;
      const wrong = tents.length - correct;
      isCorrect = solved;
      correctCount = correct;
      errors = wrong;
      score = scoreTents(solved, ms, timeLimitMs, correct, wrong, puzzle.trees.length);
      extraDetail = { solved, correct, wrong, trees: puzzle.trees.length };
      break;
    }
    case "bintoss": {
      // Same rule as the other arcade games: only the server's replay scores.
      const replayStart = performance.now();
      // binRev 10 (Swish's comeback) plays at the deal's level.
      const run = replayBinTossRun(puzzle.seed, answer, puzzle.binRev, (puzzle.binRev ?? 0) >= 10 ? puzzleLevel(puzzle) : null, puzzle.swCalls);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.perfect;
      correctCount = run.baskets;
      score = run.score;
      extraDetail = {
        baskets: run.baskets,
        throws: run.throws,
        swishes: run.swishes,
        hoops: run.hoops,
        results: run.results,
        perfect: run.perfect,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBinTossRun(answer).events.length,
        claimedScore: decodeBinTossRun(answer).claimedScore,
        // binRev 9 (the arcade scoring standard): far baskets and close misses, for the reveal and summaries.
        ...(run.far !== undefined ? { far: run.far, close: run.close ?? 0 } : {}),
        // binRev 10: bank points and called shots.
        ...(run.bank !== undefined ? { bank: run.bank, called: run.called ?? 0 } : {}),
        // binRev 11: the calls sunk, and the two-item ones among them.
        ...(run.doubles !== undefined ? { called: run.called ?? 0, doubles: run.doubles } : {}),
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "matchup": {
      // As with every arcade game, only the server's own replay scores.
      const replayStart = performance.now();
      const run = replayMatchupRun(puzzle.seed, answer, puzzle.matchupRev, puzzleLevel(puzzle));
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.score >= 150;
      correctCount = run.swaps;
      score = run.score;
      extraDetail = {
        raw: run.raw,
        swaps: run.swaps,
        bestLine: run.bestLine,
        ...(puzzle.matchupRev ? { matchupRev: puzzle.matchupRev, parRaw: run.parRaw, jackpots: run.jackpots, jackpotsFired: run.jackpotsFired } : {}),
        cascades: run.cascades,
        reshuffles: run.reshuffles,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeMatchupRun(answer).events.length,
        claimedScore: decodeMatchupRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }
    case "bullseye": {
      const replayStart = performance.now();
      // bullRev 10 (Flightpath's comeback, archery, 18 Dec 2026): its own replay at the stored level.
      if ((puzzle.bullRev ?? 0) >= BULLSEYE_REV_COMEBACK) {
        const run = replayFlight10Run(puzzle.seed, answer, puzzleLevel(puzzle), puzzle.bullRev);
        revealRun = run;
        arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
        isCorrect = run.xs >= run.arrows;
        correctCount = run.xs;
        score = run.score;
        extraDetail = {
          total: run.total,
          xs: run.xs,
          // bullRev 11 has no hoops or calm ends; its sets are recapped.
          ...(run.sets ? { sets: run.sets } : { hoops: run.hoops, calm: run.calm }),
          arrows: run.arrows,
          bullRev: puzzle.bullRev ?? BULLSEYE_REV_COMEBACK,
          finished: run.finished,
          endedSeconds: run.endedSeconds,
          flagged: run.flagged,
          clientLag: run.clientLag,
          clientTick: run.clientTick,
          desyncTick: run.desyncTick,
          inputs: decodeFlight10Run(answer).events.length,
          claimedScore: decodeFlight10Run(answer).claimedScore,
          ...(run.reason ? { reason: run.reason } : {}),
        };
        break;
      }
      const run = replayBullseyeRun(puzzle.seed, answer, puzzle.winds, puzzle.bullRev);
      revealRun = run;
      arcadeDiag = buildArcadeDiag(puzzle.type, run, answer, performance.now() - replayStart);
      if (arcadeDiag.replayMs > 500)
        console.warn(`[arcade] slow replay ${puzzle.type}: ${arcadeDiag.replayMs}ms`);
      isCorrect = run.inner >= run.arrows;
      correctCount = run.inner;
      score = run.score;
      extraDetail = {
        total: run.total,
        inner: run.inner,
        arrows: run.arrows,
        innerBulls: run.innerBulls,
        pops: run.pops,
        balloons: run.balloons,
        bullRev: run.bullRev,
        ...(run.tuned ? { tuned: run.tuned, balloonPoints: run.balloonPoints } : {}),
        // bullRev 8 (expansion E9): the streak and dead-centre points, for the reveal.
        ...(run.state.expand ? { streakPts: bullseyeStreakPoints(run.state), dead: run.state.dead ?? 0, deadPts: bullseyeDeadPoints(run.state) } : {}),
        finished: run.finished,
        endedSeconds: run.endedSeconds,
        flagged: run.flagged,
        clientLag: run.clientLag,
        clientTick: run.clientTick,
        desyncTick: run.desyncTick,
        inputs: decodeBullseyeRun(answer).events.length,
        claimedScore: decodeBullseyeRun(answer).claimedScore,
        ...(run.reason ? { reason: run.reason } : {}),
      };
      break;
    }

    case "equation": {
      // equationRev 1: the answer ends "#t1,t2,t3,t4", the phone's full tries per equation; an
      // equation tried more often than the stored limit does not count (the phone's word: moveLimits.ts).
      const tryLimit = equationTryLimit(puzzle);
      const { body, counts: tries } = tryLimit !== null ? splitCountSuffix(answer) : { body: answer, counts: [] };
      const parts = splitStages(body, puzzle.stages.length);
      // gapsRev 1 (operatorGaps.ts): any fill of the gaps that makes the equation true counts.
      const correct = puzzle.stages.map((_stage, i) =>
        equationVerdict(puzzle, i, parts[i] ?? "") && (tryLimit === null || (tries[i] ?? 0) <= tryLimit));
      correctCount = correct.filter(Boolean).length;
      isCorrect = puzzle.stages.length > 0 && correctCount === puzzle.stages.length;
      score = scoreEquationStages(correct, ms);
      if (tryLimit !== null) extraDetail = { tries: puzzle.stages.map((_, i) => tries[i] ?? 0), tryLimit };
      break;
    }
    case "countup": {
      if (usesCountRev2(puzzle)) {
        // countRev 2: four trays, the fourth a comparison; truth from the stored scenes.
        const parts = splitStages(answer, COUNT_REV2_TRAYS);
        const truths = puzzle.stages.map(countUpStageTruth);
        const given = truths.map((_, i) => parseCount(parts[i] ?? ""));
        correctCount = truths.filter((truth, i) => given[i] === truth).length;
        // A level's trays (stage 3 of the Attention overhaul): its own count; every other round four.
        isCorrect = truths.length === tallyTrays(puzzle) && correctCount === tallyTrays(puzzle);
        score = scoreCountRev2(given, truths, ms, timeLimitMs);
        break;
      }
      const parts = splitStages(answer);
      // Truth is derived from the stored scene, never accepted from a client or
      // a duplicated hidden count.
      const counts = puzzle.stages.map((stage) => stage.shapes.filter((shape) => shape.shape === stage.targetShape && shape.colour === stage.targetColour).length);
      const given = counts.map((_, i) => parseCount(parts[i] ?? ""));
      correctCount = counts.filter((truth, i) => given[i] === truth).length;
      isCorrect = counts.length === STAGE_COUNT && correctCount === STAGE_COUNT;
      score = scoreCountUpStages(given, counts, ms, timeLimitMs);
      break;
    }
    default: {
      isCorrect = answer.length > 0 && checkAnswer(puzzle, answer);
      score = scoreRound(isCorrect, ms, timeLimitMs);
    }
  }

  if (arcadeDiag) extraDetail = { ...(extraDetail ?? {}), diag: arcadeDiag };
  const reveal = buildArcadeReveal(puzzle.type, revealRun, score);
  if (reveal) extraDetail = { ...(extraDetail ?? {}), reveal };
  return {
    answer: storedAnswer ?? answer,
    isCorrect,
    score,
    reactionAvgMs,
    correctCount,
    errors,
    extra: extraDetail,
    storedMs,
  };
}
