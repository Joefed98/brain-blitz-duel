/**
 * Round replays (display only): rebuilds a stored arcade or engine round tick by
 * tick from the stored puzzle and the stored run string, with the game's own
 * sim. Nothing here writes to a sim, a score or stored data — a stepper is the
 * server replay loop (src/lib/duel/<game>.ts `replay…Run`) opened up so the
 * phone can draw every tick and seek. scripts/replay-check.ts proves, for every
 * game and stored fixture run, that the stepper's final state is deep-equal to
 * the server replay's and its score equals the stored score.
 *
 * Every engine run string shares "seed|claimedScore|inputs|endTick|checkpoints[~diag]";
 * `inputs` is a tap-tick list for tap games (Hover, High Rise) and t:k:a:b:c:d
 * events for the rest.
 */
import { puzzleLevel } from "@/lib/levels/levels";
import {
  checkInputEvents,
  decodeInputEvents,
  sanitizeTaps,
  type ArcadeGame,
  type ArcadeInputEvent,
} from "@/lib/arcade/engine";
import type { PuzzleData } from "@/lib/duel/types";

import { hoverGameFor } from "@/lib/arcade/hover";
import { HOVER_REV_RACE, hoverRaceGameFor } from "@/lib/arcade/hoverRace";
import { hoverSkimGameFor, isHoverSkimRev } from "@/lib/arcade/hoverSkim";
import { skylineGameFor } from "@/lib/arcade/skyline";
import { binTossGameFor } from "@/lib/arcade/binToss";
import { bullseyeGame, bullseyeInitFor } from "@/lib/arcade/bullseye";
import { SWERVE_REV_COMEBACK, svLevelOf, swerveGame2 } from "@/lib/arcade/swerve2";
import { SWERVE_REV_RACE, SVR_RUN_TICKS, swerveRaceGame } from "@/lib/arcade/swerveRace";
import { svrLevelOf, svrRevOf } from "@/lib/arcade/swerveRaceCourse";
import { BULLSEYE_REV_COMEBACK, flightGame, fpLevelOf } from "@/lib/arcade/flight10";
import { matchupGameFor } from "@/lib/arcade/matchup";
import { breakerGameFor } from "@/lib/arcade/breaker";
import { pinballGameForAny } from "@/lib/arcade/pinball4";
import { minesweeperGameFor } from "@/lib/arcade/minesweeper";
import { mahjongGameAt } from "@/lib/arcade/mahjong";
import { homerunGameFor } from "@/lib/arcade/homerun";
import { bastionGame } from "@/lib/arcade/bastion";
import { bastionTankGameFor } from "@/lib/arcade/bastionTank";
import { bastionValleyGameFor, BASTION_REV_VALLEY } from "@/lib/arcade/bastionValley";
import { freekickGameFor } from "@/lib/arcade/freekick";
import { racingGameFor, racingLevelOf } from "@/lib/arcade/racing";
import { freecellGameAt } from "@/lib/arcade/cards/freecell";
import { levelOfPuzzle } from "@/lib/levels/levels";
import { tripeaksGameAt } from "@/lib/arcade/cards/tripeaks";
import { rummyGameAt } from "@/lib/arcade/cards/rummy";
import { pokerSquaresGameFor } from "@/lib/arcade/cards/pokerSquares";
import { fiveHandsGameAt } from "@/lib/arcade/cards/fiveHands";
import { fhDraftRev, fiveHandsDraftGame } from "@/lib/arcade/cards/fiveHandsDraft";
import { moonAnyGameFor } from "@/lib/arcade/moonRace";
import { ricoGame } from "@/lib/arcade/ricochet";
import { isNinjaRev } from "@/lib/duel/ricochet";
import { pyramidGameAt } from "@/lib/arcade/cards/pyramid";
import { golfSolGameFor } from "@/lib/arcade/cards/golfSol";
import { nightshiftGameFor } from "@/lib/arcade/nightshift";
import { mugginsGameFor } from "@/lib/arcade/cards/muggins";
import { minigolfGameFor } from "@/lib/arcade/minigolf";
import { minigolfCourseOf } from "@/lib/duel/minigolf";
import { poolGameFor } from "@/lib/arcade/pool";
import { curlingGameFor } from "@/lib/arcade/curling";
import { blockfallGameFor } from "@/lib/arcade/blockfall";
import { alleyRollGameFor } from "@/lib/arcade/alleyroll";
import { puckRushGameFor } from "@/lib/arcade/puckrush";
import { VERTIGO_REV_ROLL, vertigoGameFor, vgLevelOf } from "@/lib/arcade/vertigo";
import { vertigoRollGameFor } from "@/lib/arcade/vertigoRoll";
import { outpostGameFor } from "@/lib/arcade/outpost";
import { OUTPOST_REV_VALLEYS, vyGameFor } from "@/lib/arcade/outpostValleys";
import { vyLevelOf } from "@/lib/duel/outpostValleys";
import { rallyGameFor } from "@/lib/arcade/rally";
import { sliceGameFor } from "@/lib/arcade/slice";
import { reactorGameFor } from "@/lib/arcade/reactor";
import { stormGameFor, stormRevOf } from "@/lib/arcade/storm";
import { touchdownGameFor, touchdownRevOf } from "@/lib/arcade/touchdown";
import { bringdownGameFor, bringdownRevOf } from "@/lib/arcade/bringdown";
import { fragileGameFor, fragileRevOf } from "@/lib/arcade/fragile";
import { pastGameFor, pastRevOf } from "@/lib/arcade/pastlives";
import { senderGameFor, senderRevOf } from "@/lib/arcade/sender";
import { flailAnyGameFor } from "@/lib/arcade/flailGame";
import { swallowGameFor, swallowRevOf } from "@/lib/arcade/swallow";
import { downhillGameFor } from "@/lib/arcade/downhill";
import { slipstreamGameFor } from "@/lib/arcade/slipstream";
import { stampedeGameFor } from "@/lib/arcade/stampede";
import { goldrushGameFor } from "@/lib/arcade/goldrush";
import { goldrush2GameFor, GOLDRUSH_REV_DEEP, GOLDRUSH_REV_DEPOT, GOLDRUSH_REV_SIZE } from "@/lib/arcade/goldrush2";
import { chargebankGameOf } from "@/lib/arcade/chargebank2";
import { circuitGameFor } from "@/lib/arcade/circuit";
import { divideGameFor } from "@/lib/arcade/divide";
import { hitmeGameFor } from "@/lib/arcade/hitme";
import { rounderGameFor } from "@/lib/arcade/allrounder";
import { oneboltGameFor } from "@/lib/arcade/onebolt";
import { landingGameFor } from "@/lib/arcade/landing";
import { oneMatchGameFor, oneMatchRevOf } from "@/lib/arcade/onematch";
import { tightFitGameFor, tightFitRevOf } from "@/lib/arcade/tightfit";
import { bubbleGameFor } from "@/lib/arcade/bubble";
import { beatGameFor } from "@/lib/arcade/beat";
import { snakeGameFor } from "@/lib/arcade/snake";
import { crossGameFor } from "@/lib/arcade/cross";
import { wavefrontGameFor } from "@/lib/arcade/wavefront";
import { flipGameFor } from "@/lib/arcade/flip";
import { FLIP_REV_RACE, FR_RUN_TICKS, flipRaceGame } from "@/lib/arcade/flipRace";
import { frLevelOf } from "@/lib/arcade/flipRaceLevels";
import { junctionGameFor } from "@/lib/arcade/junction";
import { inkBridgeGameFor } from "@/lib/arcade/inkBridge";
import { burstGameFor } from "@/lib/arcade/burst";
import {
  orbitGame,
  ORBIT_REV3,
  ORBIT_REV4,
  ORBIT_REV_BAND,
  ORBIT_REV_TUNED,
  ORBIT_REV_SWEPT,
  ORBIT_REV_TALL,
  ORBIT_REV_TARGET, ORBIT_REV_STRICT, orbitXpRev,
} from "@/lib/arcade/orbit";
import {
  buildCourse3,
  decodeOrbitHoles,
  decodeRev3Planets,
  initBandFrom,
  initRev3From,
  initRev4From,
  initTunedFrom,
  initSweptFrom,
  initTallFrom,
  initTargetFrom, initStrictFrom,
  orbitStartForPuzzle,
  orbitRev3Game,
  ORBIT_REV3_WORLD_W,
} from "@/lib/arcade/orbitRev3";
import { swingGameFor } from "@/lib/arcade/swing";
import { GR_RUN_TICKS, grapplerRaceGame, SWING_REV_FOREST } from "@/lib/arcade/grapplerRace";
import { grLevelOf } from "@/lib/arcade/grapplerLevels";
import { snipGameFor } from "@/lib/arcade/snip";
import { tiltGameForLevel } from "@/lib/arcade/tilt";
import { makeBallTrackGame } from "@/lib/arcade/ballTrack";
import { whackGameFor } from "@/lib/arcade/whack";
import { clayGameFor } from "@/lib/arcade/clayShoot";
import { tenDropGame, tenDropInit } from "@/lib/arcade/tenDrop";
import { tenStagesOf } from "@/lib/duel/tenDrop";
import { wordfallGameFor } from "@/lib/arcade/wordfall";
import { clashVariantOf, colourClashGameFor } from "@/lib/arcade/colourClash";

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyGame = ArcadeGame<any, any>;

/** The stored run's parts, as every engine replay reads them. */
export interface ParsedRun {
  seed: number;
  claimedScore: number;
  inputField: string;
  endTick: number;
}

export function parseRun(raw: string): ParsedRun {
  const [seedPart = "", scorePart = "", inputPart = "", tickPart = ""] = (
    String(raw ?? "").split("~")[0] ?? ""
  ).split("|");
  return {
    seed: Number.parseInt(seedPart, 10) || 0,
    claimedScore: Number.parseInt(scorePart, 10) || 0,
    inputField: inputPart,
    endTick: Number.parseInt(tickPart, 10) || 0,
  };
}

/** Everything a replay needs about one game, for one stored puzzle. */
interface GameSource {
  game: AnyGame;
  /** Start state when the game's own init(seed) is not the one the server uses. */
  init?: () => any;
  /** Tap games take a boolean per tick; the rest take an event or null. */
  taps?: boolean;
  /** Tenfall: a short endTick always stops the replay (the run can end early). */
  endAlwaysStops?: boolean;
  /** Letterfall's replay checks words: the dictionary must be loaded first. */
  needsDict?: boolean;
  /** Landing Lights: a log with any invalid input replays idle, as its server replay does (arcadeRun.ts). */
  rejectInvalidInputs?: boolean;
}

const rev = (p: PuzzleData, key: string): number | undefined => {
  const value = (p as unknown as Record<string, unknown>)[key];
  return typeof value === "number" ? value : undefined;
};
const seedOf = (p: PuzzleData): number => ("seed" in p ? Number((p as { seed: number }).seed) : 1);

function orbitSource(p: PuzzleData): GameSource {
  const orbitRev = rev(p, "orbitRev");
  // orbitRev 12 (the expansion to 200) and 13 (the arcade standard): the stamped course, holes and features.
  if (orbitXpRev(orbitRev) && p.type === "orbit") {
    const start = orbitStartForPuzzle(p);
    if (start) return { game: orbitRev3Game as AnyGame, init: start };
  }
  if (
    orbitRev === ORBIT_REV3 ||
    orbitRev === ORBIT_REV4 ||
    orbitRev === ORBIT_REV_BAND ||
    orbitRev === ORBIT_REV_TUNED ||
    orbitRev === ORBIT_REV_SWEPT ||
    orbitRev === ORBIT_REV_TALL ||
    orbitRev === ORBIT_REV_TARGET ||
    orbitRev === ORBIT_REV_STRICT ||
    orbitRev === ORBIT_REV_STRICT
  ) {
    const raw = p as unknown as {
      planets?: Parameters<typeof decodeRev3Planets>[0];
      holes?: Parameters<typeof decodeOrbitHoles>[0];
    };
    const seed = seedOf(p);
    const start = () => {
      const planets =
        raw.planets && raw.planets.length > 0
          ? decodeRev3Planets(raw.planets)
          : buildCourse3(seed, ORBIT_REV3_WORLD_W).planets;
      const holes = decodeOrbitHoles(raw.holes ?? []);
      return orbitRev === ORBIT_REV_STRICT
        ? initStrictFrom(planets, ORBIT_REV3_WORLD_W, holes)
        : orbitRev === ORBIT_REV_TARGET
        ? initTargetFrom(planets, ORBIT_REV3_WORLD_W, holes)
        : orbitRev === ORBIT_REV_TALL
        ? initTallFrom(planets, ORBIT_REV3_WORLD_W, holes)
        : orbitRev === ORBIT_REV_SWEPT
        ? initSweptFrom(planets, ORBIT_REV3_WORLD_W, holes)
        : orbitRev === ORBIT_REV_TUNED
        ? initTunedFrom(planets, ORBIT_REV3_WORLD_W, holes)
        : orbitRev === ORBIT_REV_BAND
          ? initBandFrom(planets, ORBIT_REV3_WORLD_W, holes)
          : orbitRev === ORBIT_REV4
            ? initRev4From(planets, ORBIT_REV3_WORLD_W, holes)
            : initRev3From(planets, ORBIT_REV3_WORLD_W);
    };
    return { game: orbitRev3Game as AnyGame, init: start };
  }
  return { game: orbitGame as AnyGame };
}

/** One entry per replayable type: the arcade games plus Letterfall, Tenfall, Bonk, Pull! and Mixed Signals. */
const SOURCES: Record<string, (p: PuzzleData) => GameSource | null> = {
  // hoverRev 16 (the flight race): its own sim, and events (taps and boosts); a tap list before it.
  hover: (p) => isHoverSkimRev(rev(p, "hoverRev")) ? { game: hoverSkimGameFor(puzzleLevel(p), rev(p, "raceBest"), rev(p, "hoverRev")) as AnyGame } : rev(p, "hoverRev") === HOVER_REV_RACE ? { game: hoverRaceGameFor(puzzleLevel(p)) as AnyGame } : ({ game: hoverGameFor(rev(p, "hoverRev"), puzzleLevel(p)) as AnyGame, taps: true }),
  skyline: (p) => ({ game: skylineGameFor(rev(p, "skylineRev"), puzzleLevel(p)) as AnyGame, taps: true }),
  bintoss: (p) => ({ game: binTossGameFor(rev(p, "binRev"), puzzleLevel(p), p.type === "bintoss" ? p.swCalls : undefined) as AnyGame }),
  // bullRev 10 (Flightpath's comeback): the archery sim at the deal's level; older revs the darts stall.
  bullseye: (p) => (rev(p, "bullRev") ?? 0) >= BULLSEYE_REV_COMEBACK ? { game: flightGame(fpLevelOf(puzzleLevel(p)), rev(p, "bullRev")) as AnyGame } : ({
    game: bullseyeGame as AnyGame,
    init: () =>
      bullseyeInitFor(
        seedOf(p),
        (p as unknown as { winds?: number[] }).winds ?? [],
        rev(p, "bullRev"),
      ),
  }),
  matchup: (p) => ({ game: matchupGameFor(rev(p, "matchupRev"), puzzleLevel(p)) as AnyGame }),
  breaker: (p) => ({ game: breakerGameFor(rev(p, "brkRev"), puzzleLevel(p)) as AnyGame }),
  pinball: (p) => ({ game: pinballGameForAny(rev(p, "pinRev"), puzzleLevel(p)) as AnyGame }),
  minesweeper: (p) => ({ game: minesweeperGameFor(rev(p, "minesRev")) as AnyGame }),
  mahjong: (p) => ({ game: mahjongGameAt(rev(p, "mahjongRev"), levelOfPuzzle(p)) as AnyGame }),
  homerun: (p) => ({ game: homerunGameFor(rev(p, "homerunRev"), (p as { level?: string }).level) as AnyGame }),
  // Bastion: bastionRev 2's tank game; the original turret for unstamped rounds.
  bastion: (p) => ({ game: ((rev(p, "bastionRev") ?? 1) >= BASTION_REV_VALLEY ? bastionValleyGameFor((p as { level?: unknown }).level, rev(p, "bastionRev")) : (rev(p, "bastionRev") ?? 1) >= 2 ? bastionTankGameFor(rev(p, "bastionRev"), (p as { level?: unknown }).level) : bastionGame) as AnyGame }),
  freekick: (p) => ({ game: freekickGameFor(rev(p, "freekickRev"), (p as { level?: string }).level) as AnyGame }),
  racing: (p) => ({ game: racingGameFor(rev(p, "racingRev"), racingLevelOf((p as { racingLevel?: unknown }).racingLevel)) as AnyGame }),
  freecell: (p) => ({ game: freecellGameAt(rev(p, "freecellRev"), levelOfPuzzle(p)) as AnyGame }),
  tripeaks: (p) => ({ game: tripeaksGameAt(rev(p, "tripeaksRev"), levelOfPuzzle(p)) as AnyGame }),
  pokersquares: (p) => ({ game: pokerSquaresGameFor(rev(p, "pokerSquaresRev")) as AnyGame }),
  fivehands: (p) => ({ game: (fhDraftRev(rev(p, "fiveHandsRev")) ? fiveHandsDraftGame(levelOfPuzzle(p), rev(p, "fiveHandsRev")) : fiveHandsGameAt(rev(p, "fiveHandsRev"), levelOfPuzzle(p))) as AnyGame }),
  // Ricochet: the ninja wall-climb (ricoRev 2, events) or the original shaft (a tap list).
  ricochet: (p) => (isNinjaRev(rev(p, "ricoRev")) ? { game: moonAnyGameFor(rev(p, "ricoRev"), puzzleLevel(p)) as AnyGame } : { game: ricoGame as AnyGame, taps: true }),
  pyramid: (p) => ({ game: pyramidGameAt(rev(p, "pyramidRev"), levelOfPuzzle(p)) as AnyGame }),
  golfsol: (p) => ({ game: golfSolGameFor(rev(p, "golfSolRev")) as AnyGame }),
  rummy: (p) => ({ game: rummyGameAt(levelOfPuzzle(p), (p as { rummyRev?: number }).rummyRev) as AnyGame }),
  nightshift: (p) => ({ game: nightshiftGameFor(levelOfPuzzle(p), p.type === "nightshift" ? p.shiftRev : undefined) as AnyGame }),
  muggins: (p) => ({ game: mugginsGameFor(rev(p, "mugginsRev")) as AnyGame }),
  curling: (p) => ({ game: curlingGameFor(rev(p, "curlRev") ?? 1, (p as { level?: unknown }).level) as AnyGame }),
  blockfall: (p) => ({ game: blockfallGameFor(rev(p, "blockfallRev"), puzzleLevel(p)) as AnyGame }),
  puckrush: (p) => ({ game: puckRushGameFor(puzzleLevel(p), rev(p, "puckRev")) as AnyGame }),
  vertigo: (p) => ({ game: (p.type === "vertigo" && (p.vertigoRev ?? 1) >= VERTIGO_REV_ROLL ? vertigoRollGameFor(vgLevelOf(puzzleLevel(p)), p.vertigoRev) : vertigoGameFor(puzzleLevel(p), p.type === "vertigo" ? p.vertigoRev : undefined)) as AnyGame }),
  alleyroll: (p) => ({ game: alleyRollGameFor(rev(p, "alleyRollRev"), puzzleLevel(p)) as AnyGame }),
  outpost: (p) => ({ game: rev(p, "outpostRev") === OUTPOST_REV_VALLEYS ? vyGameFor(vyLevelOf(puzzleLevel(p))) as AnyGame : outpostGameFor(puzzleLevel(p), rev(p, "outpostRev")) as AnyGame }),
  pool: (p) => ({ game: poolGameFor(rev(p, "poolRev"), undefined, (p as { level?: unknown }).level) as AnyGame }),
  minigolf: (p) => ({ game: minigolfGameFor(p.type === "minigolf" ? p.pars : undefined, p.type === "minigolf" ? p.golfRev : undefined, p.type === "minigolf" ? minigolfCourseOf(p) : {}) as AnyGame }),
  rally: (p) => ({ game: rallyGameFor(rev(p, "rallyRev"), puzzleLevel(p)) as AnyGame }),
  slice: (p) => ({ game: sliceGameFor(rev(p, "sliceRev")) as AnyGame }),
  // The Storm (22 Dec 2026): Follow, so a struck-down player can watch the ones still in.
  storm: (p) => ({ game: stormGameFor(levelOfPuzzle(p), stormRevOf(rev(p, "stormRev"))) as AnyGame }),
  // Follow and the highlights for eight more (24 Dec 2026), each on the stored level and stamp as its server replay.
  fragile: (p) => ({ game: fragileGameFor(levelOfPuzzle(p), fragileRevOf(rev(p, "fragileRev"))) as AnyGame }),
  bringdown: (p) => ({ game: bringdownGameFor(levelOfPuzzle(p), bringdownRevOf(rev(p, "bringdownRev"))) as AnyGame }),
  touchdown: (p) => ({ game: touchdownGameFor(levelOfPuzzle(p), touchdownRevOf(rev(p, "touchdownRev"))) as AnyGame }),
  pastlives: (p) => ({ game: pastGameFor(levelOfPuzzle(p), pastRevOf(rev(p, "pastRev")) ?? undefined) as AnyGame }),
  sender: (p) => ({ game: senderGameFor(levelOfPuzzle(p), senderRevOf(rev(p, "senderRev")) ?? undefined) as AnyGame }),
  swallow: (p) => ({ game: swallowGameFor(levelOfPuzzle(p), swallowRevOf(rev(p, "swallowRev"))) as AnyGame }),
  flail: (p) => ({ game: flailAnyGameFor(levelOfPuzzle(p), rev(p, "flailRev")) as AnyGame }),
  downhill: (p) => ({ game: downhillGameFor(levelOfPuzzle(p), rev(p, "downhillRev"), (p as { parAt?: number[] }).parAt) as AnyGame }),
  slipstream: (p) => ({ game: slipstreamGameFor(levelOfPuzzle(p), rev(p, "slipstreamRev")) as AnyGame }),
  stampede: (p) => ({ game: stampedeGameFor(levelOfPuzzle(p), rev(p, "stampedeRev")) as AnyGame }),
  goldrush: (p) => {
    const r = rev(p, "goldrushRev");
    return { game: (r === GOLDRUSH_REV_DEPOT || r === GOLDRUSH_REV_DEEP || r === GOLDRUSH_REV_SIZE ? goldrush2GameFor(levelOfPuzzle(p), r) : goldrushGameFor(levelOfPuzzle(p))) as AnyGame };
  },
  chargebank: (p) => ({ game: chargebankGameOf(levelOfPuzzle(p), rev(p, "bankRev") ?? 1) as AnyGame }),
  circuit: (p) => ({ game: circuitGameFor(levelOfPuzzle(p), rev(p, "circuitRev")) as AnyGame }),
  divide: (p) => ({ game: divideGameFor(levelOfPuzzle(p), rev(p, "divideRev")) as AnyGame }),
  onematch: (p) => (p.type === "onematch" ? { game: oneMatchGameFor(p.level ?? "normal", p.boards, oneMatchRevOf(p)) as AnyGame, rejectInvalidInputs: true } : null),
  tightfit: (p) => (p.type === "tightfit" ? { game: tightFitGameFor(p.level ?? "normal", p.walls, tightFitRevOf(p)) as AnyGame, rejectInvalidInputs: true } : null),
  onebolt: (p) => ({ game: oneboltGameFor(levelOfPuzzle(p), rev(p, "boltRev")) as AnyGame }),
  hitme: (p) => ({ game: hitmeGameFor(levelOfPuzzle(p), rev(p, "hitRev")) as AnyGame }),
  allrounder: (p) => ({ game: rounderGameFor(levelOfPuzzle(p)) as AnyGame }),
  landing: (p) => (p.type === "landing" ? { game: landingGameFor(p.level ?? "normal", p.arrivals, p.landingRev) as AnyGame, rejectInvalidInputs: true } : null),
  reactor: (p) => ({ game: reactorGameFor(levelOfPuzzle(p), rev(p, "reactorRev")) as AnyGame }),
  bubble: (p) => ({ game: bubbleGameFor(rev(p, "bubbleRev"), (p as { level?: unknown }).level) as AnyGame }),
  beat: (p) => ({ game: beatGameFor(rev(p, "beatRev"), puzzleLevel(p)) as AnyGame }),
  snake: (p) => ({ game: snakeGameFor(rev(p, "snakeRev"), puzzleLevel(p)) as AnyGame }),
  cross: (p) => ({ game: crossGameFor(rev(p, "crossRev"), puzzleLevel(p)) as AnyGame }),
  wavefront: (p) => ({ game: wavefrontGameFor(rev(p, "wavRev"), puzzleLevel(p)) as AnyGame }),
  // flipRev 19 (1 Jan 2027, the lava sprint) replays on its own sim.
  flip: (p) => ({ game: ((rev(p, "flipRev") ?? 0) >= FLIP_REV_RACE ? flipRaceGame(frLevelOf(puzzleLevel(p)), (p.type === "flip" && p.best) || FR_RUN_TICKS) : flipGameFor(rev(p, "flipRev"), puzzleLevel(p))) as AnyGame }),
  junction: (p) => ({ game: junctionGameFor(rev(p, "junctionRev")) as AnyGame }),
  inkbridge: (p) => ({ game: inkBridgeGameFor(rev(p, "inkRev"), (p as { level?: unknown }).level) as AnyGame }),
  burst: (p) => ({ game: burstGameFor(rev(p, "burstRev"), puzzleLevel(p)) as AnyGame }),
  orbit: orbitSource,
  // swingRev 24 (the race through the forest) replays on its own sim.
  swing: (p) => ((rev(p, "swingRev") ?? 0) >= SWING_REV_FOREST ? { game: grapplerRaceGame(grLevelOf(puzzleLevel(p)), (p.type === "swing" && p.best) || GR_RUN_TICKS - 1) as AnyGame } : { game: swingGameFor(rev(p, "swingRev"), puzzleLevel(p)) as AnyGame }),
  snip: (p) => ({ game: snipGameFor(rev(p, "snipRev")) as AnyGame }),
  tilt: (p) => ({ game: tiltGameForLevel(rev(p, "tiltRev"), (p as { level?: unknown }).level) as AnyGame }),
  balltrack: (p) => ({
    game: makeBallTrackGame(
      (p as unknown as { course: Parameters<typeof makeBallTrackGame>[0] }).course,
      rev(p, "btRev"),
    ) as AnyGame,
  }),
  whack: (p) => ({ game: whackGameFor(rev(p, "whackRev"), p.type === "whack" ? p.bonkLevel : undefined) as AnyGame }),
  clayshoot: (p) => ({ game: clayGameFor(rev(p, "clayRev"), p.type === "clayshoot" ? p.pullLevel : undefined) as AnyGame }),
  // tenRev 1 (puzzle score shape) rides in the start state, as replayTenDropRun's tenDropInit puts it.
  tendrop: (p) => ({
    game: tenDropGame as AnyGame,
    init: () => tenDropInit(seedOf(p), rev(p, "tenRev"), p.type === "tendrop" ? tenStagesOf(p) : undefined),
    endAlwaysStops: true,
  }),
  wordfall: (p) => ({ game: wordfallGameFor(rev(p, "wordfallRev")) as AnyGame, needsDict: true }),
  stroop: (p) => ({ game: colourClashGameFor(clashVariantOf(p as never)) as AnyGame }),
  // Swerve's race (swerveRev 6, 31 Dec 2026, and 7 and 8, 2 Jan 2027) replays on its own sim. Swerve's comeback (swerveRev 2) replays on its engine; the unstamped lane runner has no engine replay.
  swerve: (p) => ((rev(p, "swerveRev") ?? 0) >= SWERVE_REV_RACE ? { game: swerveRaceGame(svrLevelOf(puzzleLevel(p)), (p.type === "swerve" && p.best) || SVR_RUN_TICKS, svrRevOf(rev(p, "swerveRev"))) as AnyGame } : (rev(p, "swerveRev") ?? 0) >= SWERVE_REV_COMEBACK ? { game: swerveGame2(svLevelOf(puzzleLevel(p)), rev(p, "swerveRev")) as AnyGame } : null),
};

/** Types a stored round can be replayed for. */
export const REPLAY_TYPES = Object.keys(SOURCES);

export function canReplay(type: string): boolean {
  return type in SOURCES;
}

/** The sim (with the server's start state) a stored round replays on; for scripts that drive a fresh run. */
export function replayGameFor(puzzle: PuzzleData): AnyGame | null {
  const source = SOURCES[puzzle.type]?.(puzzle);
  if (!source) return null;
  const init = source.init;
  return init ? { ...source.game, init: () => init() } : source.game;
}

/**
 * Follow (stage 3 PR 8): the sim a live run is followed on (with the server's start state, as replayGameFor), and how its
 * inputs travel (tap ticks, or t:k:a:b:c:d events). Null for a type with no engine replay, or one whose replay needs the
 * dictionary loaded (Letterfall, retired).
 */
export function followSourceFor(puzzle: PuzzleData): { game: AnyGame; taps: boolean } | null {
  const source = SOURCES[puzzle.type]?.(puzzle);
  if (!source || source.needsDict) return null;
  const init = source.init;
  return { game: init ? { ...source.game, init: () => init() } : source.game, taps: source.taps === true };
}

export interface ReplayStepper<S = any> {
  type: string;
  /** The game's fixed run length. */
  runTicks: number;
  /** The last tick the server's replay steps to (the run may end sooner by isOver). */
  lastTick: number;
  needsDict: boolean;
  init: () => S;
  /** Applies the stored input for `tick` (the next tick after state.tick). */
  step: (state: S, tick: number) => S;
  isOver: (state: S) => boolean;
  score: (state: S) => number;
}

/** A stepper for this stored round, or null when the type has no engine replay. */
export function makeStepper(puzzle: PuzzleData, answer: string): ReplayStepper | null {
  const source = SOURCES[puzzle.type]?.(puzzle);
  if (!source) return null;
  const { game } = source;
  const runTicks = game.runTicks;
  const run = parseRun(answer);
  const endTick = run.endTick > 0 ? Math.min(run.endTick, runTicks) : 0;
  const lastTick = source.endAlwaysStops
    ? endTick > 0
      ? endTick
      : runTicks
    : endTick > 0 && endTick < runTicks
      ? endTick
      : runTicks;
  const seed = seedOf(puzzle);
  let input: (tick: number) => unknown;
  if (source.taps) {
    const ticks = run.inputField
      .split(",")
      .map((part) => Number.parseInt(part, 10))
      .filter((tick) => Number.isInteger(tick));
    const taps = new Set(sanitizeTaps(ticks, runTicks).ticks);
    input = (tick) => taps.has(tick);
  } else {
    const events = new Map<number, ArcadeInputEvent>();
    const check = checkInputEvents(
      decodeInputEvents(run.inputField),
      runTicks,
      game.inputRanges ?? [],
    );
    if (check.ok || !source.rejectInvalidInputs) for (const event of check.events) events.set(event.t, event);
    input = (tick) => events.get(tick) ?? null;
  }
  return {
    type: puzzle.type,
    runTicks,
    lastTick,
    needsDict: source.needsDict === true,
    init: source.init ?? (() => game.init(seed)),
    step: (state, tick) => game.step(state, input(tick)),
    isOver: (state) => game.isOver(state),
    score: (state) => game.score(state),
  };
}

export interface ReplayEnd<S = any> {
  state: S;
  /** The last tick that ran (the server's replayTick). */
  ticks: number;
  score: number;
}

/** Plays the stored round to its end exactly as the server replay does. */
export function replayToEnd<S>(
  stepper: ReplayStepper<S>,
  onTick?: (state: S, tick: number, previous: S) => void,
): ReplayEnd<S> {
  let state = stepper.init();
  let ticks = 0;
  for (let tick = 1; tick <= stepper.lastTick; tick++) {
    const previous = state;
    state = stepper.step(state, tick);
    ticks = tick;
    onTick?.(state, tick, previous);
    if (stepper.isOver(state)) break;
  }
  return { state, ticks, score: stepper.score(state) };
}
