/**
 * Charge & Bank's rounds on the stamps before bankRev 4 (1 Jan 2027). scripts/fixtures/chargebank4-legacy.json.gz was recorded on
 * claude/batch-dec30 at 58b61cd2a, before this stamp existed; here every run goes through this code: the phone writes the same
 * log, the server gives the same score and flag, the run ends in the same state and the reveal draws the same minute. Rooms
 * dealt under the era pin are the puzzles they were.
 *
 *   bun scripts/chargebank4-legacy-check.ts
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { entryV3 as entry } from "./arcade-standard/chargebank";
import { fidgetEvents, LEGACY_FIDGETS, LEGACY_LEVELS, LEGACY_REVS, LEGACY_ROOMS, legacyRun, strongEvents, type LegacyFixture } from "./chargebank4-legacy-lib";

console.error = () => {};
console.warn = () => {};
const was = JSON.parse(gunzipSync(readFileSync("scripts/fixtures/chargebank4-legacy.json.gz")).toString("utf8")) as LegacyFixture;
const failures: string[] = [];
let checks = 0;
const ok = (cond: boolean, label: string): void => {
  checks++;
  if (!cond) failures.push(label);
};
const at = (r: { rev: number; level: string; seed: number; kind: string }) => `bankRev ${r.rev}, ${r.level}, seed ${r.seed}, ${r.kind}`;

ok(was.runs.length === LEGACY_REVS.length * LEGACY_LEVELS.length * (6 + LEGACY_FIDGETS + 1) && was.rooms.length === LEGACY_LEVELS.length * LEGACY_ROOMS, `the recording is whole (${was.runs.length} runs, ${was.rooms.length} rooms)`);
ok(LEGACY_REVS.every((rev) => was.runs.some((r) => r.rev === rev && r.score === 200) && was.runs.some((r) => r.rev === rev && r.score > 0 && r.score < 200) && was.runs.some((r) => r.rev === rev && r.score === 0)), "each stamp's runs reach 200, 0 and something between");

// The same presses, worked out again on this code.
const seeds = new Map(LEGACY_LEVELS.map((level) => [level, was.rooms.filter((r) => r.level === level).slice(0, 3).map((r) => (JSON.parse(r.puzzle) as { seed: number }).seed)]));
const again = LEGACY_LEVELS.flatMap((level) => LEGACY_REVS.flatMap((rev) => {
  const out = [];
  for (const seed of seeds.get(level)!) {
    const strong = strongEvents(rev, level, seed);
    out.push(legacyRun(rev, level, seed, "strong", strong));
    let last = 0;
    out.push(legacyRun(rev, level, seed, "a little off", strong.map((e, i) => ({ ...e, t: Math.min(3600, (last = Math.max(last + 1, e.t + (i % 5 === 4 ? 6 : 0)))) }))));
  }
  for (let n = 0; n < LEGACY_FIDGETS; n++) out.push(legacyRun(rev, level, 90_001 + n * 7, "at random", fidgetEvents(rev * 1000 + n)));
  out.push(legacyRun(rev, level, 77, "no press", []));
  return out;
}));
was.runs.forEach((r, i) => {
  const now = again[i]!;
  ok(now.raw === r.raw, `${at(r)}: the phone writes the same log`);
  ok(now.score === r.score && now.flagged === r.flagged, `${at(r)}: ${now.score}${now.flagged ? " flagged" : ""}, was ${r.score}${r.flagged ? " flagged" : ""}`);
  ok(now.end === r.end, `${at(r)}: ends in the same state`);
  ok(now.reveal === r.reveal, `${at(r)}: the reveal draws the same minute`);
});
for (const r of was.rooms) {
  // (Any pin leaves `noRunZero` off: that one is stamped on live deals only, noRun.ts.)
  const dealt = JSON.stringify(withSeededRandom(r.room, () => generatePuzzle("chargebank", r.level === "normal" ? {} : { level: r.level }, { pins: ["chargebankPreCatch"] })));
  const before = { ...(JSON.parse(r.puzzle) as Record<string, unknown>) };
  delete before["noRunZero"];
  ok(dealt === JSON.stringify(before), `room ${r.room}, ${r.level}: dealt ${dealt}, was ${r.puzzle}`);
}

// bankRev 3's entry on the scoring standard, as arcade-standard-check ran it while rooms dealt it.
{
  const perfect = await entry.perfect();
  ok(perfect.length === 8 && perfect.every((p) => p.score === 200), `bankRev 3: its proved runs still score 200 (${perfect.map((p) => p.score).join(", ")})`);
  for (const p of (await entry.played?.()) ?? []) ok(p.score === p.want, `bankRev 3: ${p.label} scores ${p.want} (got ${p.score})`);
  for (const p of (await entry.idle?.()) ?? []) ok(p.score === 0, `bankRev 3: ${p.label} scores 0 (got ${p.score})`);
  const { fullAt, at: upTo, parts } = entry.core!;
  let line = true;
  for (let v = 0; v <= fullAt + 3; v += v < 50 || v > fullAt - 50 ? 1 : 37) if (parts(upTo(v))![0]!.points !== Math.floor((200 * Math.min(v, fullAt)) / fullAt)) line = false;
  ok(line, `bankRev 3: a straight line to 200 at ${fullAt}`);
  await entry.extra?.(ok);
}

if (failures.length) {
  for (const f of failures.slice(0, 40)) console.log(`  - ${f}`);
  console.log(`FAIL chargebank4-legacy-check: ${failures.length} of ${checks} checks failed`);
  process.exit(1);
}
console.log(`PASS chargebank4-legacy-check: ${checks} checks (${was.runs.length} runs, ${was.rooms.length} rooms)`);
