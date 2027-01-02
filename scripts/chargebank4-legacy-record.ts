/**
 * Records scripts/fixtures/chargebank4-legacy.json.gz (1 Jan 2027): run once on claude/batch-dec30 at 58b61cd2a, before bankRev 4 (in a
 * checkout of that commit with this script and its lib copied in). Never re-record it on newer code: it is what proves the
 * older stamps replay, score and reveal as they did.
 *
 *   bun scripts/chargebank4-legacy-record.ts <out.json.gz>
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { fidgetEvents, LEGACY_FIDGETS, LEGACY_LEVELS, LEGACY_REVS, LEGACY_ROOMS, legacyRun, strongEvents, type LegacyFixture } from "./chargebank4-legacy-lib";

const out: LegacyFixture = { runs: [], rooms: [] };
for (const level of LEGACY_LEVELS) {
  const dealt = Array.from({ length: LEGACY_ROOMS }, (_, room) => withSeededRandom(5200 + room, () => generatePuzzle("chargebank", (level === "normal" ? undefined : { level }) as never)) as unknown as { seed: number; bankRev: number });
  if (dealt.some((p) => p.bankRev !== 3)) throw new Error("this code no longer deals bankRev 3: record on 58b61cd2a");
  dealt.forEach((p, room) => out.rooms.push({ level, room: 5200 + room, puzzle: JSON.stringify(p) }));
  for (const rev of LEGACY_REVS) {
    for (let n = 0; n < 3; n++) {
      const seed = dealt[n]!.seed;
      const strong = strongEvents(rev, level, seed);
      out.runs.push(legacyRun(rev, level, seed, "strong", strong));
      let last = 0;
      out.runs.push(legacyRun(rev, level, seed, "a little off", strong.map((e, i) => ({ ...e, t: Math.min(3600, (last = Math.max(last + 1, e.t + (i % 5 === 4 ? 6 : 0)))) }))));
    }
    for (let n = 0; n < LEGACY_FIDGETS; n++) out.runs.push(legacyRun(rev, level, 90_001 + n * 7, "at random", fidgetEvents(rev * 1000 + n)));
    out.runs.push(legacyRun(rev, level, 77, "no press", []));
  }
  console.error(level, out.runs.filter((r) => r.level === level).map((r) => `${r.rev}${r.kind[0]}:${r.score}${r.flagged ? "!" : ""}`).join(" "));
}
writeFileSync(process.argv[2]!, gzipSync(JSON.stringify(out), { level: 9 }));
