/**
 * Word Thief's kit figures (Dec 2026, the first half): every kit at every level on fresh seeds, graded by the real
 * grader. Figures only, never targets.
 *
 *   bun scripts/wordthief-bands.ts [--seeds=60] [--from=10000]
 */
import type { Level } from "../src/lib/levels/levels";
import { generateWordThief } from "../src/lib/duel/wordThief.server";
import { gradeThiefLog } from "../src/lib/duel/standard/wordThief.server";
import { THIEF_KIT_LEVELS, thiefKitLog } from "./wordthief-kits";

const arg = (k: string, d: number) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d);
const seeds = arg("seeds", 60);
const from = arg("from", 10000);

export function thiefBands(level: Level, n: number, start: number) {
  const rows: Record<string, { scores: number[]; finished: number; words: number; rejects: number; net: number }> = {};
  for (const kit of THIEF_KIT_LEVELS) rows[kit] = { scores: [], finished: 0, words: 0, rejects: 0, net: 0 };
  for (let s = start; s < start + n; s++) {
    const p = generateWordThief(s, level === "normal" ? null : level);
    for (const kit of THIEF_KIT_LEVELS) {
      const g = gradeThiefLog(p, thiefKitLog(p, kit, s));
      const row = rows[kit]!;
      row.scores.push(g.score);
      if (g.finished) row.finished += 1;
      row.words += g.replay.bank.length;
      row.rejects += g.replay.rejects;
      row.net += g.replay.net;
    }
  }
  return rows;
}

if (import.meta.main) {
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    console.log(`\nWord Thief (Word), ${level}, ${seeds} fresh seeds from ${from}`);
    const rows = thiefBands(level, seeds, from);
    for (const [kit, r] of Object.entries(rows)) {
      const s = [...r.scores].sort((a, b) => a - b);
      const q = (f: number) => s[Math.min(s.length - 1, Math.floor(f * s.length))]!;
      console.log(
        `${kit.padEnd(8)} min ${String(s[0]).padStart(3)}  p25 ${String(q(0.25)).padStart(3)}  median ${String(q(0.5)).padStart(3)}  p75 ${String(q(0.75)).padStart(3)}  max ${String(s[s.length - 1]).padStart(3)}  finished ${String(Math.round((100 * r.finished) / seeds)).padStart(3)} %  mean words ${(r.words / seeds).toFixed(1)}, rejected ${(r.rejects / seeds).toFixed(1)}, net ${(r.net / seeds).toFixed(1)}`,
      );
    }
  }
}
