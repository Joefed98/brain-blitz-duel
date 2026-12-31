/**
 * hoverSkim-legacy-check: every Hover round from before hoverRev 17 replays and scores exactly as it did. 288 rounds on every older stamp
 * (hoverRev 1 to 15 at every level, 16 clean, scruffy and wild on dealt courses) were graded by the code before hoverRev 17
 * (4ef846276, scripts/hoverSkim-legacy-record.ts); each is graded again here and must match whole: score, verdict and every stored detail.
 *
 *   bun scripts/hoverSkim-legacy-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { legacyGrade } from "./hoverSkim-legacy-record";

const rows = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/hoverSkim-legacy.json.gz", import.meta.url))).toString()) as { puzzle: { hoverRev?: number; level?: string; seed: number }; answer: string; graded: { score: number } }[];
const loud = [console.error, console.warn] as const;
console.error = console.warn = () => {};
const wrong = rows.filter((r) => JSON.stringify(legacyGrade(r.puzzle, r.answer)) !== JSON.stringify(r.graded));
[console.error, console.warn] = loud;
const revs = new Set(rows.map((r) => r.puzzle.hoverRev ?? 1));
for (const r of wrong.slice(0, 20)) console.log(`FAIL hoverRev ${r.puzzle.hoverRev ?? 1} ${r.puzzle.level ?? "normal"} seed ${r.puzzle.seed}: stored ${r.graded.score}, now ${(legacyGrade(r.puzzle, r.answer) as { score: number }).score}`);
if (rows.length !== 288 || revs.size !== 16 || wrong.length) {
  console.log(`hoverSkim-legacy-check: FAIL (${wrong.length} of ${rows.length} rounds differ, ${revs.size} stamps)`);
  process.exit(1);
}
console.log(`hoverSkim-legacy-check: PASS, ${rows.length} rounds on ${revs.size} older stamps grade exactly as before`);
