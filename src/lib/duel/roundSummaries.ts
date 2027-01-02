import { ONEMATCH_TIME_MS } from "./onematch";
import { INK_REV_PLUCK } from "@/lib/arcade/inkBridge";
import { TIGHTFIT_TIME_MS } from "./tightfit";
import { spotPlay } from "./attentionPlay/doubleTake";
import { bombPlay } from "./attentionPlay/bombDefusal";
import { commonGroundPlay } from "./attentionPlay/commonGround";
import { pairPlay } from "./attentionPlay/matchmaker";
import { floodPlayable } from "./flood";
import { flowCellCount, flowGrid } from "./flow";
import { equationVerdict, gapStageText, usesOperatorGaps } from "./operatorGaps";
import { usesParMoves } from "./parMoves";
import { pipesDims } from "./logic";
import { pairsOf } from "./attentionLevels";
import { bastionBaseMax } from "@/lib/arcade/bastionTank";
import { bastionSpecFor, BASTION_REV_VALLEY, VALLEY } from "@/lib/arcade/bastionValley";
import { PUZZLE_SCORE_REV, puzzleScoreRevOf } from "./puzzleScoreRev";
import { ARCADE_STANDARD } from "@/lib/arcade/standard";
import { isSummitPark, TP_REV_PLAN } from "@/lib/arcade/cards/tripeaks";
import { mahjongBridged } from "@/lib/arcade/mahjong";
import { fcPlayLevelOf, fcPlayTable, isFcCosts } from "@/lib/arcade/cards/freecell";
import { CV } from "@/lib/arcade/flipCave";
import { homerunStdSpecFor } from "@/lib/arcade/homerun";
import { FREEKICK_REV_9, FREEKICK_V8_STD_SPEC } from "@/lib/arcade/freekickV8";
import { LAB_STARS } from "./depth/labyrinth";
import { usesStandard } from "./standard/stamps";
import { usesWordPlay } from "./wordPlay/stamps";
import { solutionProgress } from "./progressFigures";
import { PUZZLE_SCORE_REV_BANDS } from "./puzzleScoreRev2";
import {
  SPOT_REV1_PER_SCENE,
  SPOT_REV1_SCENES,
  countUpStageTruth,
  parseSpotTaps,
  scanRev1StageResult,
  scanStageMatches,
  spotTwoResult,
  usesCountRev2,
  usesScanRev1,
  usesSpotRev1,
} from "./attentionRev";
import { chainRecovers, chainRules } from "./chain";
import { tilesLayout } from "./tiles";
import { isTopsy, topsyTotalBalls, TOPSY_STARS } from "./topsy";
import { isJumbledGradient, JUMBLED_MOVABLE } from "./jumbled";
import { equationTryLimit, splitCountSuffix } from "./moveLimits";
import { WORDHUNT_REV_CURVE, WORDSMITH_REV_CURVE } from "./scoring";
import { decodeSteps, madeDistance, replayTargetSteps } from "./target";
import { crossLine } from "@/lib/duel/crossLine";
import { BT_BALLS } from "@/lib/arcade/ballTrack";
import { WF_PAR } from "@/lib/arcade/wordfall";
import { CLAY_REV_BANDS } from "@/lib/arcade/clayShoot";
import { equationStageCorrect, parseCount, parseSelection, scanStageResult, splitStages } from "./stagedRounds";
import {
  EQUATION_TIME_MS,
  BLOCK_FREE_CELLS,
  BLOCK_TIME_MS,
  NUMHUNT_COUNT,
  ROUND_MS,
  SPOT_DIFFERENCES,
  SPOT_TIME_MS,
  TARGET_TIME_MS,
  UNBLOCK_TIME_MS,
  WORDHUNT_TIME_MS,
  wordHuntPoints,
  WORDSMITH_TIME_MS,
  wordsmithPoints,
  LIGHTS_TIME_MS,
  PIPES_CELLS,
  PIPES_TIME_MS,
  SUDOKU_TIME_MS,
  FLOW_TIME_MS,
  FLOW_PAIRS,
  SLIDE_TIME_MS,
  PUSH_TIME_MS,
  LASER_TIME_MS,
  MAZE_TIME_MS,
  TOWER_TIME_MS,
  type PlayerRoundDetail,
  type PuzzleData,
  type PuzzleType,
  type RoundResultRow,
} from "./types";
import { BOMB_TIME_MS, SAFE_DIALS, SAFE_TIME_MS, TUBES_COLOURS, TUBES_TIME_MS, isBallTrackArcade } from "./types";
import { BRINGDOWN_TIME_MS, FRAGILE_TIME_MS } from "./types";
import {
  CHAIN_TIME_MS,
  GRAV_TIME_MS,
  NONO_TIME_MS,
  PAIR_PAIRS,
  PAIR_TIME_MS,
  FLOOD_CELLS,
  FLOOD_TIME_MS,
  TILES_TIME_MS,
  RINGS_SEGMENTS,
  RINGS_TIME_MS,
  HOVER_TIME_MS,
  SWERVE_TIME_MS,
  SKYLINE_TIME_MS,
  BINTOSS_TIME_MS,
  MINIGOLF_TIME_MS,
  POOL_TIME_MS,
  CURLING_TIME_MS,
  BULLSEYE_TIME_MS,
  MATCHUP_TIME_MS,
  SNAKE_TIME_MS,
  CROSS_TIME_MS,
  DUAL_TIME_MS,
  RICO_TIME_MS,
  BREAKER_TIME_MS,
  RALLY_TIME_MS,
  STEADY_TIME_MS,
  SLICE_TIME_MS,
  BUBBLE_TIME_MS,
  BEAT_TIME_MS,
  WHACK_TIME_MS,
  TENDROP_TIME_MS,
  WORDFALL_TIME_MS,
  CLAYSHOOT_TIME_MS,
  TENTS_TIME_MS,
  SHIKAKU_TIME_MS,
  FENCES_TIME_MS,
  FILLOMINO_TIME_MS,
  BRIDGES_TIME_MS,
  KAKURO_TIME_MS,
  LIGHTUP_TIME_MS,
  BALLTRACK_TIME_MS,
  NUMPYRAMID_TIME_MS,
  TRAIL_TIME_MS,
  MEASURE_TIME_MS,
  CHECKOUT_TIME_MS,
  NUMLINE_TIME_MS,
  DIG_TIME_MS,
  WORDSEARCH_TIME_MS,
  LETTERWHEEL_TIME_MS,
  STRIKEOUT_TIME_MS,
  CODEWORD_TIME_MS,
  SWAPWORD_TIME_MS,
  WAVEFRONT_TIME_MS,
  BASTION_TIME_MS,
  ROOFTOP_TIME_MS,
  FLIP_TIME_MS,
  JUNCTION_TIME_MS,
  INKBRIDGE_TIME_MS,
  BURST_TIME_MS,
  ORBIT_TIME_MS,
  SWING_TIME_MS,
  SNIP_TIME_MS,
  TILT_TIME_MS,
  HOTFLOOR_TIME_MS,
  PINBALL_TIME_MS,
  MINESWEEPER_TIME_MS,
  MAHJONG_TIME_MS,
  HOMERUN_TIME_MS,
  FREEKICK_TIME_MS,
  RACING_TIME_MS,
  FREECELL_TIME_MS,
  TRIPEAKS_TIME_MS,
  POKERSQUARES_TIME_MS,
  FIVEHANDS_DRAFT_TIME_MS,
  PYRAMID_TIME_MS,
  GOLFSOL_TIME_MS,
  MUGGINS_TIME_MS,
  BLOCKFALL_TIME_MS,
  ALLEYROLL_TIME_MS,
  DOWNHILL_TIME_MS,
  SLIPSTREAM_TIME_MS,
  STORM_TIME_MS,
  CHARGEBANK_TIME_MS,
  CIRCUIT_TIME_MS,
  PUCKRUSH_TIME_MS,
  VERTIGO_TIME_MS,
  GOLDRUSH_TIME_MS,
  STAMPEDE_TIME_MS,
  TOUCHDOWN_TIME_MS,
  PASTLIVES_TIME_MS,
  SENDER_TIME_MS,
  SWALLOW_TIME_MS,
  FLAIL_TIME_MS,
  DIVIDE_TIME_MS,
  HITME_TIME_MS,
  ONEBOLT_TIME_MS,
  ALLROUNDER_TIME_MS,
  REACTOR_TIME_MS,
  OUTPOST_TIME_MS,
} from "./types";

import { TG_TIME_MS, tileGridResultLine, tileGridTiles } from "./tileGrid";
import { WS_TIME_MS } from "./wordSlide";
import { SNAP_TIME_MS } from "./snap";
import { BLOW_TIME_MS } from "./blowFirst";
import { TRIO_TIME_MS } from "./trio";
import { BAL_TIME_MS, balanceScaleCount } from "./balance";

type BuiltDetail = Omit<PlayerRoundDetail, "playerSlot">;
type SummaryBuilder = (result: RoundResultRow, puzzle: PuzzleData) => BuiltDetail;

/**
 * An unfinished round's progress toward the solution, as its credit counts it (progressFigures.ts),
 * for the seven games whose raw figure counted more than the score did; null keeps the old figure.
 */
function progressOf(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail | null {
  const figure = solutionProgress(puzzle, result.answer ?? "", result.extra);
  return figure ? { summary: figure.text, detail: figure.cost ? [figure.cost] : [] } : null;
}
type AnswerBuilder = (puzzle: PuzzleData) => string | null;

/** Types added after the ladder below; their limits are looked up directly. */
const DIRECT_LIMITS: Partial<Record<PuzzleType, number>> = {
  snap: SNAP_TIME_MS,
  blowfirst: BLOW_TIME_MS,
  trio: TRIO_TIME_MS,
  pinball: PINBALL_TIME_MS,
  landing: 78_000,
  onematch: ONEMATCH_TIME_MS,
  tightfit: TIGHTFIT_TIME_MS,
  minesweeper: MINESWEEPER_TIME_MS,
  mahjong: MAHJONG_TIME_MS,
  homerun: HOMERUN_TIME_MS,
  freekick: FREEKICK_TIME_MS,
  racing: RACING_TIME_MS,
  freecell: FREECELL_TIME_MS,
  tripeaks: TRIPEAKS_TIME_MS,
  pokersquares: POKERSQUARES_TIME_MS,
  fivehands: FIVEHANDS_DRAFT_TIME_MS,
  pyramid: PYRAMID_TIME_MS,
  golfsol: GOLFSOL_TIME_MS,
  muggins: MUGGINS_TIME_MS,
  blockfall: BLOCKFALL_TIME_MS,
  storm: STORM_TIME_MS,
  chargebank: CHARGEBANK_TIME_MS,
  circuit: CIRCUIT_TIME_MS,
  alleyroll: ALLEYROLL_TIME_MS,
  downhill: DOWNHILL_TIME_MS,
  slipstream: SLIPSTREAM_TIME_MS,
  puckrush: PUCKRUSH_TIME_MS,
  vertigo: VERTIGO_TIME_MS,
  goldrush: GOLDRUSH_TIME_MS,
  stampede: STAMPEDE_TIME_MS,
  touchdown: TOUCHDOWN_TIME_MS,
  fragile: FRAGILE_TIME_MS,
  bringdown: BRINGDOWN_TIME_MS,
  pastlives: PASTLIVES_TIME_MS,
  sender: SENDER_TIME_MS,
  swallow: SWALLOW_TIME_MS,
  flail: FLAIL_TIME_MS,
  divide: DIVIDE_TIME_MS,
  onebolt: ONEBOLT_TIME_MS,
  hitme: HITME_TIME_MS,
  allrounder: ALLROUNDER_TIME_MS,
  reactor: REACTOR_TIME_MS,
  outpost: OUTPOST_TIME_MS,
  minigolf: MINIGOLF_TIME_MS,
  pool: POOL_TIME_MS,
  curling: CURLING_TIME_MS,
  fences: FENCES_TIME_MS,
  fillomino: FILLOMINO_TIME_MS,
  bridges: BRIDGES_TIME_MS,
  kakuro: KAKURO_TIME_MS,
  roundtrip: 75_000,
  nonogram: NONO_TIME_MS,
  pairmatch: PAIR_TIME_MS,
  flood: FLOOD_TIME_MS,
  tiles: TILES_TIME_MS,
  tilegrid: TG_TIME_MS,
  balance: BAL_TIME_MS,
  wordslide: WS_TIME_MS,
  rings: RINGS_TIME_MS,
  hover: HOVER_TIME_MS,
  swerve: SWERVE_TIME_MS,
  skyline: SKYLINE_TIME_MS,
  bintoss: BINTOSS_TIME_MS,
  bullseye: BULLSEYE_TIME_MS,
  matchup: MATCHUP_TIME_MS,
  snake: SNAKE_TIME_MS,
  cross: CROSS_TIME_MS,
  dual: DUAL_TIME_MS,
  ricochet: RICO_TIME_MS,
  breaker: BREAKER_TIME_MS,
  rally: RALLY_TIME_MS,
  steady: STEADY_TIME_MS,
  slice: SLICE_TIME_MS,
  bubble: BUBBLE_TIME_MS,
  beat: BEAT_TIME_MS,
  whack: WHACK_TIME_MS,
  tendrop: TENDROP_TIME_MS,
  wordfall: WORDFALL_TIME_MS,
  clayshoot: CLAYSHOOT_TIME_MS,
  tents: TENTS_TIME_MS,
  shikaku: SHIKAKU_TIME_MS,
  lightup: LIGHTUP_TIME_MS,
  balltrack: BALLTRACK_TIME_MS,
  numpyramid: NUMPYRAMID_TIME_MS,
  trail: TRAIL_TIME_MS,
  measure: MEASURE_TIME_MS,
  checkout: CHECKOUT_TIME_MS,
  numline: NUMLINE_TIME_MS,
  dig: DIG_TIME_MS,
  wordsearch: WORDSEARCH_TIME_MS,
  letterwheel: LETTERWHEEL_TIME_MS,
  strikeout: STRIKEOUT_TIME_MS,
  codeword: CODEWORD_TIME_MS,
  swapword: SWAPWORD_TIME_MS,
  wavefront: WAVEFRONT_TIME_MS,
  bastion: BASTION_TIME_MS,
  rooftop: ROOFTOP_TIME_MS,
  flip: FLIP_TIME_MS,
  junction: JUNCTION_TIME_MS,
  inkbridge: INKBRIDGE_TIME_MS,
  burst: BURST_TIME_MS,
  orbit: ORBIT_TIME_MS,
  swing: SWING_TIME_MS,
  snip: SNIP_TIME_MS,
  tilt: TILT_TIME_MS,
  hotfloor: HOTFLOOR_TIME_MS,
};

/** The older types' limits (Tower and Bomb Defusal may carry their own). */
const LADDER_LIMITS: Partial<Record<PuzzleType, number>> = {
  target: TARGET_TIME_MS,
  equation: EQUATION_TIME_MS,
  symscan: 45_000,
  countup: 45_000,
  spotdiff: SPOT_TIME_MS,
  lightsout: LIGHTS_TIME_MS,
  pipes: PIPES_TIME_MS,
  sudoku: SUDOKU_TIME_MS,
  flow: FLOW_TIME_MS,
  iceslide: SLIDE_TIME_MS,
  push: PUSH_TIME_MS,
  laser: LASER_TIME_MS,
  maze: MAZE_TIME_MS,
  wordsmith: WORDSMITH_TIME_MS,
  wordhunt: WORDHUNT_TIME_MS,
  unblock: UNBLOCK_TIME_MS,
  blockparty: BLOCK_TIME_MS,
  tubes: TUBES_TIME_MS,
  safe: SAFE_TIME_MS,
  gravity: GRAV_TIME_MS,
  chain: CHAIN_TIME_MS,
  truecolours: 60_000,
};

function elapsedMs(result: RoundResultRow, puzzle: PuzzleData): number {
  // A puzzle that carries its own clock (Tower's five discs, Bomb v2, Counterweight balanceRev 2, Ballpark numlineRev 2, Double Take spotRev 1, Tally countRev 2) wins.
  const own = (puzzle as { timeLimitMs?: number }).timeLimitMs;
  if (typeof own === "number" && own > 0) return Math.max(0, own - result.ms_remaining);
  const direct = DIRECT_LIMITS[puzzle.type];
  if (direct) return Math.max(0, direct - result.ms_remaining);
  const limit =
    puzzle.type === "tower"
      ? (puzzle.timeLimitMs ?? TOWER_TIME_MS)
      : puzzle.type === "bomb"
        ? (puzzle.timeLimitMs ?? BOMB_TIME_MS)
        : (LADDER_LIMITS[puzzle.type] ?? ROUND_MS);
  return Math.max(0, limit - result.ms_remaining);
}

function seconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function rawAnswer(result: RoundResultRow): string | null {
  const answer = result.answer?.trim();
  return answer ? answer : null;
}

function marked(result: RoundResultRow, answer: string): string {
  return result.is_correct ? answer : `✗ ${answer}`;
}

function optionAnswer(result: RoundResultRow): string | null {
  const value = Number.parseInt(result.answer ?? "", 10);
  return Number.isFinite(value) ? `Option ${value + 1}` : null;
}

function symbolScanSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  if (puzzle.type !== "symscan") return { summary: "No answer", detail: [] };
  const parts = splitStages(result.answer);
  const results = usesScanRev1(puzzle)
    ? puzzle.stages.map((stage, i) => scanRev1StageResult(i, parseSelection(parts[i] ?? ""), scanStageMatches(stage)))
    : puzzle.stages.map((_, i) => scanStageResult(i, parseSelection(parts[i] ?? ""), puzzle.targets?.[i] ?? []));
  const perfect = results.filter((r) => r.perfect).length;
  return {
    summary: `${perfect} / 3 grids perfect, ${seconds(elapsedMs(result, puzzle))}`,
    detail: results.map((r, i) => `Grid ${i + 1}: ${r.found} / ${r.targets} found${r.wrong ? `, ${r.wrong} wrong` : ""}`),
  };
}

function equationSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  if (puzzle.type !== "equation") return { summary: "No answer", detail: [] };
  // equationRev 1: the answer ends "#t1,…" (tries per equation); an equation tried more often than
  // the limit does not count, exactly as the grader decides (grade.ts "equation").
  const tryLimit = equationTryLimit(puzzle);
  const { body, counts: tries } = tryLimit !== null ? splitCountSuffix(result.answer) : { body: result.answer, counts: [] };
  const parts = splitStages(body, puzzle.stages.length);
  const gaps = usesOperatorGaps(puzzle);
  const correct = puzzle.stages.map((_st, i) =>
    equationVerdict(puzzle, i, parts[i] ?? "") && (tryLimit === null || (tries[i] ?? 0) <= tryLimit));
  return {
    summary: `${correct.filter(Boolean).length} / ${puzzle.stages.length} equations, ${seconds(elapsedMs(result, puzzle))}`,
    detail: correct.map((ok, i) => {
      const overTries = tryLimit !== null && (tries[i] ?? 0) > tryLimit;
      // gapsRev 1: the equation as filled ("7 + 3 × 2 = 20").
      const shown = gaps ? gapStageText(puzzle.stages[i]!, parts[i] ?? "") : joinOperators(parts[i]!.split(","));
      return `Equation ${i + 1}: ${parts[i] ? shown : "skipped"} ${ok ? "✓" : "✗"}${overTries ? ` (over ${tryLimit} tries)` : ""}`;
    }),
  };
}

function countUpSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  if (puzzle.type !== "countup") return { summary: "No answer", detail: [] };
  const trays = usesCountRev2(puzzle) ? puzzle.stages.length : 3;
  const parts = splitStages(result.answer, trays);
  const counts = usesCountRev2(puzzle) ? puzzle.stages.map(countUpStageTruth) : (puzzle.counts ?? []);
  const exact = counts.filter((c, i) => parseCount(parts[i] ?? "") === c).length;
  return {
    summary: `${exact} / ${trays} exact, ${seconds(elapsedMs(result, puzzle))}`,
    detail: counts.map((c, i) => `Count ${i + 1}: ${parts[i] || "—"} (answer ${c})`),
  };
}

function singleAnswer(
  display: (result: RoundResultRow, puzzle: PuzzleData) => string | null,
): SummaryBuilder {
  return (result, puzzle) => {
    const answer = display(result, puzzle);
    if (!answer)
      return { summary: `No answer, ${seconds(elapsedMs(result, puzzle))}`, detail: [] };
    const shown = marked(result, answer);
    return {
      summary: `${shown}, ${seconds(elapsedMs(result, puzzle))}`,
      detail: answer.length > 22 ? [shown] : [],
    };
  };
}

function stroopSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  const count = result.correct_count ?? 0;
  const total = Number(result.extra?.["total"] ?? 36);
  const wrong = Number(result.extra?.["wrong"] ?? 0);
  return { summary: `${count} / ${total}, ${wrong} wrong`, detail: [] };
}

function spotDifferenceSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  if (puzzle.type === "spotdiff" && usesSpotRev1(puzzle)) {
    const taps = parseSpotTaps(result.answer, SPOT_REV1_SCENES);
    const r = spotTwoResult(puzzle, result.answer);
    const total = SPOT_REV1_SCENES * (spotPlay(puzzle)?.differences ?? SPOT_REV1_PER_SCENE);
    const found = r.found.reduce((a, b) => a + b, 0);
    const detail = (puzzle.differences ?? []).map((difference, index) => {
      const got = difference.cells.some((cell) => (taps[difference.scene ?? 0] ?? []).includes(cell));
      return `${index + 1}. Picture ${(difference.scene ?? 0) + 1}: ${difference.label}, ${got ? "✓" : "✗"}`;
    });
    // spotRev 2: the hidden seventh difference, never counted in the twelve (depth/doubleTake.ts).
    const bonus = puzzle.bonus;
    const hidden = bonus ? bonus.cells.some((cell) => (taps[bonus.scene ?? 0] ?? []).includes(cell)) : false;
    if (bonus) detail.push(`★ Picture ${(bonus.scene ?? 0) + 1} hidden: ${bonus.label}, ${hidden ? "✓" : "–"}`);
    const star = hidden ? ", ★" : "";
    return { summary: r.finished ? `${found} / ${total}, ${seconds(elapsedMs(result, puzzle))}${star}` : `${found} / ${total}${star}`, detail };
  }
  const count = result.correct_count ?? 0;
  const taps = (result.answer ?? "")
    .split(",")
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isFinite(value));
  const detail =
    puzzle.type === "spotdiff"
      ? (puzzle.differences ?? []).map((difference, index) => {
          const got = difference.cells.some((cell) => taps.includes(cell));
          return `${index + 1}. ${difference.label}, ${got ? "✓" : "✗"}`;
        })
      : [];
  const summary =
    count >= SPOT_DIFFERENCES
      ? `${count} / ${SPOT_DIFFERENCES}, ${seconds(elapsedMs(result, puzzle))}`
      : `${count} / ${SPOT_DIFFERENCES}`;
  return { summary, detail };
}

function wordsmithSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  const words = Array.isArray(result.extra?.["words"])
    ? result.extra["words"].filter((word): word is string => typeof word === "string")
    : [];
  const points = typeof result.extra?.["points"] === "number" ? result.extra["points"] : 0;
  if (words.length === 0) return { summary: "No words", detail: [] };
  if (puzzle.type === "wordsmith" && usesWordPlay(puzzle)) {
    // wordsmithRev 8: the value against the target, and the outer uses against par.
    return { summary: `${points} of ${puzzle.target ?? 0} points, ${Number(result.extra?.["uses"] ?? 0)} letter uses (par ${puzzle.usesPar ?? 0}) → ${result.score}`, detail: words };
  }
  return {
    // wordsmithRev 1 and later score word points on a curve (scoring.ts); only older rounds use 2.5 ×.
    summary:
      ((puzzle as { wordsmithRev?: number }).wordsmithRev ?? 0) >= WORDSMITH_REV_CURVE
        ? typeof result.extra?.["pangramBonus"] === "number" && result.extra["pangramBonus"] > 0
          ? `${points} word points + pangram ${result.extra["pangramBonus"]} → ${result.score}, ${words.length} words`
          : `${points} word points → ${result.score}, ${words.length} words`
        : `2.5 × ${points}, rounded down = ${result.score}, ${words.length} words`,
    detail: words.map((word) => `${word} (${wordsmithPoints(word)})`),
  };
}

/** Trio: trios found against the goal, and the wrong claims (grade: standard/trio.server.ts). */
function trioSummary(result: RoundResultRow): BuiltDetail {
  const found = result.extra?.["found"];
  const goal = result.extra?.["goal"];
  const wrong = result.extra?.["wrong"];
  const head = typeof found === "number" && typeof goal === "number" ? `${found} of ${goal} trios` : "No trios found";
  return { summary: typeof wrong === "number" && wrong > 0 ? `${head} · ${wrong} wrong` : head, detail: [] };
}

/** Who Blows First: the bombs made safe and what went wrong (grade: standard/blowFirst.server.ts). */
function blowFirstSummary(result: RoundResultRow): BuiltDetail {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const wrong = n("wrong");
  const blasts = n("blasts");
  const missed = n("miscalled");
  const slips = [wrong ? `${wrong} wrong` : "", missed ? `${missed} calls lost` : "", blasts ? `${blasts} blew` : ""].filter(Boolean).join(", ");
  return { summary: `${n("safe")} of ${n("total")} made safe${slips ? ` · ${slips}` : ""}`, detail: [`${n("last")} on the last beat`, `${n("called")} of ${n("calls")} named first`] };
}
/** Snap: matches caught of the run's matches, and the average reaction (grade: standard/snap.server.ts). */
function snapSummary(result: RoundResultRow): BuiltDetail {
  const caught = result.extra?.["caught"];
  const total = result.extra?.["total"];
  const avg = result.reaction_avg_ms;
  const head = typeof caught === "number" && typeof total === "number" ? `${caught} of ${total} caught` : "No matches caught";
  return { summary: avg ? `${head} · avg ${avg} ms` : head, detail: [] };
}

function averageSummary(result: RoundResultRow): BuiltDetail {
  return { summary: `avg ${result.reaction_avg_ms ?? 0} ms`, detail: [] };
}

/** Bang On stores its average distance from the target in reaction_avg_ms: a miss, not a time. */
/** Hundred Metres: the race time at the line, else the metres reached (the server's replay facts, grade.ts "sprint"). */
function sprintSummary(result: RoundResultRow): BuiltDetail {
  const x = result.extra ?? {};
  const raceMs = x["raceMs"];
  const cleared = typeof x["cleared"] === "number" ? x["cleared"] : 0;
  const hurdles = Array.isArray(x["hurdles"]) ? (x["hurdles"] as unknown[]).length : 0;
  if (typeof raceMs === "number") return { summary: `${(raceMs / 1000).toFixed(2)} s, ${cleared}/${hurdles} hurdles`, detail: [] };
  const mm = typeof x["distanceMm"] === "number" ? x["distanceMm"] : 0;
  return { summary: `${Math.floor(mm / 1000)} m, short of the line`, detail: [] };
}

function stopwatchSummary(result: RoundResultRow): BuiltDetail {
  return { summary: `avg ${result.reaction_avg_ms ?? 0} ms off`, detail: [] };
}

function numberHuntSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  // tapRev rounds store a tap log; the grader's count and finish time are in extra (grade.ts "numhunt").
  if (typeof result.extra?.["reached"] === "number") {
    const reached = result.extra["reached"] as number;
    const at = result.extra["finishedAtMs"];
    // The board's own count (the Speed overhaul's levels deal 16 or 30; every older round 24).
    const total = puzzle.type === "numhunt" && puzzle.spots.length ? puzzle.spots.length : NUMHUNT_COUNT;
    if (result.is_correct || reached >= total) {
      const time = typeof at === "number" ? at : elapsedMs(result, puzzle);
      return { summary: `Finished, ${result.errors ?? 0} wrong tap${result.errors === 1 ? "" : "s"}, ${seconds(time)}`, detail: [] };
    }
    return { summary: `Reached ${reached} of ${total}`, detail: [] };
  }
  const [rawReached, , rawElapsed] = (result.answer ?? "").split(",");
  const reached = Math.max(0, Number.parseInt(rawReached ?? "0", 10) || 0);
  const errors = result.errors ?? 0;
  const elapsed = Number.parseInt(rawElapsed ?? "", 10);
  if (reached >= NUMHUNT_COUNT) {
    const time = Number.isFinite(elapsed) ? elapsed : elapsedMs(result, puzzle);
    return { summary: `Finished, ${errors} errors, ${seconds(time)}`, detail: [] };
  }
  return { summary: `Reached ${reached} of ${NUMHUNT_COUNT}`, detail: [] };
}

function targetSummary(result: RoundResultRow, puzzle: PuzzleData): BuiltDetail {
  if (puzzle.type !== "target") return { summary: "No answer", detail: [] };
  if (!rawAnswer(result)) return { summary: "No answer", detail: [] };
  const value = typeof result.extra?.["value"] === "number" ? result.extra["value"] : null;
  const steps = Array.isArray(result.extra?.["steps"])
    ? result.extra["steps"].filter((step): step is string => typeof step === "string")
    : [];
  if (value === null) return { summary: "No answer", detail: steps };
  if (puzzleScoreRevOf(puzzle) >= PUZZLE_SCORE_REV) {
    // Rev 1 scores the closest number the player made, never a starting tile (target.ts madeDistance).
    const made = madeDistance(puzzle.tiles, puzzle.target, replayTargetSteps(puzzle.tiles, puzzle.target, decodeSteps(result.answer ?? "")));
    if (!Number.isFinite(made)) return { summary: "No number made", detail: steps };
    return {
      summary: made === 0 ? `${puzzle.target} exact, ${Math.round(elapsedMs(result, puzzle) / 1000)}s` : `Closest made: ${made} away`,
      detail: steps,
    };
  }
  const away = Math.abs(value - puzzle.target);
  return {
    summary:
      away === 0
        ? `${value} exact, ${Math.round(elapsedMs(result, puzzle) / 1000)}s`
        : `${value} (${away} away)`,
    detail: steps,
  };
}

const rawSingle = singleAnswer((result) => rawAnswer(result));
const optionSingle = singleAnswer((result) => optionAnswer(result));

/** Raw word points and the resulting round score, with words in the expanded detail. */
const wordHuntSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "wordhunt") return { summary: "—", detail: [] };
  const words = (result.answer ?? "")
    .split(",")
    .map((word) => word.trim().toUpperCase())
    .filter((word) => word.length > 0);
  const points = words.reduce((sum, word) => sum + wordHuntPoints(word), 0);
  // wordHuntRev 2: the share misses took off (stored by the grader), shown only when they cost something.
  const missCut = typeof result.extra?.["missCutPct"] === "number" ? result.extra["missCutPct"] : 0;
  if (usesWordPlay(puzzle, "wordhunt")) {
    // wordHuntRev 7: the word value against the target, and the tiles lit.
    const x = (k: string) => Number(result.extra?.[k] ?? 0);
    return {
      summary: `${x("value")} of ${puzzle.target ?? 0} points, ${x("lit")} tiles lit → ${result.score}`,
      detail: [result.is_correct ? `Target reached in ${seconds(x("reachedAtMs"))}` : seconds(elapsedMs(result, puzzle)), ...(words.length > 0 ? [words.join(", ")] : ["No words"])],
    };
  }
  // wordHuntRev 3 (word depth): the stored extras the long words and the golden tile added.
  if (((puzzle as { wordHuntRev?: number }).wordHuntRev ?? 0) >= 3) {
    const extras = Number(result.extra?.["extraPoints"] ?? 0);
    const gold = Array.isArray(result.extra?.["goldWords"]) ? (result.extra["goldWords"] as unknown[]).length : 0;
    return {
      summary: `${points} word points + ${extras} extra → ${result.score}, ${words.length} words${missCut > 0 ? `, misses −${missCut}%` : ""}`,
      detail: [
        seconds(elapsedMs(result, puzzle)),
        `${gold} through the golden tile`,
        ...(words.length > 0 ? [words.join(", ")] : ["No words"]),
      ],
    };
  }
  return {
    // wordHuntRev 1 and later score word points on a curve (scoring.ts); only older rounds use × 2.
    summary:
      ((puzzle as { wordHuntRev?: number }).wordHuntRev ?? 0) >= WORDHUNT_REV_CURVE
        ? `${points} word points → ${result.score}, ${words.length} words${missCut > 0 ? `, misses −${missCut}%` : ""}`
        : `${points} points × 2 = ${result.score}, ${words.length} words`,
    detail: [
      seconds(elapsedMs(result, puzzle)),
      ...(words.length > 0 ? [words.join(", ")] : ["No words"]),
    ],
  };
};

const unblockSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "unblock") return { summary: "—", detail: [] };
  const extra = result.extra ?? {};
  const moves = Number(extra["moves"] ?? 0);
  const min = Number(extra["minMoves"] ?? puzzle.minMoves ?? 0);
  if (!result.is_correct) return { summary: "Not solved", detail: [`${moves} moves made`] };
  return {
    summary: `Solved, ${moves} moves (par ${min}), ${seconds(elapsedMs(result, puzzle))}`,
    detail: [moves === min ? "Fewest moves possible" : `${moves - min} over par`],
  };
};

const blockPartySummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "blockparty") return { summary: "—", detail: [] };
  const covered = Number(result.extra?.["covered"] ?? 0);
  if (!result.is_correct) {
    const progress = progressOf(result, puzzle);
    if (progress) return progress;
    return {
      summary: `${covered} / ${BLOCK_FREE_CELLS}`,
      detail: [`${covered} of ${BLOCK_FREE_CELLS} squares covered`],
    };
  }
  return {
    summary: `Solved, ${seconds(elapsedMs(result, puzzle))}`,
    detail: ["Every free square covered"],
  };
};

const balanceSummary: SummaryBuilder = (result, puzzle) => {
  // With per-scale verdicts stored (extra.scales) the grader credits every balanced scale in any
  // order (correct_count); extra.solved is only the leading run.
  const solved = Number(
    Array.isArray(result.extra?.["scales"]) && result.correct_count !== null
      ? result.correct_count
      : result.extra?.["solved"] ?? result.correct_count ?? 0,
  );
  // balanceRev 2 deals four scales; stored rounds three.
  const total = puzzle.type === "balance" ? balanceScaleCount(puzzle) : 3;
  return {
    summary: solved === total ? `${total} / ${total}, ${seconds(elapsedMs(result, puzzle))}` : `${solved} / ${total}`,
    detail: [],
  };
};

const tileGridSummary: SummaryBuilder = (result, puzzle) => {
  const placed = Number(result.extra?.["placed"] ?? result.correct_count ?? 0);
  const valid = Boolean(result.extra?.["valid"] ?? result.is_correct);
  const wordTiles = result.extra?.["wordTiles"];
  const countedTiles = result.extra?.["countedTiles"];
  // A finish is all fifteen in a valid grid; a shorter grid says what counted (display only).
  return {
    summary: tileGridResultLine({ placed, valid, wordTiles: typeof wordTiles === "number" ? wordTiles : null, countedTiles: typeof countedTiles === "number" ? countedTiles : null }, tileGridTiles(puzzle as { tiles?: number })).text,
    detail: [],
  };
};

const wordSlideSummary: SummaryBuilder = (result, puzzle) => {
  const rows = Number(result.extra?.["rows"] ?? result.correct_count ?? 0);
  if (!result.is_correct) {
    const progress = progressOf(result, puzzle);
    if (progress) return progress;
  }
  return {
    summary: result.is_correct
      ? `Solved, 5 / 5 rows, ${seconds(elapsedMs(result, puzzle))}`
      : `${rows} / 5 rows`,
    detail: [],
  };
};

const lightsOutSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "lightsout") return { summary: "—", detail: [] };
  const presses = Number(result.extra?.["presses"] ?? 0);
  const min = Number(result.extra?.["minPresses"] ?? puzzle.minPresses ?? 0);
  const startOn = Number(result.extra?.["lightsAtStart"] ?? 0);
  const left = Number(result.extra?.["lightsLeft"] ?? startOn);
  if (result.is_correct) {
    return {
      summary: `Solved, ${presses} presses (min ${min}), ${seconds(elapsedMs(result, puzzle))}`,
      detail: [
        presses === min
          ? "Cleared in the fewest presses"
          : `${presses - min} more than the minimum`,
      ],
    };
  }
  return {
    summary: `Not solved, ${Math.max(0, startOn - left)} / ${startOn} off`,
    detail: [`${presses} press${presses === 1 ? "" : "es"} used`],
  };
};

const pipesSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "pipes") return { summary: "—", detail: [] };
  const connected = Number(result.extra?.["connected"] ?? 0);
  if (result.is_correct) {
    return {
      summary: `Solved, ${seconds(elapsedMs(result, puzzle))}`,
      detail: ["Every pipe connected, no leaks"],
    };
  }
  // Difficulty levels: a level board's own tile count (pipesDims); every board before levels counts 49.
  const cells = pipesDims(puzzle).cells;
  return {
    summary: `${connected} / ${cells} connected`,
    detail: [`${cells - connected} tiles left off the network`],
  };
};

const sudokuSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "sudoku") return { summary: "—", detail: [] };
  const correct = Number(result.extra?.["correct"] ?? 0);
  const total = Number(result.extra?.["total"] ?? puzzle.givens.filter((given) => !given).length);
  if (result.is_correct) {
    return {
      summary: `Solved, ${seconds(elapsedMs(result, puzzle))}`,
      detail: [`All ${total} cells filled correctly`],
    };
  }
  return {
    summary: `${correct} / ${total} cells`,
    detail: [`${total - correct} cells wrong or empty`],
  };
};

const flowSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "flow") return { summary: "—", detail: [] };
  const joined = Number(result.extra?.["pairsJoined"] ?? 0);
  const filled = Number(result.extra?.["filled"] ?? 0);
  if (result.is_correct) {
    return {
      summary: `Solved, ${seconds(elapsedMs(result, puzzle))}`,
      detail: ["Every pair joined and every square filled"],
    };
  }
  const progress = progressOf(result, puzzle);
  if (progress) return progress;
  return {
    summary: `${joined} / ${puzzle.pairs.length || FLOW_PAIRS} pairs`,
    detail: [`${filled} / ${flowCellCount(flowGrid(puzzle)) - (puzzle.walls?.length ?? 0)} squares filled`],
  };
};

const slideSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "iceslide") return { summary: "—", detail: [] };
  const moves = Number(result.extra?.["moves"] ?? 0);
  const min = Number(result.extra?.["minMoves"] ?? puzzle.minMoves ?? 0);
  if (result.is_correct) {
    return {
      summary: `Solved, ${moves} slide${moves === 1 ? "" : "s"} (par ${min}), ${seconds(elapsedMs(result, puzzle))}`,
      detail: [
        moves <= min
          ? "Reached the exit in the fewest slides"
          : `${moves - min} over par`,
      ],
    };
  }
  const away = result.extra?.["movesFromExit"];
  const distance = typeof away === "number" ? away : null;
  return {
    summary: "Not solved",
    detail: [
      distance === null
        ? `${moves} slide${moves === 1 ? "" : "s"} made`
        : `${distance} slide${distance === 1 ? "" : "s"} from the exit`,
    ],
  };
};

const pushSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "push") return { summary: "—", detail: [] };
  const pushes = Number(result.extra?.["pushes"] ?? 0);
  const min = Number(result.extra?.["minPushes"] ?? puzzle.minPushes ?? 0);
  const crates = Number(result.extra?.["crates"] ?? puzzle.targets.length);
  const home = Number(result.extra?.["cratesHome"] ?? 0);
  // pushRev 4 (the Pattern redesign): moves = pushes + Undos, each Undo a move (stored as movesCounted).
  const counted = result.extra?.["movesCounted"];
  if (typeof counted === "number") {
    const undos = Number(result.extra?.["undos"] ?? 0);
    const undoLine = undos ? `${undos} undo${undos === 1 ? "" : "s"} counted as moves` : null;
    if (result.is_correct) {
      return {
        summary: `Solved, ${counted} move${counted === 1 ? "" : "s"} (par ${min}), ${seconds(elapsedMs(result, puzzle))}`,
        detail: [counted <= min ? "Finished at par" : `${counted - min} over par`, ...(undoLine ? [undoLine] : [])],
      };
    }
    return { summary: `${home} / ${crates} crates home`, detail: [`${counted} move${counted === 1 ? "" : "s"} made`, ...(undoLine ? [undoLine] : [])] };
  }
  if (result.is_correct) {
    return {
      summary: `Solved, ${pushes} push${pushes === 1 ? "" : "es"} (min ${min}), ${seconds(elapsedMs(result, puzzle))}`,
      detail: [
        pushes <= min ? "Finished in the fewest pushes" : `${pushes - min} more than the minimum`,
      ],
    };
  }
  return {
    summary: `${home} / ${crates} crates home`,
    detail: [`${pushes} push${pushes === 1 ? "" : "es"} made`],
  };
};

const laserSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "laser") return { summary: "—", detail: [] };
  const gems = Number(result.extra?.["gemsLit"] ?? 0);
  const fires = Math.max(1, Number(result.extra?.["fires"] ?? 1));
  const ordinal = ["1st", "2nd", "3rd"][fires - 1] ?? `${fires}th`;
  if (result.is_correct) {
    return {
      summary: `${puzzle.gems.length} / ${puzzle.gems.length} gems, ${ordinal} shot, ${seconds(elapsedMs(result, puzzle))}`,
      detail: ["Every gem lit in one shot"],
    };
  }
  if (gems >= 1) {
    const dark = puzzle.gems.length - gems;
    return {
      summary: `${gems} / ${puzzle.gems.length} gems`,
      detail: [
        result.extra?.["hitBomb"]
          ? "The last shot hit a bomb"
          : `${dark} gem${dark === 1 ? "" : "s"} left dark`,
      ],
    };
  }
  return {
    summary: "Missed",
    detail: [
      result.extra?.["hitBomb"]
        ? "The last shot hit a bomb"
        : `${Number(result.extra?.["mirrorsPlaced"] ?? 0)} / ${puzzle.mirrors} mirrors placed`,
    ],
  };
};

const towerSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "tower") return { summary: "—", detail: [] };
  const moves = Number(result.extra?.["moves"] ?? 0);
  const min = Number(result.extra?.["minMoves"] ?? puzzle.minMoves);
  const home = Number(result.extra?.["discsHome"] ?? 0);
  if (result.is_correct) {
    return {
      summary: `Solved, ${moves} moves (par ${min}), ${seconds(elapsedMs(result, puzzle))}`,
      detail: [moves <= min ? "Built in the fewest moves" : `${moves - min} more than the minimum`],
    };
  }
  return {
    summary: `${home} / ${puzzle.discs} rings`,
    detail: [`${moves} move${moves === 1 ? "" : "s"} made`],
  };
};

const mazeSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "maze") return { summary: "—", detail: [] };
  const progress = Number(result.extra?.["progress"] ?? 0);
  // mazeRev 4 (the puzzle batch of 3 Nov 2026, parMoves.ts): no stars; a finish shows its steps against par.
  if (usesParMoves(puzzle)) {
    if (result.is_correct) {
      const steps = Number(result.extra?.["steps"] ?? 0);
      const par = Number(result.extra?.["parSteps"] ?? 0);
      return {
        summary: `Solved, ${steps} steps (par ${par}), ${seconds(elapsedMs(result, puzzle))}`,
        detail: [steps <= par ? "Reached the exit with no wasted step" : `${steps - par} steps over par`],
      };
    }
    return { summary: `${progress}%`, detail: [`${progress}% of the way to the exit`] };
  }
  // mazeRev 1 (depth/labyrinth.ts): the stars the trail took, and their stored points on a finish.
  const stars = Array.isArray(result.extra?.["stars"]) ? (result.extra!["stars"] as unknown[]).length : null;
  const starText = stars === null ? "" : `, ★ ${stars}/${LAB_STARS}`;
  if (result.is_correct) {
    const bonus = Number(result.extra?.["starBonus"] ?? 0);
    return {
      summary: `Solved, ${seconds(elapsedMs(result, puzzle))}${starText}`,
      detail: [`${Number(result.extra?.["wasted"] ?? 0)} wasted squares`, ...(stars === null ? [] : [`${stars} of ${LAB_STARS} stars, +${bonus}`])],
    };
  }
  // The scoring standard (mazeRev 3, standard/attention.ts): stars count finished or not, with their stored points.
  if (usesStandard(puzzle)) {
    const bonus = Number(result.extra?.["starBonus"] ?? 0);
    return { summary: `${progress}%${starText}`, detail: [`${progress}% of the way to the exit`, ...(stars ? [`${stars} of ${LAB_STARS} stars, +${bonus}`] : [])] };
  }
  return { summary: `${progress}%${starText}`, detail: [`${progress}% of the way to the exit`, ...(stars ? ["Stars count only with a finish"] : [])] };
};

const tubesSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "tubes") return { summary: "—", detail: [] };
  const moves = Number(result.extra?.["moves"] ?? 0);
  const min = Number(result.extra?.["minMoves"] ?? puzzle.minMoves ?? 0);
  const sorted = Number(result.extra?.["sorted"] ?? 0);
  if (result.is_correct) {
    return {
      summary: `Solved, ${moves} pours (par ${min}), ${seconds(elapsedMs(result, puzzle))}`,
      detail: [
        moves <= min ? "Sorted in the fewest pours" : `${moves - min} more than the minimum`,
      ],
    };
  }
  return {
    summary: `${sorted} / ${puzzle.type === "tubes" ? new Set(puzzle.tubes.flat()).size || TUBES_COLOURS : TUBES_COLOURS} flasks`,
    detail: [`${moves} pour${moves === 1 ? "" : "s"} made`],
  };
};

const safeSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "safe") return { summary: "—", detail: [] };
  const openedOn = Number(result.extra?.["openedOn"] ?? 0);
  const right = Number(result.extra?.["dialsRight"] ?? 0);
  if (puzzle.safeRev) {
    const opened = Number(result.extra?.["cluesOpened"] ?? 0);
    const clues = `${opened} clue${opened === 1 ? "" : "s"} opened`;
    return result.is_correct
      ? { summary: `Opened, ${clues}, ${seconds(elapsedMs(result, puzzle))}`, detail: [openedOn === 1 ? "Opened first time" : `${openedOn} tries used`] }
      : { summary: `Locked, ${clues}`, detail: [`${right} / ${puzzle.dialCount} dials right`] };
  }
  if (result.is_correct) {
    return {
      summary: `Opened, ${ordinalTry(openedOn)} try, ${seconds(elapsedMs(result, puzzle))}`,
      detail: [openedOn === 1 ? "Opened first time" : `${openedOn} tries used`],
    };
  }
  return {
    summary: `Locked, ${right} / ${puzzle.dialCount ?? SAFE_DIALS} dials`,
    detail: [`${Number(result.extra?.["tries"] ?? 0)} tries used`],
  };
};

const bombSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "bomb") return { summary: "—", detail: [] };
  const prefix = Number(result.extra?.["correctPrefix"] ?? 0);
  const exploded = Boolean(result.extra?.["exploded"]);
  if (bombPlay(puzzle)) {
    const fails = Number(result.extra?.["fails"] ?? 0);
    const failed = `${fails} failed attempt${fails === 1 ? "" : "s"}`;
    return result.is_correct
      ? { summary: `Defused, ${seconds(elapsedMs(result, puzzle))}`, detail: [failed] }
      : { summary: `${prefix} / ${puzzle.stepCount}`, detail: [`${prefix} step${prefix === 1 ? "" : "s"} right from the start`, failed] };
  }
  if (result.is_correct) {
    return {
      summary: `Defused, ${seconds(elapsedMs(result, puzzle))}`,
      detail: ["Every required action, in an order the rules allow"],
    };
  }
  return {
    summary: exploded
      ? `Exploded, ${prefix} / ${puzzle.stepCount}`
      : `${prefix} / ${puzzle.stepCount}`,
    detail: [
      `${prefix} action${prefix === 1 ? "" : "s"} carried out correctly`,
      (puzzle.bombVersion ?? 1) >= 2
        ? puzzleScoreRevOf(puzzle) >= PUZZLE_SCORE_REV_BANDS
          ? "Correct steps before a strike count as progress (score bands)"
          : puzzleScoreRevOf(puzzle) >= PUZZLE_SCORE_REV
          ? `22 per correct step, five of six = 110`
          : `75 × ${prefix} ÷ ${puzzle.stepCount}, rounded`
        : `25 per correct step, up to 75`,
    ],
  };
};

function ordinalTry(value: number): string {
  return value === 1 ? "1st" : value === 2 ? "2nd" : value === 3 ? "3rd" : `${value}th`;
}

const gravitySummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "gravity") return { summary: "—", detail: [] };
  const tilts = Number(result.extra?.["tilts"] ?? 0);
  // gravityRev 3 (the remodel, topsy.ts): three boards, balls home and stars.
  if (isTopsy(puzzle)) {
    const cleared = Number(result.extra?.["cleared"] ?? 0);
    const home = Number(result.extra?.["home"] ?? 0);
    const stars = Number(result.extra?.["stars"] ?? 0);
    const out = Number(result.extra?.["outOfTilts"] ?? 0);
    // The round's own board count (the difficulty levels: Easy deals two).
    const boards = puzzle.boards.length;
    // gravityRev 6 (the puzzle batch of 3 Nov 2026, parMoves.ts): no stars; a finish shows its tilts against par.
    if (usesParMoves(puzzle) && result.is_correct) {
      const par = Number(result.extra?.["parTilts"] ?? 0);
      return {
        summary: `Cleared, ${tilts} tilts (par ${par}), ${seconds(elapsedMs(result, puzzle))}`,
        detail: [tilts <= par ? "Cleared in the fewest tilts" : `${tilts - par} tilts over par`],
      };
    }
    return {
      summary: result.is_correct
        ? `Cleared, ${stars} / ${boards * TOPSY_STARS} stars, ${seconds(elapsedMs(result, puzzle))}`
        : `${cleared} / ${boards} boards, ${home} / ${topsyTotalBalls(puzzle)} home`,
      detail: [`${tilts} tilts made${out ? `, out of tilts on ${out} board${out === 1 ? "" : "s"}` : ""}`],
    };
  }
  const min = Number(result.extra?.["minMoves"] ?? puzzle.minMoves ?? 0);
  const locked = Number(result.extra?.["locked"] ?? 0);
  if (result.is_correct) {
    return {
      summary: `Solved, ${tilts} tilts (min ${min}), ${seconds(elapsedMs(result, puzzle))}`,
      detail: [
        tilts <= min ? "Solved in the fewest tilts" : `${tilts - min} more than the minimum`,
      ],
    };
  }
  return {
    summary: "Not solved",
    detail: [`${locked} / 4 balls locked, ${tilts} tilts made`],
  };
};

const chainSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "chain") return { summary: "—", detail: [] };
  const links = Number(result.extra?.["links"] ?? 0);
  const rules = chainRules(puzzle);
  const reason = String(result.extra?.["reason"] ?? "timer");
  // chainDepthRev 5: the best uninterrupted chain and the breaks by kind.
  if (chainRecovers(puzzle)) {
    const n = (key: string) => Number(result.extra?.[key] ?? 0);
    return {
      summary: `${links} / ${rules.length} links, ${seconds(elapsedMs(result, puzzle))}`,
      detail: [reason === "complete" ? "Full chain" : "Time ran out", `Best chain ${n("bestRun")}, wrong charms ${n("wrongCharms")}, rings that ran out ${n("lapses")}`],
    };
  }
  const ending =
    reason === "complete"
      ? "Full chain"
      : reason === "wrong"
        ? `Broken at link ${links + 1} - wrong tap`
        : reason === "momentum"
          ? `Broken at link ${links + 1} - too slow`
          : "Time ran out";
  return {
    summary: `${links} / ${rules.length} links, ${seconds(elapsedMs(result, puzzle))}`,
    detail: [ending, puzzleScoreRevOf(puzzle) >= PUZZLE_SCORE_REV_BANDS && rules.bonus
      ? "Links count as progress; all of them is a finish, quicker for more (score bands)"
      : puzzleScoreRevOf(puzzle) >= PUZZLE_SCORE_REV && rules.bonus
      ? `110 × links ÷ ${rules.length - 1}, rounded down, all ${rules.length} links = 120 + up to 30 for speed (full with half the time left)`
      : `${rules.points} per link${rules.bonus ? ", rounded down" : ""}, ${rules.length} links = ${rules.length * rules.points}${rules.bonus ? ` + up to ${rules.bonus} for speed (full with half the time left)` : ""}`],
  };
};

const nonogramSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "nonogram") return { summary: "—", detail: [] };
  const correct = Number(result.extra?.["correct"] ?? 0);
  const total = Number(result.extra?.["total"] ?? 0);
  const wrong = Number(result.extra?.["wrong"] ?? 0);
  return {
    summary: result.is_correct
      ? `Solved, ${seconds(elapsedMs(result, puzzle))}`
      : `${correct} / ${total} cells`,
    detail: wrong > 0 ? [`${wrong} cell${wrong === 1 ? "" : "s"} filled wrongly`] : [],
  };
};

const pairMatchSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "pairmatch") return { summary: "—", detail: [] };
  const pairs = Number(result.extra?.["pairs"] ?? 0);
  const flips = Number(result.extra?.["flips"] ?? 0);
  return {
    // pairRev 6: the time is the play's, without the opening look.
    summary: `${pairs} / ${pairsOf(puzzle)}, ${flips} flips, ${seconds(Math.max(0, elapsedMs(result, puzzle) - (pairPlay(puzzle)?.previewMs ?? 0)))}`,
    detail: [
      result.is_correct ? "Every pair found" : "Board unfinished",
      ...(pairPlay(puzzle) ? [`${Number(result.extra?.["mismatches"] ?? 0)} mismatched, ${Number(result.extra?.["memoryMisses"] ?? 0)} memory mistakes`] : []),
    ],
  };
};

const floodSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "flood") return { summary: "—", detail: [] };
  const moves = Number(result.extra?.["moves"] ?? 0);
  const par = Number(result.extra?.["par"] ?? 0);
  const region = Number(result.extra?.["region"] ?? 0);
  return {
    summary: result.is_correct
      ? `Solved, ${moves} moves (par ${par}), ${seconds(elapsedMs(result, puzzle))}`
      : `${region} / ${floodPlayable(puzzle.grid) || FLOOD_CELLS} squares`,
    detail: [result.is_correct && moves <= par ? "Flooded in par" : `${moves} moves made`],
  };
};

const tilesSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "tiles") return { summary: "—", detail: [] };
  const moves = Number(result.extra?.["moves"] ?? 0);
  // tilesRev 3 (the remodel, jumbled.ts): the gradient, moves against par.
  if (isJumbledGradient(puzzle)) {
    const par = Number(result.extra?.["par"] ?? puzzle.par ?? 0);
    const inPlaceNow = Number(result.extra?.["inPlace"] ?? 0);
    // Unfinished: the progress its credit counts (progressFigures.ts: tiles put in place).
    const progress = result.is_correct ? null : progressOf(result, puzzle);
    if (progress) return { summary: progress.summary, detail: [...progress.detail, `${moves} moves made`] };
    return {
      summary: result.is_correct
        ? `Solved, ${moves} moves (par ${par}), ${seconds(elapsedMs(result, puzzle))}`
        : `${inPlaceNow} / ${JUMBLED_MOVABLE} in place`,
      detail: [result.is_correct && moves <= par ? "At or under par" : `${moves} moves made`],
    };
  }
  const min = Number(result.extra?.["minMoves"] ?? puzzle.minMoves ?? 0);
  const inPlace = Number(result.extra?.["inPlace"] ?? 0);
  const progress = result.is_correct ? null : progressOf(result, puzzle);
  if (progress) return { summary: progress.summary, detail: [...progress.detail, `${moves} moves made`] };
  return {
    summary: result.is_correct
      ? `Solved, ${moves} moves${min ? ` (min ${min})` : ""}, ${seconds(elapsedMs(result, puzzle))}`
      : `${inPlace} / ${tilesLayout(puzzle).count} in place`,
    detail: [
      result.is_correct && min > 0 && moves <= min
        ? "Solved in the minimum"
        : `${moves} moves made`,
    ],
  };
};

const hoverSummary: SummaryBuilder = (result) => {
  // hoverRev 16 (22 Dec 2026, the flight race): the time to the line, or how far the run got.
  if (result.extra?.["raceSeconds"] !== undefined) {
    const n = (key: string) => Number(result.extra?.[key] ?? 0);
    const wrecks = n("wrecks");
    const some = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : word === "crash" ? "es" : "s"}`;
    // hoverRev 17 (31 Dec 2026, the agreed race): what its speed came from, and what it lost.
    if (result.extra?.["crashes"] !== undefined)
      return {
        summary: result.extra["finished"] === true ? `Finished in ${n("raceSeconds").toFixed(1)}s` : `${n("flown")}% of the course`,
        detail: [`${some(n("skips"), "skip")} and ${some(n("rolls"), "roll")}`, n("crashes") ? some(n("crashes"), "crash") : "Never crashed"],
      };
    return {
      summary: result.extra?.["finished"] === true ? `Finished in ${n("raceSeconds").toFixed(1)}s` : `${n("flown")}% of the course`,
      detail: [`${n("boosts")} ${n("boosts") === 1 ? "boost" : "boosts"}`, wrecks ? `${wrecks} ${wrecks === 1 ? "stall" : "stalls"}` : "Never stalled"],
    };
  }
  const gates = Number(result.extra?.["gates"] ?? 0);
  const total = Number(result.extra?.["totalGates"] ?? 0);
  const survived = result.extra?.["survived"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: survived
      ? `${gates} / ${total}, survived`
      : `${gates} / ${total} barriers, crashed at ${ended.toFixed(1)}s`,
    // hoverRev 9: the features and the skill points.
    detail: [
      survived ? "Flew the whole run" : "Run ended early",
      // hoverRev 10 (the arcade scoring standard): the parts' points.
      ...(result.extra?.["corePts"] !== undefined ? [`barriers ${Number(result.extra?.["corePts"] ?? 0)}, chains ${Number(result.extra?.["chainPts"] ?? 0)}, gold ${Number(result.extra?.["goldPts"] ?? 0)}, tight ${Number(result.extra?.["tightPts"] ?? 0)}, centre ${Number(result.extra?.["centreLinePts"] ?? 0)}`] : result.extra?.["tightGates"] !== undefined ? [`${Number(result.extra?.["tightGates"] ?? 0)} tight, ${Number(result.extra?.["starChains"] ?? 0)} chains, centre ${Number(result.extra?.["centrePts"] ?? 0)}, skill +${Number(result.extra?.["skill"] ?? 0)}`] : []),
    ],
  };
};

const swerveSummary: SummaryBuilder = (result) => {
  // swerveRev 6 (31 Dec 2026, the space race): the finish and its time, or how far, and the skills used.
  if (result.extra?.["raceSeconds"] !== undefined) {
    const x = (key: string) => Number(result.extra?.[key] ?? 0), some = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;
    return {
      summary: result.extra["finished"] === true ? `Finished in ${x("raceSeconds").toFixed(1)}s` : `${x("flown")}% of the way`,
      detail: [`${some(x("burns"), "burn")}, ${some(x("rolls"), "roll")}, ${some(x("flips"), "flip")}, ${some(x("boosts"), "boost")}`, x("crashes") === 0 ? "No hits" : some(x("crashes"), "hit")],
    };
  }
  // swerveRev 2 (Swerve's comeback, 18 Dec 2026): shards, near misses and the Lance.
  if (result.extra?.["shards"] !== undefined) {
    const shards = Number(result.extra?.["shards"] ?? 0);
    const hits = Number(result.extra?.["hits"] ?? 0);
    const survived = result.extra?.["survived"] === true;
    const ended = Number(result.extra?.["endedSeconds"] ?? 0);
    return {
      summary: survived ? `${shards} shards, ${hits === 0 ? "untouched" : `${hits} hit${hits === 1 ? "" : "s"}`}` : `${shards} shards, hull breached at ${ended.toFixed(1)}s`,
      detail: [`${Number(result.extra?.["near"] ?? 0)} near misses, ${Number(result.extra?.["lanceBreaks"] ?? 0)} Lance breaks${result.extra?.["fullCuts"] === undefined ? "" : `, ${Number(result.extra["fullCuts"])} full beam${Number(result.extra["fullCuts"]) === 1 ? "" : "s"}`}`],
    };
  }
  const coins = Number(result.extra?.["coins"] ?? 0);
  const total = Number(result.extra?.["totalCoins"] ?? 0);
  const survived = result.extra?.["survived"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: survived
      ? `${coins} / ${total} coins, survived`
      : `${coins} / ${total} coins, crashed at ${ended.toFixed(1)}s`,
    detail: [survived ? "Drove the whole run" : "Run ended early"],
  };
};

const skylineSummary: SummaryBuilder = (result) => {
  const blocks = Number(result.extra?.["blocks"] ?? 0);
  const perfects = Number(result.extra?.["perfects"] ?? 0);
  const survived = result.extra?.["survived"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  // skylineRev 16 (1 Jan 2027): the thrown floor.
  if (Number(result.extra?.["skylineRev"] ?? 0) >= 16) {
    const pairs = Number(result.extra?.["pairs"] ?? 0);
    const snaps = Number(result.extra?.["snaps"] ?? 0);
    return {
      summary: survived ? `${blocks} floor${blocks === 1 ? "" : "s"}, still standing` : `${blocks} floor${blocks === 1 ? "" : "s"}, a third miss at ${ended.toFixed(1)}s`,
      detail: [
        `${pairs} pair${pairs === 1 ? "" : "s"} balanced`,
        `${perfects} level floor${perfects === 1 ? "" : "s"}`,
        `${snaps} overhang${snaps === 1 ? "" : "s"} snapped`,
        `${Number(result.extra?.["livesLost"] ?? 0)} of 3 floors missed`,
      ],
    };
  }
  // skylineRev 15 (22 Dec 2026): the pairs.
  if (Number(result.extra?.["skylineRev"] ?? 0) >= 15)
    return {
      summary: blocks >= 40 ? `All 40 floors in ${ended.toFixed(1)}s` : survived ? `${blocks} of 40 floors, still standing` : `${blocks} of 40 floors, out of lives at ${ended.toFixed(1)}s`,
      detail: [
        `${perfects} perfect drop${perfects === 1 ? "" : "s"}`,
        `${Number(result.extra?.["flush"] ?? 0)} narrow floors landed flush`,
        `${Number(result.extra?.["livesLost"] ?? 0)} of 3 lives lost`,
      ],
    };
  return {
    summary: survived
      ? `${blocks} blocks, ${perfects} perfect, survived`
      : [11, 12].includes(Number(result.extra?.["skylineRev"] ?? 0))
        ? `${blocks} blocks, out of lives at ${ended.toFixed(1)}s`
        : `${blocks} blocks, missed at ${ended.toFixed(1)}s`,
    detail: [
      `${perfects} perfect drop${perfects === 1 ? "" : "s"}`,
      ...(result.extra?.["skylineRev"] ? [`Best streak ${Number(result.extra?.["bestStreak"] ?? 0)} in a row`] : []),
      // skylineRev 7: the expansion's gold blocks and height milestones.
      // skylineRev 9 (the arcade scoring standard): five gold blocks a run; milestones no longer score.
      // skylineRev 10 (the scoring audit): rev 9's play and gold blocks.
      // skylineRev 11 (15 Nov 2026, lives): rev 10's gold blocks, and the lives lost. skylineRev 12 (D5 item I5): the same.
      ...(Number(result.extra?.["skylineRev"] ?? 0) === 9 || Number(result.extra?.["skylineRev"] ?? 0) === 10 || Number(result.extra?.["skylineRev"] ?? 0) === 11 || Number(result.extra?.["skylineRev"] ?? 0) === 12
        ? [`${Number(result.extra?.["golds"] ?? 0)} of 5 gold blocks`]
        : Number(result.extra?.["skylineRev"] ?? 0) >= 7
          ? [`${Number(result.extra?.["golds"] ?? 0)} gold, ${Number(result.extra?.["milestones"] ?? 0)} milestones`]
          : []),
      ...([11, 12].includes(Number(result.extra?.["skylineRev"] ?? 0)) ? [`${Number(result.extra?.["livesLost"] ?? 0)} of 3 lives lost`] : []),
    ],
  };
};

const binTossSummary: SummaryBuilder = (result) => {
  const baskets = Number(result.extra?.["baskets"] ?? 0);
  const total = Number(result.extra?.["throws"] ?? 10);
  // binRev 11: the run ends at 200 (often on the eighth throw), so it says what went in and by which calls.
  if (result.extra?.["doubles"] !== undefined) {
    const called = Number(result.extra["called"] ?? 0);
    const doubles = Number(result.extra["doubles"]);
    return { summary: `${baskets} in, ${called} called`, detail: [doubles > 0 ? `${doubles} off two objects` : called > 0 ? "Off the object called" : "No calls sunk"] };
  }
  return {
    summary: `${baskets} / ${total} in`,
    detail: [baskets >= total ? "Every throw in" : `${total - baskets} missed`],
  };
};

const matchupSummary: SummaryBuilder = (result) => {
  const raw = Number(result.extra?.["raw"] ?? 0);
  const swaps = Number(result.extra?.["swaps"] ?? 0);
  const bestLine = Number(result.extra?.["bestLine"] ?? 0);
  const reshuffles = Number(result.extra?.["reshuffles"] ?? 0);
  return {
    // matchupRev 16 scores gems cleared (its raw is their count); earlier stamps' raw is match points.
    summary: `${raw.toLocaleString("en-GB")} ${Number(result.extra?.["matchupRev"] ?? 0) >= 16 ? "gems" : "pts"} → ${result.score}, ${swaps} swaps, best line ${bestLine || "-"}`,
    detail: [
      `${swaps} scoring swap${swaps === 1 ? "" : "s"}`,
      ...(reshuffles > 0 ? [`${reshuffles} reshuffled`] : []),
    ],
  };
};

const bullseyeSummary: SummaryBuilder = (result) => {
  // bullRev 11: twelve arrows, their inner tens and each set out of 30.
  if (Array.isArray(result.extra?.["sets"])) {
    const xs = Number(result.extra?.["xs"] ?? 0);
    const sets = result.extra["sets"] as { rings: number }[];
    return {
      summary: `${result.score}, ${xs} inner ten${xs === 1 ? "" : "s"}`,
      detail: [`${Number(result.extra?.["total"] ?? 0)} of 120 rings`, ...(sets.length ? [`Sets ${sets.map((q) => q.rings).join(", ")}`] : [])],
    };
  }
  const inner = Number(result.extra?.["inner"] ?? 0);
  return {
    summary: `${result.score}, ${inner} in the gold/red`,
    detail: [`${Number(result.extra?.["total"] ?? 0)} ring points`],
  };
};

const snakeSummary: SummaryBuilder = (result) => {
  const pellets = Number(result.extra?.["pellets"] ?? 0);
  const survived = result.extra?.["survived"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: survived
      ? `${pellets} star${pellets === 1 ? "" : "s"}, survived`
      : result.extra?.["rockHit"] === true
        ? `${pellets} star${pellets === 1 ? "" : "s"}, hit a rock at ${ended.toFixed(1)}s`
        : `${pellets} star${pellets === 1 ? "" : "s"}, crashed at ${ended.toFixed(1)}s`,
    detail: [
      result.extra?.["allIn"] === true ? "All 200 points in" : survived ? "Lasted the whole minute" : "Run ended early",
      // snakeRev 19: the skims.
      ...(result.extra?.["skims"] !== undefined ? [`${Number(result.extra["goldStars"] ?? 0)} gold, ${Number(result.extra["skims"])} skim${Number(result.extra["skims"]) === 1 ? "" : "s"}`] : []),
      // snakeRev 18: what the loops circled.
      ...(result.extra?.["enclosed"] !== undefined ? [`${Number(result.extra["enclosed"])} circled in ${Number(result.extra["loops"] ?? 0)} loop${Number(result.extra["loops"] ?? 0) === 1 ? "" : "s"}`] : []),
    ],
  };
};

const crossSummary: SummaryBuilder = (result) => {
  const crossings = Number(result.extra?.["crossings"] ?? 0);
  const lost = Number(result.extra?.["livesLost"] ?? 0);
  const lanes = Number(result.extra?.["lanes"] ?? 0);
  // crossRev 18: the cargo run. crossRev 19: with its bays that open.
  if (result.extra?.["cargoDecks"] !== undefined) {
    const clean = Number(result.extra["clean"] ?? 0);
    return {
      summary: crossLine({ crossings, livesLost: lost, cargo: true }),
      detail: [
        result.extra["openBays"] !== undefined ? `Docked at an open bay ${Number(result.extra["openBays"])} of 5` : `Cargo carried to the second deck ${Number(result.extra["cargoDecks"])} of 5`,
        `${clean} damage-free ${clean === 1 ? "delivery" : "deliveries"}, speed ${Number(result.extra["speed"] ?? 0)}`,
      ],
    };
  }
  return {
    summary: crossLine({ crossings, livesLost: lost }),
    detail: [
      `${lanes} lane${lanes === 1 ? "" : "s"} crossed in total`,
      ...(result.extra?.["fast"] !== undefined ? [`Fast docks ${result.extra["fast"]}`] : []),
      // crossRev 9 (x200): coins and the streak.
      // crossRev 11: no coins; the no-stop streak's points.
      ...(result.extra?.["noStop"] !== undefined ? [`no-stop streak ${Number(result.extra?.["streakPts"] ?? 0)}${Number(result.extra?.["closeCalls"] ?? 0) ? `, ${Number(result.extra?.["closeCalls"])} close calls` : ""}`] : []),
      ...(result.extra?.["coins"] !== undefined ? [`${Number(result.extra["coins"])} coin${Number(result.extra["coins"]) === 1 ? "" : "s"}, streak ${Number(result.extra?.["streakPts"] ?? 0)}${Number(result.extra?.["closeCalls"] ?? 0) ? `, ${Number(result.extra?.["closeCalls"])} close calls` : ""}`] : []),
    ],
  };
};

const dualSummary: SummaryBuilder = (result) => {
  const passed = Number(result.extra?.["passed"] ?? 0);
  const survived = result.extra?.["survived"] === true;
  const side = Number(result.extra?.["crashedSide"] ?? -1);
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: survived
      ? `Survived 60.0s, ${passed} passed`
      : `Survived ${ended.toFixed(1)}s, ${passed} passed (${side === 0 ? "left" : "right"} crashed)`,
    detail: [survived ? "Both runners lasted the minute" : "One runner hit a spike"],
  };
};

const ricoSummary: SummaryBuilder = (result) => {
  // ricoRev 9, the race: the finish time, or the highest point.
  if (result.extra?.["summitM"] !== undefined) {
    const finish = Number(result.extra["finishTick"] ?? 0);
    const hits = Number(result.extra["hits"] ?? 0);
    const rides = Number(result.extra["rides"] ?? 0);
    return {
      summary: finish > 0 ? `Summit in ${(Math.floor((finish * 100) / 60) / 100).toFixed(2)}s` : `${Number(result.extra["metres"] ?? 0)} of ${Number(result.extra["summitM"])} m climbed`,
      detail: [`${hits === 1 ? "1 hit" : `${hits} hits`}, ${rides === 1 ? "1 lantern ride" : `${rides} lantern rides`}, ${Number(result.extra["djs"] ?? 0)} double jumps`],
    };
  }
  // ricoRev 3, Moon Climb: the height, the lantern rides, the best Flow and the scrolls.
  if (result.extra?.["metres"] !== undefined && result.extra?.["rides"] !== undefined) {
    const m = Number(result.extra["metres"] ?? 0);
    const hits = Number(result.extra["hits"] ?? 0);
    return {
      summary: `${m.toLocaleString("en-GB")} m climbed, ${result.score} ${result.score === 1 ? "point" : "points"}`,
      detail: [
        `${Number(result.extra["rides"] ?? 0)} lantern rides, best Flow ×${Number(result.extra["bestFlow"] ?? 0)}, ${Number(result.extra["scrolls"] ?? 0)} scrolls`,
        `${hits === 1 ? "1 hit" : `${hits} hits`}, ${Number(result.extra["djs"] ?? 0)} double jumps`,
      ],
    };
  }
  // ricoRev 2, the ninja wall-climb: the height and the items, no survival (no game over).
  if (result.extra?.["metres"] !== undefined) {
    const m = Number(result.extra["metres"] ?? 0);
    const hits = Number(result.extra["hits"] ?? 0);
    return {
      summary: `${m.toLocaleString("en-GB")} m climbed, ${result.score} ${result.score === 1 ? "point" : "points"}`,
      detail: [
        `${Number(result.extra["coins"] ?? 0)} coins, ${Number(result.extra["lanterns"] ?? 0)} lanterns, ${Number(result.extra["scrolls"] ?? 0)} scrolls`,
        `${hits === 1 ? "1 hit" : `${hits} hits`}, ${Number(result.extra["djs"] ?? 0)} double jumps`,
      ],
    };
  }
  const metres = Math.trunc(Number(result.extra?.["heightPx"] ?? 0) / 40);
  const survived = result.extra?.["survived"] === true;
  const spiked = result.extra?.["spiked"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: survived
      ? `${metres.toLocaleString("en-GB")} m climbed, ${result.score} ${result.score === 1 ? "point" : "points"}, survived`
      : `${metres.toLocaleString("en-GB")} m climbed, ${result.score} ${result.score === 1 ? "point" : "points"}, ${spiked ? "hit a spike" : "slid down"} at ${ended.toFixed(1)}s`,
    detail: [`${Number(result.extra?.["leaps"] ?? 0)} leaps`],
  };
};

const breakerSummary: SummaryBuilder = (result) => {
  // brkRev 16: the bricks broken of those dealt, and the charged returns.
  if (result.extra?.["arc"] !== undefined) {
    const n = (key: string) => Number(result.extra?.[key] ?? 0);
    return {
      summary: result.extra["cleared"] === true ? `Cleared at ${n("endedSeconds").toFixed(1)}s` : `${n("bricks")} of ${n("bricksAll")} bricks`,
      // brkRev 17: the hits a charged ball made.
      detail: [`${result.extra["rode"] !== undefined ? `${n("rode")} charged ${n("rode") === 1 ? "hit" : "hits"}, ${n("losses")} ${n("losses") === 1 ? "ball" : "balls"} lost` : `${n("charged")} charged ${n("charged") === 1 ? "return" : "returns"}, ${n("losses")} ${n("losses") === 1 ? "ball" : "balls"} lost`}`],
    };
  }
  const hits = Number(result.extra?.["hits"] ?? 0);
  const left = Number(result.extra?.["bricksLeft"] ?? 0);
  const powerUps = Number(result.extra?.["powerUps"] ?? 0);
  const cleared = result.extra?.["cleared"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: cleared
      ? `Cleared at ${ended.toFixed(1)}s`
      : `${Number(result.extra?.["destroyed"] ?? 80 - left)} / ${Number(result.extra?.["wall"] ?? 80)} bricks, ${hits} hits, ${powerUps} power-up${powerUps === 1 ? "" : "s"}`,
    // brkRev 9: the skill points too.
    detail: [
      `${Number(result.extra?.["losses"] ?? 0)} relaunches`,
      // brkRev 11 (the arcade scoring standard): the gold, clear and speed parts.
      ...(result.extra?.["std"] !== undefined
        ? [`${Number(result.extra?.["goldBroken"] ?? 0)} / ${Number(result.extra?.["goldDealt"] ?? 0)} gold +${Number(result.extra?.["goldPts"] ?? 0)}${cleared ? `, clear +${Number(result.extra?.["clearPts"] ?? 0)}, speed +${Number(result.extra?.["speedPts"] ?? 0)}` : ""}`]
        : result.extra?.["wall"] !== undefined
          ? [`${Number(result.extra?.["goldBroken"] ?? 0)} gold, combo ${Number(result.extra?.["comboPts"] ?? 0)}, skill +${Number(result.extra?.["skill"] ?? 0)}`]
          : []),
    ],
  };
};

/** Cards & Board: the run's headline figures from the stored replay (grade.ts' extra). */
const freecellSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const done = result.extra?.["finished"] === true;
  if (isFcCosts(n("freecellRev"))) {
    const cards = 4 * fcPlayTable(n("freecellRev"))[fcPlayLevelOf(result.extra?.["level"] as string | undefined)].topRank;
    return {
      summary: done ? `All ${cards} home, ${n("moves")} moves (par ${n("par")})` : `${n("home")} of ${cards} home`,
      detail: [done ? `Finished in ${n("finishSeconds").toFixed(1)} s` : `${n("moves")} moves, par ${n("par")}`],
    };
  }
  return {
    summary: done ? `All 52 home, ${n("moves")} moves (par ${n("par")})` : `${n("home")} of 52 home, ${n("sorted")} in sorted runs`,
    detail: [done ? `Finished in ${n("finishSeconds").toFixed(1)} s` : `${n("moves")} moves, par ${n("par")}`],
  };
};

const tripeaksSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const done = result.extra?.["finished"] === true;
  if (isSummitPark(n("tripeaksRev")))
    return {
      summary: `${n("cleared")} of 28 cleared, best run ${n("bestRun")}`,
      detail: [done ? `Cleared with ${n("stockTurns")} stock cards (${n("tripeaksRev") === TP_REV_PLAN ? "target" : "par"} ${n("stockPar")})` : n("parked") === 2 ? "A card still parked" : `${n("stockLeft")} stock cards left`],
    };
  return {
    summary: `${n("cleared")} of 28 cleared, ${n("peaks")} peak tops, best run ${n("bestRun")}`,
    detail: [done ? `Cleared in ${n("finishSeconds").toFixed(1)} s` : `${n("stockLeft")} stock cards left`],
  };
};

const pokerSquaresSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("total")} hand points, ${n("made")} of 10 lines`,
    detail: [`${n("placed")} of 25 cards placed`],
  };
};

const fiveHandsSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("total")} hand points, ${n("made")} of 5 hands`,
    detail: [`${n("placed")} of 20 cards placed`],
  };
};

const pyramidSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("removed")} of 28 removed, ${Math.min(10, n("ppPairs"))} of 10 pyramid pairs`,
    detail: [result.extra?.["finished"] ? `Cleared in ${n("finishSeconds").toFixed(1)} s` : "Not cleared"],
  };
};

const nightshiftSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.["floors"] !== undefined ? result.extra?.[key] ?? 0 : 0);
  const seen = n("seen");
  // shiftRev 2 (22 Dec 2026): the bank heist.
  if (n("shiftRev") >= 2)
    return {
      summary: `${Math.min(3, n("bars"))} of 3 gold bars, ${Math.min(3, n("floors"))} of 3 escapes, ${seen ? `spotted ${seen} time${seen === 1 ? "" : "s"}` : "never spotted"}`,
      detail: [n("floors") >= 3 ? `Away in ${n("finishSeconds").toFixed(1)} s` : "Not away at the buzzer"],
    };
  return {
    summary: `${Math.min(3, n("floors"))} of 3 floors, ${seen ? `seen ${seen} time${seen === 1 ? "" : "s"}` : "never seen"}`,
    detail: [n("floors") >= 3 ? `Cleared in ${n("finishSeconds").toFixed(1)} s` : "Not out at the buzzer"],
  };
};

const golfSolSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("cleared")} of 35 cleared, ${Math.min(5, n("runs"))} of 5 runs`,
    detail: [result.extra?.["finished"] ? `Cleared in ${n("finishSeconds").toFixed(1)} s` : `${n("stockLeft")} left in the stock`],
  };
};

const rummySummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const out = Boolean(result.extra?.["out"]);
  return {
    summary: `${Math.min(7, n("melded"))} of 7 in melds, ${n("turns")} turn${n("turns") === 1 ? "" : "s"}`,
    detail: [out ? `Out in ${n("finishSeconds").toFixed(1)} s` : "Not out at the buzzer"],
  };
};

const mugginsSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("points")} points, ${Math.min(2, n("bigs"))} of 2 big plays`,
    detail: [result.extra?.["finished"] ? `Hand cleared in ${n("finishSeconds").toFixed(1)} s` : `${n("handLeft")} tiles left in hand`],
  };
};

const blockfallSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  if (n("blockfallRev") >= 6) {
    const end = result.score === 200 ? "Full score" : result.extra?.["toppedOut"] ? "The way in was blocked" : "Played to the buzzer";
    return { summary: `${n("lines")} rows, ${n("quads")} four at once`, detail: [end, `${n("chained")} row${n("chained") === 1 ? "" : "s"} by cascade`] };
  }
  const multi = n("doubles") + n("triples") + n("quads");
  const pieces = n("blockfallRev") >= 2 ? `, ${n("pieces")} pieces` : "";
  return {
    summary: `${n("lines")} lines${pieces}, ${multi} multi-line clear${multi === 1 ? "" : "s"}`,
    detail: [result.extra?.["toppedOut"] ? "Topped out" : `Stack ${n("height")} high at the buzzer`],
  };
};

const stormSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const tenths = Math.floor(n("survived") / 6);
  const hits = n("hits");
  return {
    // stormRev 3 (26 Dec 2026): three storms, so how many were lasted.
    summary: n("stormRev") >= 3 ? `Outlasted ${n("storms")} of 3 storms, ${n("cells")} of 30 gold` : `${result.extra?.["outlasted"] ? "Outlasted the storm" : `Struck down at ${Math.floor(tenths / 10)}.${tenths % 10} s`}, ${n("cells")} of 20 gold`,
    // stormRev 2 (22 Dec 2026): close calls earn nothing, so the line is the hits alone.
    detail: n("stormRev") >= 2 ? [hits ? `${hits} hit${hits === 1 ? "" : "s"}` : "No hits"] : [`${n("closes")} close call${n("closes") === 1 ? "" : "s"}, ${hits ? `${hits} hit${hits === 1 ? "" : "s"}` : "no hits"}`],
  };
};
const chargebankSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const wipes = n("wipes");
  return {
    // bankRev 4 (1 Jan 2027): the catch.
    summary: n("bankRev") >= 4 ? `${n("banked").toLocaleString("en-GB")} banked, ${n("catches")} surge${n("catches") === 1 ? "" : "s"} caught` : `${n("banked").toLocaleString("en-GB")} banked, ${n("clutches")} of ${n("surges")} surges clutched`,
    // bankRev 2 (22 Dec 2026): one measure, so the line is the target, not the older parts.
    detail: n("bankRev") >= 2 ? [`Target ${n("target").toLocaleString("en-GB")}, ${wipes ? `${wipes} wipe${wipes === 1 ? "" : "s"}` : "no wipes"}`] : [`Biggest deposit ${n("biggest").toLocaleString("en-GB")}, ${n("pressured")} under pressure, ${wipes ? `${wipes} wipe${wipes === 1 ? "" : "s"}` : "no wipes"}`],
  };
};
const circuitSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const burns = n("burns");
  const ends = burns ? `${burns} burn-out${burns === 1 ? "" : "s"}` : "no burn-outs";
  // circuitRev 3 (1 Jan 2027): the loops closed, beside the wire.
  if (n("circuitRev") >= 3) {
    const loops = n("loops");
    return {
      summary: `${loops} loop${loops === 1 ? "" : "s"} closed, ${n("fresh")} fresh tiles`,
      detail: [`${loops ? `best loop ${n("bestLoop")}, ` : ""}${ends}`],
    };
  }
  return {
    summary: `${n("fresh")} fresh tiles, best streak ${n("best")}`,
    detail: [`${n("circuitRev") >= 2 ? "" : `${n("odFresh")} in overdrive, `}${ends}`],
  };
};
const oneboltSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("robots")} of ${n("total")} robots, ${n("halls")} of ${n("hallCount")} halls blown`,
    detail: [`${n("first")} hall${n("first") === 1 ? "" : "s"} on the first bolt`],
  };
};

const hitmeSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("killed")} of ${n("total")} ships, ${n("by21")} by a 21`,
    detail: [`${n("lives")} ${n("lives") === 1 ? "life" : "lives"} left, ${n("busts")} jam${n("busts") === 1 ? "" : "s"}`],
  };
};

/** All-Rounder (2 Jan 2027): the five marks, as the stadium shows them (1/100 s for the sprint, cm for the rest, -1 none). */
const allrounderSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? -1);
  const mark = (key: string, unit: string) => {
    const v = n(key);
    return v < 0 ? "no mark" : `${Math.trunc(v / 100)}.${String(v % 100).padStart(2, "0")} ${unit}`;
  };
  return {
    summary: `100 m ${mark("sprint", "s")}, long jump ${mark("long", "m")}`,
    detail: [`High jump ${mark("high", "m")}, hammer ${mark("hammer", "m")}, pole vault ${mark("vault", "m")}`],
  };
};

const divideSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const cuts = n("cuts");
  if (n("divideRev") >= 3) {
    const cages = n("cages");
    return {
      summary: `${n("pct")}% claimed, ${cages} spark${cages === 1 ? "" : "s"} caged, ${n("beacons")} of 3 beacons`,
      detail: [`Biggest cut ${n("biggest")}%, ${cuts ? `${cuts} ${cuts === 1 ? "life" : "lives"} lost` : "no lives lost"}`],
    };
  }
  return {
    summary: `${n("pct")}% claimed, ${n("beacons")} of 3 beacons, ${cuts ? `${cuts} cut${cuts === 1 ? "" : "s"}` : "no cuts"}`,
    detail: [`${result.extra?.["won"] ? "Target reached" : "Target missed"}${n("divideRev") >= 2 ? `, ${n("deep")} deep capture${n("deep") === 1 ? "" : "s"}` : ""}`],
  };
};

const alleyRollSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    // Ringer (alleyRollRev 2) adds the gold cup; rev 1's rounds read as before.
    // alleyRollRev 3 and on: the gold (called) cups and the banks.
    summary: n("alleyRollRev") >= 3
      ? `${n("rings")} ring points, ${n("called")} gold cup${n("called") === 1 ? "" : "s"}, ${n("banks")} bank${n("banks") === 1 ? "" : "s"}`
      : n("alleyRollRev") >= 2
      ? `${n("rings")} ring points, ${n("gold")} gold, ${n("pockets")} pocket${n("pockets") === 1 ? "" : "s"}`
      : `${n("rings")} ring points, ${n("pockets")} pocket${n("pockets") === 1 ? "" : "s"}`,
    detail: [n("alleyRollRev") >= 4 ? `${n("balls")} of 9 balls` : `${n("balls")} of 9 balls, ${n("streak")} in a row`],
  };
};

/** Downhill (Dec 2026): gates, gold and the time against par, as the grader stored them. */
const downhillSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const secs = (ticks: number) => `${(Math.floor(ticks / 6) / 10).toFixed(1)} s`;
  // downhillRev 2 (22 Dec 2026): the adjusted time, and how many gates it carries a second for (two each on downhillRev 3 on).
  if (n("downhillRev") >= 5) {
    const missed = n("missed"), falls = n("falls");
    return {
      summary: result.extra?.["finished"] ? `Down in ${secs(n("raceTime"))} (best run ${secs(n("par"))})` : `Course ${n("part_core")} of 150, out of time`,
      detail: [missed === 0 ? "No gate missed" : `${missed} gate${missed === 1 ? "" : "s"} missed, ${missed * 2} s added`, falls === 0 ? "No falls" : `${falls} fall${falls === 1 ? "" : "s"}`, ...(n("poles") > 0 ? [`${n("poles")} pole${n("poles") === 1 ? "" : "s"} knocked flat`] : [])],
    };
  }
  if (n("downhillRev") >= 2) {
    const missed = n("missed");
    return {
      summary: result.extra?.["finished"] ? `Down in ${secs(n("raceTime"))} (par ${secs(n("par"))})` : `Course ${n("part_core")} of ${n("downhillRev") >= 4 ? 100 : 150}, out of time`,
      detail: [...(n("downhillRev") >= 4 ? [`${n("clean")} of ${n("gatesDealt")} gates clean`] : []), missed === 0 ? "No gate missed" : `${missed} gate${missed === 1 ? "" : "s"} missed${result.extra?.["finished"] ? `, ${missed * (n("downhillRev") >= 3 ? 2 : 1)} s added` : ""}`, ...(n("poles") > 0 ? [`${n("poles")} pole${n("poles") === 1 ? "" : "s"} hit`] : [])],
    };
  }
  return {
    summary: `${n("gates")} of ${n("gatesDealt") || 24} gates, ${n("gold")} of ${n("goldDealt") || 10} gold flags`,
    detail: [result.extra?.["finished"] ? `Finished in ${secs(n("time"))} (par ${secs(n("par"))})` : "Out of time", ...(n("poles") > 0 ? [`${n("poles")} pole${n("poles") === 1 ? "" : "s"} hit`] : [])],
  };
};
/** Slipstream (Dec 2026): the place, rivals beaten and the time against the fastest rival, as the grader stored them. */
const slipstreamSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const secs = (ticks: number) => `${(Math.floor(ticks / 6) / 10).toFixed(1)} s`;
  const place = n("place") || 6;
  const th = place === 1 ? "st" : place === 2 ? "nd" : place === 3 ? "rd" : "th";
  return {
    summary: `${place}${th} of 6, ${n("beaten")} of ${n("rivals") || 5} rivals beaten`,
    detail: [
      result.extra?.["finished"] ? `Finished in ${secs(n("time"))} (fastest rival ${secs(n("par"))})` : "Out of time",
      `${secs(n("draftTicks"))} in a slipstream, ${n("slingshots")} slingshot${n("slingshots") === 1 ? "" : "s"}`,
    ],
  };
};
const puckRushSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    // puckRev 2 and 3 pay nothing for beating the keeper's read.
    summary: n("puckRev") >= 2 ? `${n("goals")} of ${n("target")} goals` : `${n("goals")} of ${n("target")} goals, ${n("beats")} past the read`,
    detail: [`${n("goals")} of ${n("shots")} shots scored, ${n("saves")} saved`],
  };
};
const vertigoSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  if (n("vertigoRev") >= 2) {
    return {
      summary: n("finished") ? `Through the gate in ${(Math.floor((n("finishTick") * 100) / 60) / 100).toFixed(2)} s` : `${n("coursePct")}% of the course`,
      detail: [`${n("falls")} ${n("falls") === 1 ? "fall" : "falls"}, ${n("hops")} hops, ${n("vertigoRev") >= 4 ? `${n("spins")} spins, ${n("shots")} kerb ${n("shots") === 1 ? "shot" : "shots"}` : `${n("boosts")} boosts`}`],
    };
  }
  return {
    summary: `${n("finished") ? "Through the gate" : `${n("coursePct")}% of the course`}, ${n("gems")} of ${n("gemsTotal")} gems`,
    detail: [`${n("hops")} hops, ${n("boosts")} boosts`],
  };
};
/** Stampede (27 Dec 2026): the walls, the squad at the end and the traps, as the grader stored them. */
const stampedeSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const walls = n("walls");
  const why = n("why");
  const how = result.extra?.["won"] ? `All three walls, ${n("squad")} strong` : why === 2 ? `${n("squad")} men at wall ${walls + 1}: not enough` : why === 3 ? "Nobody left" : "Out of time";
  return { summary: `${walls} of 3 walls, ${n("gates")} gates`, detail: [how, `${n("clean")} of ${n("traps")} traps passed clean`] };
};
/** Gold Rush (Dec 2026): the gems carried out and how the run ended, as the grader stored them. */
const goldrushSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  // goldrushRev 2 (22 Dec 2026, the surface depot) and 3 (the deep dig): the value banked, the trips and what was lost.
  if (n("goldrushRev") >= 2) {
    const gone = n("lostValue") + n("aboard");
    return {
      summary: `${n("banked")} banked in ${n("trips")} ${n("trips") === 1 ? "trip" : "trips"}`,
      detail: [gone ? `${gone} lost on the way` : "Nothing lost", n("rows") ? `Deepest ${n("deepest")} of ${n("rows")}` : `Deepest row ${n("deepest")}`],
    };
  }
  const why = n("why");
  const how = result.extra?.["escaped"] ? `Climbed out from depth ${n("reached")}` : why === 1 ? "Crushed by a rock" : why === 3 ? "The lamp went out" : why === 2 ? "Out of lives" : "Out of time";
  return {
    summary: result.extra?.["escaped"] ? `${n("gemsOut")} gems out (${n("valueOut")} of ${n("fullValue")})` : `A pack of ${n("pack")} lost`,
    detail: [how, `${n("lives")} of 3 lives kept`],
  };
};
/** Touchdown (Dec 2026): the pads landed and how the run ended, as the grader stored them. */
const touchdownSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const why = n("why");
  if (n("touchdownRev") >= 2) {
    const c = n("crashes");
    const end = result.extra?.["landedAll"] ? "Every pad landed" : why === 2 ? `Out of fuel on pad ${n("landed") + 1}` : `Out of time on pad ${n("landed") + 1}`;
    return {
      summary: `${n("landed")} of ${n("pads")} pads landed, ${n("perfects")} perfect`,
      detail: [end, `${n("burntPct")}% of a tank burnt`, ...(c ? [`${c} crash${c === 1 ? "" : "es"}`] : [])],
    };
  }
  const how = result.extra?.["landedAll"] ? "Every pad landed" : why === 1 ? `Crashed on pad ${n("landed") + 1}` : why === 2 ? `The tank ran dry on pad ${n("landed") + 1}` : "Out of time";
  return {
    summary: `${n("landed")} of ${n("pads")} pads landed, ${n("fuelPct")}% fuel left`,
    detail: [how],
  };
};
/** Fragile (27 Dec 2026): the globes sent home, how many were ever up and what broke. */
const fragileSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const broken = n("broken");
  return {
    summary: `${n("banked")} of ${n("globes")} globes home`,
    detail: [`Most up at once: ${n("most")}`, broken ? `${broken} broken` : "None broken"],
  };
};
/** Bring It Down (27 Dec 2026): the towers down, the blocks one charge took and the homes hit. */
const bringdownSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const homes = n("homesHit");
  return {
    summary: `${n("down")} of ${n("towers")} towers down`,
    detail: [`${n("oneCharge")} of 5 blocks with one charge`, `Longest chain: ${n("best")}`, ...(homes ? [`${homes} home${homes === 1 ? "" : "s"} hit`] : [])],
  };
};
/** Past Lives (27 Dec 2026): the lives lived and how the run ended, as the grader stored them. */
const pastlivesSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const left = n("shields");
  const end = result.extra?.["finished"] ? `${left} shield${left === 1 ? "" : "s"} left` : left === 0 ? "Out of shields" : "Out of time";
  return { summary: `${n("livesDone")} of ${n("lives")} lives lived`, detail: [`${n("cells")} of ${n("cellsDealt")} cells`, end] };
};
/** Return to Sender (27 Dec 2026): the ships sunk, how many by their own missiles, and the city, as the grader stored them. senderRev 3
 *  (1 Jan 2027) stores its full houses too. */
const senderSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const up = n("domes");
  const full = n("full");
  return {
    summary: `${n("sunk")} of ${n("ships")} ships sunk, ${n("returned")} by their own fire`,
    detail: [...(full ? [`${full} full ${full === 1 ? "house" : "houses"}`] : []), result.extra?.["cleared"] ? "Every wave cleared" : up === 0 ? "The city fell" : "Out of time", `${up} of 3 domes standing`],
  };
};
/** Swallow the Sun (Dec 2026): what was eaten and how the run ended, as the grader stored it. */
const swallowSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const how = result.extra?.["sun"] ? "Ate the sun" : n("cause") === 1 ? "Burned on the sun" : n("cause") === 2 ? "Torn apart" : n("cause") === 3 ? "Faded away" : "Out of time";
  return {
    summary: `${how}, ${n("eaten")} of ${n("worlds")} worlds`,
    detail: [`${n("skims")} skimmed`, n("bumps") ? `Torn ${n("bumps")} ${n("bumps") === 1 ? "time" : "times"}` : "Never torn"],
  };
};
/** Flail (Dec 2026): the ships wrecked, the swings and the shields, as the grader stored them. */
const flailSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("killed")} of ${n("total")} wrecked${result.extra?.["cleared"] ? "" : `, wave ${n("wave")} of 6`}`,
    // flailRev 3 stores its throws; its big cuts and best cut are the same two numbers.
    detail: [n("throws") ? `${n("throws")} ${n("throws") === 1 ? "throw" : "throws"}, ${n("bigs")} big ${n("bigs") === 1 ? "cut" : "cuts"}, best ${n("bestSwing")}` : `${n("bigs")} big ${n("bigs") === 1 ? "swing" : "swings"}, best ${n("bestSwing")}`, `${n("shields")} of ${n("maxShields")} shields left`],
  };
};
const reactorSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${Math.round(n("out") / 6) / 10} s of output, ${n("cleanAlarms")} of ${n("alarms")} alarms clean`,
    detail: [result.extra?.["meltdown"] === true ? "Meltdown" : `${n("systems")} systems held to the buzzer`],
  };
};
const outpostSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  // outpostRev 3 (2 Jan 2027): the base's health and the bridge.
  if (n("outpostRev") === 3)
    return {
      summary: `${n("health") > 0 ? "Outpost held" : "Outpost fell"}, ${n("held")} of ${n("waves")} waves, ${n("health")} of 100 health`,
      detail: [`${n("built")} towers, ${n("upgrades")} upgrades, bridge raised ${n("raises")} times`],
    };
  return {
    summary: `${n("finished") ? "Outpost held" : "Outpost fell"}, ${n("held")} of ${n("waves")} waves, ${n("hearts")} of 4 hearts`,
    detail: [`${n("specials")} specials, ${n("upgrades")} upgrades, ${n("earlyHeld")} ${n("outpostRev") === 2 ? "early waves defended" : "sent early"}`],
  };
};

/** Sports (30 Oct 2026): what each part of the arcade standard paid, as the grader stored it. */
const partsLine = (result: RoundResultRow, keys: [string, string][]): string =>
  keys.map(([key, label]) => `${label} ${Number(result.extra?.[key] ?? 0)}`).join(", ");

const minigolfSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  return {
    summary: `${n("holed")} of 5 holed, ${n("strokes")} strokes, ${n("atPar")} at par or better`,
    detail: [
      partsLine(result, n("golfRev") >= 6 ? [["corePts", "Holes"], ["parPts", "Par"]] : [["corePts", "Holes"], ["parPts", "Par"], ["underPts", "Under par"], ["speedPts", "Speed"]]),
      ...(n("waters") > 0 ? [`${n("waters")} in the water`] : []),
    ],
  };
};

const poolSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  if (n("poolRev") >= 8) {
    return {
      summary: `${n("spots")} of your balls potted${n("black") ? ", the black" : ""}`,
      detail: [
        partsLine(result, [["corePts", "Your balls"], ["blackPts", "Black"], ["positionPts", "Position"]]),
        ...(n("fouls") > 0 ? [`${n("fouls")} foul${n("fouls") === 1 ? "" : "s"}`] : []),
      ],
    };
  }
  return {
    summary: `${n("spots")} of 7 spots potted${n("black") ? ", the black" : ""}, best run ${n("streakBest")}`,
    detail: [
      partsLine(result, [["corePts", "Spots"], ["blackPts", "Black"], ["streakPts", "Pots in a row"], ["speedPts", "Speed"]]),
      ...(n("fouls") > 0 ? [`${n("fouls")} foul${n("fouls") === 1 ? "" : "s"} −${n("fouls") * 10}`] : []),
    ],
  };
};

const curlingSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  // curlRev 6: the best six deliveries and the final house.
  if (result.extra?.["house"] != null)
    return {
      summary: `${n("onButton")} on the button, ${n("house")} nearer than every red at the end`,
      detail: [partsLine(result, [["corePts", "Stones"], ["housePts", "Final house"]])],
    };
  return {
    // curlRev 4 stores how many stones counted (nearer than every red in the house).
    summary:
      result.extra?.["counted"] != null
        ? `${n("onButton")} on the button, ${n("counted")} counted, ${n("takeouts")} of ${n("opponents")} taken out`
        : `${n("onButton")} on the button, ${n("inFourFoot")} in the 4-foot, ${n("takeouts")} of ${n("opponents")} taken out`,
    detail: [
      partsLine(result, [["corePts", "Stones"], ["takeoutPts", "Takeouts"], ["ringPts", "Red ring"], ["holdPts", "Holding shot"]]),
    ],
  };
};

const pinballSummary: SummaryBuilder = (result) => {
  // pinRev 11 (the calls, 22 Dec 2026).
  if (result.extra?.["calledRamps"] !== undefined) {
    const x = (key: string) => Number(result.extra?.[key] ?? 0);
    const some = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
    return {
      summary: x("tableLit") ? `Every objective made at ${x("endedSeconds").toFixed(1)}s` : `${some(x("calledRamps"), "called ramp")}, ${some(x("combinations"), "combination")}, ${x("letters")} of 5 letters`,
      detail: [
        `${x("dropTargets")} of 4 drop targets, ${some(x("skills"), "skill shot")}, ${x("multiballs")} multiball, ${some(x("jackpots"), "jackpot")}`,
        x("ballsLeft") > 0 ? `${some(x("ballsLeft"), "ball")} left` : "Every ball drained",
      ],
    };
  }
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const left = n("ballsLeft");
  return {
    summary: `${n("points").toLocaleString("en-GB")} table points, ${n("bumps")} bumper hits, ${n("drops")} targets`,
    detail: [
      // pinRev 6 (the arcade scoring standard) has no multiplier; it counts J-O-U-L-Z sets and ramp combos instead.
      ...(n("pinRev") >= 6 ? [] : [`Multiplier ×${Math.max(1, n("mult"))}`]),
      // pinRev 4 (the expansion): ramps, multiball, jackpots and skill shots.
      ...(n("pinRev") >= 6
        ? [`${n("ramps")} ramps, ${n("combos")} combos, ${n("laneSets")} J-O-U-L-Z, ${n("multiballs")} multiball, ${n("jackpots")} jackpots`]
        : n("pinRev") >= 4
          ? [`${n("ramps")} ramps, ${n("multiballs")} multiball, ${n("jackpots")} jackpots, ${n("skills")} skill shots`]
          : []),
      left > 0 ? `Clock ran out with ${left} ball${left === 1 ? "" : "s"} left` : "All three balls drained",
    ],
  };
};

/** Cards & Board (30 Oct 2026): what the run did, by the server's replay. */
const minesweeperSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  const hits = n("hits");
  return {
    summary: `${n("revealed") - n("opening")} of ${n("safe") - n("opening")} safe squares${result.extra?.["cleared"] === true ? ", cleared" : ""}`,
    detail: [
      hits === 0 ? "No mine hit" : `${hits} mine${hits === 1 ? "" : "s"} hit`,
      result.extra?.["cleared"] === true ? `Cleared in ${n("clearedSeconds").toFixed(1)} s` : "Board not cleared",
    ],
  };
};

const mahjongSummary: SummaryBuilder = (result) => {
  const n = (key: string) => Number(result.extra?.[key] ?? 0);
  if (mahjongBridged(n("mahjongRev")))
    return {
      summary: `${n("pairs")} of ${n("of")} pairs${result.extra?.["cleared"] === true ? ", cleared" : ""}`,
      detail: [
        `${n("bridgesLifted")} of ${n("bridges")} ${n("bridges") === 1 ? "bridge" : "bridges"} lifted`,
        result.extra?.["cleared"] === true ? `Cleared in ${n("clearedSeconds").toFixed(1)} s` : "Board not cleared",
      ],
    };
  const shuffles = n("shuffles");
  return {
    summary: `${n("pairs")} of 36 pairs${result.extra?.["cleared"] === true ? ", cleared" : ""}`,
    detail: [
      shuffles === 0 ? "No shuffle" : `${shuffles} shuffle${shuffles === 1 ? "" : "s"}`,
      result.extra?.["cleared"] === true ? `Cleared in ${n("clearedSeconds").toFixed(1)} s` : "Board not cleared",
    ],
  };
};
/**
 * The Sports group (30 Oct 2026), born on the arcade scoring standard: the stored extra carries each part's points
 * (`part_<key>`), so the summary names them in the spec's order with its maximums.
 */
function sportsSummary(type: "homerun" | "freekick" | "racing"): SummaryBuilder {
  return (result, puzzle) => {
    // Home Run's parts changed with homerunRev 4 (4 parts): a stored round reads its own revision's.
    // Top Bins' changed with freekickRev 9 (22 Dec 2026).
    const spec = puzzle.type === "homerun" ? homerunStdSpecFor(puzzle.homerunRev) : puzzle.type === "freekick" && (puzzle.freekickRev ?? 1) < FREEKICK_REV_9 ? FREEKICK_V8_STD_SPEC : ARCADE_STANDARD[type]?.spec;
    const parts = (spec?.parts ?? []).map((p) => ({ label: p.label, max: p.max, points: Number(result.extra?.[`part_${p.key}`] ?? 0) }));
    const [core, ...features] = parts;
    return {
      summary: core ? `${core.label} ${core.points}/${core.max}` : "",
      detail: features.map((p) => `${p.label} ${p.points}/${p.max}`),
    };
  };
}

const rallySummary: SummaryBuilder = (result, puzzle) => {
  // rallyRev 17 (22 Dec 2026): setups and finishes.
  if (result.extra?.["setups"] !== undefined) {
    const n = (key: string) => Number(result.extra?.[key] ?? 0);
    const count = (k: number, one: string, more: string) => `${k} ${k === 1 ? one : more}`;
    return {
      summary: `${count(n("difficults"), "difficult finish", "difficult finishes")}, ${n("standards")} standard, ${count(n("setups"), "setup", "setups")}, ${n("goldHits")} gold and ${n("hits")} blue returns`,
      detail: [result.extra?.["survived"] === true ? "Kept blue alive" : `Lost the last blue ball at ${n("endedSeconds").toFixed(1)}s`],
    };
  }
  const hits = Number(result.extra?.["hits"] ?? 0);
  const goldHits = Number(result.extra?.["goldHits"] ?? 0);
  const targetHits = Number(result.extra?.["targetHits"] ?? 0);
  const survived = result.extra?.["survived"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  // What each scored by the round's own revision: unstamped 2.5 a gold hit; rallyRev 2 adds 3 a pad; rallyRev 3+ goes through the band curve (the help gives its values), so only the counts.
  const rev = puzzle.type === "rally" ? (puzzle.rallyRev ?? 0) : 0;
  const pads = `${targetHits} pink pad${targetHits === 1 ? "" : "s"}`;
  const gold =
    rev >= 3
      ? `${goldHits} gold hit${goldHits === 1 ? "" : "s"}, ${pads}`
      : rev === 2
        ? `${goldHits} gold hit${goldHits === 1 ? "" : "s"} (2.5 each, rounded down), ${pads} (3 each)`
        : `${goldHits} gold hit${goldHits === 1 ? "" : "s"} (2.5 each, rounded down)`;
  return {
    summary: survived
      ? `${gold}, ${hits} blue returns, survived`
      : `${gold}, ${hits} blue returns, lost at ${ended.toFixed(1)}s`,
    detail: [survived ? "Kept the rally alive" : "Lost the ball"],
  };
};

const steadySummary: SummaryBuilder = (result) => {
  const metres = Number(result.extra?.["metres"] ?? 0);
  const touches = Number(result.extra?.["touches"] ?? 0);
  const clean = result.extra?.["clean"] === true;
  return {
    summary: `${metres} m, ${touches} touch${touches === 1 ? "" : "es"}`,
    detail: [clean ? "No touches" : `${touches} touch${touches === 1 ? "" : "es"} (−5 each)`],
  };
};

const sliceSummary: SummaryBuilder = (result) => {
  const slices = Number(result.extra?.["slices"] ?? 0);
  const total = Number(result.extra?.["totalDiscs"] ?? 0);
  const chillies = Number(result.extra?.["bombsHit"] ?? 0);
  return {
    summary: `Sliced ${slices} / ${total}, best combo ×${Number(result.extra?.["bestMult"] ?? 1)}`,
    detail: [`${chillies} ${chillies === 1 ? "chilli" : "chillies"} cut`],
  };
};

const bubbleSummary: SummaryBuilder = (result) => {
  const popped = Number(result.extra?.["popped"] ?? 0);
  const dropped = Number(result.extra?.["dropped"] ?? 0);
  const cleared = result.extra?.["cleared"] === true;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: cleared
      ? `Cleared at ${ended.toFixed(1)}s`
      : `${Number(result.extra?.["bubblesLeft"] ?? 0)} bubbles left, popped ${popped}, dropped ${dropped}`,
    detail: [
      `${Number(result.extra?.["shots"] ?? 0)} shots`,
      // bubbleRev 11 (the arcade scoring standard): the scored features.
      ...(result.extra?.["chests"] !== undefined
        ? [Number(result.extra["bubbleRev"] ?? 0) >= 16 ? `${Number(result.extra["chests"])} chests` : `${Number(result.extra["chests"])} chests, ${Number(result.extra?.["banks"] ?? 0)} bank shots, ${Number(result.extra?.["combos"] ?? 0)} combos`]
        : []),
    ],
  };
};

const beatSummary: SummaryBuilder = (result) => {
  const hits = Number(result.extra?.["hits"] ?? 0);
  const notes = Number(result.extra?.["noteCount"] ?? 0);
  const perfect = Number(result.extra?.["perfect"] ?? 0);
  const misses = Number(result.extra?.["misses"] ?? 0);
  return {
    summary: `${hits} / ${notes}, ${perfect} perfect, ${misses} miss${misses === 1 ? "" : "es"}`,
    detail: [
      `best combo ${Number(result.extra?.["maxCombo"] ?? 0)}`,
      ...(typeof result.extra?.["advanced"] === "number" ? [`${Number(result.extra["advanced"])} of 5 choices Advanced, +${Number(result.extra?.["choicePoints"] ?? 0)}`] : []),
      // beatRev 11 (the arcade scoring standard): the features against the song's own counts.
      ...(typeof result.extra?.["accuracy"] === "number"
        ? [`${Number(result.extra?.["fevers"] ?? 0)} fever${Number(result.extra?.["fevers"] ?? 0) === 1 ? "" : "s"}, golden ${Number(result.extra?.["goldsHit"] ?? 0)} / ${Number(result.extra?.["golds"] ?? 0)}, doubles ${Number(result.extra?.["doublesDone"] ?? 0)} / ${Number(result.extra?.["doubles"] ?? 0)}, best Perfect streak ${Number(result.extra?.["maxStreak"] ?? 0)}`]
        : []),
    ],
  };
};

const whackSummary: SummaryBuilder = (result, puzzle) => {
  const hits = Number(result.extra?.["hits"] ?? 0);
  const wrong = Number(result.extra?.["wrong"] ?? 0);
  const total = Number(result.extra?.["totalTargets"] ?? 0);
  const empty = Number(result.extra?.["empty"] ?? 0);
  const bombs = Number(result.extra?.["bombs"] ?? 0);
  return {
    summary: `Hits ${hits} / ${total}, Wrong ${wrong}, Hedgehogs ${bombs}, Empty ${empty}`,
    // whackRev 1 lifts that score on the scoring-target curve, so the old formula is shown only for older rounds.
    detail: (puzzle as { whackRev?: number }).whackRev
      ? []
      : ["135 × share hit, −3 per wrong hat, −5 per hedgehog, −3 per empty tap, +15 for every target"],
  };
};

const tenDropSummary: SummaryBuilder = (result) => {
  const cleared = Number(result.extra?.["cleared"] ?? 0);
  const resets = Number(result.extra?.["resets"] ?? 0);
  // tenRev 4: tens made by the gold tile.
  const gold = result.extra?.["goldTens"];
  // tenRev 9: the level's own count, and the tiles used against the par.
  const actions = result.extra?.["actions"];
  if (typeof actions === "number") {
    return {
      summary: `${cleared} / ${Number(result.extra?.["targets"] ?? 10)} targets`,
      detail: [`${actions} tiles and clears, par ${Number(result.extra?.["parTiles"] ?? 0)}`, `${resets} overshoot${resets === 1 ? "" : "s"}`],
    };
  }
  return {
    summary: `${cleared} / 10 targets`,
    detail: [`${resets} reset${resets === 1 ? "" : "s"}`, ...(typeof gold === "number" ? [`${gold} gold ten${gold === 1 ? "" : "s"}`] : [])],
  };
};

const wordfallSummary: SummaryBuilder = (result) => {
  const points = Number(result.extra?.["points"] ?? 0);
  const par = Number(result.extra?.["par"] ?? WF_PAR);
  const words = Number(result.extra?.["words"] ?? 0);
  const best = Array.isArray(result.extra?.["best"]) ? (result.extra["best"] as unknown[]).map(String) : [];
  const overflow = result.extra?.["overflow"] === true;
  return {
    summary: `${words} word${words === 1 ? "" : "s"}, ${points} / ${par} points`,
    detail: [
      ...(best.length ? [`Best: ${best.slice(0, 3).join(", ")}`] : []),
      ...(overflow ? ["A column overflowed"] : []),
    ],
  };
};

/** Landing Lights (Dec 2026): planes landed against the goal, close calls and how the run ended; the server's figures. */
const landingSummary: SummaryBuilder = (result) => {
  const x = result.extra ?? {};
  const landed = Number(x["landed"] ?? 0);
  const goal = Number(x["goal"] ?? 26);
  const fuel = Number(x["fuelLanded"] ?? 0);
  const close = Number(x["close"] ?? 0);
  const diverted = Number(x["diverted"] ?? 0);
  const ended = Number(x["endedSeconds"] ?? 0);
  const head = `${landed} landed${fuel ? `, ${fuel} on low fuel` : ""} (goal ${goal})`;
  // landingRev 2: the busiest the sky got.
  const traffic = x["traffic"] as { peak: number; busySeconds: number } | undefined;
  const detail = [
    x["crashed"] === true ? `Planes touched at ${Math.floor(ended)} s` : "All 75 s without a touch",
    `${close} close call${close === 1 ? "" : "s"}${diverted ? `, ${diverted} diverted` : ""}`,
    ...(traffic ? [`Most in the air: ${traffic.peak}${traffic.busySeconds > 0 ? `, 7 or more for ${traffic.busySeconds} s` : ""}`] : []),
  ];
  return { summary: head, detail };
};

/** One Match (Dec 2026): bombs blown and boards cleared; the server's figures. */
const oneMatchSummary: SummaryBuilder = (result) => {
  const x = result.extra ?? {};
  const boards = (x["board"] as { blown: number; of: number }[] | undefined) ?? [];
  const sweeps = Number(x["sweeps"] ?? 0);
  return {
    summary: `${Number(x["blown"] ?? 0)} of ${Number(x["of"] ?? 0)} bombs`,
    detail: [
      `${sweeps} of ${Number(x["boardCount"] ?? 5)} boards cleared`,
      ...(boards.length ? [`Board by board: ${boards.map((b) => `${b.blown}/${b.of}`).join(", ")}`] : []),
    ],
  };
};

/** Tight Fit (Dec 2026): walls passed, the ones in the fewest turns and how the run ended; the server's figures. */
const tightFitSummary: SummaryBuilder = (result) => {
  const x = result.extra ?? {};
  const passed = Number(x["passed"] ?? 0);
  const walls = Number(x["wallCount"] ?? 0);
  const shields = Number(x["shields"] ?? 0);
  return {
    summary: `${passed} of ${walls} walls`,
    detail: [
      `${Number(x["neat"] ?? 0)} in the fewest turns`,
      shields > 0 ? `${shields} shield${shields === 1 ? "" : "s"} left` : "Every shield lost",
    ],
  };
};

const clayShootSummary: SummaryBuilder = (result, puzzle) => {
  const hits = Number(result.extra?.["hits"] ?? 0);
  const total = Number(result.extra?.["total"] ?? 25);
  const orange = Number(result.extra?.["orangeHits"] ?? 0);
  const gold = Number(result.extra?.["goldHits"] ?? 0);
  const birds = Number(result.extra?.["birdHits"] ?? 0);
  const birdTotal = Number(result.extra?.["birdTotal"] ?? 0);
  const shots = Number(result.extra?.["shots"] ?? 0);
  // clayRev 4+: the stored empty-shot cost, so a full house below 150 is explained.
  const empty = Number(result.extra?.["emptyShots"] ?? 0);
  const emptyCost = Number(result.extra?.["emptyShotCost"] ?? 0);
  // clayRev 7 (score bands): the total goes through a curve, so bird and empty-shot costs are not score points.
  const unit = puzzle.type === "clayshoot" && (puzzle.clayRev ?? 0) >= CLAY_REV_BANDS ? " from the total" : "";
  // clayRev 14 (the agreed gameplay): the three parts.
  const agreed = result.extra?.["agreed"] as { hits: number; quick: number; accuracy: number; off: number } | undefined;
  if (agreed) {
    return {
      summary: `${hits} / ${total} clays`,
      detail: [`Clays ${agreed.hits}, reactions ${agreed.quick}, accuracy ${agreed.accuracy} (${agreed.off} wasted shot${agreed.off === 1 ? "" : "s"}, ${birds} bird${birds === 1 ? "" : "s"} hit)`],
    };
  }
  return {
    summary: `${hits} / ${total} clays`,
    detail: [`${orange} orange, ${gold} gold, ${shots} shot${shots === 1 ? "" : "s"}${birdTotal > 0 ? `, ${birds} bird${birds === 1 ? "" : "s"} hit (−${birds * 10}${unit})` : ""}${emptyCost > 0 ? `, ${empty} empty shot${empty === 1 ? "" : "s"} (−${emptyCost}${unit})` : ""}`],
  };
};

const wavefrontSummary: SummaryBuilder = (result) => {
  const wave = Number(result.extra?.["wave"] ?? 1);
  const shapes = Number(result.extra?.["shapesDown"] ?? 0);
  const saucers = Number(result.extra?.["saucers"] ?? 0);
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  const head = `Wave ${wave}, ${shapes} ship${shapes === 1 ? "" : "s"}, ${saucers} saucer${saucers === 1 ? "" : "s"}`;
  // wavRev 2: the run ends early when the boss goes down.
  const bossDown = Number(result.extra?.["bossKilled"] ?? 0) > 0;
  // wavRev 19: the shares its parts pay for.
  if (result.extra?.["mothershipOf"] !== undefined) {
    const share = (key: string) => `${Math.floor((100 * Number(result.extra?.[key] ?? 0)) / Number(result.extra?.[`${key}Of`] ?? 1))}%`;
    return {
      summary: bossDown ? `Mothership destroyed at ${ended.toFixed(1)}s, ${shapes} ships` : `Wave ${wave}, ${shapes} ship${shapes === 1 ? "" : "s"}, ${result.extra["breached"] ? "line breached" : survived ? "time up" : "destroyed"} at ${ended.toFixed(1)}s`,
      detail: [`${Number(result.extra["wavesCleared"] ?? 0)} of 5 waves cleared, gunship ${share("gunship")}, mothership ${share("mothership")}`],
    };
  }
  return {
    summary: bossDown
      ? `Boss destroyed at ${ended.toFixed(1)}s, ${shapes} ships`
      : survived ? `${head}, survived` : `${head}, destroyed at ${ended.toFixed(1)}s`,
    detail: [
      `${Number(result.extra?.["wavesCleared"] ?? 0)} waves cleared, ${Number(result.extra?.["armourHits"] ?? 0)} armour hits`,
    ],
  };
};

const bastionSummary: SummaryBuilder = (result, puzzle) => {
  // bastionRev 2 and 3: the tank game on the arcade scoring standard, its stored parts and counts.
  if (puzzle.type === "bastion" && (puzzle.bastionRev ?? 1) >= 2) {
    const kills = Number(result.extra?.["kills"] ?? 0);
    const base = Number(result.extra?.["base"] ?? 0);
    const fell = result.extra?.["fell"] === true;
    const ended = Number(result.extra?.["endedSeconds"] ?? 0);
    // Each stamp's own parts (rev 3 adds Drones; rev 4's are its level's, with the level's base).
    const level = (puzzle as { level?: unknown }).level;
    const spec = bastionSpecFor(puzzle.bastionRev, level);
    const parts = (spec?.parts ?? []).map((p) => `${p.label} ${Number(result.extra?.[`part_${p.key}`] ?? 0)}/${p.max}`);
    // bastionRev 8 (River Valley): the base's health out of 100.
    if ((puzzle.bastionRev ?? 1) >= BASTION_REV_VALLEY)
      return { summary: fell ? `${kills} tanks, base fell at ${ended.toFixed(1)}s` : `${kills} tanks, base health ${Number(result.extra?.["health"] ?? 0)} / ${VALLEY.health}`, detail: parts };
    return {
      summary: fell ? `${kills} tanks, base fell at ${ended.toFixed(1)}s` : `${kills} tanks, base ${base} / ${bastionBaseMax(puzzle.bastionRev ?? 2, level)}`,
      detail: parts,
    };
  }
  const destroyed = Number(result.extra?.["destroyed"] ?? 0);
  const health = Number(result.extra?.["health"] ?? 0);
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["endedSeconds"] ?? 0);
  const head = `${destroyed} destroyed, base ${health} / 5`;
  return {
    summary: survived ? `${head}, survived` : `${head}, base fell at ${ended.toFixed(1)}s`,
    detail: ["Same waves for everyone"],
  };
};

const rooftopSummary: SummaryBuilder = (result) => {
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["survivedSeconds"] ?? result.extra?.["endedSeconds"] ?? 0);
  return {
    summary: survived ? "Survived the minute" : `Survived ${ended.toFixed(1)}s`,
    detail: ["Same course for everyone"],
  };
};

const flipSummary: SummaryBuilder = (result) => {
  // flipRev 19, the lava sprint: home and its time, or how far, and the skills used.
  if (result.extra?.["raceSeconds"] !== undefined) {
    const x = (key: string) => Number(result.extra?.[key] ?? 0), some = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
    return {
      summary: result.extra["finished"] === true ? `Home in ${x("raceSeconds").toFixed(1)}s` : `${x("way")}% of the way`,
      detail: [`${some(x("lates"), "late leap")}, ${some(x("smashes"), "smash", "smashes")}, ${some(x("slides"), "slide")}`, x("hits") === 0 ? "No stumbles" : some(x("hits"), "stumble")],
    };
  }
  // flipRev 16, the cave of gates.
  if (result.extra?.["clean"] !== undefined) {
    const golds = Number(result.extra["golds"] ?? 0);
    const crashes = Number(result.extra["saves"] ?? 0);
    return {
      summary: `${Number(result.extra["clean"])} of ${CV.gates} gates clean`,
      detail: [`${golds === 1 ? "1 gold landing" : `${golds} gold landings`}, ${crashes === 1 ? "1 crash" : `${crashes} crashes`}, ${result.extra["runs"] === undefined ? `best streak ${Number(result.extra["streak"] ?? 0)}` : `${Number(result.extra["runs"])} of ${CV.choices} turned gates`}`],
    };
  }
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["survivedSeconds"] ?? 0);
  return {
    summary: survived ? "Survived the minute" : `Survived ${ended.toFixed(1)}s`,
    detail: ["Same corridor for everyone"],
  };
};

const junctionSummary: SummaryBuilder = (result) => {
  const cleared = Number(result.extra?.["cleared"] ?? 0);
  const gaveUp = Number(result.extra?.["gaveUp"] ?? 0);
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["survivedSeconds"] ?? 0);
  const head = `${cleared} cleared, ${gaveUp} drove off`;
  const through = Number(result.extra?.["ambThrough"] ?? 0);
  const stopped = Number(result.extra?.["ambStopped"] ?? 0);
  return {
    summary: survived ? `${head}, survived` : `${head}, crash at ${ended.toFixed(1)}s`,
    detail: [
      `Ambulances: ${through} through, ${stopped} stopped`,
      ...(result.extra?.["junctionRev"] ? [`${Number(result.extra?.["busCleared"] ?? 0)} buses, ${Number(result.extra?.["diagCleared"] ?? 0)} from the new roads`] : []),
    ],
  };
};

const inkBridgeSummary: SummaryBuilder = (result, puzzle) => {
  const levels = Number(result.extra?.["levels"] ?? 0);
  const total = Number(result.extra?.["total"] ?? 10);
  const rev = puzzle.type === "inkbridge" ? puzzle.inkRev : undefined;
  if (rev === INK_REV_PLUCK) return { summary: `${levels} of ${total} coins, ${result.score} ${result.score === 1 ? "point" : "points"}`, detail: ["Same six drops for everyone"] };
  const current = levels < total ? levels + 1 : total;
  let phase = "";
  if (rev === 3 && levels < total) {
    phase = current <= 4 ? " (Standard)" : current <= 8 ? " (Moving Pot)" : " (Live)";
  }
  return {
    summary: levels >= total ? `All ${total}, ${result.score}` : `Level ${current}${phase}, ${result.score} ${result.score === 1 ? "point" : "points"}`,
    detail: ["Same levels for everyone"],
  };
};

/** Orbit's course points: a straight line from the start to the sun (orbitRace.ts ORBIT_RACE_STD_SPEC). */
const ORBIT_COURSE_POINTS = 150;
const orbitSummary: SummaryBuilder = (result) => {
  const passed = Number(result.extra?.["passed"] ?? result.extra?.["captured"] ?? 0);
  const total = Number(result.extra?.["total"] ?? 0);
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["survivedSeconds"] ?? 0);
  const left = Number(result.extra?.["secondsLeft"] ?? 0);
  const head = `${passed} / ${total} planets`;
  // orbitRev 20 (the race to the sun): the time to the sun, or how far.
  if (result.extra?.["finishTick"] !== undefined) {
    const at = Number(result.extra["finishTick"]);
    // The points count part of a flight too: two players on the same planets, one ahead, need to see why.
    const partWay = passed < total && Number(result.score ?? 0) > Math.ceil((ORBIT_COURSE_POINTS * passed) / Math.max(1, total));
    const furthest = partWay ? `Part way to planet ${passed + 1} of ${total}` : head;
    return { summary: at > 0 ? `Sun in ${(Math.floor((at * 100) / 60) / 100).toFixed(2)} s` : `${furthest} at the buzzer`, detail: ["Same course for everyone"] };
  }
  if (result.extra?.["finished"] === true)
    return { summary: `${passed} / ${total}, finished with ${left.toFixed(1)}s left`, detail: ["Same planets for everyone"] };
  return {
    summary: survived ? `${head}, survived` : `${head}, lost at ${ended.toFixed(1)}s`,
    detail: ["Same planets for everyone"],
  };
};

const snipSummary: SummaryBuilder = (result) => {
  const eaten = Number(result.extra?.["eaten"] ?? 0);
  const stars = Number(result.extra?.["stars"] ?? 0);
  const levels = Number(result.extra?.["levels"] ?? 0);
  return {
    summary: `${eaten} apple${eaten === 1 ? "" : "s"}, ${stars} lea${stars === 1 ? "f" : "ves"}, ${result.score ?? 0}`,
    detail: [
      `${levels} level${levels === 1 ? "" : "s"} played`,
      // snipRev 11: golden apples, levels at par cuts and under par time.
      ...(Number(result.extra?.["snipRev"] ?? 0) >= 11
        ? [`${Number(result.extra?.["golden"] ?? 0)} golden, ${Number(result.extra?.["parLevels"] ?? 0)} at par, ${Number(result.extra?.["quickLevels"] ?? 0)} quick`]
        : []),
    ],
  };
};

const swingSummary: SummaryBuilder = (result) => {
  // swingRev 24 (the race through the forest): the time over the line or how far, and the skills used.
  if (result.extra?.["overs"] !== undefined) {
    const x = (key: string) => Number(result.extra?.[key] ?? 0), at = x("finishTick"), some = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;
    return {
      summary: at > 0 ? `Over the line in ${(Math.floor((at * 100) / 60) / 100).toFixed(2)} s` : `${Math.trunc(x("permille") / 10)} % of the course at the buzzer`,
      detail: [`${some(x("high"), "high vine")}, ${x("overs")} over the top, ${some(x("kicks"), "kick")}`, x("falls") === 0 ? "No falls" : some(x("falls"), "fall")],
    };
  }
  // swingRev 21 (the race through the jungle): the time over the line, or how far.
  if (result.extra?.["finishTick"] !== undefined) {
    const at = Number(result.extra["finishTick"]);
    return {
      summary: at > 0 ? `Over the line in ${(Math.floor((at * 100) / 60) / 100).toFixed(2)} s` : `${Math.trunc(Number(result.extra["permille"] ?? 0) / 10)} % of the course at the buzzer`,
      detail: ["Same course for everyone"],
    };
  }
  // swingRev 17 (the sliding hooks and the streak): the share of the course, restarts, pars, gates and the streak.
  if (Number(result.extra?.["swingRev"] ?? 0) >= 17) {
    const x = (k: string) => Number(result.extra?.[k] ?? 0);
    return {
      summary: `${Math.trunc(x("permille") / 10)} % of the course, ${x("restarts")} restart${x("restarts") === 1 ? "" : "s"}, ${result.score ?? 0}`,
      detail: ["Same course for everyone", `${x("sections")} / ${x("sectionTotal")} stretches, ${x("parsBeaten")} under par, ${x("gates")} gates, streak +${x("streakPts")}`],
    };
  }
  // swingRev 15 (the swinging course) and 16 (its dark ledge runs): the share of the course, restarts, pars and pickups.
  if (Number(result.extra?.["swingRev"] ?? 0) >= 15) {
    const x = (k: string) => Number(result.extra?.[k] ?? 0);
    return {
      summary: `${Math.trunc(x("permille") / 10)} % of the course, ${x("restarts")} restart${x("restarts") === 1 ? "" : "s"}, ${result.score ?? 0}`,
      detail: ["Same course for everyone", `${x("sections")} / ${x("sectionTotal")} stretches, ${x("parsBeaten")} under par, ${x("gates")} gates, ${x("gems")} gems, ${x("stars")} stars`],
    };
  }
  // swingRev 14 (the assault course): sections cleared, restarts, pars and pickups.
  if (Number(result.extra?.["swingRev"] ?? 0) >= 14) {
    const x = (k: string) => Number(result.extra?.[k] ?? 0);
    return {
      summary: `Section ${x("sections")} / ${x("sectionTotal")}, ${x("restarts")} restart${x("restarts") === 1 ? "" : "s"}, ${result.score ?? 0}`,
      detail: ["Same course for everyone", `${x("parsBeaten")} under par, ${x("gates")} gates, ${x("gems")} gems, ${x("stars")} stars`],
    };
  }
  const metres = Number(result.extra?.["metres"] ?? 0);
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["survivedSeconds"] ?? 0);
  return {
    summary: survived ? `${metres} m, survived, ${result.score ?? 0}` : `${metres} m, fell at ${ended.toFixed(1)}s, ${result.score ?? 0}`,
    // swingRev 13: the features (gems, gates, sections and pars beaten).
    detail: [
      "Same cavern for everyone",
      ...(Number(result.extra?.["gemTotal"] ?? 0) > 0
        ? [`${Number(result.extra?.["gems"] ?? 0)} gems, ${Number(result.extra?.["gates"] ?? 0)} gates, ${Number(result.extra?.["sections"] ?? 0)} sections, ${Number(result.extra?.["parsBeaten"] ?? 0)} under par`]
        : []),
    ],
  };
};

const tiltSummary: SummaryBuilder = (result) => {
  const mazes = Number(result.extra?.["mazes"] ?? 0);
  const survived = result.extra?.["survived"] !== false;
  const ended = Number(result.extra?.["survivedSeconds"] ?? 0);
  const head = `${mazes} ${mazes === 1 ? "maze" : "mazes"} completed`;
  // tiltRev 8 and 9 (the expansion): three mazes, quick stars, and falls that cost time instead of the run; tiltRev 10 four mazes.
  const rev = Number(result.extra?.["tiltRev"] ?? 0);
  // Levels (stage 3): a level's run stores its own maze count (Easy three).
  const all = Number(result.extra?.["totalMazes"] ?? 0) > 0 ? Number(result.extra?.["totalMazes"]) : rev === 8 || rev === 9 ? 3 : 4;
  const quick = Number(result.extra?.["totalQuick"] ?? 0);
  return {
    summary:
      mazes >= all
        ? `${all} / ${all} mazes, ${Number(result.extra?.["secondsLeft"] ?? 0).toFixed(1)}s left`
        : survived
          ? `${head}, survived`
          : `${head}, ${result.extra?.["caught"] === true ? "caught by the red ball" : "dark hole"} at ${ended.toFixed(1)}s`,
    detail: rev >= 15
      ? [`${Number(result.extra?.["parsMet"] ?? 0)} / ${all} within par`, "Same mazes for everyone"]
      : result.extra?.["tiltRev"]
      ? [`${Number(result.extra?.["stars"] ?? 0)} / ${Number(result.extra?.["totalStars"] ?? 0)} stars`, ...(quick > 0 ? [`${Number(result.extra?.["quickStars"] ?? 0)} / ${quick} quick stars`] : []), "Same mazes for everyone"]
      : ["Same mazes for everyone"],
  };
};

const hotFloorSummary: SummaryBuilder = (result) => {
  const stages = Number(result.extra?.["stages"] ?? 0);
  const livesLost = Number(result.extra?.["livesLost"] ?? 0);
  const completed = Number(result.extra?.["completedSeconds"] ?? 0);
  return {
    summary: stages >= 10 ? `10 stages, ${completed.toFixed(1)}s` : `${stages} stages, ${livesLost} ${livesLost === 1 ? "life" : "lives"} lost`,
    detail: ["Same floor for everyone"],
  };
};

const burstSummary: SummaryBuilder = (result) => {
  // burstRev 18 (splits and fusions, 22 Dec 2026).
  if (result.extra?.["fusions"] !== undefined) {
    const x = (key: string) => Number(result.extra?.[key] ?? 0);
    return {
      summary: x("done") ? `All 5 waves cleared at ${x("endedSeconds").toFixed(1)}s, ${x("fusions")} fusion${x("fusions") === 1 ? "" : "s"}` : `${x("cleared")} of 5 waves cleared, ${x("fusions")} fusion${x("fusions") === 1 ? "" : "s"}`,
      detail: [`${x("beamsHit")} of ${x("beamsHit") + x("beamsMissed")} beams hit, ${x("lives")} ${x("lives") === 1 ? "life" : "lives"} left`],
    };
  }
  const wave = Math.max(1, Number(result.extra?.["wave"] ?? 1));
  const hits = Number(result.extra?.["hits"] ?? 0);
  const lost = Number(result.extra?.["livesLost"] ?? 0);
  return {
    summary: `Wave ${wave}, ${hits} popped, ${lost} ${lost === 1 ? "life" : "lives"} lost, ${result.score}`,
    detail: ["Same waves for everyone"],
  };
};

const shikakuSummary: SummaryBuilder = (result, puzzle) => {
  if (result.is_correct) return { summary: `Solved, ${seconds(elapsedMs(result, puzzle))}`, detail: [] };
  const progress = progressOf(result, puzzle);
  if (progress) return progress;
  return { summary: `${Number(result.extra?.["covered"] ?? 0)} / ${puzzle.type === "shikaku" ? puzzle.size * puzzle.size : 81} covered`, detail: [] };
};

/** Codebreaker (Dec 2026): cracked on which try (par), else the best row's beads (the server's own facts). */
const codebreakerSummary: SummaryBuilder = (result, puzzle) => {
  const pegs = puzzle.type === "codebreaker" ? puzzle.pegs : 0;
  const par = Number(result.extra?.["par"] ?? (puzzle.type === "codebreaker" ? puzzle.par : 0));
  const on = result.extra?.["crackedOn"];
  if (result.extra?.["cracked"] && typeof on === "number") return { summary: `Cracked on try ${on}`, detail: [`target ${par}`] };
  const rows = Array.isArray(result.extra?.["rows"]) ? (result.extra!["rows"] as { beads: number }[]) : [];
  const best = rows.reduce((m, r) => Math.max(m, Number(r.beads) || 0), 0);
  return { summary: "Not cracked", detail: pegs ? [`best row ${best} of ${pegs} in place`] : [] };
};

/** Blueprint (Dec 2026): matched with the cubes and par, else the share of the shadows' squares (the server's own facts). */
const blueprintSummary: SummaryBuilder = (result, puzzle) => {
  const par = Number(result.extra?.["par"] ?? (puzzle.type === "blueprint" ? puzzle.par : 0));
  const cubes = Number(result.extra?.["cubes"] ?? 0);
  if (result.extra?.["matched"]) return { summary: `Matched with ${cubes} ${cubes === 1 ? "cube" : "cubes"}`, detail: [`par ${par}`] };
  const share = Number(result.extra?.["share"] ?? 0);
  return { summary: "Not matched", detail: [`${Math.round(share * 100)}% of the shadows`] };
};

/** Untangle (Dec 2026): untangled with the moves and par, else the crossings left (the server's own facts). */
const untangleSummary: SummaryBuilder = (result, puzzle) => {
  const par = Number(result.extra?.["par"] ?? (puzzle.type === "untangle" ? puzzle.par : 0));
  const moves = Number(result.extra?.["moves"] ?? 0);
  if (result.extra?.["untangled"]) return { summary: `Untangled in ${moves} ${moves === 1 ? "move" : "moves"}`, detail: [`par ${par}`] };
  const left = Number(result.extra?.["left"] ?? 0);
  const start = Number(result.extra?.["start"] ?? 0);
  return { summary: "Still tangled", detail: [`${left} of ${start} crossings left`] };
};

/** The four grid puzzles born on the standard (1 Nov 2026): solved with the time, else the share placed. */
const gridSummary: SummaryBuilder = (result, puzzle) => {
  if (result.is_correct) return { summary: `Solved, ${seconds(elapsedMs(result, puzzle))}`, detail: [] };
  const progress = progressOf(result, puzzle);
  if (progress) return progress;
  return { summary: `${Number(result.extra?.["right"] ?? 0)} / ${Number(result.extra?.["total"] ?? 0)} right`, detail: [] };
};

/** Common Ground (17 Dec 2026): pairs cleared and wrong taps, the server's own counts. */
const commonGroundSummary: SummaryBuilder = (result, puzzle) => {
  const pairs = Number(result.extra?.["pairs"] ?? 0);
  const wrong = Number(result.extra?.["wrong"] ?? 0);
  return {
    summary: commonGroundPlay(puzzle) && !result.is_correct ? `${pairs} of ${Number(result.extra?.["goal"] ?? 0)} pairs` : `${pairs} ${pairs === 1 ? "pair" : "pairs"}`,
    detail: wrong ? [`${wrong} wrong ${wrong === 1 ? "tap" : "taps"}`] : [],
  };
}

/** Three Cups (Dec 2026): right picks of the run's rounds, and the wrong or missed ones (the server's own count). */
const cupsSummary: SummaryBuilder = (result, puzzle) => {
  const rounds = puzzle.type === "cups" ? puzzle.rounds.length : Number(result.extra?.["rounds"] ?? 0);
  const right = Number(result.extra?.["correct"] ?? 0);
  const wrong = Number(result.extra?.["wrong"] ?? 0);
  const missed = Number(result.extra?.["missed"] ?? 0);
  const detail = [wrong ? `${wrong} wrong` : "", missed ? `${missed} missed` : ""].filter(Boolean);
  return { summary: `${right} / ${rounds} right`, detail: detail.length ? [detail.join(", ")] : [] };
};

/** Round Trip (Dec 2026): closed and how far over the best loop, or the towns joined; the server's own figures. */
const roundTripSummary: SummaryBuilder = (result) => {
  const x = result.extra ?? {};
  const over = Number(x["over"]);
  if (x["closed"] === true && Number.isFinite(over)) return { summary: over <= 0.00005 ? "Best loop" : `+${(over * 100).toFixed(1)}% over best`, detail: [] };
  return { summary: `${Number(x["towns"] ?? 1)} towns, open`, detail: [] };
};

/** True Colours (Dec 2026): cards right, strikes and the average grab; the server's own figures. */
const trueColoursSummary: SummaryBuilder = (result) => {
  const x = result.extra ?? {};
  const right = Number(x["right"] ?? 0);
  const strikes = Number(x["strikes"] ?? 0);
  const avg = Number(x["avgMs"]);
  // trueColoursRev 2 (no streak stored): both error types.
  const wrong = Number(x["wrong"] ?? 0);
  const late = Number(x["timeouts"] ?? 0);
  const errors = [wrong ? `${wrong} wrong` : "", late ? `${late} too slow` : ""].filter(Boolean).join(", ");
  const slips = strikes === 0 ? "no slips" : x["bestStreak"] === undefined ? errors : `${strikes} ${strikes === 1 ? "slip" : "slips"}`;
  return { summary: `${right} / 20 right, ${slips}${Number.isFinite(avg) ? `, average ${(avg / 1000).toFixed(2)} s` : ""}`, detail: [] };
};

const lightUpSummary: SummaryBuilder = (result, puzzle) => {
  if (result.is_correct) return { summary: `Solved, ${seconds(elapsedMs(result, puzzle))}`, detail: [] };
  const progress = progressOf(result, puzzle);
  if (progress) return progress;
  const lit = Number(result.extra?.["lit"] ?? 0);
  const whites = Number(result.extra?.["whites"] ?? 0);
  const clashing = Number(result.extra?.["clashing"] ?? 0);
  return {
    summary: `${lit} / ${whites} lit`,
    detail: clashing ? [`${clashing} lamp${clashing === 1 ? "" : "s"} shining on another`] : [],
  };
};

const ballTrackSummary: SummaryBuilder = (result, puzzle) => {
  // btRev 11 (the Logic puzzle, comebacks build 2): a solve says its changes against par; a miss its best Go.
  if (result.extra?.["btl"] === 1 || (puzzle.type === "balltrack" && !isBallTrackArcade(puzzle))) {
    const x = result.extra ?? {};
    const marbles = Number(x["marbles"] ?? 0);
    const par = Number(x["par"] ?? 0);
    const changes = Number(x["changes"] ?? 0);
    if (result.is_correct) return { summary: `All ${marbles} home, ${changes} change${changes === 1 ? "" : "s"} (par ${par})`, detail: x["solvedAt"] === 1 ? ["First Go"] : [] };
    return { summary: `${Number(x["bestHome"] ?? 0)} / ${marbles} home`, detail: ["Same board for everyone"] };
  }
  const home = Number(result.extra?.["home"] ?? 0);
  const speed = Number(result.extra?.["speed"] ?? 0);
  const tail = speed ? `, +${speed} speed` : "";
  // btRev 7 drops 36 marbles (every earlier course 30).
  const all = (puzzle.type === "balltrack" && puzzle.course.balls.length) || BT_BALLS;
  return { summary: `${home} / ${all} home${tail}`, detail: ["Same track for everyone"] };
};

const numberPyramidSummary: SummaryBuilder = (result, puzzle) => {
  const completed = Number(result.extra?.["completed"] ?? 0);
  // depthRev 5 (pyramidPairs.ts): one linked pair, told by its stones.
  if (result.extra?.["pairsOf"] === 1) {
    const failed = Number(result.extra?.["failedChecks"] ?? 0);
    const detail = failed ? [`${failed} failed ${failed === 1 ? "Check" : "Checks"}`] : [];
    if (result.is_correct) return { summary: `Both pyramids built, ${seconds(elapsedMs(result, puzzle))}`, detail };
    return { summary: `${Number(result.extra?.["right"] ?? 0)} / ${Number(result.extra?.["stones"] ?? 0)} stones right`, detail };
  }
  if (result.is_correct) return { summary: `4 / 4 complete, ${seconds(elapsedMs(result, puzzle))}`, detail: [] };
  return { summary: `${completed} / 4 pyramids complete`, detail: [] };
};

const measureSummary: SummaryBuilder = (result, puzzle) => {
  const solved = Number(result.extra?.["solved"] ?? 0);
  const boards = (result.extra?.["boards"] as { solved: boolean; moves: number; minMoves: number }[] | undefined) ?? [];
  const detail = boards.flatMap((b, i) => (b.solved ? [`Puzzle ${i + 1}: ${b.moves} moves (fewest ${b.minMoves})`] : []));
  if (result.is_correct) return { summary: `4 / 4 solved, ${seconds(elapsedMs(result, puzzle))}`, detail };
  return { summary: `${solved} / 4 solved`, detail };
};

const checkoutSummary: SummaryBuilder = (result, puzzle) => {
  const solved = Number(result.extra?.["solved"] ?? 0);
  const fewest = Number(result.extra?.["fewest"] ?? 0);
  // checkoutRev 5 (checkoutWedges.ts): the round's targets, darts and busts.
  const targets = result.extra?.["targets"];
  if (typeof targets === "number") {
    const busts = Number(result.extra?.["busts"] ?? 0);
    const parts = [`${Number(result.extra?.["darts"] ?? 0)} darts (fewest ${Number(result.extra?.["fewestDarts"] ?? 0)})`, ...(busts ? [`${busts} ${busts === 1 ? "bust" : "busts"}`] : [])];
    return { summary: `${solved} / ${targets} checked out${result.is_correct ? `, ${seconds(elapsedMs(result, puzzle))}` : ""}`, detail: parts };
  }
  const detail = solved ? [`${fewest} in the fewest darts`] : [];
  if (result.is_correct) return { summary: `5 / 5 checked out, ${seconds(elapsedMs(result, puzzle))}`, detail };
  return { summary: `${solved} / 5 checked out`, detail };
};

const numlineSummary: SummaryBuilder = (result) => {
  const placed = Number(result.extra?.["placed"] ?? 0);
  const close = Number(result.extra?.["withinFull"] ?? 0);
  // numlineRev 2 counts "close" within 1 %; stored rounds within 2 %.
  // ballparkRev 2 stores its own band (3 %, 4 % on Easy) and the average miss.
  const band = result.extra?.["fullBand"];
  const within = typeof band === "number" ? `${Math.round(band * 100)}%` : Number(result.extra?.["numlineRev"] ?? 1) >= 2 ? "1%" : "2%";
  const off = result.extra?.["averageError"];
  // ballparkRev 3: of the 15 marks, how many earned all of theirs, and the names among them.
  const named = result.extra?.["named"];
  if (typeof named === "number") return { summary: `${close} / 15 marks in full`, detail: [`${named} named right`, ...(typeof off === "number" ? [`${(off * 100).toFixed(1)}% off on average`] : [])] };
  if (typeof off === "number") return { summary: `${placed} / 15 placed, ${close} within ${within}`, detail: [`${(off * 100).toFixed(1)}% off on average`] };
  return { summary: `${placed} / 15 placed, ${close} within ${within}`, detail: [] };
};

const trailSummary: SummaryBuilder = (result, puzzle) => {
  // The squares left to fill: 26 on the 6 × 6 with ten numbers given, fewer or more on trailRev 2's own grids.
  const free = puzzle.type === "trail" ? puzzle.givens.filter((g) => g === null).length : 26;
  const correctTiles = Number(result.extra?.["correctTiles"] ?? (result.is_correct ? free : 0));
  return { summary: `${correctTiles} / ${free} tiles correct`, detail: [] };
};

const digSummary: SummaryBuilder = (result) => {
  const collected = Number(result.extra?.["collected"] ?? 0);
  const targets = (result.extra?.["targets"] as number[] | undefined) ?? [];
  const total = targets.reduce((a, b) => a + b, 0);
  const dug = Number(result.extra?.["dug"] ?? 0);
  const min = Number(result.extra?.["minDigs"] ?? 0);
  const detail = [`${dug} digs (min ${min})`];
  const toxic = Number(result.extra?.["toxic"] ?? 0);
  if (toxic) detail.push(`${toxic} toxic`);
  return { summary: result.is_correct ? `Drained, ${collected} / ${total}` : `${collected} / ${total} clean`, detail };
};

const wordSearchSummary: SummaryBuilder = (result) => {
  const found = Number(result.extra?.["found"] ?? 0);
  const total = Number(result.extra?.["total"] ?? 6);
  // wordSearchRev 3 (word depth): the hidden bonus word.
  const bonus = result.extra?.["bonusFound"] === true;
  return { summary: `${found} / ${total} found${bonus ? ", bonus word" : ""}${result.extra?.["spaced"] === true ? (Number(result.extra?.["early"] ?? 0) > 0 ? ", message read early" : ", message read") : ""}`, detail: [] };
};

const letterWheelSummary: SummaryBuilder = (result) => {
  const slots = Number(result.extra?.["slots"] ?? 0);
  const total = Number(result.extra?.["total"] ?? 0);
  // wheelRev 1 rounds store their misses (traces that were not words); older rounds have none.
  const misses = Number(result.extra?.["misses"] ?? 0);
  // wheelRev 2 (word depth): bonus words in the jar.
  const jar = Number(result.extra?.["bonusWords"] ?? 0);
  return { summary: `${slots} / ${total} words${misses > 0 ? `, ${misses} miss${misses === 1 ? "" : "es"}` : ""}${jar > 0 ? `, ${jar} in the jar` : ""}`, detail: [] };
};

const strikeoutSummary: SummaryBuilder = (result) => {
  const solved = Number(result.extra?.["solvedRows"] ?? 0);
  const strikes = Number(result.extra?.["strikes"] ?? 0);
  return { summary: `${solved} / 5 words, ${strikes} strike${strikes === 1 ? "" : "s"}`, detail: [] };
};

const codewordSummary: SummaryBuilder = (result) => {
  if (result.extra?.["solved"] === true) return { summary: "Cracked", detail: [] };
  const correct = Number(result.extra?.["correct"] ?? 0);
  const hidden = Number(result.extra?.["hidden"] ?? 0);
  return { summary: `${correct} / ${hidden} letters`, detail: [] };
};

/** Word Thief: points of the goal and the words banked (grade: standard/wordThief.server.ts). */
function wordThiefSummary(result: RoundResultRow): BuiltDetail {
  const words = result.extra?.["words"];
  const net = result.extra?.["net"];
  const goal = result.extra?.["goal"];
  const n = Array.isArray(words) ? words.length : 0;
  const head = typeof net === "number" && typeof goal === "number" ? `${net} of ${goal} points` : "No points";
  return { summary: `${head} · ${n} ${n === 1 ? "word" : "words"}`, detail: [] };
}

const swapwordSummary: SummaryBuilder = (result, puzzle) => {
  const swaps = Number(result.extra?.["swaps"] ?? 0);
  if (result.extra?.["solved"] === true) {
    return { summary: `Solved, ${swaps} swaps (min ${Number(result.extra?.["minSwaps"] ?? 0)})`, detail: [] };
  }
  const progress = progressOf(result, puzzle);
  if (progress) return progress;
  return { summary: `${Number(result.extra?.["placed"] ?? 0)} tiles placed`, detail: [] };
};

const tentsSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "tents") return { summary: "—", detail: [] };
  const correct = Number(result.extra?.["correct"] ?? 0);
  const wrong = Number(result.extra?.["wrong"] ?? 0);
  const trees = Number(result.extra?.["trees"] ?? puzzle.trees.length);
  const points = result.score ?? 0;
  if (correct === trees && wrong === 0) {
    return { summary: `${correct} / ${trees}, ${points}`, detail: [] };
  }
  return {
    summary: `${correct} / ${trees} tents, ${points}`,
    detail: wrong ? [`${wrong} tent${wrong === 1 ? "" : "s"} in the wrong place`] : [],
  };
};

const ringsSummary: SummaryBuilder = (result, puzzle) => {
  if (puzzle.type !== "rings") return { summary: "—", detail: [] };
  // ringsRev 5 (the gear train, comebacks build 2): turns against par, or the jewels on their marks.
  if (result.extra?.["gears"] === 1) {
    const x = result.extra ?? {};
    const turns = Number(x["moves"] ?? 0);
    const par = Number(x["par"] ?? puzzle.par ?? 0);
    return {
      summary: result.is_correct ? `Lined up in ${turns} turns (par ${par}), ${seconds(elapsedMs(result, puzzle))}` : `${Number(x["onMarks"] ?? 0)} / ${Number(x["rings"] ?? 0)} jewels on their marks`,
      detail: [result.is_correct && turns <= par ? "Lined up at par" : `${turns} turns standing`],
    };
  }
  const moves = Number(result.extra?.["moves"] ?? 0);
  const min = Number(result.extra?.["minMoves"] ?? puzzle.minMoves ?? 0);
  const aligned = Number(result.extra?.["aligned"] ?? 0);
  return {
    summary: result.is_correct
      ? `Solved, ${moves} turns${min ? ` (min ${min})` : ""}, ${seconds(elapsedMs(result, puzzle))}`
      : `${aligned} / ${RINGS_SEGMENTS} spokes`,
    detail: [
      result.is_correct && min > 0 && moves <= min
        ? "Solved in the minimum"
        : `${moves} turns made`,
    ],
  };
};

export const ROUND_SUMMARIES: Record<PuzzleType, SummaryBuilder> = {
  wordsmith: wordsmithSummary,
  tilegrid: tileGridSummary,
  balance: balanceSummary,
  wordslide: wordSlideSummary,
  target: targetSummary,
  reaction: averageSummary,
  equation: equationSummary,
  stroop: stroopSummary,
  symscan: symbolScanSummary,
  numhunt: numberHuntSummary,
  spotdiff: spotDifferenceSummary,
  stopwatch: stopwatchSummary,
  sprint: sprintSummary,
  countup: countUpSummary,
  wordhunt: wordHuntSummary,
  unblock: unblockSummary,
  blockparty: blockPartySummary,
  lightsout: lightsOutSummary,
  pipes: pipesSummary,
  sudoku: sudokuSummary,
  flow: flowSummary,
  iceslide: slideSummary,
  push: pushSummary,
  laser: laserSummary,
  tower: towerSummary,
  maze: mazeSummary,
  tubes: tubesSummary,
  safe: safeSummary,
  bomb: bombSummary,
  gravity: gravitySummary,
  chain: chainSummary,
  truecolours: trueColoursSummary,
  nonogram: nonogramSummary,
  pairmatch: pairMatchSummary,
  flood: floodSummary,
  tiles: tilesSummary,
  rings: ringsSummary,
  hover: hoverSummary,
  swerve: swerveSummary,
  skyline: skylineSummary,
  bintoss: binTossSummary,
  bullseye: bullseyeSummary,
  matchup: matchupSummary,
  snake: snakeSummary,
  cross: crossSummary,
  dual: dualSummary,
  ricochet: ricoSummary,
  breaker: breakerSummary,
  pinball: pinballSummary,
  minesweeper: minesweeperSummary,
  mahjong: mahjongSummary,
  homerun: sportsSummary("homerun"),
  freekick: sportsSummary("freekick"),
  racing: sportsSummary("racing"),
  freecell: freecellSummary,
  tripeaks: tripeaksSummary,
  pokersquares: pokerSquaresSummary,
  fivehands: fiveHandsSummary,
  pyramid: pyramidSummary,
  golfsol: golfSolSummary,
  rummy: rummySummary,
  nightshift: nightshiftSummary,
  muggins: mugginsSummary,
  blockfall: blockfallSummary,
  storm: stormSummary,
  chargebank: chargebankSummary,
  circuit: circuitSummary,
  alleyroll: alleyRollSummary,
  downhill: downhillSummary,
  slipstream: slipstreamSummary,
  puckrush: puckRushSummary,
  vertigo: vertigoSummary,
  goldrush: goldrushSummary,
  stampede: stampedeSummary,
  touchdown: touchdownSummary,
  fragile: fragileSummary,
  bringdown: bringdownSummary,
  pastlives: pastlivesSummary,
  sender: senderSummary,
  swallow: swallowSummary,
  flail: flailSummary,
  divide: divideSummary,
  onebolt: oneboltSummary,
  hitme: hitmeSummary,
  allrounder: allrounderSummary,
  reactor: reactorSummary,
  outpost: outpostSummary,
  minigolf: minigolfSummary,
  pool: poolSummary,
  curling: curlingSummary,
  rally: rallySummary,
  steady: steadySummary,
  slice: sliceSummary,
  bubble: bubbleSummary,
  beat: beatSummary,
  whack: whackSummary,
  tendrop: tenDropSummary,
  wordfall: wordfallSummary,
  clayshoot: clayShootSummary,
  landing: landingSummary,
  onematch: oneMatchSummary,
  tightfit: tightFitSummary,
  wavefront: wavefrontSummary,
  bastion: bastionSummary,
  rooftop: rooftopSummary,
  flip: flipSummary,
  junction: junctionSummary,
  inkbridge: inkBridgeSummary,
  burst: burstSummary,
  orbit: orbitSummary,
  swing: swingSummary,
  snip: snipSummary,
  tilt: tiltSummary,
  hotfloor: hotFloorSummary,
  tents: tentsSummary,
  shikaku: shikakuSummary,
  fences: gridSummary,
  fillomino: gridSummary,
  bridges: gridSummary,
  kakuro: gridSummary,
  queens: gridSummary,
  commonground: commonGroundSummary,
  cups: cupsSummary,
  snap: snapSummary,
  blowfirst: blowFirstSummary,
  trio: trioSummary,
  roundtrip: roundTripSummary,
  codebreaker: codebreakerSummary,
  blueprint: blueprintSummary,
  untangle: untangleSummary,
  lightup: lightUpSummary,
  balltrack: ballTrackSummary,
  numpyramid: numberPyramidSummary,
  trail: trailSummary,
  measure: measureSummary,
  checkout: checkoutSummary,
  numline: numlineSummary,
  dig: digSummary,
  wordsearch: wordSearchSummary,
  letterwheel: letterWheelSummary,
  strikeout: strikeoutSummary,
  codeword: codewordSummary,
  swapword: swapwordSummary,
  wordthief: wordThiefSummary,
};

function joinOperators(values: string[]): string {
  return values.map((value) => (value === "-" ? "−" : value)).join(" ");
}

export const CORRECT_ANSWERS: Record<PuzzleType, AnswerBuilder> = {
  wordsmith: () => null,
  tilegrid: () => null,
  balance: () => null,
  wordslide: (p) => (p.type === "wordslide" && p.words ? p.words.join(", ") : null),
  target: (p) => (p.type === "target" ? String(p.target) : null),
  reaction: () => null,
  equation: (p) =>
    p.type !== "equation"
      ? null
      : usesOperatorGaps(p)
        ? p.gapAnswers ? p.stages.map((st, i) => gapStageText(st, p.gapAnswers![i] ?? "")).join(", ") : null
        : p.operators ? p.operators.map((ops) => joinOperators(ops)).join(", ") : null,
  stroop: () => null,
  symscan: (p) => (p.type === "symscan" && p.targets ? p.targets.map((t) => t.length).join(", ") + " arrows" : null),
  numhunt: () => null,
  spotdiff: (p) => (p.type === "spotdiff" ? `${(p.differences ?? []).length} differences` : null),
  stopwatch: () => null,
  sprint: () => null,
  countup: (p) => (p.type === "countup" && p.counts ? p.counts.join(", ") : null),
  wordhunt: () => null,
  unblock: (p) => (p.type === "unblock" && p.minMoves ? `${p.minMoves} moves` : null),
  blockparty: () => null,
  lightsout: (p) => (p.type === "lightsout" && p.minPresses ? `${p.minPresses} presses` : null),
  pipes: () => null,
  sudoku: () => null,
  flow: () => null,
  iceslide: (p) => (p.type === "iceslide" && p.minMoves ? `${p.minMoves} moves` : null),
  push: (p) => (p.type === "push" && p.minPushes ? `${p.minPushes} pushes` : null),
  laser: () => null,
  tower: (p) => (p.type === "tower" ? `${p.minMoves} moves` : null),
  maze: () => null,
  tubes: (p) => (p.type === "tubes" && p.minMoves ? `${p.minMoves} pours` : null),
  safe: (p) => (p.type === "safe" && p.combination ? p.combination.join(p.dialMax && p.dialMax > 9 && p.safeRev ? " " : "") : null),
  bomb: () => null,
  gravity: (p) => (p.type === "gravity" && p.minMoves ? `${p.minMoves} tilts` : null),
  chain: () => null,
  truecolours: () => null,
  nonogram: () => "The picture",
  pairmatch: (p) => (p.type === "pairmatch" ? `${pairsOf(p)} pairs` : null),
  flood: (p) => (p.type === "flood" ? `par ${p.par}` : null),
  tiles: (p) => (p.type === "tiles" && p.minMoves ? `${p.minMoves} moves` : null),
  hover: () => null,
  swerve: () => null,
  skyline: () => null,
  bintoss: () => null,
  bullseye: () => null,
  matchup: () => null,
  snake: () => null,
  cross: () => null,
  dual: () => null,
  ricochet: () => null,
  breaker: () => null,
  pinball: () => null,
  minesweeper: () => null,
  mahjong: () => null,
  homerun: () => null,
  freekick: () => null,
  racing: () => null,
  freecell: () => null,
  tripeaks: () => null,
  pokersquares: () => null,
  fivehands: () => null,
  pyramid: () => null,
  golfsol: () => null,
  rummy: () => null,
  nightshift: () => null,
  muggins: () => null,
  blockfall: () => null,
  storm: () => null,
  chargebank: () => null,
  circuit: () => null,
  alleyroll: () => null,
  downhill: () => null,
  slipstream: () => null,
  puckrush: () => null,
  vertigo: () => null,
  goldrush: () => null,
  stampede: () => null,
  touchdown: () => null,
  fragile: () => null,
  bringdown: () => null,
  pastlives: () => null,
  sender: () => null,
  swallow: () => null,
  flail: () => null,
  divide: () => null,
  onebolt: () => null,
  hitme: () => null,
  allrounder: () => null,
  reactor: () => null,
  outpost: () => null,
  minigolf: () => null,
  pool: () => null,
  curling: () => null,
  rally: () => null,
  steady: () => null,
  slice: () => null,
  bubble: () => null,
  beat: () => null,
  whack: () => null,
  tendrop: () => null,
  wordfall: () => null,
  clayshoot: () => null,
  landing: () => null,
  onematch: () => null,
  tightfit: () => null,
  wavefront: () => null,
  bastion: () => null,
  rooftop: () => null,
  flip: () => null,
  junction: () => null,
  inkbridge: () => null,
  burst: () => null,
  orbit: () => null,
  swing: () => null,
  snip: () => null,
  tilt: () => null,
  hotfloor: () => null,
  tents: () => null,
  shikaku: () => null,
  fences: () => null,
  fillomino: () => null,
  bridges: () => null,
  kakuro: () => null,
  queens: () => null,
  commonground: () => null,
  cups: () => null,
  snap: () => null,
  blowfirst: () => null,
  trio: () => null,
  roundtrip: () => null,
  codebreaker: () => null,
  blueprint: () => null,
  untangle: () => null,
  lightup: () => null,
  balltrack: () => null,
  numpyramid: () => null,
  trail: () => null,
  measure: (p) => (p.type === "measure" && p.minMoves ? `${p.minMoves.join(", ")} moves` : null),
  checkout: (p) => (p.type === "checkout" && p.minDarts ? `${p.minDarts.join(", ")} darts` : null),
  numline: () => null,
  dig: () => null,
  wordsearch: () => null,
  letterwheel: () => null,
  strikeout: () => null,
  codeword: () => null,
  swapword: () => null,
  wordthief: () => null,

  rings: (p) => (p.type === "rings" && p.minMoves ? `${p.minMoves} turns` : null),
};
