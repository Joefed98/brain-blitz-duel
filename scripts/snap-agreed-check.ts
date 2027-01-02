/**
 * Snap's agreed gameplay changes (22 Dec 2026, snapRev 2; docs/gameplay/games/snap.md).
 *
 *  1. snapRev 1 deals (the era pinned) and grades exactly as main did before this change (fixtures/snap-rev1-legacy.json).
 *  2. Every level's deal through generatePuzzle keeps its rules: matches, look-alikes, the old rule's look-alikes early,
 *     no comparison across a rule break, windows apart, the run inside the clock.
 *  3. Through the server's gradeAnswer: a run at 450 ms on average is 200 on every deal; one miss, one wrong tap or a
 *     slower average is not; always tapping, drumming and never tapping are worth next to nothing.
 *  4. One scored tap a card, matches in a row both catchable, a rule's first card never a match.
 *
 *   bun scripts/snap-agreed-check.ts
 */
import { createHash } from "node:crypto";
import legacy from "./fixtures/snap-rev1-legacy.json";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { TAP_LOG_MAX } from "../src/lib/duel/tapLog";
import { snapAgreedProblems } from "../src/lib/duel/snap.server";
import { SNAP_PACE2_LEVELS, SNAP_LEVEL_NAMES } from "../src/lib/duel/snapLevels";
import { SNAP_FASTEST_MS, replaySnap, snapMatches, snapRunEndMs, snapTimeLimitMs, snapWindow, type SnapPuzzleData } from "../src/lib/duel/snap";
import { pinSpeedPreAgreed } from "../src/lib/duel/speedGameplay";
import { KIT_LEVELS, snapKitLog } from "./snap-trio-kits";

let assertions = 0;
let failed = 0;
const ok = (cond: boolean, label: string) => {
  assertions++;
  if (!cond) {
    failed++;
    if (failed <= 30) console.log(`FAIL ${label}`);
  }
};
const digest = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);
const grade = (deal: SnapPuzzleData, taps: readonly number[]) => gradeAnswer(deal as never, `log1:${[...taps].sort((a, b) => a - b).join(",")}`, 0, undefined, 0);

/* 1. snapRev 1, exactly as before. */
pinSpeedPreAgreed(true);
for (const [seed, deal, grades] of legacy.rows as [number, string, string][]) {
  const p = generatePuzzle("snap", { bankSeed: seed }) as unknown as SnapPuzzleData;
  ok(digest(p) === deal, `seed ${seed}: snapRev 1 deals as before`);
  ok(digest(KIT_LEVELS.map((l, n) => gradeAnswer(p as never, snapKitLog(p, l, seed + n), 0, undefined, 0))) === grades, `seed ${seed}: snapRev 1 grades as before`);
}
pinSpeedPreAgreed(false);

/* 2 to 4. snapRev 2 at every level. */
const SEEDS = process.env["CHECKS_FULL"] === "1" ? 2_000 : 300;
for (const level of SNAP_LEVEL_NAMES) {
  const spec = SNAP_PACE2_LEVELS[level];
  const best: number[] = [];
  let spamBest = 0;
  let drumBest = 0;
  for (let i = 0; i < SEEDS; i++) {
    const seed = 70_000 + i * 7919;
    const name = `${level} seed ${seed}`;
    const ctx = { bankSeed: seed, ...(level === "normal" ? {} : { level }) };
    const p = generatePuzzle("snap", ctx as never) as unknown as SnapPuzzleData & { level?: string };
    ok(p.snapRev === 2 && (p.level ?? "normal") === level, `${name}: a snapRev 2 deal at its level`);
    if (i < 20) ok(digest(p) === digest(generatePuzzle("snap", ctx as never)), `${name}: the same seed deals the same run`);
    const problems = snapAgreedProblems(p, level);
    ok(problems.length === 0, `${name}: ${problems.join("; ")}`);
    const match = snapMatches(p);
    const at = match.flatMap((m, k) => (m ? [k] : []));
    ok(at.length === spec.blocks.reduce((n, b) => n + b.matches, 0), `${name}: ${at.length} matches`);
    ok(p.phases.every((k) => !match[k]), `${name}: nothing to match on a rule's first card`);
    for (let k = 1; k < p.cards.length; k++) ok(snapWindow(p, k - 1)[1] <= snapWindow(p, k)[0], `${name}: windows ${k - 1} and ${k} apart`);
    ok(snapRunEndMs(p) < snapTimeLimitMs(p) - 3_000, `${name}: the run ends at ${snapRunEndMs(p)} ms`);
    // The full-credit run: every match at the full average, alternating quicker and slower taps around it.
    const full = at.map((k, n) => p.at[k]! + 450 + (n % 2 ? -60 : 60) * (n === at.length - 1 && at.length % 2 ? 0 : 1));
    best.push(grade(p, full).score);
    ok(best[i] === 200, `${name}: a run at 450 ms on average scores ${best[i]}`);
    ok(grade(p, full.slice(1)).score < 200, `${name}: a missed match is never 200`);
    ok(grade(p, at.map((k) => p.at[k]! + 200).slice(1)).score < 200, `${name}: a missed match is never 200, however quick`);
    ok(grade(p, at.map((k) => p.at[k]! + 452)).score < 200, `${name}: a slower average is never 200`);
    const quiet = match.findIndex((m, k) => !m && k > 0);
    ok(grade(p, [...full, p.at[quiet]! + 300]).score === 193, `${name}: one wrong tap takes 7`);
    ok(grade(p, []).score === 0, `${name}: never tapping scores 0`);
    spamBest = Math.max(spamBest, grade(p, p.at.map((t) => t + 400)).score);
    // Drumming: a tap every 200 ms, as many as the log holds, cannot hide its wrong taps behind the bounce rule.
    drumBest = Math.max(drumBest, grade(p, Array.from({ length: Math.min(TAP_LOG_MAX, 350) }, (_, n) => n * 200)).score);
    if (i < 40) {
      const k = at[0]!;
      const twice = replaySnap(p, [p.at[k]! + 300, p.at[k]! + 700]);
      ok(twice.caught === 1 && twice.wrong === 0, `${name}: a second tap on a caught card does nothing`);
      const held = replaySnap(p, [p.at[quiet]! + 200, p.at[quiet]! + 500]);
      ok(held.wrong === 1, `${name}: a second tap on a wrong card does nothing`);
      const pair = at.find((m) => match[m + 1]);
      ok(level !== "hard" || pair !== undefined, `${name}: Hard has two matches in a row`);
      if (pair !== undefined) ok(replaySnap(p, [p.at[pair]! + SNAP_FASTEST_MS, p.at[pair + 1]! + SNAP_FASTEST_MS]).caught === 2, `${name}: two matches in a row are both caught`);
      const slip = at.slice(0, 3);
      const three = grade(p, full.slice(3));
      ok(slip.length === 3 && three.score <= 130 && three.isCorrect === false, `${name}: three misses is unfinished (${three.score})`);
      ok(grade(p, full.slice(2)).score >= 150, `${name}: two misses still finish`);
    }
  }
  ok(spamBest <= 10 && drumBest <= 10, `${level}: tapping every card scores ${spamBest} at most, drumming ${drumBest}`);
  console.log(`  ${level}: ${best.filter((s) => s === 200).length} of ${SEEDS} deals reach 200 · every card tapped ${spamBest} · drumming ${drumBest}`);
}
if (failed) {
  console.log(`\nFAIL snap-agreed-check: ${failed} of ${assertions}`);
  process.exit(1);
}
console.log(`snap-agreed-check: all passed (${assertions} assertions)`);
