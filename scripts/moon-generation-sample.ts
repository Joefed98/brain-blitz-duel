// bun scripts/moon-generation-sample.ts [deals per difficulty]
import { createHash } from "node:crypto";
import { equal, ok } from "node:assert/strict";
import { moonBuildDeal, moonBuildStats, MOON_GESTURE_REV } from "../src/lib/arcade/ricochetNinja";
const count = Number(process.argv[2] ?? 1024);
ok(Number.isSafeInteger(count) && count > 0);
const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const all = new Set<string>();
for (const level of ["easy", null, "hard", "expert"] as const) {
  const times: number[] = [],
    base: number[] = [],
    towers = new Set<string>(),
    openings = new Set<string>(),
    coarse = new Map<string, number>(),
    tries: Record<number, number> = {};
  let fallback = 0;
  for (let i = 0; i < count; i++) {
    // Deterministic, independently sampled 31-bit seeds. Bypass the deal cache.
    const seed =
      (createHash("sha256")
        .update("moon-8/" + i)
        .digest()
        .readUInt32LE(0) %
        0x7fffffff) +
      1;
    if (i < 128) {
      const t = performance.now();
      moonBuildDeal(seed, 7, level);
      base.push(performance.now() - t);
    }
    const start = performance.now();
    const deal = moonBuildDeal(seed, MOON_GESTURE_REV, level);
    times.push(performance.now() - start);
    equal(moonBuildStats.proved, true);
    const n = moonBuildStats.attempts;
    tries[n] = (tries[n] ?? 0) + 1;
    if (deal.fallback) fallback++;
    const { patches, katanas, shurikens } = deal.tower;
    const key = hash(deal.tower);
    towers.add(key);
    all.add(key);
    // Test visual similarity separately. Ignore lengths, moving hazards and
    // exact heights. Compare the first surface on each wall in 64 px bins.
    const startPair = [0, 1].map((wall) => {
      const p = patches.find((p) => p.wall === wall)!;
      return [p.kind, Math.floor(p.lo / 64)];
    });
    const pair = JSON.stringify(startPair);
    coarse.set(pair, (coarse.get(pair) ?? 0) + 1);
    openings.add(
      hash([
        patches.filter((p) => p.lo < 1000),
        katanas.filter((k) => k.y < 1000),
        shurikens.filter((s) => s.y0 < 1000),
      ]),
    );
  }
  function stats(a: number[]) {
    a.sort((x, y) => x - y);
    return [
      a.reduce((s, t) => s + t, 0) / a.length,
      ...[0.5, 0.95, 0.99, 1].map((p) => a[Math.ceil(a.length * p) - 1]!),
    ].map((x) => Number(x.toFixed(2)));
  }
  console.log(
    JSON.stringify({
      level: level ?? "normal",
      count,
      tries,
      fallback,
      towers: towers.size,
      openings: openings.size,
      coarse: coarse.size,
      matchingPairs: [...coarse.values()].reduce((total, n) => total + (n * (n - 1)) / 2, 0),
      pairs: (count * (count - 1)) / 2,
      ms: stats(times),
      rev7: stats(base),
    }),
  );
}
console.log("Distinct towers across levels", all.size);
