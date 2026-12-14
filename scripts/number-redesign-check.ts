/**
 * number-redesign-check (~5 s, no browser): the Number redesign (src/lib/duel/numberRedesign.ts, 14 Dec 2026).
 *
 *   1. Legacy: every puzzle dealt on the base before the redesign (scripts/fixtures/number-redesign-legacy.json.gz,
 *      recorded on f2d73cc2 by scripts/number-redesign-record.ts) grades every recorded answer exactly as it did there
 *      (score, verdict and stored extra), and with `preNumberRedesign` pinned the branch deals that very puzzle again.
 *   2. Each game's new stamp: what the live deal carries and how it scores.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { EXACT_PAR_BONUS, EXACT_PAR_SPEED, EXACT_REV_PAR, exactFewestRoute, exactFewestSteps, exactParOf, exactStepsToHit } from "../src/lib/duel/numberRedesign";
import { encodeSteps } from "../src/lib/duel/target";
import { joinTargetRounds, targetRoundsOf, usesTargetRounds } from "../src/lib/duel/targetRounds";
import { parPoints } from "../src/lib/duel/standard/shape";
import type { PuzzleData, PuzzleType, TargetNumberPuzzleData } from "../src/lib/duel/types";

let fails = 0;
let passes = 0;
const ok = (cond: unknown, what: string) => {
  if (cond) passes++;
  else {
    fails++;
    console.log(`FAIL ${what}`);
  }
};

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const want = (type: string) => only.length === 0 || only.includes(type);

/* ------------------------------------------------------------------ 1. Legacy */
type Rec = { type: string; level: string; seed: number; puzzle: PuzzleData; grades: { answer: string; ms: number; score: number; isCorrect: boolean; extra: unknown }[] };
const fixture = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/number-redesign-legacy.json.gz")).toString()) as Rec[];
const seen = new Set<string>();
for (const rec of fixture) {
  if (!want(rec.type)) continue;
  seen.add(rec.type);
  let same = 0;
  for (const g of rec.grades) {
    const now = gradeAnswer(rec.puzzle, g.answer, g.ms);
    const match = now.score === g.score && now.isCorrect === g.isCorrect && JSON.stringify(now.extra ?? null) === JSON.stringify(g.extra);
    if (match) same++;
    else console.log(`  ${rec.type} ${rec.level} seed ${rec.seed} "${g.answer.slice(0, 40)}" @${g.ms}: was ${g.score} now ${now.score}`);
  }
  ok(same === rec.grades.length, `legacy ${rec.type} ${rec.level} seed ${rec.seed}: ${same} of ${rec.grades.length} grades as on the base`);
  const dealt = withSeededRandom(rec.seed * 7919 + 11, () => generatePuzzle(rec.type as PuzzleType, rec.level === "normal" ? {} : { level: rec.level as "easy" }, { pins: ["preNumberRedesign"] }));
  ok(JSON.stringify(dealt) === JSON.stringify(rec.puzzle), `legacy ${rec.type} ${rec.level} seed ${rec.seed}: the pinned deal is the base's puzzle`);
}
for (const type of ["target"]) if (want(type)) ok(seen.has(type), `the fixture holds ${type}`);

/* ------------------------------------------------------------------ 2. Exact exactParRev 1 */
if (want("target")) {
  ok(EXACT_PAR_BONUS === 20 && EXACT_PAR_SPEED === 30 && 150 + EXACT_PAR_SPEED + EXACT_PAR_BONUS === 200, "Exact: 150 + 30 speed + 20 par = 200");
  ok(parPoints(EXACT_PAR_BONUS, 3, 3) === 20 && parPoints(EXACT_PAR_BONUS, 2, 3) === 20 && parPoints(EXACT_PAR_BONUS, 6, 3) === 0 && Math.abs(parPoints(EXACT_PAR_BONUS, 4, 3) - 20 * 2 / 3) < 1e-9, "Exact: par points 20 at par or fewer, even to 0 at twice par");
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    for (let seed = 0; seed < 4; seed++) {
      const p = withSeededRandom(seed * 31 + 5, () => generatePuzzle("target", level === "normal" ? {} : { level })) as TargetNumberPuzzleData & { exactParRev?: number };
      ok(p.exactParRev === EXACT_REV_PAR, `Exact ${level} ${seed}: dealt on exactParRev ${EXACT_REV_PAR}`);
      const rounds = targetRoundsOf(p);
      ok(usesTargetRounds(p) ? Array.isArray(p.pars) && p.pars.length === rounds.length && p.par === undefined : typeof p.par === "number" && p.pars === undefined, `Exact ${level} ${seed}: par (one target) or pars (targets in a row)`);
      const routes = rounds.map((r) => exactFewestRoute(r.tiles, r.target));
      ok(rounds.every((r, i) => exactParOf(p, i) === exactFewestSteps(r.tiles, r.target) && routes[i]?.length === exactParOf(p, i)), `Exact ${level} ${seed}: each par is the fewest steps, and a route that long exists`);
      // A par route with the whole clock left scores 200; a route one step past par loses a share of the 20.
      const parRoute = joinTargetRounds(routes.map((r) => encodeSteps(r ?? [])));
      const limit = p.timeLimitMs ?? 75_000;
      const full = gradeAnswer(p, parRoute, limit);
      ok(full.isCorrect && full.score === 200, `Exact ${level} ${seed}: a par route at once scores 200 (got ${full.score})`);
      ok(rounds.every((r, i) => exactStepsToHit(r.tiles, r.target, encodeSteps(routes[i] ?? [])) === exactParOf(p, i)), `Exact ${level} ${seed}: steps to hit counts the route`);
      const late = gradeAnswer(p, parRoute, 0);
      ok(late.isCorrect && late.score === 170, `Exact ${level} ${seed}: a par route at the buzzer scores 150 + 20 (got ${late.score})`);
    }
  }
  // A route longer than par: a wasted step joining two numbers the par route leaves alone, then the route.
  let longer = 0;
  for (let seed = 0; seed < 30 && longer < 4; seed++) {
    const p = withSeededRandom(seed * 101 + 3, () => generatePuzzle("target", { level: "easy" })) as TargetNumberPuzzleData;
    const par = exactParOf(p)!;
    const route = exactFewestRoute(p.tiles, p.target)!;
    const rest = [...p.tiles];
    for (const s of route) for (const v of [s.a, s.b]) { const i = rest.indexOf(v); if (i >= 0) rest.splice(i, 1); }
    if (rest.length < 2) continue;
    longer++;
    const answer = encodeSteps([{ a: rest[0]!, b: rest[1]!, operator: "+", result: rest[0]! + rest[1]! }, ...route]);
    const g = gradeAnswer(p, answer, p.timeLimitMs ?? 75_000);
    const expect = Math.round(150 + 30 + parPoints(EXACT_PAR_BONUS, par + 1, par));
    ok(g.isCorrect && g.score === expect, `Exact seed ${seed}: ${par + 1} steps against par ${par} scores ${expect} (got ${g.score})`);
  }
  ok(longer > 0, "Exact: a route one step past par was tried");
}

console.log(`\nnumber-redesign-check: ${passes} passed, ${fails} failed`);
if (fails > 0) {
  console.log("FAIL");
  process.exit(1);
}
