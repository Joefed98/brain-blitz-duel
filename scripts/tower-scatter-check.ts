/**
 * Hanoi's scattered start (towerRev 2, src/lib/duel/towerScatter.ts; the Logic redesign, Joe's option A, 14 Dec 2026).
 * Proves:
 *
 *   1. Older stamps: with the scattered start pinned off (pinPreTowerScatter), every level deals the puzzles recorded on
 *      f2d73cc2 seed for seed, and every stored answer (the route whole and in part, wasted moves, a random walk, an
 *      illegal move, nothing) grades exactly as it did there: score, verdict and stored extra
 *      (scripts/fixtures/tower-scatter-legacy.json.gz, scripts/tower-scatter-legacy-record.ts).
 *   2. The new deal at every level, on 12 seeds a level: towerRev 2, four posts, the level's rings (7, 9, 10, 12), every
 *      ring once on legal stacks, nothing on the gold post, par (minMoves) in the level's band and equal to the exact
 *      fewest moves from the full search over every spread (4^n), the stored route that long and solving it, the
 *      level's clock, depthRev 3 kept; the same seed deals the same puzzle.
 *   3. The solver: the app's tables match the full search (7, 9 and 10 rings); the twelve-ring search matches the full
 *      4^12 search on 60 spreads (scattered starts, spreads along routes, near the goal); every Expert bank entry's par
 *      and route are exact and the bank rebuilds byte for byte.
 *   4. Grading on the new stamp: a quick flawless finish scores 190+, wasted moves score less; along the shortest route
 *      every unfinished prefix scores at least the one before (never dips), and its "moves from done" is par less the
 *      moves made; guessing never pays (seeded random walks score at most 5, and below the route's prefix of the same
 *      length).
 *   5. Texts: the help describes the scattered start while it is dealt, the older rules when pinned.
 *
 *   bun scripts/tower-scatter-check.ts   (~80 s)
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { withSeededRandom } from "../src/lib/duel/random";
import { decodeTowerMoves, encodeTowerMoves, replayTower, towerApply, towerCanMove, towerPegsFrom, towerStacksLegal, type TowerMove } from "../src/lib/duel/tower";
import { TOWER_REV_SCATTER, TOWER_SCATTER_LEVELS, pinPreTowerScatter, towerScatter, towerScatterDealt } from "../src/lib/duel/towerScatter";
import { readScatterBankEntry, scatteredCode } from "../src/lib/duel/towerScatter.server";
import { TOWER_SCATTER_EXPERT } from "../src/lib/duel/towerScatterBank.server";
import { scatterCode, scatterDistance, scatterTable } from "../src/lib/duel/towerScatterSolve";
import { gameLevelSettings } from "../src/lib/levels/gameLevels";
import type { PuzzleData, TowerPuzzleData } from "../src/lib/duel/types";
import { buildScatterBank, scatterBankSource } from "./tower-scatter-bank";
import { fullScatterTable, seededRng } from "./tower-scatter-lib";
import type { LegacyDeal } from "./tower-scatter-legacy-record";

// This check proves towerRev 2; the agreed rules after it (towerRev 3) are tower-agreed-check's.
setDealPin("towerPreAgreed", true);

let failures = 0;
let passes = 0;
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else {
    failures++;
    console.log(`FAIL ${label}`);
  }
}
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function deal(level: string, seed: number): TowerPuzzleData {
  return withSeededRandom(seed, () => generatePuzzle("tower", level === "normal" ? {} : { level: level as never })) as TowerPuzzleData;
}

/* 1. Older stamps -------------------------------------------------------------------------------------------------- */
{
  const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/tower-scatter-legacy.json.gz")).toString()) as {
    recordedOn: string;
    deals: LegacyDeal[];
  };
  check(fixture.deals.length === 24, "legacy: 24 deals recorded");
  pinPreTowerScatter(true);
  let grades = 0;
  for (const d of fixture.deals) {
    const again = deal(d.level, d.seed);
    check(same(again, d.puzzle), `legacy: ${d.level} seed ${d.seed} deals as on ${fixture.recordedOn}`);
    check(!towerScatter(d.puzzle), `legacy: ${d.level} seed ${d.seed} is an older stamp`);
    for (const g of d.grades) {
      const now = gradeAnswer(d.puzzle as PuzzleData, g.answer, g.msLeft);
      grades++;
      check(
        now.score === g.score && now.isCorrect === g.isCorrect && same(now.extra ?? null, g.extra),
        `legacy: ${d.level} seed ${d.seed} "${g.label}" grades as recorded (${g.score} → ${now.score})`,
      );
    }
  }
  pinPreTowerScatter(false);
  check(grades === 264, `legacy: 264 grades replayed (${grades})`);
  console.log(`legacy: ${fixture.deals.length} deals and ${grades} grades as on ${fixture.recordedOn}`);
}

/* 3a. Tables -------------------------------------------------------------------------------------------------------- */
for (const n of [7, 9, 10]) {
  const app = scatterTable(n);
  const full = fullScatterTable(n);
  check(app.length === full.length && app.every((v, i) => v === full[i]), `solver: the ${n}-ring table matches the full search`);
}
const full12 = fullScatterTable(12);

/* 2. New deals ------------------------------------------------------------------------------------------------------ */
const SEEDS = Array.from({ length: 12 }, (_, i) => 8800 + i * 13);
const dealt: TowerPuzzleData[] = [];
for (const lv of TOWER_SCATTER_LEVELS) {
  const clock = lv.level === "normal" ? 90_000 : (gameLevelSettings<{ timeMs: number }>("tower", lv.level)?.timeMs ?? -1);
  const pars: number[] = [];
  for (const seed of SEEDS) {
    const p = deal(lv.level, seed);
    dealt.push(p);
    const tag = `deal: ${lv.level} seed ${seed}`;
    check(p.towerRev === TOWER_REV_SCATTER && towerScatter(p), `${tag} is towerRev 2`);
    check(p.depthRev === 3, `${tag} keeps depthRev 3`);
    check(p.discs === lv.discs, `${tag} has ${lv.discs} rings`);
    check((p.start ?? []).length === 4, `${tag} has four posts`);
    check(p.targetPeg >= 0 && p.targetPeg < 4 && (p.start?.[p.targetPeg] ?? [1]).length === 0, `${tag} has nothing on the gold post`);
    const rings = (p.start ?? []).flat().sort((a, b) => a - b);
    check(same(rings, Array.from({ length: lv.discs }, (_, i) => i + 1)), `${tag} holds every ring once`);
    check(towerStacksLegal(p.start ?? []), `${tag} stacks are legal`);
    check(p.minMoves >= lv.minMoves[0] && p.minMoves <= lv.minMoves[1], `${tag} par ${p.minMoves} in ${lv.minMoves.join("–")}`);
    const code = scatterCode(p.start ?? [], p.targetPeg, p.discs);
    const exact = lv.discs <= 10 ? fullScatterTable(lv.discs)[code] : full12[code];
    check(p.minMoves === exact, `${tag} par is the exact fewest moves (${p.minMoves} vs ${exact})`);
    check(scatteredCode(code, p.discs), `${tag} code is scattered`);
    const route = decodeTowerMoves(p.solution ?? "");
    const r = replayTower(p.start ?? [], p.targetPeg, p.discs, route);
    check(route.length === p.minMoves && r.solved && !r.illegal, `${tag} stored route solves in par`);
    check(p.timeLimitMs === clock, `${tag} keeps the level's clock (${p.timeLimitMs})`);
    check(same(deal(lv.level, seed), p), `${tag} deals the same again`);
    pars.push(p.minMoves);
  }
  console.log(`deal: ${lv.level} ${lv.discs} rings, par ${Math.min(...pars)}–${Math.max(...pars)} (mean ${(pars.reduce((s, v) => s + v, 0) / pars.length).toFixed(1)})`);
}
{
  pinPreTowerScatter(true);
  const old = deal("normal", SEEDS[0]!);
  pinPreTowerScatter(false);
  check(!towerScatter(old), "deal: pinned, Normal deals the older stamp");
}

/* 3b. The twelve-ring search -------------------------------------------------------------------------------------- */
{
  const rnd = seededRng(5150);
  const codes: number[] = [];
  for (let i = 0; i < 20; i++) {
    let c = 0;
    for (let d = 0; d < 12; d++) c = c * 4 + 1 + Math.floor(rnd() * 3);
    codes.push(c);
  }
  for (let i = 0; i < 25; i++) codes.push(Math.floor(rnd() * 4 ** 12));
  // Near the goal: the last few spreads of a bank route.
  const e = readScatterBankEntry(TOWER_SCATTER_EXPERT[0]!);
  let at = e.code;
  const along: number[] = [];
  for (const m of e.route) {
    const top = [0, 0, 0, 0];
    let c = at;
    for (let d = 1; d <= 12; d++) {
      if (!top[c & 3]) top[c & 3] = d;
      c >>>= 2;
    }
    at += (m.to - m.from) * 2 ** (2 * (top[m.from]! - 1));
    along.push(at);
  }
  codes.push(...along.filter((_, i) => i % 4 === 0));
  let ok = 0;
  for (const c of codes) {
    const a = scatterDistance(c, 12, { left: 1e9 });
    if (a === full12[c]) ok++;
    else check(false, `solver: 12-ring search at ${c} gives ${a}, the full search ${full12[c]}`);
  }
  check(ok === codes.length, `solver: the 12-ring search matches the full search on ${codes.length} spreads`);
}
{
  let ok = 0;
  for (const entry of TOWER_SCATTER_EXPERT) {
    const e = readScatterBankEntry(entry);
    const start: number[][] = [[], [], [], []];
    for (let d = 12; d >= 1; d--) start[Math.floor(e.code / 4 ** (d - 1)) % 4]!.push(d);
    const r = replayTower(start, 0, 12, e.route);
    if (full12[e.code] === e.minMoves && e.route.length === e.minMoves && r.solved && scatteredCode(e.code, 12)) ok++;
  }
  check(ok === TOWER_SCATTER_EXPERT.length, `bank: every Expert entry's par and route are exact (${ok}/${TOWER_SCATTER_EXPERT.length})`);
  check(scatterBankSource(buildScatterBank(full12)) === readFileSync("src/lib/duel/towerScatterBank.server.ts", "utf8"), "bank: rebuilds byte for byte");
}

/* 4. Grading -------------------------------------------------------------------------------------------------------- */
function walk(start: number[][], steps: number, seed: number): TowerMove[] {
  const rnd = seededRng(seed);
  let pegs = towerPegsFrom(start);
  const moves: TowerMove[] = [];
  for (let i = 0; i < steps * 30 && moves.length < steps; i++) {
    const from = Math.floor(rnd() * 4);
    const to = Math.floor(rnd() * 4);
    if (!towerCanMove(pegs, from, to)) continue;
    pegs = towerApply(pegs, from, to);
    moves.push({ from, to });
  }
  return moves;
}
{
  let worstWalk = 0;
  for (const p of dealt) {
    const tag = `grade: ${p.discs} rings par ${p.minMoves}`;
    const route = decodeTowerMoves(p.solution ?? "");
    const quick = gradeAnswer(p, encodeTowerMoves(route), p.timeLimitMs - 10_000);
    check(quick.isCorrect && quick.score >= 190, `${tag}: a quick flawless finish scores 190+ (${quick.score})`);
    const back = [route[0]!, { from: route[0]!.to, to: route[0]!.from }];
    const waste = gradeAnswer(p, encodeTowerMoves([...back, ...back, ...route]), p.timeLimitMs - 10_000);
    check(waste.isCorrect && waste.score < quick.score, `${tag}: wasted moves score less (${waste.score} < ${quick.score})`);
    let prev = -1;
    let dips = 0;
    let leftOk = true;
    const prefixScore: number[] = [];
    for (let k = 0; k < route.length; k++) {
      const g = gradeAnswer(p, encodeTowerMoves(route.slice(0, k)), 0);
      prefixScore.push(g.score);
      if (g.score < prev) dips++;
      prev = g.score;
      if ((g.extra as { movesLeft?: number } | undefined)?.movesLeft !== p.minMoves - k) leftOk = false;
    }
    check(dips === 0, `${tag}: unfinished credit never dips along the shortest route`);
    check(prefixScore[prefixScore.length - 1]! >= 100, `${tag}: one move short scores 100+ (${prefixScore[prefixScore.length - 1]})`);
    check(leftOk, `${tag}: "moves from done" is par less the moves made along the route`);
    for (const s of [1, 2, 3]) {
      const w = walk(p.start ?? [], 40, p.minMoves * 100 + s);
      const g = gradeAnswer(p, encodeTowerMoves(w), 0);
      worstWalk = Math.max(worstWalk, g.score);
      check(g.score <= 5, `${tag}: a random walk scores at most 5 (${g.score})`);
      const k = Math.min(w.length, route.length - 1);
      check(g.score <= prefixScore[k]!, `${tag}: a random walk scores no more than the route's prefix of its length`);
    }
  }
  console.log(`grade: random walks scored at most ${worstWalk}`);
}

/* 5. Texts ---------------------------------------------------------------------------------------------------------- */
{
  const now = JSON.stringify(PUZZLE_INSTRUCTIONS.tower);
  check(towerScatterDealt() && /scattered/.test(now) && /4 posts/.test(now), "texts: the help describes the scattered start on 4 posts");
  check(!/3 or 4 posts|on 3 posts/.test(now), "texts: the help no longer speaks of 3 posts");
  pinPreTowerScatter(true);
  const old = JSON.stringify(PUZZLE_INSTRUCTIONS.tower);
  pinPreTowerScatter(false);
  check(/3 or 4 posts/.test(old) && !/scattered/.test(old), "texts: pinned, the help describes the older rules");
}

console.log(`${failures ? "FAIL" : "PASS"}: tower-scatter-check, ${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
