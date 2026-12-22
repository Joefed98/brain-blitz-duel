/**
 * Writes the real deals and kit runs the Snap and Trio gallery mockups draw (so every card on every mockup is one the
 * first half really deals). Mockup tooling only: nothing under src/ is imported by the app from here.
 *   bun docs/mockups/snap-gallery/tools/data.ts
 */
import { writeFileSync } from "node:fs";
import { generateSnap } from "../../../../src/lib/duel/snap.server";
import { generateTrio } from "../../../../src/lib/duel/trio.server";
import { replaySnap, snapMatches } from "../../../../src/lib/duel/snap";
import { decodeTrioClaims, replayTrio, trioDims, TRIO_TIME_MS } from "../../../../src/lib/duel/trio";
import { decodeTapTimes } from "../../../../src/lib/duel/tapLog";
import { gradeSnapLog } from "../../../../src/lib/duel/standard/snap.server";
import { gradeTrioLog } from "../../../../src/lib/duel/standard/trio.server";
import { snapKitLog, trioKitLog } from "../../../../scripts/snap-trio-kits";

const SEED = 10_003;
const snap = generateSnap(SEED);
const run = (level: "great" | "weak" | "perfect") => {
  const answer = snapKitLog(snap, level, SEED);
  const g = gradeSnapLog(snap, answer);
  const taps = decodeTapTimes(answer, 70_000).times;
  const r = replaySnap(snap, taps);
  return { level, answer, taps, score: g.score, finished: g.finished, parts: g.parts, caught: g.caught, misses: g.misses, wrong: g.wrong, perCard: g.perCard, wrongAt: g.wrongAt, avg: g.avgReactionMs, outcomes: r.outcomes };
};
const snapData = { seed: SEED, puzzle: snap, match: snapMatches(snap), runs: { great: run("great"), weak: run("weak"), perfect: run("perfect") } };
writeFileSync("docs/mockups/snap-gallery/assets/data.json", JSON.stringify(snapData));

const trio = (level: "easy" | undefined, kit: "good" | "weak" | "perfect") => {
  const puzzle = generateTrio(SEED, level);
  const answer = trioKitLog(puzzle, kit, SEED);
  const g = gradeTrioLog(puzzle, answer);
  const claims = decodeTrioClaims(answer, TRIO_TIME_MS).claims;
  const steps: { n: number; table: (number | null)[]; claim: number[] | null; t: number; outcome: string }[] = [];
  steps.push({ n: 0, table: replayTrio(puzzle, [], 0).state.table, claim: null, t: 0, outcome: "start" });
  for (let i = 0; i < claims.length; i++) {
    const r = replayTrio(puzzle, claims.slice(0, i + 1));
    steps.push({ n: i + 1, table: r.state.table, claim: [...claims[i]!.slots], t: claims[i]!.t, outcome: r.outcomes[i]! });
  }
  return { level: level ?? "normal", kit, dims: trioDims(puzzle), puzzle, claims, steps, score: g.score, finished: g.finished, parts: g.parts, found: g.found, wrong: g.wrong };
};
const trioData = {
  seed: SEED,
  normal: { good: trio(undefined, "good"), weak: trio(undefined, "weak"), perfect: trio(undefined, "perfect") },
  easy: { good: trio("easy", "good"), weak: trio("easy", "weak"), perfect: trio("easy", "perfect") },
};
writeFileSync("docs/mockups/trio-gallery/assets/data.json", JSON.stringify(trioData));
const s = (x: any) => `${x.level}/${x.kit ?? x.level}: score ${x.score} finished ${x.finished}`;
console.log(Object.values(snapData.runs).map((r) => `snap ${r.level}: score ${r.score} finished ${r.finished} caught ${r.caught} misses ${r.misses} wrong ${r.wrong}`).join("\n"));
for (const lv of ["normal", "easy"] as const) for (const k of ["good", "weak", "perfect"] as const) console.log("trio", s((trioData as any)[lv][k]), "found", (trioData as any)[lv][k].found, "wrong", (trioData as any)[lv][k].wrong, "claims", (trioData as any)[lv][k].claims.length);
