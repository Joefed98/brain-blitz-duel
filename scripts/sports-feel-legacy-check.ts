/**
 * sports-feel-legacy-check: every run recorded on main before "Sports feel" (30 Dec 2026;
 * scripts/fixtures/sports-feel-legacy.json.gz, written by scripts/sports-feel-legacy-record.ts at b6cdac58) replays through
 * today's server grade to the identical score, end tick and final state: Flightpath bullRev 11, Top Bins freekickRev 10,
 * Curl Champ curlRev 8 and Ringer alleyRollRev 4 at all four levels (CLAUDE.md rule 2).
 *
 *   bun scripts/sports-feel-legacy-check.ts [--type=<game id>]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { FEEL_BEFORE, FEEL_TYPES, feelOutcome, RUNS_A_LEVEL, type FeelRun } from "./sports-feel-legacy-lib";

const only = process.argv.find((a) => a.startsWith("--type="))?.slice(7);
const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/sports-feel-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: FeelRun[] };
let fails = 0;
let ran = 0;
for (const type of FEEL_TYPES) {
  if (only && type !== only) continue;
  const runs = data.runs.filter((r) => r.type === type);
  const [field, rev] = FEEL_BEFORE[type];
  let bad = 0;
  for (const r of runs) {
    ran++;
    const got = feelOutcome(r.puzzle, r.answer);
    if (got.score === r.score && got.tick === r.tick && got.hash === r.hash && (r.puzzle as unknown as Record<string, unknown>)[field] === rev) continue;
    if (++bad <= 5) console.log(`FAIL ${type} ${r.level} ${r.label}: score ${got.score} (was ${r.score}), tick ${got.tick} (was ${r.tick}), state ${got.hash === r.hash ? "same" : "differs"}`);
  }
  if (runs.length !== 4 * RUNS_A_LEVEL || runs.filter((r) => r.label === "flawless" && r.score === 200).length !== 8) bad++, console.log(`FAIL ${type}: ${runs.length} recorded runs, not the ${4 * RUNS_A_LEVEL} with eight at 200`);
  fails += bad;
  console.log(`${bad ? "FAIL" : "ok  "} ${type} ${field} ${rev}: ${runs.length - bad}/${runs.length}`);
}
console.log(`${fails ? "FAIL" : "PASS"} sports-feel-legacy-check: ${ran - fails}/${ran} runs replay identically (${data.recorded})`);
if (fails) process.exit(1);
