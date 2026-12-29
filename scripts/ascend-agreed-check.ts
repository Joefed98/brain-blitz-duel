/**
 * Ascend's agreed gameplay changes (22 Dec 2026, ascendRev 2; docs/gameplay/games/numhunt.md).
 *
 *  1. ascendRev 1 (the era pinned) deals and grades exactly as main did (fixtures/ascend-rev1-legacy.json).
 *  2. Every level's dealt board, tapped at an even pace that ends on the level's full-speed time with no tap in a
 *     shuffle's guard, is 200 through gradeAnswer on every deal; one wrong tap or a later finish is not.
 *  3. Wrong taps: 5 accuracy points each, four use them up, the speed points never move; gold numbers are free.
 *  4. Taps in the guard after a shuffle count for nothing, right or wrong; taps just before it and at its end count.
 *  5. Unfinished: 130 by the share reached, wrong taps or not; no taps score 0.
 *  6. Expert deals highest first and says "Highest to Lowest" before play, with a descending example.
 *
 *   bun scripts/ascend-agreed-check.ts
 */
import { createHash } from "node:crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import legacy from "./fixtures/ascend-rev1-legacy.json";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { pinPrePuzzlesA } from "../src/lib/duel/puzzlesA";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { ASCEND_SHUFFLE_GUARD_MS, ascendMoveMs, ascendShuffling, encodeNumberTaps, replayAscend, type NumberTap } from "../src/lib/duel/tapLog";
import { speedLevelInstructions, speedLevelLine } from "../src/lib/levels/speedLevels";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import type { NumberHuntPuzzleData } from "../src/lib/duel/types";
import { numberHuntPuzzle } from "../src/puzzles/numberHunt";

type Lv = "easy" | "normal" | "hard" | "expert";
let passed = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  if (cond) passed++;
  else if (++failed <= 30) console.log(`  FAIL ${label}`);
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const deal = (seed: number, level: Lv) => withSeededRandom(seed, () => generatePuzzle("numhunt", { bankSeed: seed, ...(level === "normal" ? {} : { level }) } as never)) as unknown as NumberHuntPuzzleData;

// ascendRev 3 (26 Dec 2026, puzzles-a-check) deals now: this check stays on ascendRev 2.
pinPrePuzzlesA(true);
pinSpeedPreAgreed(true);
for (const [level, seed, dealt, graded] of legacy.rows as [Lv, number, string, string][]) {
  const p = deal(seed, level);
  ok(digest(p) === dealt, `${level} ${seed}: ascendRev 1 deals as before`);
  const runs = Array.from({ length: 8 }, (_, run) => {
    const taps: string[] = [];
    let t = 400;
    p.spots.forEach((s, k) => {
      t += 350 + run * 260 + ((k * 7 + run) % 5) * 60;
      if (run % 3 && (k + run) % 6 === 0) taps.push(`${p.spots[(k + 3) % p.spots.length]!.n}@${t - 120}`);
      taps.push(`${s.n}@${t}`);
    });
    return "log1:" + taps.join(",");
  });
  ok(digest(runs.map((r) => gradeAnswer(p as never, r, 60_000, undefined, 0))) === graded, `${level} ${seed}: ascendRev 1 grades as before`);
}
pinSpeedPreAgreed(false);

const FULL_S: Record<Lv, number> = { easy: 15, normal: 40, hard: 34, expert: 52 };
const COUNT: Record<Lv, number> = { easy: 16, normal: 24, hard: 32, expert: 40 };
/** The clock's remaining ms as the phone claims it with its last tap; the log's own finish is the ceiling. */
const grade = (p: NumberHuntPuzzleData, taps: NumberTap[]) => gradeAnswer(p as never, encodeNumberTaps(taps), Math.max(0, puzzleTimeLimitMs(p as never) - (taps[taps.length - 1]?.t ?? 0)), undefined, 0);
/** An even run ending at `endMs`; a tap that would land in a guard waits for its end. */
function run(p: NumberHuntPuzzleData, endMs: number): NumberTap[] {
  return p.spots.map((s, i) => {
    let t = Math.round((endMs * (i + 1)) / p.spots.length);
    while (ascendShuffling(p, t)) t++;
    return { n: s.n, t };
  });
}

const SEEDS = process.env["CHECKS_FULL"] === "1" ? 400 : 60;
for (const level of ["easy", "normal", "hard", "expert"] as Lv[]) {
  let full = 0;
  const end = FULL_S[level] * 1000;
  for (let s = 0; s < SEEDS; s++) {
    const seed = 91_000 + s * 7919;
    const p = deal(seed, level);
    const name = `${level} ${seed}`;
    ok(p.ascendRev === 2 && p.spots.length === COUNT[level], `${name}: ascendRev 2 with ${COUNT[level]} numbers`);
    const values = p.spots.map((x) => x.n);
    ok(values.every((v, i) => i === 0 || (level === "expert" ? v < values[i - 1]! : v > values[i - 1]!)) && p.layouts.every((l) => l.map((x) => x.n).join() === values.join()), `${name}: one order for the whole round`);
    const taps = run(p, end);
    const best = grade(p, taps);
    if (best.score === 200 && best.isCorrect) full++;
    else ok(false, `${name}: an even run in ${end / 1000} s scores ${best.score}`);
    ok(grade(p, run(p, end + 300)).score < 200, `${name}: a finish 0.3 s later is not 200`);
    // Wrong taps and gold taps between the right ones.
    const spoil = (n: number) => [...taps.slice(0, 5), ...Array.from({ length: n }, () => ({ n: values[9]!, t: taps[4]!.t })), ...taps.slice(5)];
    ok([1, 2, 3, 4, 5, 20].every((n) => { const g = grade(p, spoil(n)); return g.isCorrect && g.score === 180 + Math.max(0, 20 - 5 * n) && g.errors === n; }), `${name}: each wrong tap costs 5 to nothing, play carries on`);
    ok(grade(p, [...taps.slice(0, 5), { n: values[0]!, t: taps[4]!.t }, { n: values[3]!, t: taps[4]!.t }, ...taps.slice(5)]).score === 200, `${name}: taps on gold numbers are free`);
    // Short of the end.
    const half = taps.slice(0, COUNT[level] / 2);
    ok(grade(p, half).score === 65 && grade(p, [...half, { n: values[values.length - 1]!, t: half[half.length - 1]!.t }]).score === 65, `${name}: half the numbers is 65, a wrong tap or not`);
    ok(grade(p, []).score === 0, `${name}: no taps score 0`);
    // The shuffles.
    const move = ascendMoveMs(p);
    for (let k = 1; k < p.layouts.length; k++) {
      const at = (t: number, n: number) => replayAscend(p, [{ n, t }]).outcomes[0];
      const right = values[0]!;
      const wrong = values[5]!;
      ok(at(k * move - 1, right) === "correct" && at(k * move - 1, wrong) === "wrong", `${name}: a tap just before shuffle ${k} counts`);
      ok([0, 1, ASCEND_SHUFFLE_GUARD_MS - 1].every((d) => at(k * move + d, right) === "ignored" && at(k * move + d, wrong) === "ignored"), `${name}: taps in shuffle ${k}'s guard count for nothing`);
      ok(at(k * move + ASCEND_SHUFFLE_GUARD_MS, right) === "correct" && at(k * move + ASCEND_SHUFFLE_GUARD_MS, wrong) === "wrong", `${name}: taps count again when the guard ends`);
    }
  }
  ok(full === SEEDS, `${level}: every deal reaches 200`);
  console.log(`  ${level}: ${full} of ${SEEDS} deals reach 200 (${COUNT[level]} numbers in ${FULL_S[level]} s, ${((FULL_S[level] / COUNT[level])).toFixed(2)} s each)`);
}

/* 6. The words before play. */
const Example = numberHuntPuzzle.IntroExample;
const html = (level: Lv) => renderToStaticMarkup(createElement(Example, { level: level === "normal" ? null : level }));
ok(html("expert").includes("Highest to Lowest") && /largest to smallest/.test(html("expert")) && !/smallest to largest/.test(html("expert")), "Expert's example says Highest to Lowest and nothing ascending");
ok(["easy", "normal", "hard"].every((l) => /smallest to largest/.test(html(l as Lv)) && !/Highest/.test(html(l as Lv))), "the other levels' example rises");
const gold = [...html("expert").matchAll(/data-disc="done"[^>]*>(\d+)</g)].map((m) => Number(m[1])).sort((a, b) => b - a);
ok(gold.join() === "95,81,68", `Expert's example has its three highest done (${gold.join()})`);
ok(/Highest to Lowest/.test(speedLevelLine("numhunt", "expert") ?? ""), "Expert's intro line says Highest to Lowest");
const expert = speedLevelInstructions("numhunt", "expert", PUZZLE_INSTRUCTIONS.numhunt as never) as { goal: string; how: { action: string; detail: string }[] };
ok(/^Highest to Lowest/.test(expert.goal) && !/smallest/i.test(JSON.stringify(expert.how.filter((h) => h.action !== "Levels:"))), "Expert's goal says Highest to Lowest and no line rises");
ok(!/flow/i.test(JSON.stringify(PUZZLE_INSTRUCTIONS.numhunt)), "no flow streak in the help");
console.log(`${failed ? "FAIL" : "PASS"}: ascend-agreed-check ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
