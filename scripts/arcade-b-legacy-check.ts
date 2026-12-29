/**
 * arcade-b-legacy-check: every run recorded on the gameplay batch before "Game changes, Arcade B" (26 Dec 2026;
 * scripts/fixtures/arcade-b-legacy.json.gz, written by scripts/arcade-b-legacy-record.ts at 580bb7ee) replays through
 * today's server grade to the identical score, end tick and final state: Curl Champ curlRev 7, Downhill downhillRev 3,
 * Home Run homerunRev 9, Rainbow Bridge inkRev 19 and Mahjong Solitaire mahjongRev 6 at all four levels (CLAUDE.md rule 2).
 *
 *   bun scripts/arcade-b-legacy-check.ts [--type=<game id>]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { ARCADE_B_BEFORE, ARCADE_B_TYPES, arcadeBOutcome, RUNS_A_LEVEL, type ArcadeBRun } from "./arcade-b-legacy-lib";

const only = process.argv.find((a) => a.startsWith("--type="))?.slice(7);
const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/arcade-b-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: ArcadeBRun[] };
let fails = 0;
let ran = 0;
for (const type of ARCADE_B_TYPES) {
  if (only && type !== only) continue;
  const runs = data.runs.filter((r) => r.type === type);
  const [field, rev] = ARCADE_B_BEFORE[type];
  let bad = 0;
  for (const r of runs) {
    ran++;
    const got = arcadeBOutcome(r.puzzle, r.answer);
    if (got.score === r.score && got.tick === r.tick && got.hash === r.hash && (r.puzzle as unknown as Record<string, unknown>)[field] === rev) continue;
    if (++bad <= 5) console.log(`FAIL ${type} ${r.level} ${r.label}: score ${got.score} (was ${r.score}), tick ${got.tick} (was ${r.tick}), state ${got.hash === r.hash ? "same" : "differs"}`);
  }
  if (runs.length !== 4 * RUNS_A_LEVEL || runs.filter((r) => r.label === "flawless" && r.score === 200).length !== 8) bad++, console.log(`FAIL ${type}: ${runs.length} recorded runs, not the ${4 * RUNS_A_LEVEL} with eight at 200`);
  fails += bad;
  console.log(`${bad ? "FAIL" : "ok  "} ${type} ${field} ${rev}: ${runs.length - bad}/${runs.length}`);
}
console.log(`${fails ? "FAIL" : "PASS"} arcade-b-legacy-check: ${ran - fails}/${ran} runs replay identically (${data.recorded})`);
if (fails) process.exit(1);
