/**
 * Records scripts/fixtures/logic-agreed-b-legacy.json.gz (run once, on main 73e2e2bc, before any rule changed). It never
 * overwrites the fixture: the recording is the proof that older rounds still deal and score as they did.
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { LEGACY_FIXTURE, recordLegacy } from "./logic-agreed-b-legacy-lib";

if (existsSync(LEGACY_FIXTURE)) {
  console.log("The fixture exists; it is never recorded again.");
  process.exit(1);
}
const deals = recordLegacy();
writeFileSync(LEGACY_FIXTURE, gzipSync(JSON.stringify(deals), { level: 9 }));
const by: Record<string, number[]> = {};
for (const d of deals) (by[`${d.type} ${d.level}`] ??= []).push(...d.answers.filter((a) => a.received === null).map((a) => a.score));
for (const [k, v] of Object.entries(by)) console.log(k, v.slice(0, 9).join(" "));
console.log(`${deals.length} deals, ${deals.reduce((n, d) => n + d.answers.length, 0)} answers`);
