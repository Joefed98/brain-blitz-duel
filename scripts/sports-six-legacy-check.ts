/**
 * sports-six-legacy-check (22 Dec 2026, the agreed Sports gameplay decisions): every case in
 * scripts/fixtures/sports-six-dec-2026-legacy.json.gz, recorded on main before Home Run, Crazy Golf, Cue Ball, Puck Rush,
 * Apex and Slipstream took their new stamps (scripts/sports-six-legacy-record.ts), regrades to the same score, verdict
 * and stored parts: every stamp dealt before must replay and score exactly as before (CLAUDE.md rule 2).
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { partsOf, SPORTS_SIX, type SportsSixCase } from "./sports-six-legacy-record";

// Runs with no input log no checkpoints of their own: the replay's desync notes are not this check's business.
console.warn = () => {};

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const cases = (JSON.parse(gunzipSync(readFileSync("scripts/fixtures/sports-six-dec-2026-legacy.json.gz")).toString("utf8")) as SportsSixCase[]).filter((c) => !only.length || only.includes(c.type));
let failed = 0;
const byType = new Map<string, number>();
for (const c of cases) {
  const g = gradeAnswer(c.puzzle, c.answer, c.ms);
  const same = g.score === c.score && g.isCorrect === c.isCorrect && JSON.stringify(partsOf(g.extra)) === JSON.stringify(c.parts);
  if (!same) {
    failed++;
    if (failed <= 10) console.log(`FAIL ${c.type} (${c.source}): ${c.score}/${c.isCorrect} → ${g.score}/${g.isCorrect}`);
  }
  byType.set(c.type, (byType.get(c.type) ?? 0) + 1);
}
const ok = failed === 0 && (only.length ? only : [...SPORTS_SIX]).every((t) => (byType.get(t) ?? 0) >= 20);
console.log(`sports-six-legacy-check: ${cases.length} cases (${[...byType].map(([t, n]) => `${t} ${n}`).join(", ")}), ${failed} changed`);
console.log(ok ? "PASS" : "FAIL");
process.exit(ok ? 0 : 1);
