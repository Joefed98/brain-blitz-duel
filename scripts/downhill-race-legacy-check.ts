/**
 * downhill-race-legacy-check: every Downhill round dealt before the race (downhillRev 5, 31 Dec 2026) replays exactly as it did. The runs were
 * recorded on the batch before the change (scripts/fixtures/downhill-race-legacy.json.gz, written once by downhill-race-legacy-record.ts at
 * e7e7076d3): downhillRev 1, 2, 3 and 4 at all four levels, scripted and flawless. Each must give the same dealt course, the same skier on
 * every tick, the same final state, the same score and the same whole grade (CLAUDE.md rule 2).
 *
 *   bun scripts/downhill-race-legacy-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { LEGACY_REVS, legacyOutcome, RUNS_A_LEVEL, type LegacyRun } from "./downhill-race-legacy-lib";

const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/downhill-race-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: LegacyRun[] };
let fails = 0;
for (const rev of LEGACY_REVS) {
  const runs = data.runs.filter((r) => r.rev === rev);
  let bad = 0;
  for (const r of runs) {
    const got = legacyOutcome(r.puzzle, r.answer);
    const off = (["score", "grade", "tick", "course", "way", "end"] as const).filter((k) => got[k] !== r[k]);
    if (off.length && ++bad <= 5) console.log(`FAIL downhillRev ${rev} ${r.level} ${r.label}: ${off.map((k) => `${k} ${got[k]} (was ${r[k]})`).join(", ")}`);
  }
  if (runs.length !== 4 * RUNS_A_LEVEL || runs.filter((r) => r.label === "flawless" && r.score === 200).length !== 8) bad++, console.log(`FAIL downhillRev ${rev}: ${runs.length} recorded runs, not the ${4 * RUNS_A_LEVEL} with eight at 200`);
  fails += bad;
  console.log(`${bad ? "FAIL" : "ok  "} downhillRev ${rev}: ${runs.length - bad}/${runs.length} runs the same on every tick`);
}
console.log(`${fails ? "FAIL" : "PASS"} downhill-race-legacy-check: ${data.runs.length - fails}/${data.runs.length} runs replay identically (${data.recorded})`);
if (fails) process.exit(1);
