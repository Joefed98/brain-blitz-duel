/**
 * arcade-standard-check's case for `rally` (see ./entry.ts): rallyRev 13 (the Retro overhaul, 15 Nov 2026), gold-ball
 * hits on a straight line (130), pink pads 3 each up to 10 (30), the six gold targets 5 each (30) and spin shots 2 each
 * up to 5 (10). The spin fix and rallyRev 12's replays are proved by scripts/rally-standard-check.ts, the lives by
 * scripts/retro-overhaul-check.ts. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul):
 * the entry moved to the dealt stamp, rallyRev 13 (core 130 and the spin part).
 */
import { ARCADE_STANDARD } from "../../../src/lib/arcade/standard";
import { caseEntry, type StdCase } from "../entry";
import { stdLine } from "../../../src/lib/arcade/arcadeStandard"; // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
import {
  rallyGameFor,
  rallyStdParts,
  RALLY_REV_CURVE,
  RALLY_REV_LIVES,
  RALLY_REV_LADDER, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
  RALLY_V14_LINES, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
  RALLY_V12_TARGETS_MAX, // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
  RALLY_V13_CORE_MAX,
  RALLY_V13_SPIN_MAX,
  RALLY_V13_SPIN_PTS,
  RALLY_RUN_TICKS,
  RALLY_V10_BONUS_COUNT,
  RALLY_V12_FULL_AT,
  RALLY_V12_PAD_PTS,
  RALLY_V12_PADS_MAX,
  RALLY_V12_TARGET_PTS,
  RALLY_REV_PLACE, // Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16)
  RALLY_STD_SPEC_V16,
  RALLY_V16_LINES, // Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16)
  RALLY_V16_TARGET_PTS, // Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16)
  type RallyState,
} from "../../../src/lib/arcade/rally";

const game = rallyGameFor(RALLY_REV_LADDER); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
// Changed with Joe's approval, 18 Dec 2026 (the Rally redesign's rallyRev 16): the entry moves to the dealt stamp; rallyRev 14's
// proofs below stay, on rallyRev 14's game (`game`).
const game16 = rallyGameFor(RALLY_REV_PLACE);
const L16 = RALLY_V16_LINES.normal;
/** A final rallyRev 16 state built by hand from its init: acted, with the given placement points and best streak. */
function made16(pts: number, best: number, extra: Partial<RallyState> = {}): RallyState {
  const s = game16.init(SEED);
  return { ...s, acted: 1, placePts: pts, bestStreak: best, tick: RALLY_RUN_TICKS, endedTick: RALLY_RUN_TICKS, ...extra } as RallyState;
}
const SEED = 4242;

/** A final state built by hand from rallyRev 12's init: acted, with the given counts. */
function made(gold: number, pads: number, targets: number, extra: Partial<RallyState> = {}, spins = 0): RallyState {
  const s = game.init(SEED);
  return { ...s, acted: 1, goldHits: gold, targetHits: pads, bonusHit: (1 << targets) - 1, spinScores: spins, tick: RALLY_RUN_TICKS, endedTick: RALLY_RUN_TICKS, ...extra } as RallyState;
}

const points = (s: RallyState, key: string) => rallyStdParts(s)!.find((p) => p.key === key)!.points;

export const stdCase: StdCase = {
  game: game16, // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16) (was: game)
  perfect: () => made16(L16.pointsFull + 4, L16.streakFull + 2), // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16)
  idle: () => made16(0, 0, { dead: true, tick: 90, endedTick: 90 }), // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16)
  core: (v) => made16(v, 0), // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16)
  fullAt: L16.pointsFull, // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16) (was: RALLY_V14_LINES.fullAt)
  older: () => rallyGameFor(RALLY_REV_CURVE).init(SEED),
  // rallyRev 12 (the standard's first stamp) keeps its three parts: its own spec is proved by rally-standard-check.
  extra(ok) {
    // Changed with Joe's approval, 18 Dec 2026 (rallyRev 16): rallyRev 14's own proofs (below) read rallyRev 14's parts.
    // rallyRev 16: Points and Best streak on straight lines; a lost ball keeps what was earned; streaks never cost points.
    const p16 = (st: RallyState, key: string) => rallyStdParts(st)!.find((p) => p.key === key)!.points;
    for (let n = 0; n <= 24; n++) ok(p16(made16(0, n), "streak") === stdLine(50, n, L16.streakFull), `rally 16: a best streak of ${n} pays ${stdLine(50, n, L16.streakFull)}`);
    ok(game16.score({ ...made16(40, 6), dead: true, tick: 1500, endedTick: 1500 }) === game16.score(made16(40, 6)), "rally 16: lasting the minute scores nothing; a lost ball keeps what was earned");
    ok(p16(made16(40, 0), "core") === p16(made16(40, 20), "core"), "rally 16: the best streak never changes the points");
    ok(RALLY_V16_TARGET_PTS === 5 && JSON.stringify(rallyStdParts(made16(0, 0))!.map((p) => p.key)) === JSON.stringify(["core", "streak"]), "rally 16: two parts, Points (core) and Best streak; no separate gold, pad or spin part");
    // Pink pads: a straight line, full at 5 (more pads earn nothing more). Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
    for (let n = 0; n <= 14; n++) ok(points(made(0, n, 0), "pads") === stdLine(RALLY_V12_PADS_MAX, n, RALLY_V14_LINES.padsFull), `rally: ${n} pads pay ${stdLine(RALLY_V12_PADS_MAX, n, 5)}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
    // Gold targets: a straight line, full at 3 of the six. Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
    for (let n = 0; n <= RALLY_V10_BONUS_COUNT; n++) ok(points(made(0, 0, n), "targets") === stdLine(RALLY_V12_TARGETS_MAX, n, RALLY_V14_LINES.targetsFull), `rally: ${n} gold targets pay ${stdLine(RALLY_V12_TARGETS_MAX, n, 3)}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
    // Blue returns and lasting the minute pay nothing; a lost blue ball keeps what was earned.
    const base = made(10, 3, 2);
    ok(game.score({ ...base, hits: 60 }) === game.score({ ...base, hits: 0 }), "rally: blue returns score nothing on rallyRev 12");
    ok(game.score({ ...base, dead: true, tick: 1500, endedTick: 1500 }) === game.score(base), "rally: lasting the minute scores nothing; a lost blue ball keeps what was earned");
    ok(game.score(base) === 68 + 18 + 20 && Math.floor((RALLY_V13_CORE_MAX * 10) / RALLY_V14_LINES.fullAt) === 68, "rally: 10 gold hits, 3 pads and 2 targets add up (68 + 18 + 20 = 106)"); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
    // Spin shots: a straight line, full at 3. Changed with Joe's approval, 26 Nov 2026 (rallyRev 14's lines).
    for (let n = 0; n <= 8; n++) ok(points(made(0, 0, 0, {}, n), "spin") === stdLine(RALLY_V13_SPIN_MAX, n, RALLY_V14_LINES.spinFull), `rally: ${n} spin shots pay ${stdLine(RALLY_V13_SPIN_MAX, n, 3)}`); // Changed with Joe's approval, 26 Nov 2026 (D5's rallyRev 14)
    // Features never cost core: the parts are independent counts.
    ok(points(made(12, 10, 6, {}, 5), "core") === points(made(12, 0, 0), "core"), "rally: pads, targets and spin shots never cost core points");
  },
};

export const entry = caseEntry("rally", RALLY_STD_SPEC_V16, ARCADE_STANDARD.rally.parts, stdCase);
