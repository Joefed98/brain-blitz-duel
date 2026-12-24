/**
 * sports-2-controls-legacy-check: every run recorded on the December gameplay batch before the Sports 2 controls build
 * (23 Dec 2026; scripts/fixtures/sports-controls-legacy.json.gz, written by scripts/sports-2-controls-legacy-record.ts at
 * 3d55db2c) replays through today's server grade to the identical score, end tick and final state: Swish binRev 11,
 * Top Bins freekickRev 9, Curl Champ curlRev 6 and Downhill downhillRev 2 at all four levels (CLAUDE.md rule 2).
 *
 *   bun scripts/sports-2-controls-legacy-check.ts [--type=<game id>]
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { CONTROLS_TYPES, controlsOutcomeOf, type ControlsLegacyRun } from "./sports-controls-legacy-lib";

const only = process.argv.find((a) => a.startsWith("--type="))?.slice(7);
const data = JSON.parse(gunzipSync(readFileSync(new URL("./fixtures/sports-controls-legacy.json.gz", import.meta.url))).toString()) as { recorded: string; runs: ControlsLegacyRun[] };
let fails = 0;
let ran = 0;
for (const type of CONTROLS_TYPES) {
  if (only && type !== only) continue;
  const runs = data.runs.filter((r) => r.type === type);
  let bad = 0;
  for (const r of runs) {
    ran++;
    const got = controlsOutcomeOf(r.puzzle, r.answer);
    if (got.score === r.score && got.tick === r.tick && got.hash === r.hash) continue;
    if (++bad <= 5) console.log(`FAIL ${type} ${r.level} ${r.label}: score ${got.score} (was ${r.score}), tick ${got.tick} (was ${r.tick}), state ${got.hash === r.hash ? "same" : "differs"}`);
  }
  if (runs.length !== 56 || runs.filter((r) => r.label === "flawless" && r.score === 200).length !== 8) bad++, console.log(`FAIL ${type}: ${runs.length} recorded runs, not the 56 with eight at 200`);
  fails += bad;
  console.log(`${bad ? "FAIL" : "ok  "} ${type}: ${runs.length - bad}/${runs.length}`);
}
console.log(`${fails ? "FAIL" : "PASS"} sports-2-controls-legacy-check: ${ran - fails}/${ran} runs replay identically (${data.recorded})`);
if (fails) process.exit(1);
