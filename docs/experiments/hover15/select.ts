// Offline, print a candidate manifest to stdout. No production selector is written.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { retroDeal } from "../../../src/lib/duel/retroDeals.server";
import { courses, levels, type Course } from "./trials";
interface Group {
  late: boolean;
  delta: number;
  n: number;
  held: number;
  recovered: number;
  clean: number;
  immediate: number;
  saved: number;
}
interface Margin {
  level: Course["level"];
  seed: number;
  groups: Group[];
  delays: { lag: number; blocked: number; forcedContact: number; considered: number }[];
}
const lines = <T>(file: string): T[] =>
  readFileSync(file, "utf8")
    .trim()
    .split("\n")
    .map((x) => JSON.parse(x));
const runs = lines<Course & { hash: string; taps: number[]; score: number }>(process.argv[2]!);
const measurements = lines<Margin>(process.argv[3]!);
const metrics = measurements.map((m) => {
  const proof = runs.find((r) => r.expected && r.seed === m.seed && r.level === m.level);
  assert(proof && proof.score === 200);
  const late = m.groups.filter((g) => g.late);
  const n = late.reduce((a, g) => a + g.n, 0);
  const rate = (key: "clean" | "recovered" | "immediate") =>
    late.reduce((a, g) => a + g[key], 0) / n;
  const slow = m.delays.find((d) => d.lag === 24)!.blocked;
  const { blocked, forcedContact } = m.delays.find((d) => d.lag === 21)!;
  return {
    level: m.level,
    seed: m.seed,
    current: proof.current,
    attempt: proof.attempt,
    policy: proof.policy,
    hash: proof.hash,
    taps: proof.taps,
    slow,
    blocked,
    forcedContact,
    clean: rate("clean"),
    recovery: rate("recovered"),
    earlyLoss: rate("immediate"),
  };
});
// No profile run or finishing time is used for ranking.
// Avoid favoring a geometrically clear approach which collapses under small errors.
const fragile = (r: (typeof metrics)[number]) => Number(r.recovery < 0.5 || r.slow > 2);
metrics.sort(
  (a, b) =>
    a.blocked - b.blocked ||
    fragile(a) - fragile(b) ||
    a.forcedContact - b.forcedContact ||
    b.clean + b.recovery - b.earlyLoss - (a.clean + a.recovery - a.earlyLoss) ||
    a.seed - b.seed,
);
for (const level of levels) {
  const available = metrics.filter((r) => r.level === level);
  const size = courses.filter((r) => r.level === level && r.current).length;
  const current = Array.from({ length: size }, (_, i) => retroDeal("hover", level, i));
  assert.equal(new Set(current).size, size);
  assert.equal(retroDeal("hover", level, size), current[0]);
  const extra = available.filter((r) => !r.current);
  const minimal = current.map((seed) => {
    const existing = available.find((r) => r.seed === seed);
    if (existing) return existing;
    const replacement = extra.shift();
    assert(replacement && !replacement.blocked && !fragile(replacement));
    return replacement;
  });
  assert(minimal.every(Boolean) && available.length >= size);
  assert.equal(new Set(available.map((x) => x.seed)).size, available.length);
  for (const [i, r] of available.entries()) {
    assert.equal(current.includes(r.seed), r.current);
    const index = minimal.indexOf(r);
    console.log(
      JSON.stringify({
        ...r,
        rank: i + 1,
        slot: index + 1,
        replaces: index >= 0 && !r.current ? current[index] : null,
      }),
    );
  }
}
