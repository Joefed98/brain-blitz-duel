/**
 * downhill-steps-legacy-check: Downhill's race was given real steps between its levels on downhillRev 6 (2 Jan 2027). Every downhillRev 5 run
 * recorded before it (scripts/fixtures/downhill-steps-legacy.json.gz, written once by downhill-steps-legacy-record.ts: proved best runs, the
 * three computer players and scripted thumbs, at every level) must give the same dealt mountain, the same skier on every tick, the same
 * final state, the same score and the same whole grade (CLAUDE.md rule 2).
 *
 *   bun scripts/downhill-steps-legacy-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { legacyOutcome, type LegacyRun } from "./downhill-race-legacy-lib";

const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/downhill-steps-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: LegacyRun[] };
let fails = 0;
for (const r of data.runs) {
  const got = legacyOutcome(r.puzzle, r.answer);
  const off = (["score", "grade", "tick", "course", "way", "end"] as const).filter((k) => got[k] !== r[k]);
  if (off.length) fails++, console.log(`FAIL downhillRev ${r.rev} ${r.level} ${r.label}: ${off.map((k) => `${k} ${got[k]} (was ${r[k]})`).join(", ")}`);
}
if (data.runs.length !== 64 || data.runs.filter((r) => r.label === "proved" && r.score === 200).length !== 24) fails++, console.log(`FAIL ${data.runs.length} recorded runs, not 64 with the 24 proved ones at 200`);
console.log(`${fails ? "FAIL" : "PASS"} downhill-steps-legacy-check: ${data.runs.length - fails}/${data.runs.length} runs replay identically (${data.recorded})`);
if (fails) process.exit(1);
