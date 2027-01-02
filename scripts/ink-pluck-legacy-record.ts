/**
 * Records scripts/fixtures/ink-pluck-legacy.json.gz (1 Jan 2027): run once on the code before inkRev 22 (58b61cd2a, in a
 * checkout of that commit with this script and its lib copied in). Never re-record it on newer code: it is what proves the
 * older Rainbow Bridge stamps deal, replay and score as they did.
 *
 *   bun scripts/ink-pluck-legacy-record.ts <out.json.gz>
 */
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { inkOldDeals, inkOldRuns, INK_OLD_REVS, type InkOld } from "./ink-pluck-legacy-lib";

const live = (generatePuzzle("inkbridge") as unknown as { inkRev: number }).inkRev;
if (live !== 21) throw new Error(`this code deals inkRev ${live}, not 21; record on 58b61cd2a`);
// Three processes at once: a share of the stamps each, and the deals.
const share = process.argv.find((a) => a.startsWith("--share="))?.slice(8);
if (share) {
  const out: Partial<InkOld> = share === "deals" ? { deals: inkOldDeals([]) } : { runs: INK_OLD_REVS.filter((_, i) => i % 3 === Number(share)).flatMap((rev) => inkOldRuns(rev)) };
  writeFileSync(`${process.argv[2]}.${share}`, JSON.stringify(out));
  process.exit(0);
}
const shares = ["0", "1", "2", "deals"], parts: Partial<InkOld>[] = [];
const done = await Promise.all(shares.map((n) => Bun.spawn(["bun", import.meta.path, process.argv[2]!, `--share=${n}`], { stdout: "inherit", stderr: "inherit" }).exited));
if (done.some((code) => code)) throw new Error("a share failed");
for (const n of shares) {
  parts.push(JSON.parse(readFileSync(`${process.argv[2]}.${n}`, "utf8")) as Partial<InkOld>);
  unlinkSync(`${process.argv[2]}.${n}`);
}
const runs = parts.flatMap((p) => p.runs ?? []).sort((a, b) => a.rev - b.rev);
for (const rev of INK_OLD_REVS) console.log(rev, runs.filter((r) => r.rev === rev).map((r) => `${r.level[0]}${r.kind[0]}:${r.score}${r.flagged ? "!" : ""}`).join(" "));
writeFileSync(process.argv[2]!, gzipSync(JSON.stringify({ runs, deals: parts[3]!.deals! } satisfies InkOld), { level: 9 }));
