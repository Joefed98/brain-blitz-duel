/**
 * The server's own replay call for each replayable engine game, exactly as
 * src/lib/duel/grade.ts makes it (same arguments from the stored puzzle). Used by
 * scripts/replay-check.ts to prove the phone's replay stepper against it.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { isBastionTank, isBastionValley, replayBastionRun, replayBastionTankRun, replayBastionValleyRun } from "../src/lib/duel/bastion";
import type { PuzzleData } from "../src/lib/duel/types";
import { clashVariantOf } from "../src/lib/arcade/colourClash";
import { HOVER_REV_RACE } from "../src/lib/arcade/hoverRace";
import { HOVER_REV_SKIM } from "../src/lib/arcade/hoverSkim";
import { replayHoverRun } from "../src/lib/duel/hover";
import { replayHoverRaceRun } from "../src/lib/duel/hoverRace";
import { replayHoverSkimRun } from "../src/lib/duel/hoverSkim";
import { isMoonRev, isNinjaRev, replayMoonRun, replayNinjaRun, replayRicoRun } from "../src/lib/duel/ricochet";
import { replaySkylineRun } from "../src/lib/duel/skyline";
import { replayBinTossRun } from "../src/lib/duel/binToss";
import { replayBullseyeRun } from "../src/lib/duel/bullseye";
import { replayFlight10Run } from "../src/lib/duel/flight10";
import { BULLSEYE_REV_COMEBACK } from "../src/lib/arcade/flight10";
import { replaySwerve2Run } from "../src/lib/duel/swerve2";
import { replaySwerveRaceRun } from "../src/lib/duel/swerveRace";
import { SWERVE_REV_RACE } from "../src/lib/arcade/swerveRace";
import { replayMatchupRun } from "../src/lib/duel/matchup";
import { replayBreakerRun } from "../src/lib/duel/breaker";
import { replayPinballRun } from "../src/lib/duel/pinball";
import { replayMinesweeperRun } from "../src/lib/duel/minesweeper";
import { replayMahjongRun } from "../src/lib/duel/mahjong";
import { replayHomerunRun } from "../src/lib/duel/homerun";
import { replayFreekickRun } from "../src/lib/duel/freekick";
import { replayRacingRun } from "../src/lib/duel/racing";
import { replayFiveHandsRun, replayFreecellRun, replayGolfSolRun, replayMugginsRun, replayPokerSquaresRun, replayPyramidRun, replayTripeaksRun } from "../src/lib/duel/cards";
import { replayRallyRun } from "../src/lib/duel/rally";
import { replaySliceRun } from "../src/lib/duel/slice";
import { replayBubbleRun } from "../src/lib/duel/bubble";
import { replayBeatRun } from "../src/lib/duel/beat";
import { replaySnakeRun } from "../src/lib/duel/snake";
import { replayCrossRun } from "../src/lib/duel/cross";
import { replayWavefrontRun } from "../src/lib/duel/wavefront";
import { replayFlipRun } from "../src/lib/duel/flip";
import { replayFlipRaceRun } from "../src/lib/duel/flipRace";
import { FLIP_REV_RACE } from "../src/lib/arcade/flipRace";
import { replayJunctionRun } from "../src/lib/duel/junction";
import { replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { replayBurstRun } from "../src/lib/duel/burst";
import { replayOrbitRun } from "../src/lib/duel/orbit";
import { replaySwingRun } from "../src/lib/duel/swing";
import { replayGrapplerRun } from "../src/lib/duel/grapplerRace";
import { SWING_REV_FOREST } from "../src/lib/arcade/grapplerRace";
import { replaySnipRun } from "../src/lib/duel/snip";
import { replayTiltRun } from "../src/lib/duel/tilt";
import { replayBallTrackRun } from "../src/lib/duel/ballTrack";
import { replayWhackRun } from "../src/lib/duel/whack";
import { replayClayRun } from "../src/lib/duel/clayShoot";
import { replayTenDropRun, tenStagesOf } from "../src/lib/duel/tenDrop";
import { replayWordfallRun } from "../src/lib/duel/wordfall";
import { replayColourClashRun } from "../src/lib/duel/colourClash";
import { minigolfCourseOf, replayMinigolfRun } from "../src/lib/duel/minigolf";
import { replayPoolRun } from "../src/lib/duel/pool";
import { replayNightshiftRun } from "../src/lib/duel/nightshift";
import type { Level } from "../src/lib/levels/levels";
import { replayCurlingRun } from "../src/lib/duel/curling";
import { replayBlockfallRun } from "../src/lib/duel/blockfall";
import { replayAlleyRollRun } from "../src/lib/duel/alleyroll";
import { replayRummyRun } from "../src/lib/duel/rummy";
import { replayReactorRun } from "../src/lib/duel/reactor";
import { replayStormRun } from "../src/lib/duel/storm";
import { replayTouchdownRun } from "../src/lib/duel/touchdown";
import { replayBringdownRun } from "../src/lib/duel/bringdown";
import { replayFragileRun } from "../src/lib/duel/fragile";
import { replayPastRun } from "../src/lib/duel/pastlives";
import { replaySenderRun } from "../src/lib/duel/sender";
import { replaySwallowRun } from "../src/lib/duel/swallow";
import { replayFlailRun } from "../src/lib/duel/flail";
import { replayDownhillRun } from "../src/lib/duel/downhill";
import { replaySlipstreamRun } from "../src/lib/duel/slipstream";
import { replayStampedeRun } from "../src/lib/duel/stampede";
import { replayGoldrushRun } from "../src/lib/duel/goldrush";
import { replayGoldrush2Run, replayGoldrush3Run } from "../src/lib/duel/goldrush2";
import { replayChargebankRun } from "../src/lib/duel/chargebank";
import { replayCircuitRun } from "../src/lib/duel/circuit";
import { replayDivideRun } from "../src/lib/duel/divide";
import { replayOneMatchRun } from "../src/lib/duel/onematch";
import { replayTightFitRun } from "../src/lib/duel/tightfit";
import { replayHitmeRun } from "../src/lib/duel/hitme";
import { replayRounderRun } from "../src/lib/duel/allrounder";
import { replayOneboltRun } from "../src/lib/duel/onebolt";
import { replayLandingRun } from "../src/lib/duel/landing";
import { replayPuckRushRun } from "../src/lib/duel/puckrush";
import { replayVertigoRun } from "../src/lib/duel/vertigo";
import { replayOutpostRun } from "../src/lib/duel/outpost";
import { replayValleysRun } from "../src/lib/duel/outpostValleys";
import { puzzleLevel } from "../src/lib/levels/levels";

export interface ServerReplay {
  score: number;
  replayTick: number;
  state: unknown;
}

const TABLE: Record<string, (p: any, a: string) => ServerReplay> = {
  hover: (p, a) => (p.hoverRev === HOVER_REV_SKIM ? replayHoverSkimRun(p.seed, a, puzzleLevel(p), p.raceBest) : p.hoverRev === HOVER_REV_RACE ? replayHoverRaceRun(p.seed, a, puzzleLevel(p)) : replayHoverRun(p.seed, a, p.hoverRev)),
  skyline: (p, a) => replaySkylineRun(p.seed, a, p.skylineRev, p.level),
  bintoss: (p, a) => replayBinTossRun(p.seed, a, p.binRev, p.level, p.swCalls),
  bullseye: (p, a) => ((p.bullRev ?? 0) >= BULLSEYE_REV_COMEBACK ? replayFlight10Run(p.seed, a, p.level, p.bullRev) : replayBullseyeRun(p.seed, a, p.winds, p.bullRev)),
  // Swerve: the race (swerveRev 6) and the rock field (swerveRev 2 to 5) have an engine replay; the lane runner has none.
  swerve: (p, a) => (p.swerveRev ?? 0) >= SWERVE_REV_RACE ? replaySwerveRaceRun(p.seed, a, puzzleLevel(p), p.best, p.swerveRev!) : replaySwerve2Run(p.seed, a, p.level, p.swerveRev),
  matchup: (p, a) => replayMatchupRun(p.seed, a, p.matchupRev),
  breaker: (p, a) => replayBreakerRun(p.seed, a, p.brkRev),
  pinball: (p, a) => replayPinballRun(p.seed, a, p.pinRev),
  minesweeper: (p, a) => replayMinesweeperRun(p.seed, a, p.minesRev),
  mahjong: (p, a) => replayMahjongRun(p.seed, a, p.mahjongRev),
  homerun: (p, a) => replayHomerunRun(p.seed, a, p.homerunRev),
  freekick: (p, a) => replayFreekickRun(p.seed, a, p.freekickRev),
  racing: (p, a) => replayRacingRun(p.seed, a, p.racingRev),
  freecell: (p, a) => replayFreecellRun(p.seed, a, p.freecellRev),
  tripeaks: (p, a) => replayTripeaksRun(p.seed, a, p.tripeaksRev),
  pokersquares: (p, a) => replayPokerSquaresRun(p.seed, a, p.pokerSquaresRev),
  fivehands: (p, a) => replayFiveHandsRun(p.seed, a, p.fiveHandsRev),
  // Ricochet: the ninja wall-climb on ricoRev 2, else the original shaft.
  ricochet: (p, a) => (isMoonRev(p.ricoRev) ? replayMoonRun(p.seed, a, p.ricoRev, p.level) : isNinjaRev(p.ricoRev) ? replayNinjaRun(p.seed, a) : replayRicoRun(p.seed, a)),
  // Bastion: bastionRev 2's tank game; the original turret for unstamped rounds.
  bastion: (p, a) => (isBastionValley(p.bastionRev) ? replayBastionValleyRun(p.seed, a, p.level, p.bastionRev) : isBastionTank(p.bastionRev) ? replayBastionTankRun(p.seed, a, p.bastionRev) : replayBastionRun(p.seed, a)),
  pyramid: (p, a) => replayPyramidRun(p.seed, a, p.pyramidRev),
  golfsol: (p, a) => replayGolfSolRun(p.seed, a, p.golfSolRev),
  nightshift: (p, a) => replayNightshiftRun(p.seed, a, (p as { level?: Level | null }).level, undefined, p.shiftRev),
  // The Reactor (reactorRev 1, Dec 2026): on the stored level. Added with the new-games batch (21 Dec 2026).
  reactor: (p, a) => replayReactorRun(p.seed, a, (p as { reactorRev?: number | null }).reactorRev, (p as { level?: Level | null }).level),
  // The Storm (22 Dec 2026): on the stored level and stormRev.
  storm: (p, a) => replayStormRun(p.seed, a, (p as { level?: Level | null }).level, undefined, (p as { stormRev?: number | null }).stormRev),
  // Follow's eight more (24 Dec 2026): on the stored level and stamp.
  fragile: (p, a) => replayFragileRun(p.seed, a, p.level, undefined, p.fragileRev),
  bringdown: (p, a) => replayBringdownRun(p.seed, a, p.level, undefined, p.bringdownRev),
  touchdown: (p, a) => replayTouchdownRun(p.seed, a, p.level, undefined, p.touchdownRev),
  pastlives: (p, a) => replayPastRun(p.seed, a, p.level, undefined, p.pastRev),
  sender: (p, a) => replaySenderRun(p.seed, a, p.level, undefined, p.senderRev),
  // Swallow the Sun and Flail (27 Dec 2026): on the stored level.
  swallow: (p, a) => replaySwallowRun(p.seed, a, p.level, undefined, p.swallowRev),
  flail: (p, a) => replayFlailRun(p.seed, a, p.level, undefined, p.flailRev),
  downhill: (p, a) => replayDownhillRun(p.seed, a, p.level, p.downhillRev, p.parAt),
  slipstream: (p, a) => replaySlipstreamRun(p.seed, a, p.level, p.slipstreamRev),
  stampede: (p, a) => replayStampedeRun(p.seed, a, p.level, p.stampedeRev),
  goldrush: (p, a) => (p.goldrushRev === 3 ? replayGoldrush3Run(p.seed, a, p.level) : p.goldrushRev === 2 ? replayGoldrush2Run(p.seed, a, p.level) : replayGoldrushRun(p.seed, a, p.level)),
  chargebank: (p, a) => replayChargebankRun(p.seed, a, p.level, undefined, p.bankRev),
  circuit: (p, a) => replayCircuitRun(p.seed, a, p.level, undefined, p.circuitRev),
  divide: (p, a) => replayDivideRun(p.seed, a, p.level, undefined, p.divideRev),
  onebolt: (p, a) => replayOneboltRun(p.seed, a, p.level, undefined, p.boltRev),
  hitme: (p, a) => replayHitmeRun(p.seed, a, p.level, undefined, p.hitRev),
  allrounder: (p, a) => replayRounderRun(p.seed, a, p.level),
  landing: (p, a) => replayLandingRun(p, a),
  onematch: (p, a) => replayOneMatchRun(p, a),
  tightfit: (p, a) => replayTightFitRun(p, a),
  muggins: (p, a) => replayMugginsRun(p.seed, a, p.mugginsRev),
  rummy: (p, a) => replayRummyRun(p.seed, a, p.rummyRev, (p as { level?: string | null }).level),
  rally: (p, a) => replayRallyRun(p.seed, a, p.rallyRev),
  slice: (p, a) => replaySliceRun(p.seed, a, p.sliceRev),
  bubble: (p, a) => replayBubbleRun(p.seed, a, p.bubbleRev, (p as { level?: unknown }).level),
  beat: (p, a) => replayBeatRun(p.seed, a, p.beatRev),
  snake: (p, a) => replaySnakeRun(p.seed, a, p.snakeRev, p.level),
  cross: (p, a) => replayCrossRun(p.seed, a, p.crossRev),
  wavefront: (p, a) => replayWavefrontRun(p.seed, a, p.wavRev),
  flip: (p, a) => (p.flipRev ?? 0) >= FLIP_REV_RACE ? replayFlipRaceRun(p.seed, a, p.level, p.best) : replayFlipRun(p.seed, a, p.flipRev, p.level),
  junction: (p, a) => replayJunctionRun(p.seed, a, p.junctionRev),
  inkbridge: (p, a) => replayInkBridgeRun(p.seed, a, p.inkRev, p.level),
  burst: (p, a) => replayBurstRun(p.seed, a, p.burstRev),
  orbit: (p, a) => replayOrbitRun(p.seed, a, p.orbitRev, p.planets, p.holes, p.extras, undefined, p.level),
  swing: (p, a) => (p.swingRev ?? 0) >= SWING_REV_FOREST ? replayGrapplerRun(p.seed, a, puzzleLevel(p), p.best) : replaySwingRun(p.seed, a, p.swingRev, undefined, p.level),
  snip: (p, a) => replaySnipRun(p.seed, a, p.snipRev),
  tilt: (p, a) => replayTiltRun(p.seed, a, p.tiltRev, p.level),
  balltrack: (p, a) => replayBallTrackRun(p.course, p.seed, a, p.btRev),
  whack: (p, a) => replayWhackRun(p.seed, a, p.whackRev, p.bonkLevel),
  clayshoot: (p, a) => replayClayRun(p.seed, a, p.clayRev),
  tendrop: (p, a) => replayTenDropRun(p.seed, a, p.tenRev, tenStagesOf(p)),
  wordfall: (p, a) => replayWordfallRun(p.seed, a, p.wordfallRev),
  stroop: (p, a) => replayColourClashRun(p.seed, a, clashVariantOf(p)),
  // The Sports group (30 Oct 2026).
  minigolf: (p, a) => replayMinigolfRun(p.seed, a, p.pars, p.golfRev, minigolfCourseOf(p)),
  pool: (p, a) => replayPoolRun(p.seed, a, p.poolRev),
  curling: (p, a) => replayCurlingRun(p.seed, a, p.curlRev, p.level),
  blockfall: (p, a) => replayBlockfallRun(p.seed, a, p.blockfallRev),
  alleyroll: (p, a) => replayAlleyRollRun(p.seed, a, p.alleyRollRev),
  // Puck Rush (puckRev 1, Dec 2026): on the stored level.
  puckrush: (p, a) => replayPuckRushRun(p.seed, a, p.puckRev, p.level),
  // Vertigo (vertigoRev 1, Dec 2026): on the stored level.
  vertigo: (p, a) => replayVertigoRun(p.seed, a, p.vertigoRev, p.level),
  // Outpost (outpostRev 1, Dec 2026): on the stored level.
  outpost: (p, a) => (p.outpostRev === 3 ? replayValleysRun(p.seed, a, p.level) : replayOutpostRun(p.seed, a, p.outpostRev, p.level)),
};

export function serverReplay(puzzle: PuzzleData, answer: string): ServerReplay {
  const fn = TABLE[puzzle.type];
  if (!fn) throw new Error(`no server replay for ${puzzle.type}`);
  const r = fn(puzzle, answer);
  return { score: r.score, replayTick: r.replayTick, state: r.state };
}
