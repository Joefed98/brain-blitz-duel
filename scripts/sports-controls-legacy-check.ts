/**
 * sports-controls-legacy-check (23 Dec 2026, the new controls): every case in
 * scripts/fixtures/sports-controls-dec-2026-legacy.json.gz, recorded on the gameplay batch before Puck Rush, Home Run,
 * Crazy Golf and Cue Ball took their new stamps (scripts/sports-controls-legacy-record.ts), regrades to the same score,
 * verdict and stored parts: puckRev 2, homerunRev 8, golfRev 6 and poolRev 8 replay and score exactly as before
 * (CLAUDE.md rule 2). The stamps before those are sports-six-legacy-check's.
 *
 *   bun scripts/sports-controls-legacy-check.ts [type …]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { partsOf, type SportsSixCase } from "./sports-six-legacy-record";
import { RECORDED, SPORTS_CONTROLS } from "./sports-controls-legacy-record";

// The wild runs' repaired logs warn as they replay: not this check's business.
console.warn = () => {};

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const all = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/sports-controls-dec-2026-legacy.json.gz")).toString("utf8")) as SportsSixCase[];
let failed = 0;
const say = (line: string) => void (++failed <= 10 && console.log(`FAIL ${line}`));
for (const type of SPORTS_CONTROLS.filter((t) => !only.length || only.includes(t))) {
  const cases = all.filter((c) => c.type === type);
  const { field, rev } = RECORDED[type];
  if (cases.length < 28 || cases.filter((c) => c.score === 200).length < 12) say(`${type}: the recorded runs are missing (${cases.length})`);
  for (const c of cases) {
    if ((c.puzzle as unknown as Record<string, unknown>)[field] !== rev) say(`${type} (${c.source}): not on ${field} ${rev}`);
    const g = gradeAnswer(c.puzzle, c.answer, c.ms);
    if (g.score !== c.score || g.isCorrect !== c.isCorrect || JSON.stringify(partsOf(g.extra)) !== JSON.stringify(c.parts)) say(`${type} (${c.source}): ${c.score}/${c.isCorrect} → ${g.score}/${g.isCorrect}`);
  }
  console.log(`${type}: ${cases.length} ${field} ${rev} runs regraded`);
}
console.log(failed ? `FAIL sports-controls-legacy-check: ${failed} changed` : "PASS sports-controls-legacy-check: every recorded run scores exactly as before");
process.exit(failed ? 1 : 0);
