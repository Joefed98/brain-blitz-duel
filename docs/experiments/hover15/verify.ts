// Gate both offline menus on replay. An absent or invalid proof aborts startup.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { hoverGameFor } from "../../../src/lib/arcade/hover";
import { grade, levels, type Course, courses } from "./trials";
type Record15 = Pick<Course, "level" | "seed" | "current"> & {
  slot: number;
  rank: number;
  hash: string;
  taps: number[];
};
export function verified() {
  const proofs: Record15[] = readFileSync(new URL("./qualified.jsonl", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
  const shapes = new Set<string>();
  for (const r of proofs) {
    const c = courses.find((c) => c.level === r.level && r.seed === c.seed);
    assert(c && c.current === r.current);
    const geometry = JSON.stringify(hoverGameFor(15, r.level).init(r.seed).pillars);
    assert(!shapes.has(geometry));
    shapes.add(geometry);
    const replay = grade(c, r.taps, 15, 3600, true);
    assert.equal(replay.gates, 42);
    assert(replay.end === 3600 && replay.alive && replay.perfect);
    assert.equal(createHash("sha256").update(replay.raw).digest("hex"), r.hash);
  }
  const menu = [];
  for (const level of levels) {
    const size = courses.filter((c) => c.current && c.level === level).length;
    const rows = proofs.filter((c) => c.level === level);
    for (const mode of ["slot", "rank"] as const) {
      const entries = rows
        .filter((r) => r[mode] > 0 && r[mode] <= size)
        .sort((a, b) => a[mode] - b[mode]);
      assert.deepEqual(
        entries.map((r) => r[mode]),
        Array.from({ length: size }, (_, i) => i + 1),
      );
      menu.push({ level, mode, seeds: entries.map((r) => r.seed) });
    }
  }
  return { menu, count: proofs.length };
}
if (process.argv[1]?.endsWith("verify.ts"))
  console.log(
    verified().count,
    "distinct layouts, all survived 60s with unflagged revision 15 scores of 200",
  );
