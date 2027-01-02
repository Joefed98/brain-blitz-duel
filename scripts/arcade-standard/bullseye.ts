/**
 * bullRev 11 (22 Dec 2026, the agreed gameplay) is the dealt stamp (scripts/sports-gameplay/bullseye.ts); everything below
 * about bullRev 10 and 9 is still asserted on them. What it said:
 *
 * arcade-standard-check's entry for `bullseye` (Flightpath). Since 18 Dec 2026 the standard revision is the comeback,
 * bullRev 10 (archery, docs/arcade-standard/bullseye.md "bullRev 10"): perfect runs are the oracle's twelve Xs through
 * every hoop on dealt seeds at every level, through the server's grade; Arrow total on a straight line, full at 108 of
 * 120, up to 130; Inner tens 3 each up to 30; Hoop shots 5 each up to 25; Calm ends 5 each up to 15. bullRev 9's rounds
 * keep their parts exactly (its whole case below runs in `extra`). What bullRev 9's entry said:
 *
 * arcade-standard-check's case for `bullseye` (see ./entry.ts): Flightpath bullRev 9 (docs/arcade-standard/bullseye.md).
 * Dart total (core, full at 112) up to 150, bull streaks up to 30 (bullRev 8's streak points), dead-centre darts up to 20
 * shared between the darts that have a dead-centre ring. The perfect state is a real run (scripts/bullseye-best-run.ts);
 * the others are built by hand from bullRev 9's init. scripts/bullseye-standard-check.ts proves real play on every seed.
 */
import { bullseyeDeadDarts, bullseyeGameFor, bullseyeStdParts, BULLSEYE_REV_EXPAND, BULLSEYE_REV_STD, BULLSEYE_V9_FULL_AT, type BullseyeState } from "../../src/lib/arcade/bullseye";
import { bullseyeBestRun } from "../bullseye-best-run";
import { caseEntry, type StdCase, type StdEntry } from "./entry";
import {
  FP_ARROWS, FP_CALM_EACH, FP_CALM_MAX, FP_CORE_FULL, FP_CORE_MAX, FP_HOOP_EACH, FP_HOOP_MAX, FP_LEVEL_NAMES, FP_X_EACH, FP_X_MAX, flightGame,
  fpInit, fpStdParts, FP_STD_SPEC, type FpArrow, type FpState,
} from "../../src/lib/arcade/flight10";
import { FLIGHT_V10_DEAL } from "../../src/lib/duel/flightDealV10.server";
import { flight10ProofRun } from "../flight10-deal";
import { flight10OracleRun } from "../flight10-oracle";
import { proof } from "../sports-gameplay/bullseye";
import { build } from "../arcade-difficulty/proofs/bullseye";
import { proof as feel } from "../sports-feel/bullseye";
import { gameplayEntry } from "../sports-gameplay/entry";

const game = bullseyeGameFor(BULLSEYE_REV_STD);
const SEED = 4242;
const played = (fields: Partial<BullseyeState>): BullseyeState => ({ ...game.init(SEED), acted: 1, arrowIndex: 10, ...fields });
const part = (s: BullseyeState, key: string) => bullseyeStdParts(s)!.find((p) => p.key === key)!.points;

export const stdCase: StdCase = {
  game,
  perfect: () => bullseyeBestRun(game, SEED).state,
  idle: () => played({ total: 0, arrowIndex: 3 }),
  core: (v) => played({ total: v }),
  fullAt: BULLSEYE_V9_FULL_AT,
  older: () => bullseyeGameFor(BULLSEYE_REV_EXPAND).init(SEED),
  extra(ok) {
    // Dead-centre: 20 shared between the dead-centre darts, floor(20 × hit ÷ darts); all of them gives 20.
    const n = bullseyeDeadDarts(game.init(SEED));
    ok(n >= 6 && n <= 10, `bullseye: ${n} dead-centre darts on seed ${SEED}`);
    for (let dead = 0; dead <= n; dead++) {
      const want = Math.floor((20 * dead) / n);
      ok(part(played({ dead }), "dead") === want, `bullseye: ${dead} of ${n} dead-centre darts pay ${part(played({ dead }), "dead")}, not ${want}`);
    }
    ok(part(played({ dead: n }), "dead") === 20, "bullseye: every dead centre fills the 20");
    // Bull streaks: bullRev 8's streak points exactly ("as today"), up to 30.
    for (const [pts, want] of [[2, 2], [6, 6], [12, 12], [20, 20], [30, 30], [42, 30], [72, 30]] as const)
      ok(part(played({ streakPts: pts }), "streak") === want, `bullseye: ${pts} streak points pay ${part(played({ streakPts: pts }), "streak")}, not ${want}`);
    // The parts add up: core + streak + dead, no curve.
    const s = played({ total: 56, streakPts: 12, dead: 0 });
    ok(game.score(s) === 75 + 12, `bullseye: total 56 and streak 12 score ${game.score(s)}, not 87`);
    ok(part(played({ total: 140 }), "core") === 150, "bullseye: the core holds at 150 past its full-at figure");
    // bullRev 8 states with the same fields still score on bullRev 8's rules (unchanged).
    const old = { ...bullseyeGameFor(BULLSEYE_REV_EXPAND).init(SEED), acted: 1, arrowIndex: 10, total: 56, streakPts: 12, dead: 0 };
    ok(bullseyeStdParts(old) === null && bullseyeGameFor(BULLSEYE_REV_EXPAND).score(old) !== game.score(s), "bullseye: a bullRev 8 state keeps bullRev 8's score");
  },
};

/** bullRev 9's entry (stored rounds), run whole inside bullRev 10's `extra`. */
const v9 = caseEntry("bullseye", { ...FP_STD_SPEC, rev: BULLSEYE_REV_STD }, bullseyeStdParts, stdCase);

/* bullRev 10 (the comeback). */
const a10 = (over: Partial<FpArrow>): FpArrow => ({ ring: 9, x10: 0, hoopOn: 0, hoop: 0, lx: 0, ly: 0, drawV: 1024, gust: 0, ...over });
function final10(arrows: FpArrow[]): FpState {
  return { ...fpInit(SEED, "normal"), acted: 1, ended: 1, arrows, arrowIndex: FP_ARROWS, total: arrows.reduce((a, b) => a + b.ring, 0) };
}
const rec10 = (s: FpState) => Object.fromEntries(fpStdParts(s).map((p) => [p.key, p.points]));
const max10 = (s: FpState) => Object.fromEntries(fpStdParts(s).map((p) => [p.key, p.max]));
/**
 * A core-only state with ring points `v` (no X, no hoop, no calm end): end 1's three arrows up to 10 each, ends 2 to 4
 * two arrows up to 10 and one up to 7 (so no end is calm), filled in that order; 111 at most.
 */
function coreOnly(v: number): FpState {
  const caps = [10, 10, 10, ...[0, 1, 2].flatMap(() => [10, 10, 7])];
  let left = v;
  return final10(caps.map((cap) => {
    const ring = Math.min(cap, left);
    left -= ring;
    return a10({ ring });
  }));
}

const before: StdEntry = {
  type: "bullseye",
  field: "bullRev",
  rev: 10,
  before: 9,
  parts: FP_STD_SPEC.parts,
  spec: FP_STD_SPEC,
  liveSpec: true,
  perfect: () =>
    FP_LEVEL_NAMES.flatMap((level) =>
      FLIGHT_V10_DEAL[level].slice(0, 2).map((seed) => {
        const r = flight10OracleRun(seed, level);
        const g = flight10ProofRun(level, seed);
        return { label: `${level} dealt seed ${seed}'s oracle run (server grade ${g.score}${g.flagged ? ", flagged" : ""})`, score: g.flagged ? 0 : g.score, parts: rec10(r.state), partMaxes: max10(r.state) };
      }),
    ),
  played: () => [{ label: "twelve arrows off the boss", score: flightGame("normal").score(final10(Array.from({ length: FP_ARROWS }, () => a10({ ring: 0 })))), want: 1 }],
  idle: () => [{ label: "an untouched init(12345)", score: flightGame("normal").score(fpInit(12345, "normal")) }],
  help: { terms: ["X", "hoop"] },
  core: {
    fullAt: FP_CORE_FULL,
    at: (v: number) => coreOnly(v),
    parts: (s: FpState) => (s && (s as { fp?: number }).fp ? fpStdParts(s) : null),
  },
  async extra(ok) {
    const pts = (arrows: FpArrow[]) => rec10(final10(arrows));
    ok(coreOnly(FP_CORE_FULL + 3).total === FP_CORE_FULL + 3, "bullseye rev 10: the core-only builder reaches 111");
    const xs = (n: number) => Array.from({ length: n }, () => a10({ ring: 10, x10: 1 }));
    ok(pts(xs(1)).inner === FP_X_EACH && pts(xs(10)).inner === FP_X_MAX && pts(xs(12)).inner === FP_X_MAX, `bullseye rev 10: inner tens ${FP_X_EACH} each, held to ${FP_X_MAX}`);
    ok(pts(xs(1)).core === Math.floor((FP_CORE_MAX * 10) / FP_CORE_FULL), "bullseye rev 10: an X is a 10 in the core too");
    const hoops = (n: number) => Array.from({ length: n }, () => a10({ hoopOn: 1, hoop: 1 }));
    ok(pts(hoops(1)).hoops === FP_HOOP_EACH && pts(hoops(5)).hoops === FP_HOOP_MAX && pts(hoops(7)).hoops === FP_HOOP_MAX, `bullseye rev 10: hoop shots ${FP_HOOP_EACH} each, held to ${FP_HOOP_MAX}`);
    ok(pts([a10({ ring: 0, hoopOn: 1, hoop: 0 })]).hoops === 0, "bullseye rev 10: a hoop arrow off the face is no hoop shot");
    // Calm ends: ends 2 to 4 with all three on 8 or better; end 1 never counts.
    const end = (r: number) => [a10({ ring: r }), a10({ ring: r }), a10({ ring: r })];
    ok(pts([...end(9), ...end(8), ...end(8), ...end(8)]).calm === FP_CALM_MAX, `bullseye rev 10: three calm ends pay ${FP_CALM_MAX}`);
    ok(pts([...end(9), ...end(8), ...end(7), ...end(8)]).calm === 2 * FP_CALM_EACH, "bullseye rev 10: an end with a 7 is not calm");
    ok(pts([...end(9), ...end(2), ...end(2), ...end(2)]).calm === 0, "bullseye rev 10: end 1 is never a calm end");
    // bullRev 9's stored rounds: its whole case as before, its parts null on a comeback state.
    ok(bullseyeStdParts(fpInit(SEED, "normal") as never) === null, "bullseye: bullRev 9's parts function gives no parts for a bullRev 10 state");
    const v9perfect = await v9.perfect();
    ok(v9perfect.every((r) => r.score === 200), "bullseye rev 9: its perfect run still scores 200");
    await stdCase.extra!(ok);
  },
};

/** bullRev 13 (2 Jan 2027, the difficulty pass): gold points 140 and 5 an X; bullRev 12's and older assertions all still run. */
export const entry: StdEntry = gameplayEntry(build, gameplayEntry(feel, gameplayEntry(proof, before)));
