/**
 * The eight action-feel games on every stamp dealt before 30 Dec 2026: the runs recorded on main's code (action-feel-legacy-record.ts)
 * replay here to the same stored string (checkpoints included), server score, flag and final state, and actionPreFeel deals the
 * stamps main dealt.
 *
 *   bun scripts/action-feel-legacy-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { decodeInputEvents } from "../src/lib/arcade/engine";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { LEGACY_LEVELS, LEGACY_REVS, legacyRun, type LegacyRun } from "./action-feel-legacy-lib";

const stored = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/action-feel-legacy.json.gz")).toString()) as LegacyRun[];
const failures: string[] = [];
let checks = 0;
const ok = (cond: unknown, label: string) => {
  checks++;
  if (!cond) failures.push(label);
};
const PART = /^--part=(\d+)\/(\d+)$/.exec(process.argv[2] ?? "");
for (const [i, [type, { field, revs }]] of Object.entries(LEGACY_REVS).entries()) {
  if (PART && i % Number(PART[2]) !== Number(PART[1]) - 1) continue;
  const runs = stored.filter((r) => r.type === type);
  for (const r of runs) {
    const now = legacyRun(type, r.rev, r.level, r.seed, r.kind, decodeInputEvents(r.raw.split("|")[2]!));
    const at = `${type} ${field} ${r.rev} ${r.level} seed ${r.seed} (${r.kind})`;
    ok(now.raw === r.raw, `${at}: the phone's run string is the same, checkpoints and all`);
    ok(now.score === r.score && now.flagged === r.flagged, `${at}: scores ${r.score}${r.flagged ? " flagged" : ""} as recorded (${now.score}${now.flagged ? " flagged" : ""})`);
    ok(now.end === r.end, `${at}: ends in the recorded state`);
  }
  for (const rev of revs) ok(runs.some((r) => r.rev === rev), `${type}: a run on ${field} ${rev}`);
  ok(runs.filter((r) => r.rev === revs.at(-1) && r.kind === "plan" && r.score === 200).length >= 7, `${type}: full runs among them`);
  for (const level of LEGACY_LEVELS)
    for (let n = 0; n < 2; n++) {
      const opts = level === "normal" ? undefined : { level };
      const p = withSeededRandom(4100 + n, () => withDealOptions({ pins: ["actionPreFeel"] }, () => generatePuzzle(type as never, opts as never))) as unknown as Record<string, number>;
      const was = runs.find((r) => r.level === level && r.rev === revs.at(-1) && r.kind === "plan" && r.seed === p["seed"]);
      ok(p[field] === revs.at(-1) && was, `${type} ${level} ${n}: actionPreFeel deals ${field} ${revs.at(-1)} on the seed main dealt`);
    }
  console.log(`  ${type}: ${runs.length} runs on ${field} ${revs.join(", ")}`);
}
if (failures.length) {
  for (const f of failures.slice(0, 40)) console.error(`FAIL ${f}`);
  console.error(`action-feel-legacy-check: FAIL (${failures.length} of ${checks})`);
  process.exit(1);
}
console.log(`PASS action-feel-legacy-check: ${checks} checks on ${stored.length} runs`);
