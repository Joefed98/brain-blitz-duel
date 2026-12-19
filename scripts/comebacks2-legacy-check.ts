/**
 * comebacks2-legacy-check (18 Dec 2026, comebacks build 2): every case in scripts/fixtures/comebacks-dec-2026-legacy.json.gz,
 * recorded on main before Ball Tracker, Turntable, Top Bins and Home Run took their new stamps
 * (scripts/comebacks2-legacy-record.ts), regrades to the same score, verdict and stored parts. Older stamps of the four
 * games must grade exactly as before (CLAUDE.md rule 2). The arcade games' older stamps are also replayed run by run by
 * arcade-self-replay-check and replay-check.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import type { ComebackCase } from "./comebacks2-legacy-record";

const cases = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/comebacks-dec-2026-legacy.json.gz")).toString("utf8")) as ComebackCase[];
let failed = 0;
const byType = new Map<string, number>();
for (const c of cases) {
  const g = gradeAnswer(c.puzzle, c.answer, c.ms);
  const parts = (g.extra as { parts?: unknown } | null)?.parts ?? null;
  const same = g.score === c.score && g.isCorrect === c.isCorrect && JSON.stringify(parts) === JSON.stringify(c.parts);
  if (!same) {
    failed++;
    if (failed <= 10) console.log(`FAIL ${c.type} (${c.source}): ${c.score}/${c.isCorrect} → ${g.score}/${g.isCorrect}`);
  }
  byType.set(c.type, (byType.get(c.type) ?? 0) + 1);
}
const ok = failed === 0 && cases.length >= 400 && ["balltrack", "rings", "freekick", "homerun"].every((t) => (byType.get(t) ?? 0) >= 20);
console.log(`comebacks2-legacy-check: ${cases.length} cases (${[...byType].map(([t, n]) => `${t} ${n}`).join(", ")}), ${failed} changed`);
console.log(ok ? "PASS" : "FAIL");
process.exit(ok ? 0 : 1);
