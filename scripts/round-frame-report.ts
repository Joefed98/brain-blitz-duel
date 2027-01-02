/** bun scripts/round-frame-report.ts before.ndjson [after.ndjson] > report.md */
import { readFileSync } from "node:fs";
import { ACTIVE_PUZZLE_TYPES, puzzleName } from "../src/lib/duel/catalogue";

interface Sample {
  id: string;
  rate: number;
  mean: number;
  p95: number;
  worst: number;
  drops: number;
  tasks: number;
  heap: number;
  taps: number[];
  playing: number;
}
function load(path: string) {
  const rows = new Map<string, Sample>();
  for (const line of readFileSync(path, "utf8").split("\n").filter(Boolean)) {
    const r: Sample = JSON.parse(line);
    rows.set(r.id + r.rate, r);
  }
  return rows;
}
const [before, after] = process.argv.slice(2).map(load);
const keys = ACTIVE_PUZZLE_TYPES.flatMap((id) =>
  [4, 6].map((rate) => ({ id, rate, key: id + rate })),
);
keys.sort((a, b) => (before.get(b.key)?.mean ?? 0) - (before.get(a.key)?.mean ?? 0));
console.log("# Round frame times");
console.log(
  "\nChromium, 390×844 touch viewport, DPR 1, software rendering. Local production Practice, fresh context, same seed. From countdown to board hold or scoring. Times in ms except play duration. Three concurrent pages share four CPU cores. This is a browser comparison only.",
);
console.log(
  "\nDrops estimate skipped 60 Hz intervals from animation frame timestamps. Long tasks take at least 50 ms. Heap is the change in live JS allocation in MiB without forced collection. Tap is median pointerdown to next presentation from Chromium Event Timing (16 ms reporting floor, 8 ms rounding). It can include unrelated motion. A dash means no sample. The pace standard fails means above 33.4 ms. Individual games may have stricter limits.",
);
for (const [name, rows] of [
  ["Before", before],
  ["After", after],
] as const) {
  if (!rows) continue;
  const present = keys.flatMap(({ key }) => (rows.has(key) ? [rows.get(key)!] : []));
  console.log(
    "\n" +
      name +
      " — " +
      present.length +
      " of " +
      keys.length +
      " runs recorded, " +
      present.filter((r) => r.mean > 33.4).length +
      " above 33.4 ms.",
  );
}
if (after) console.log("\nEach cell reads before → after.");
console.log(
  "\n|Game|CPU|Mean|p95|Worst|Drops|Long tasks|Δ heap|Tap|Play s|\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
);
function cells(r?: Sample) {
  if (!r) return Array(8).fill("—");
  const t = r.taps.slice().sort((a, b) => a - b);
  return [
    r.mean.toFixed(2),
    r.p95.toFixed(1),
    r.worst.toFixed(1),
    r.drops,
    r.tasks,
    r.heap.toFixed(1),
    t.length ? (t[Math.floor(t.length / 2)] + t[Math.floor((t.length - 1) / 2)]) / 2 : "—",
    (r.playing / 1000).toFixed(1),
  ];
}
for (const { id, rate, key } of keys) {
  const a = cells(before.get(key)),
    b = cells(after?.get(key));
  console.log(
    "|" +
      [puzzleName(id), rate + "×", ...a.map((v, i) => (after ? v + " → " + b[i] : v))].join("|") +
      "|",
  );
}
