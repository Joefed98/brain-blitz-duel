/**
 * arcade-standard-check's entry for `tripeaks` (Summit tripeaksRev 2, Cards & Board; docs/arcade-standard/tripeaks.md):
 * born on the standard at rev 1; rev 2 (3 Nov 2026) adds the stock par (each bank deal's fewest stock turns on a clear
 * with a run of ten, tripeaksStockPar.data.ts) and re-fits the parts: cards 80, peak tops 30, longest run 10, clear 10,
 * stock par 20, speed 50 (full by 20 s); rev 3 (7 Nov 2026) moves half the speed onto the cards: cards 105, peak tops
 * 30, longest run 10, clear 10, stock par 20, speed 25 (whole-number maths). Perfect runs are the deals' stock-par lines
 * through the server's replay on rev 3.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import {
  SUMMIT9_CARDS_FULL, SUMMIT9_SLACK, summitRunPay, summitSeen, TP_REV_PLAN, TP_RUN_TICKS, TP_SPEED_FULL_S, TP_SPEED_MAX, TP_V2_CLEAR_MAX, TP_V2_PAR_MAX, TP_V2_SPEED_FULL_S, TP_V2_SPEED_MAX, TP_V3_CORE_MAX, TP_V3_SPEED_MAX, tripeaksGame, tripeaksGameFor, tripeaksStdParts, summitInit, SUMMIT_LEVELS, summitParkGame, TP_REV_PARK, type TpState,
} from "../../src/lib/arcade/cards/tripeaks";
import { SUMMIT_PARK_DEALS } from "../../src/lib/arcade/cards/summitParkDeals.data";
import { SUMMIT_PLAN_DEALS } from "../../src/lib/arcade/cards/summitPlanDeals.data";
import { replayTripeaksRun } from "../../src/lib/duel/cards";
import { tripeaksFlawless } from "../cards/flawless";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.tripeaks!.spec!;
const game2 = tripeaksGameFor(2);
const game = tripeaksGameFor(3);
// Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: tripeaksRev 4, rev 3's play with the run full at 6, stock par within par + 8, speed by 25 s).
const game4 = tripeaksGameFor(4);
// Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps): rooms deal tripeaksRev 5, tripeaksRev 4's deal, play and parts with one Overcharge window; the entry follows the dealt stamp.
const game5 = tripeaksGameFor(5);
const at4 = (over: Partial<TpState>): TpState => ({ ...game4.init(5), acted: 1, ...over });
const cleared4 = (v: number): TpState => at4({ clearedCount: v, cleared: Array.from({ length: 28 }, (_, i) => (i >= 28 - v ? 1 : 0)) });
const rec = (s: TpState) => Object.fromEntries((tripeaksStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: TpState) => Object.fromEntries((tripeaksStdParts(s) ?? []).map((p) => [p.key, p.max]));
/** A rev-2 state (stored rounds): its own parts. */
const at2 = (over: Partial<TpState>): TpState => ({ ...game2.init(5), acted: 1, ...over });
const cleared2 = (v: number): TpState => at2({ clearedCount: v, cleared: Array.from({ length: 28 }, (_, i) => (i >= 28 - v ? 1 : 0)) });
const at = (over: Partial<TpState>): TpState => ({ ...game.init(5), acted: 1, ...over });
const cleared = (v: number): TpState => at({ clearedCount: v, cleared: Array.from({ length: 28 }, (_, i) => (i >= 28 - v ? 1 : 0)) });

const liveGame7 = tripeaksGameFor(7);
// tripeaksRev 8 (22 Dec 2026, docs/gameplay/games/tripeaks.md): the park; cards 140, longest run 30, stock par 30.
const liveGame8 = summitParkGame("normal");
// tripeaksRev 9 (2 Jan 2027, the difficulty pass): cards 60 (the first fifteen), long runs 80, the stock target 60.
const liveGame = summitParkGame("normal", TP_REV_PLAN);
export const entry: StdEntry = {
  type: "tripeaks",
  field: "tripeaksRev",
  // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: tripeaksRev 4, rev 3's play with the run full at 6, stock par within par + 8, speed by 25 s).
  rev: TP_REV_PLAN,
  before: TP_REV_PARK,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    [0, 1, 2, 150, 299].map((seed) => {
      const { raw } = tripeaksFlawless(seed, 15, TP_REV_PLAN);
      const r = replayTripeaksRun(seed, raw, TP_REV_PLAN);
      return { label: `bank deal ${seed}'s stock-par line through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a tap on a covered card", score: liveGame.score({ ...liveGame.init(5), acted: 1 }), want: 1 }], // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
  idle: () => [{ label: "an untouched init(12)", score: liveGame.score(liveGame.init(12)) }], // Changed with Joe's approval, 4 Dec 2026 (routine consequence of O4's Overcharge stamps)
  help: { terms: ["28", "run", "target"] },
  core: { fullAt: SUMMIT9_CARDS_FULL, at: (v) => ({ ...liveGame.init(5), acted: 1, clearedCount: v, cleared: Array.from({ length: 28 }, (_, i) => (i >= 28 - v ? 1 : 0)) }), parts: (s) => tripeaksStdParts(s), finishParts: [] },
  extra(ok) {
    ok(liveGame7.score({ ...liveGame7.init(5), acted: 1 }) === 1 && liveGame7.score(liveGame7.init(12)) === 0, "tripeaks rev 7: a played run 1, an untouched one 0");
    for (let n = 0; n <= 28; n++) ok(tripeaksStdParts({ ...liveGame7.init(5), acted: 1, clearedCount: n })![0]!.points === Math.floor((120 * n) / 28), `tripeaks rev 7 core at ${n}`);
    const at8 = (over: Partial<TpState>) => tripeaksStdParts({ ...liveGame8.init(5), acted: 1, stockPar: 6, ...over })!.map((p) => p.points).join("/");
    ok(at8({ clearedCount: 28, ended: 1, bestRun: 10, turns: 6 }) === "140/30/30" && at8({ clearedCount: 28, ended: 1, bestRun: 9, turns: 8 }) === "140/27/24" && at8({ clearedCount: 27, ended: 2, bestRun: 12, turns: 2 }) === "135/30/0", "tripeaks rev 8: 5 a card, 3 a card of the run to ten, the stock 30 for a clear at par, 3 off a draw over");
    const at9 = (over: Partial<TpState>) => tripeaksStdParts({ ...liveGame.init(5), acted: 1, stockPar: 11, ...over })!.map((p) => p.points).join("/");
    ok(at9({ clearedCount: 28, ended: 1, climb: 95, turns: 11 }) === "60/80/60" && at9({ clearedCount: 28, ended: 1, climb: 45, turns: 13 }) === "60/45/44" && at9({ clearedCount: 14, ended: 2, climb: 9, turns: 2 }) === "56/9/0" && at9({ clearedCount: 27, ended: 2, climb: 80, turns: 2 }) === "60/80/0", "tripeaks rev 9: 4 a card for the first fifteen, long runs to 80, the stock 60 for a clear within the target, 8 off a draw over");
    const pays = (level: "easy" | "normal" | "hard" | "expert") => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => summitRunPay(level, n)).join(" ");
    ok(pays("easy") === "0 0 3 6 9 9 9 9 9 9 9 9 9" && (["normal", "hard", "expert"] as const).every((l) => pays(l) === "0 0 0 0 3 6 9 12 15 18 21 21 21"), "tripeaks rev 9: a long run pays 3 more a card from the fifth, to 21 (on Easy from the third, to 9)");
    for (const level of ["easy", "normal", "hard", "expert"] as const) {
      const now = summitParkGame(level, TP_REV_PLAN).init(5);
      ok(SUMMIT_PLAN_DEALS[level].length === 100 && SUMMIT_PLAN_DEALS[level].every(([deal]) => SUMMIT_LEVELS.some((m) => SUMMIT_PARK_DEALS[m].some((e) => e[0] === deal))), `tripeaks rev 9: each of the 100 ${level} deals is one of rev 8's 800`);
      const { climb, ...plain } = now;
      const old = summitInit(level, SUMMIT_PLAN_DEALS[level][5]![0], SUMMIT_PLAN_DEALS[level][5]![1], 5);
      ok(climb === 0 && JSON.stringify({ ...plain, rev: 8, stockPar: 0 }) === JSON.stringify({ ...old, stockPar: 0 }) && now.stockPar === old.stockPar! + SUMMIT9_SLACK[level] && summitSeen(now) === 3 && summitSeen(old) === 1, `tripeaks rev 9: ${level} lays a deal out as rev 8 does, its target ${SUMMIT9_SLACK[level]} over the fewest draws, three stock cards to read`);
    }
    for (const rev of [5, 6, 7]) {
      const expected = rev === 5 ? [["core", 105], ["peaks", 30], ["run", 10], ["clear", 10], ["par", 20], ["speed", 25]] : [["core", 120], ["run", 30], ["par", 25], ["speed", 25]];
      for (const seed of [0, 1, 2, 150, 299]) {
        const { raw } = tripeaksFlawless(seed, 15, rev);
        const r = replayTripeaksRun(seed, raw, rev);
        const got = tripeaksStdParts(r.state)?.map(p => [p.key, p.points, p.max]);
        ok(!r.flagged && r.score === 200, `tripeaks rev ${rev} seed ${seed} replays unflagged at 200`);
        ok(JSON.stringify(got) === JSON.stringify(expected.map(([key, max]) => [key, max, max])), `tripeaks rev ${rev} seed ${seed} pays and reports every maximum in order`);
      }
    }
    for (let n = 0; n <= 28; n++) {
      ok(tripeaksStdParts(cleared4(n))?.[0]?.points === Math.floor(105 * n / 28), `tripeaks rev 4 core at ${n}`);
    }
    ok(game5.score({ ...game5.init(5), acted: 1 }) === 1, "tripeaks rev 5 played score");
    ok(game5.score(game5.init(12)) === 0, "tripeaks rev 5 idle score");

    const part = (s: TpState, key: string) => tripeaksStdParts(s)!.find((p) => p.key === key)!.points;
    // Rev 2 (stored rounds) keeps its six parts exactly (asserted on rev-2 states).
    for (const [n, want] of [[0, 0], [1, 10], [2, 20], [3, 30]] as const) ok(part(at2({ peaks: n }), "peaks") === want, `tripeaks: ${n} peak tops pay ${want}`);
    for (const [n, want] of [[0, 0], [1, 1], [5, 5], [10, 10], [16, 10]] as const) ok(part(at2({ bestRun: n }), "run") === want, `tripeaks: a best run of ${n} pays ${want}`);
    const done2 = (tick: number, turns = 0) => at2({ ended: 1, finishTick: tick, clearedCount: 28, turns, stockPar: 12 });
    ok(part(done2(600), "clear") === TP_V2_CLEAR_MAX && part(cleared2(27), "clear") === 0, "tripeaks: clear 10 only with all 28 cleared");
    ok(part(done2(TP_V2_SPEED_FULL_S * 60), "speed") === TP_V2_SPEED_MAX && part(done2(TP_RUN_TICKS), "speed") === 0 && part(cleared2(27), "speed") === 0, `tripeaks: speed full by ${TP_V2_SPEED_FULL_S} s, 0 at the buzzer, none unfinished`);
    ok(part(done2(600, 12), "par") === TP_V2_PAR_MAX && part(done2(600, 9), "par") === TP_V2_PAR_MAX && part(done2(600, 23), "par") === 0 && part(done2(600, 18), "par") === Math.floor((TP_V2_PAR_MAX * 5) / 11) && part(cleared2(27), "par") === 0, "tripeaks: stock par full at or under par, even to 0 with the whole stock turned, none uncleared");
    ok(part(cleared2(28), "core") === 80 && part(cleared2(14), "core") === 40, "tripeaks rev 2: cards 80 on the 28");
    // Rev 1 (stored rounds) keeps its five parts: core 120, run 2 a card, speed 20 by 27 s.
    const v1 = { ...tripeaksGame.init(5), acted: 1, ended: 1, finishTick: TP_SPEED_FULL_S * 60, clearedCount: 28, bestRun: 10, peaks: 3 };
    ok(JSON.stringify(tripeaksStdParts(v1)!.map((p) => [p.key, p.points])) === JSON.stringify([["core", 120], ["peaks", 30], ["run", 20], ["clear", 10], ["speed", TP_SPEED_MAX]]), "tripeaks: rev 1 keeps its five parts (120, 30, 20, 10, 20)");

    // Rev 3: cards 105, speed 25 (whole-number maths); peaks, run, clear and stock par as rev 2.
    ok(TP_V3_CORE_MAX === 105 && TP_V3_SPEED_MAX === 25, "tripeaks rev 3: cards 105, speed 25");
    for (const [n, want] of [[0, 0], [1, 10], [2, 20], [3, 30]] as const) ok(part(at({ peaks: n }), "peaks") === want, `tripeaks rev 3: ${n} peak tops pay ${want}`);
    for (const [n, want] of [[0, 0], [1, 1], [5, 5], [10, 10], [16, 10]] as const) ok(part(at({ bestRun: n }), "run") === want, `tripeaks rev 3: a best run of ${n} pays ${want}`);
    const done = (tick: number, turns = 0) => at({ ended: 1, finishTick: tick, clearedCount: 28, turns, stockPar: 12 });
    ok(part(done(600), "clear") === TP_V2_CLEAR_MAX && part(cleared(27), "clear") === 0, "tripeaks rev 3: clear 10 only with all 28 cleared");
    ok(part(done(TP_V2_SPEED_FULL_S * 60), "speed") === TP_V3_SPEED_MAX && part(done(TP_RUN_TICKS), "speed") === 0 && part(cleared(27), "speed") === 0, `tripeaks rev 3: speed full by ${TP_V2_SPEED_FULL_S} s, 0 at the buzzer, none unfinished`);
    let exact = true;
    for (let t = TP_V2_SPEED_FULL_S * 60; t <= TP_RUN_TICKS; t++) if (part(done(t), "speed") !== Math.floor((25 * (TP_RUN_TICKS - t)) / (TP_RUN_TICKS - TP_V2_SPEED_FULL_S * 60))) exact = false;
    ok(exact, "tripeaks rev 3: speed is floor(25 × ticks to spare ÷ 2400) in whole numbers at every finish tick");
    let parExact = true;
    for (let turns = 13; turns <= 23; turns++) if (part(done(600, turns), "par") !== Math.floor((TP_V2_PAR_MAX * (23 - turns)) / 11)) parExact = false;
    ok(parExact && part(done(600, 12), "par") === TP_V2_PAR_MAX && part(done(600, 9), "par") === TP_V2_PAR_MAX && part(cleared(27), "par") === 0, "tripeaks rev 3: stock par full at or under par, floor(20 × turns to spare ÷ (23 − par)) in whole numbers, none uncleared");
    let rising = true;
    for (let v = 1; v <= 28; v++) if (game.score(cleared(v)) < game.score(cleared(v - 1))) rising = false;
    ok(rising && part(cleared(28), "core") === 105 && part(cleared(27), "core") === 101, "tripeaks rev 3: each card cleared never lowers the score (cards 105 on the 28)");
    const bestMiss = game.score({ ...cleared(27), peaks: 3, bestRun: 27 });
    const poorestClear = game.score({ ...done(TP_RUN_TICKS, 23), peaks: 3, bestRun: 1 });
    ok(poorestClear >= bestMiss, `tripeaks rev 3: the poorest clear (${poorestClear}) scores at least the best run that misses one (${bestMiss})`);
    // Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamp: tripeaksRev 4, rev 3's play with the run full at 6, stock par within par + 8, speed by 25 s).
    const done4 = (tick: number, turns = 10, run = 6) => at4({ clearedCount: 28, cleared: new Array(28).fill(1), peaks: 3, ended: 1, finishTick: tick, turns, stockPar: 10, bestRun: run });
    ok(part(done4(600, 18), "par") === TP_V2_PAR_MAX && part(done4(600, 19), "par") < TP_V2_PAR_MAX && part(done4(600, 23), "par") === 0, "tripeaks rev 4: stock par 10 full at 18 turns (par + 8), less at 19, 0 at 23");
    ok(part(done4(600, 10, 6), "run") === 10 && part(done4(600, 10, 3), "run") === 5 && part(done4(25 * 60), "speed") === TP_V3_SPEED_MAX && part(done4(26 * 60), "speed") < TP_V3_SPEED_MAX, "tripeaks rev 4: the run full at 6 (3 pays 5), speed full by 25 s");
    ok(JSON.stringify({ ...game4.init(7), rev: 3 }) === JSON.stringify(game.init(7)), "tripeaks rev 4: rev 3's deals and pars");
  },
};
