/**
 * sports-gameplay-legacy-check: every run recorded on main before the Arcade · Sports gameplay build (22 Dec 2026;
 * scripts/fixtures/sports-gameplay-legacy.json.gz, written by scripts/sports-gameplay-legacy-record.ts at 73e2e2bc)
 * replays through today's server grade to the identical score, end tick and final state: the stamps rooms dealt until
 * then, at all four levels (CLAUDE.md rule 2: older stamps replay and score exactly as before).
 *
 *   bun scripts/sports-gameplay-legacy-check.ts [--type=<game id>]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { SPORTS_TYPES, outcomeOf, type LegacyRun } from "./sports-gameplay-legacy-lib";

const only = process.argv.find((a) => a.startsWith("--type="))?.slice(7);
const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/sports-gameplay-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: LegacyRun[] };
let fails = 0;
let ran = 0;
for (const type of SPORTS_TYPES) {
  if (only && type !== only) continue;
  const runs = data.runs.filter((r) => r.type === type);
  let bad = 0;
  for (const r of runs) {
    ran++;
    const got = outcomeOf(r.puzzle, r.answer);
    if (got.score === r.score && got.tick === r.tick && got.hash === r.hash) continue;
    if (++bad <= 5) console.log(`FAIL ${type} ${r.level} ${r.label}: score ${got.score} (was ${r.score}), tick ${got.tick} (was ${r.tick}), state ${got.hash === r.hash ? "same" : "differs"}`);
  }
  if (runs.length < 48) bad++, console.log(`FAIL ${type}: only ${runs.length} recorded runs`);
  fails += bad;
  console.log(`${bad ? "FAIL" : "ok  "} ${type}: ${runs.length - bad}/${runs.length}`);
}
console.log(`${fails ? "FAIL" : "PASS"} sports-gameplay-legacy-check: ${ran - fails}/${ran} runs replay identically (${data.recorded})`);
if (fails) process.exit(1);
