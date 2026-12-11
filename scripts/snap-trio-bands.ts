/**
 * The figures report for Snap and Trio (Dec 2026): what each kit player scores at each level, on fresh seeds. A tool, not a
 * check: it prints figures and asserts nothing, and nothing in the games is tuned toward them (Joe's rule of 11 Dec 2026).
 *
 *   bun scripts/snap-trio-bands.ts [--seeds=60] [--json]
 */
import { generateSnap } from "../src/lib/duel/snap.server";
import { generateTrio } from "../src/lib/duel/trio.server";
import { gradeSnapLog } from "../src/lib/duel/standard/snap.server";
import { gradeTrioLog } from "../src/lib/duel/standard/trio.server";
import { KIT_LEVELS, SNAP_KIT, TRIO_KIT, snapKitLog, trioKitLog } from "./snap-trio-kits";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const seeds = Number(arg("seeds") ?? 60);
const FROM = 10_000;

const q = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))]!;
const row = (label: string, scores: number[], finished: number, extra: string) =>
  `${label.padEnd(9)} min ${String(q(scores, 0)).padStart(3)}  p25 ${String(q(scores, 0.25)).padStart(3)}  median ${String(q(scores, 0.5)).padStart(3)}  p75 ${String(q(scores, 0.75)).padStart(3)}  max ${String(q(scores, 0.999)).padStart(3)}  finished ${String(Math.round((100 * finished) / scores.length)).padStart(3)} %  ${extra}`;

console.log(`Snap (Speed), ${seeds} fresh seeds from ${FROM}; kit specs: reaction mean ms / miss share / wrong share`);
for (const level of KIT_LEVELS) {
  const scores: number[] = [];
  let finished = 0;
  let misses = 0;
  let wrong = 0;
  let react = 0;
  let reactN = 0;
  for (let i = 0; i < seeds; i++) {
    const p = generateSnap(FROM + i);
    const g = gradeSnapLog(p, snapKitLog(p, level, FROM + i));
    scores.push(g.score);
    finished += g.finished ? 1 : 0;
    misses += g.misses;
    wrong += g.wrong;
    if (g.avgReactionMs !== null) {
      react += g.avgReactionMs;
      reactN++;
    }
  }
  const spec = level in SNAP_KIT ? SNAP_KIT[level as keyof typeof SNAP_KIT] : null;
  console.log(row(level, scores, finished, `mean misses ${(misses / seeds).toFixed(1)}, wrong ${(wrong / seeds).toFixed(1)}, avg reaction ${reactN ? Math.round(react / reactN) : "-"} ms${spec ? ` (spec ${spec.react}/${spec.miss}/${spec.wrong})` : ""}`));
}

for (const level of [undefined, "easy"] as const) {
  const n = level === "easy" ? Math.min(seeds, 8) : seeds;
  console.log(`\nTrio (Pattern), ${level ?? "normal"}, ${n} fresh seeds from ${FROM}; kit specs: seconds to find a trio / wrong share`);
  for (const kit of KIT_LEVELS) {
    const scores: number[] = [];
    let finished = 0;
    let found = 0;
    let wrong = 0;
    for (let i = 0; i < n; i++) {
      const p = generateTrio(FROM + i, level);
      const g = gradeTrioLog(p, trioKitLog(p, kit, FROM + i));
      scores.push(g.score);
      finished += g.finished ? 1 : 0;
      found += g.found;
      wrong += g.wrong;
    }
    const spec = kit in TRIO_KIT ? TRIO_KIT[kit as keyof typeof TRIO_KIT] : null;
    console.log(row(kit, scores, finished, `mean trios ${(found / n).toFixed(1)}, wrong ${(wrong / n).toFixed(1)}${spec ? ` (spec ${spec.find / 1000} s / ${spec.wrong})` : ""}`));
  }
}
