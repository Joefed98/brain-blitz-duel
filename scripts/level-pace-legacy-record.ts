/**
 * Records scripts/fixtures/level-pace-legacy.json.gz on the tree before the level pace (level-pace-legacy-lib.ts). Run once,
 * 2 Jan 2027, on claude/batch-dec30 17106d824; it refuses to write over the record.
 *   bun scripts/level-pace-legacy-record.ts [--part=k/n --out=file]   then   --join=file,file…
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { LEGACY_CELLS, LEGACY_FIXTURE, LEGACY_SEEDS, recordCase } from "./level-pace-legacy-lib";

const opt = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
if (existsSync(LEGACY_FIXTURE)) throw new Error("the record exists: it is the older rounds' proof and is never written again");
const join = opt("join");
if (join) {
  const all = join.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as { type: string; level: string; n: number }[]);
  const order = new Map(LEGACY_CELLS.map((c, i) => [`${c.type}:${c.level}`, i]));
  all.sort((a, b) => order.get(`${a.type}:${a.level}`)! - order.get(`${b.type}:${b.level}`)! || a.n - b.n);
  writeFileSync(LEGACY_FIXTURE, gzipSync(JSON.stringify(all), { level: 9 }));
  console.log(`${all.length} deals recorded`);
} else {
  const [k, n] = (opt("part") ?? "1/1").split("/").map(Number) as [number, number];
  const mine = LEGACY_CELLS.filter((_, i) => i % n === k - 1);
  writeFileSync(opt("out")!, JSON.stringify(mine.flatMap(({ type, level }) => LEGACY_SEEDS.map((seed) => recordCase(type, level, seed)))));
}
