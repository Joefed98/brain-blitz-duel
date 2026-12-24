/**
 * Games audit, Dec 2026 (report only; not a check): does the reveal's breakdown add up to the stored score without an
 * unexplained row? For every live game and level, 3 real deals (level-tune.ts's dealAt), each played by the average and
 * strong players (the same players as games-figures.ts) and graded by the server's code; the stored reveal lines
 * (extra.reveal.lines) are read through the reveal's own breakdownRows (src/lib/duel/revealBreakdown.ts). A row the
 * reveal adds only to make the parts reach the score ("Penalties" with no penalty line stored, or "Adjustment") is
 * counted, with the stored lines, as a run whose breakdown does not explain its score. Games with no stored reveal
 * lines are listed as such (their reveal draws its score line elsewhere).
 *   bun scripts/audit-dec-2026/games-breakdown.ts <game…> [--out=<json>]
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { writeFileSync } from "node:fs";
import { breakdownRows } from "../../src/lib/duel/revealBreakdown";
import { scorePartsText, storedScoreParts } from "../../src/lib/duel/puzzleScoreRev";
import { levelsOf } from "../../src/lib/levels/gameLevels";
import { dealAt } from "../level-tune";
import { gradeRun } from "./games-play";

const args = process.argv.slice(2);
const out = args.find((a) => a.startsWith("--out="))?.slice(6);
const games = args.filter((a) => !a.startsWith("--"));
const rows: any[] = [];
for (const type of games) {
  for (const level of levelsOf(type)) {
    for (let n = 0; n < 3; n++) {
      for (const who of ["average", "strong"] as const) {
        try {
          const p = dealAt(type as any, level, n);
          const g = await gradeRun(p, who, n);
          const lines: string[] = (g.extra as any)?.reveal?.lines ?? [];
          const br = lines.length ? breakdownRows(lines, g.score) : [];
          // Puzzles: the one score line from the stored parts (scorePartsText, puzzleScoreRev.ts): base + efficiency + speed.
          const parts = storedScoreParts(g.extra as any);
          const partsSum = parts ? (parts.kind === "partial" ? parts.base : parts.base + (parts.efficiency ?? 0) + (parts.speed ?? 0)) : null;
          const odd = br.filter((r) => r.kind === "adjust" && (r.name === "Adjustment" || (r.name === "Penalties" && !lines.some((l) => /^Penalty|^Cost/.test(l)))));
          if (parts && partsSum !== g.score) odd.push({ kind: "adjust", name: `score line ${scorePartsText(parts)} = ${partsSum}`, points: g.score - partsSum!, line: "", detail: null, max: null });
          rows.push({ type, level, n, who, score: g.score, lines: lines.length, parts: parts ? scorePartsText(parts) : null, odd: odd.map((r) => `${r.name} ${r.points}`), stored: odd.length ? lines : undefined });
          if (odd.length) console.log(`${type} ${level} ${n} ${who} score ${g.score}: ${odd.map((r) => `${r.name} ${r.points}`).join("; ")} | ${lines.join(" / ").slice(0, 300)}`);
        } catch (e) {
          rows.push({ type, level, n, who, error: String((e as Error).message).slice(0, 200) });
          console.log(`${type} ${level} ${n} ${who} ERROR ${String((e as Error).message).slice(0, 160)}`);
        }
      }
    }
  }
  const mine = rows.filter((r) => r.type === type);
  console.log(`${type}: runs ${mine.length}, with reveal lines ${mine.filter((r) => r.lines).length}, with a score line ${mine.filter((r) => r.parts).length}, unexplained ${mine.filter((r) => r.odd?.length).length}, errors ${mine.filter((r) => r.error).length}`);
}
if (out) writeFileSync(out, JSON.stringify(rows, null, 1));
