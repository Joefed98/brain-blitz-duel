// bun scripts/strategy-redesign-pack.ts <jsonl parts from strategy-redesign-deals.ts...>
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const seeds: Record<string, Record<string, number[]>> = { bubble: {}, inkbridge: {} };
const layouts: Record<string, unknown> = {};
const witnesses = [];
for (const file of process.argv.slice(2)) {
  for (const row of readFileSync(file, "utf8").trim().split("\n")) {
    const { type, seed, level, events, layout } = JSON.parse(row);
    const name = level ?? "normal";
    const list = (seeds[type]![name] ??= []);
    if (list.includes(seed)) throw Error("Duplicate deal");
    list.push(seed);
    if (layout) layouts[name + ":" + seed] = layout;
    witnesses.push({ type, seed, level, events });
  }
}
for (const bank of Object.values(seeds))
  for (const name of ["normal", "easy", "hard", "expert"])
    if (!bank[name]?.length) throw Error(name);
writeFileSync("src/lib/duel/strategyVisualSeeds.json", JSON.stringify(seeds, null, 2) + "\n");
writeFileSync("src/lib/arcade/inkRibbon.json", JSON.stringify(layouts) + "\n");
writeFileSync(
  "scripts/fixtures/strategy-visual-proofs.json.gz",
  gzipSync(JSON.stringify(witnesses)),
);
