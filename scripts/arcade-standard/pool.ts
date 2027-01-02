/**
 * arcade-standard-check's entry for `pool` (see ./entry.ts): Cue Ball poolRev 9 (23 Dec 2026, the one cue
 * action; the sim and the parts are poolRev 8's: pool-v9-check), and poolRev 8 (22 Dec 2026, the agreed gameplay
 * decisions: your balls 140, the black 30, Position 30 by the next clear pot; rooms deal poolBankV8, a bank a level);
 * poolRev 7's lines below read on its own game. Cue Ball poolRev 7 (19 Dec 2026: poolRev 6's rules and parts
 * with the gallery's bigger ball; rooms deal poolBankV7, every layout's witness 200 at every level); poolRev 6 (Dec 2026, the signed Sports redesign:
 * fouls −5 at Normal, Speed cut and its 20 points to Position, 5 for each clean pot that leaves the cue ball in its
 * zone, all of it at 4; rooms deal poolBankV6, every layout's witness 200 at every level); poolRev 5 (22 Nov 2026, D6: poolRev 4's game with
 * Speed measured from the fifth of your seven, full by 60 s); poolRev 4 (3 Nov 2026: a seeded set, spots or
 * stripes, and 90 s; poolRev 3 1 Nov 2026: more power and spin, a shot touching no ball a foul; poolRev 2 31 Oct 2026; the Sports group, born on the standard at poolRev 1 on 30 Oct
 * 2026; docs/arcade-standard/pool.md). Spots up to 140 (20 each of 7), Black 10,
 * Pots in a row up to 30 (5 for each pot straight after another), Speed up to 20 (the black potted, full by the
 * revision's own time); fouls −10 each. Perfect runs are the poolRev 4 bank's witnesses through the server's replay,
 * and a built state; poolRev 3, 2 and 1 (stored rounds) keep their parts and their banks' witnesses still score 200.
 *
 * Changed with Joe's approval, 23 Nov 2026 (D6's Normal scoring stamps): the entry moved to the new stamp; the older stamp's lines kept.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import { poolFullByS, poolGameFor, poolRunTicksFor, poolSetFor, poolStdParts, poolStdSpecFor, POOL_FULL_BY_S, POOL_POSITION_FULL, POOL_REV, POOL_REV_V1, POOL_CORE_FULL_V4, POOL_SPOTS, POOL_STD_SPEC, type PoolState } from "../../src/lib/arcade/pool";
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { replayPoolRun } from "../../src/lib/duel/pool";
import { POOL_BANK } from "../../src/lib/duel/poolBank.server";
import { POOL_BANK_V2 } from "../../src/lib/duel/poolBankV2.server";
import { POOL_BANK_V3 } from "../../src/lib/duel/poolBankV3.server";
import { POOL_BANK_V6 } from "../../src/lib/duel/poolBankV6.server";
import { POOL_BANK_V7 } from "../../src/lib/duel/poolBankV7.server";
import { POOL_BANK_V8 } from "../../src/lib/duel/poolBankV8.server";
import { playV8, POOL_V8_LEVELS, POOL_WITNESS_V8 } from "../pool-bank-v8";
import { caseEntry, type StdCase, type StdEntry } from "./entry";

const game = poolGameFor(POOL_REV);
const SEED = POOL_BANK_V3[0]!;
const witness = JSON.parse(readFileSync(new URL("../fixtures/pool-witness.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV2 = JSON.parse(readFileSync(new URL("../fixtures/pool-witness-v2.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV3 = JSON.parse(readFileSync(new URL("../fixtures/pool-witness-v3.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV4 = JSON.parse(readFileSync(new URL("../fixtures/pool-witness-v4.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV5 = JSON.parse(readFileSync(new URL("../fixtures/pool-witness-v5.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV6 = JSON.parse(readFileSync(new URL("../fixtures/pool-witness-v6.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV7 = JSON.parse(readFileSync(new URL("../fixtures/pool-witness-v7.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV8 = JSON.parse(readFileSync(POOL_WITNESS_V8, "utf8")) as Record<string, number[][]>;
/** A poolRev 8 bank layout's witness shots, played at a second's pause through the server's replay. */
const shotsV8 = (level: PoolLevelName, seed: number) => (witnessV8[`${level}:${seed}`] ?? []).map(([a, b, c, d]) => ({ a: a!, b: b!, c: c!, d: d! }));
const runV8 = (level: PoolLevelName, seed: number, rev = 8) => {
  const shots = shotsV8(level, seed);
  return replayPoolRun(seed, playV8(seed, shots, level).raw, rev, level === "normal" ? undefined : level);
};
const game9 = poolGameFor(9);
const game7 = poolGameFor(7);
const game4 = poolGameFor(4);
// poolRev 5's lines (the D6 stamp, stored rounds since poolRev 6) on poolRev 5's own game.
const game5 = poolGameFor(5);

function final(over: Partial<PoolState>, g = game, seed = SEED): PoolState {
  return { ...g.init(seed), acted: 1, over: 1, spotsDown: 0, black: 0, follows: 0, fouls: 0, finishAt: 0, ...over };
}
const part = (s: PoolState, key: string) => poolStdParts(s)!.find((p) => p.key === key)!.points;

const stdCase: StdCase = {
  game,
  // poolRev 8: all seven, the black and five pots that left a clear next pot.
  perfect: () => final({ spotsDown: POOL_SPOTS, black: 1, follows: 7, positions: 5, finishAt: 60 * 30 }),
  idle: () => final({}),
  core: (v: number) => final({ spotsDown: v }),
  fullAt: POOL_SPOTS,
  older: () => ({ ...game.init(SEED), rev: 0 }),
  extra(ok) {
    // poolRev 9 (23 Dec 2026): poolRev 8's parts on the new stamp.
    ok(POOL_BANK_V8.normal.slice(0, 6).every((seed) => replayPoolRun(seed, playV8(seed, shotsV8("normal", seed), "normal").raw, 9).score === 200), "pool: poolRev 9 scores poolRev 8's proved runs 200");
    // poolRev 10 (2 Jan 2027): your balls 154, the black 16, positions as before, lighter fouls.
    ok(POOL_STD_SPEC.parts.map((p) => `${p.key} ${p.max}`).join(",") === "core 154,black 16,position 30", "pool: poolRev 10's parts are Your balls 154, Black 16 and Position 30");
    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: n }), "core") === 22 * n, `pool: poolRev 10, ${n} of your seven → ${22 * n}`);
    ok(game.score(final({ spotsDown: 2, fouls: 1 })) === 39 && (["easy", "hard", "expert"] as const).map((level) => poolGameFor(10, undefined, level).score(final({ spotsDown: 5, fouls: 1, level }, poolGameFor(10, undefined, level)))).join() === "149,102,100", "pool: poolRev 10, a foul costs 5 at Easy and Normal, 8 at Hard, 10 at Expert");
    ok((["normal", "expert"] as const).every((level) => POOL_BANK_V8[level].slice(0, 6).every((seed) => replayPoolRun(seed, playV8(seed, shotsV8(level, seed), level).raw, 10, level === "normal" ? undefined : level).score === 200)), "pool: poolRev 10 scores the proved runs 200");
    // poolRev 8 (22 Dec 2026).
    ok(POOL_REV === 10 && poolStdSpecFor(9).parts.map((p) => `${p.key} ${p.max}`).join(",") === "core 140,black 30,position 30", "pool: poolRev 8's parts are Your balls 140, Black 30 and Position 30");
    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: 7, positions: n }, game9), "position") === Math.min(30, 6 * n), `pool: poolRev 8, ${n} positions → ${Math.min(30, 6 * n)}`);
    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: n }, game9), "core") === 20 * n, `pool: poolRev 8, ${n} of your seven → ${20 * n}`);
    const easy8 = poolGameFor(8, undefined, "easy");
    for (let n = 0; n <= 7; n++) ok(part(final({ spotsDown: n, level: "easy" }, easy8), "core") === Math.min(140, 28 * n), `pool: poolRev 8 at Easy, ${n} down → ${Math.min(140, 28 * n)}`);
    ok(part(final({ spotsDown: 7, black: 1 }, game9), "black") === 30 && part(final({ spotsDown: 3, black: 2 }, game9), "black") === 0, "pool: poolRev 8, the legal black pays 30, too soon none");
    ok(game9.score(final({ spotsDown: 2, fouls: 1 }, game9)) === 30 && easy8.score(final({ spotsDown: 2, fouls: 1, level: "easy" }, easy8)) === 51, "pool: poolRev 8, a foul costs 10 at Normal and 5 at Easy");
    ok(game9.score(final({ spotsDown: 2, follows: 6, streakBest: 7, finishAt: 600 }, game9)) === 40, "pool: poolRev 8, nothing for pots in a row or speed");
    let v8 = 0, all8 = 0;
    for (const level of POOL_V8_LEVELS)
      for (const seed of POOL_BANK_V8[level]) {
        all8++;
        const run = runV8(level, seed);
        if (run.score === 200 && !run.flagged && run.fouls === 0 && run.state.rev === 8) v8++;
      }
    ok(v8 === all8, `pool: every poolRev 8 bank layout's witness clears it to 200 with five positions and no foul, through the server replay (${v8} of ${all8})`);
    // The lines below are poolRev 7's and older, on poolRev 7's game unless they name another.
    extra7(ok, (over, g = game7, seed = SEED) => final(over, g, seed));
  },
};

type Final = (over: Partial<PoolState>, g?: typeof game, seed?: number) => PoolState;
function extra7(ok: (cond: boolean, label: string) => void, final: Final): void {
  const game = game7;
  {
    for (let f = 0; f <= 8; f++) ok(part(final({ follows: f }), "streak") === Math.min(30, 5 * f), `pool: ${f} follow-up pots → ${Math.min(30, 5 * f)}`);
    // Changed with Joe's approval, 23 Nov 2026 (D6): poolRev 4's speed lines on poolRev 4's game.
    const fullBy = poolFullByS(4);
    ok(part(final({ spotsDown: 7, black: 1, finishAt: fullBy * 60 }, game4), "speed") === 20, `pool: the black by poolRev 4's full-by time (${fullBy} s) → speed 20`);
    ok(fullBy === 67 || part(final({ spotsDown: 7, black: 1, finishAt: fullBy * 60 + 60 }, game4), "speed") < 20, "pool: a second past the full-by time is under 20");
    ok(part(final({ spotsDown: 7, black: 1, finishAt: poolRunTicksFor(4) }, game4), "speed") === 0, "pool: the black at the buzzer (90 s on poolRev 4) → speed 0");
    // poolRev 5 (D6, 22 Nov 2026): Speed from the fifth of your seven, full by 60 s; the black and everything else as poolRev 4.
    const fullBy5 = poolFullByS(5);
    ok(fullBy5 === 60, `pool: poolRev 5's full-by time is 60 s (${fullBy5})`);
    ok(part(final({ spotsDown: 5, fifthAt: fullBy5 * 60 }, game5), "speed") === 20, "pool: poolRev 5, the fifth of yours down by 60 s → speed 20 (no black needed)");
    ok(part(final({ spotsDown: 5, fifthAt: fullBy5 * 60 + 60 }, game5), "speed") < 20, "pool: poolRev 5, a second past 60 s is under 20");
    ok(part(final({ spotsDown: 5, fifthAt: poolRunTicksFor(5) }, game5), "speed") === 0, "pool: poolRev 5, the fifth at the buzzer → speed 0");
    ok(part(final({ spotsDown: 4 }, game5), "speed") === 0, "pool: poolRev 5, four of yours down → no speed");
    ok(part(final({ spotsDown: 6, fifthAt: 600, black: 2 }, game5), "speed") === 0 && part(final({ spotsDown: 6, fifthAt: 600, black: 2 }, game5), "black") === 0, "pool: poolRev 5, the black too soon still pays neither black nor speed");
    ok(part(final({ spotsDown: 7, fifthAt: 600 }, game5), "black") === 0, "pool: poolRev 5, the black still only after all seven");
    // poolRev 6 (Dec 2026, the signed Sports redesign): Position in Speed's place, a foul −5 at Normal.
    // poolRev 7 (19 Dec 2026, the bigger ball): poolRev 6's parts and rules, so poolRev 6's lines below read on its game.
    ok(poolStdSpecFor(7).parts.map((p) => p.key).join(",") === "core,black,streak,position", "pool: poolRev 7's parts are Your balls, Black, Pots in a row and Position (poolRev 6's; Speed cut)");
    for (let n = 0; n <= 6; n++) ok(part(final({ spotsDown: 7, positions: n }), "position") === Math.min(20, 5 * n), `pool: poolRev 6, ${n} positions → ${Math.min(20, 5 * n)}`);
    ok(game.score(final({ spotsDown: 2, fouls: 1 })) === 51, "pool: poolRev 6, two of your balls and a foul score 56 − 5 = 51");
    ok(poolGameFor(6, undefined, "expert").score(final({ spotsDown: 2, fouls: 1, level: "expert" })) === 46 && poolGameFor(6, undefined, "easy").score(final({ spotsDown: 2, fouls: 1, level: "easy" })) === 53, "pool: poolRev 6, a foul costs 10 at Expert and 3 at Easy");
    ok(part(final({ spotsDown: 6, positions: 3, black: 2 }), "black") === 0 && part(final({ spotsDown: 6, positions: 3, black: 2 }), "position") === 15, "pool: poolRev 6, the black too soon pays no black; the positions earned stand");
    let v6 = 0;
    for (const seed of POOL_BANK_V6) {
      const run = replayPoolRun(seed, witnessV6[String(seed)] ?? "", 6);
      if (run.score === 200 && !run.flagged && run.fouls === 0 && (run.state.positions ?? 0) >= POOL_POSITION_FULL) v6++;
    }
    ok(v6 === POOL_BANK_V6.length, `pool: every poolRev 6 bank layout's witness clears it to 200 with four positions and no foul, through the server replay (${v6} of ${POOL_BANK_V6.length})`);
    let v7 = 0;
    for (const seed of POOL_BANK_V7) {
      const run = replayPoolRun(seed, witnessV7[String(seed)] ?? "", 7);
      if (run.score === 200 && !run.flagged && run.fouls === 0 && (run.state.positions ?? 0) >= POOL_POSITION_FULL && run.state.rev === 7) v7++;
    }
    ok(v7 === POOL_BANK_V7.length, `pool: every poolRev 7 bank layout's witness clears it to 200 with four positions and no foul, through the server replay (${v7} of ${POOL_BANK_V7.length})`);
    ok(poolRunTicksFor(POOL_REV) === 5400 && poolRunTicksFor(7) === 5400 && game.runTicks === 5400 && poolRunTicksFor(3) === 7200, "pool: poolRev 4 runs 90 s, poolRev 3 120 s");
    let v4 = 0;
    const sets = [0, 0];
    for (const seed of POOL_BANK_V3) {
      // Changed with Joe's approval, 23 Nov 2026 (D6): poolRev 4's witnesses on poolRev 4.
      const run = replayPoolRun(seed, witnessV4[String(seed)] ?? "", 4);
      sets[poolSetFor(seed, 4)]! += 1;
      if (run.score === 200 && !run.flagged && run.fouls === 0 && run.state.set === poolSetFor(seed, 4)) v4++;
    }
    ok(v4 === POOL_BANK_V3.length, `pool: every poolRev 4 bank layout's witness clears it to 200 with no foul, through the server replay (${v4} of ${POOL_BANK_V3.length})`);
    ok(sets[0]! > 0 && sets[1]! > 0, `pool: the poolRev 4 bank deals both sets (${sets[0]} spots, ${sets[1]} stripes)`);
    let v5 = 0;
    for (const seed of POOL_BANK_V3) {
      const run = replayPoolRun(seed, witnessV5[String(seed)] ?? "", 5);
      if (run.score === 200 && !run.flagged && run.fouls === 0) v5++;
    }
    ok(v5 === POOL_BANK_V3.length, `pool: every poolRev 5 bank layout's witness (each shot 0.4 s after the balls stop) clears it to 200 with no foul, through the server replay (${v5} of ${POOL_BANK_V3.length})`);
    // poolRev 5's line on poolRev 5's game (the entry is poolRev 6's since Dec 2026, which has no Speed).
    ok(part(final({ spotsDown: 3, black: 2, finishAt: 600 }, game5), "speed") === 0 && part(final({ spotsDown: 3, black: 2 }, game5), "black") === 0, "pool: the black early pays neither black nor speed");
    ok(part(final({ spotsDown: 3, black: 2 }), "black") === 0, "pool: poolRev 6, the black early pays no black");
    ok(game5.score(final({ spotsDown: 2, fouls: 1 }, game5)) === 46, "pool: two of your balls and a foul score 56 − 10 = 46 on poolRev 5");
    ok(part(final({ spotsDown: 5 }), "core") === 140 && part(final({ spotsDown: 7 }), "core") === 140 && part(final({ spotsDown: 4 }), "core") === 112, "pool: poolRev 4's core is 28 a ball, full at five of your seven");
    ok(part(final({ spotsDown: 7 }, poolGameFor(3), POOL_BANK_V3[0]!), "core") === 140 && part(final({ spotsDown: 5 }, poolGameFor(3), POOL_BANK_V3[0]!), "core") === 100, "pool: poolRev 3 keeps 20 a spot, full at seven");
    ok(game.score(final({ fouls: 3 })) === 1, "pool: a played run never scores under 1");
    let twoHundred = 0;
    for (const seed of POOL_BANK_V3) {
      const run = replayPoolRun(seed, witnessV3[String(seed)] ?? "", 3);
      if (run.score === 200 && !run.flagged && run.fouls === 0) twoHundred++;
    }
    ok(twoHundred === POOL_BANK_V3.length, `pool: every poolRev 3 bank layout's witness still clears it to 200 on poolRev 3 (${twoHundred} of ${POOL_BANK_V3.length})`);
    // poolRev 2 (stored rounds): its bank's witnesses, unchanged.
    let v2 = 0;
    for (const seed of POOL_BANK_V2) {
      const run = replayPoolRun(seed, witnessV2[String(seed)] ?? "", 2);
      if (run.score === 200 && !run.flagged && run.fouls === 0) v2++;
    }
    ok(v2 === POOL_BANK_V2.length, `pool: every poolRev 2 bank layout's witness still clears it to 200 on poolRev 2 (${v2} of ${POOL_BANK_V2.length})`);
    // poolRev 3's new foul: a shot that touches no ball.
    const g3 = poolGameFor(3);
    let st = g3.init(SEED);
    // A soft shot straight down from the cue ball (nothing lies below the baulk line): it touches no ball.
    st = g3.step(st, { t: 1, k: 1, a: 0, b: 4096, c: 40, d: 100 * 201 + 100 });
    while (st.phase !== 0 && !st.over) st = g3.step(st, null);
    ok(st.firstHit === -1 && st.fouls === 1, `pool: on poolRev 3 a shot that touches no ball is a foul (fouls ${st.fouls}, first hit ${st.firstHit})`);
    let s2 = poolGameFor(2).init(POOL_BANK_V2[0]!);
    s2 = poolGameFor(2).step(s2, { t: 1, k: 1, a: 0, b: 4096, c: 40, d: 100 * 201 + 100 });
    while (s2.phase !== 0 && !s2.over) s2 = poolGameFor(2).step(s2, null);
    ok(s2.firstHit === -1 && s2.fouls === 0, "pool: poolRev 2 keeps a miss foul-free (as stored rounds were scored)");
    // poolRev 1 (stored rounds): its parts, its 67 s full-by time and its bank's witnesses, unchanged.
    const g1 = poolGameFor(POOL_REV_V1);
    const s1 = final({ spotsDown: 7, black: 1, finishAt: POOL_FULL_BY_S * 60 }, g1, POOL_BANK[0]!);
    ok(s1.rev === 1 && part(s1, "speed") === 20 && g1.score(s1) >= 170, "pool: poolRev 1 keeps its parts and its 67 s full-by time");
    let v1 = 0;
    for (const seed of POOL_BANK) {
      const run = replayPoolRun(seed, witness[String(seed)] ?? "", POOL_REV_V1);
      if (run.score === 200 && !run.flagged && run.fouls === 0) v1++;
    }
    ok(v1 === POOL_BANK.length, `pool: every poolRev 1 bank layout's witness still clears it to 200, through the server replay (${v1} of ${POOL_BANK.length})`);
  }
}

const base = caseEntry("pool", ARCADE_STANDARD.pool!.spec!, ARCADE_STANDARD.pool!.parts, stdCase);
export const entry: StdEntry = {
  ...base,
  perfect: async () => [
    ...(await base.perfect()),
    ...POOL_V8_LEVELS.flatMap((level) => POOL_BANK_V8[level].slice(0, 4).map((seed) => ({ level, seed }))).map(({ level, seed }) => {
      // poolRev 10 (2 Jan 2027): the perfect runs are poolRev 8's bank witnesses, four a level, on its points (extra holds poolRev 8 to them all).
      const run = runV8(level, seed, POOL_REV);
      return { label: `poolRev 10 on poolRev 8's ${level} bank layout ${seed}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: Object.fromEntries((poolStdParts(run.state) ?? []).map((p) => [p.key, p.points])) };
    }),
  ],
};
void POOL_STD_SPEC;
