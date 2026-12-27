/** Swallow the Sun's skill table: three scripted players over `deals` deals a level (a tool). bun scripts/swallow-skill.ts [deals] [level] */
import { swallowGameFor, SWALLOW_LEVELS, swallowStdParts, type SwallowState } from "../src/lib/arcade/swallow";
import type { Level } from "../src/lib/levels/levels";
import { HUNTERS, hunt, mindOf, rndOf, type Hunter } from "./swallow-bots";

export function playSwallow(seed: number, level: Level, p: Hunter, salt: number): SwallowState {
  const g = swallowGameFor(level);
  let s = g.init(seed);
  const m = mindOf();
  const r = rndOf(salt);
  while (!s.ended) s = g.step(s, hunt(s, m, p, r));
  return s;
}
if (import.meta.main) {
  const deals = Number(process.argv[2] ?? 24);
  for (const level of Object.keys(SWALLOW_LEVELS).filter((l) => !process.argv[3] || l === process.argv[3]) as Level[]) {
    for (const [name, p] of Object.entries(HUNTERS)) {
      const got = Array.from({ length: deals }, (_, i) => playSwallow(1000 + i * 7919, level, p, i * 31 + 5)).map((s) => ({ s, score: swallowGameFor(level).score(s), parts: swallowStdParts(s)!.map((q) => q.points) }));
      const mid = (f: (g: (typeof got)[number]) => number) => got.map(f).sort((a, b) => a - b)[deals >> 1]!;
      const causes: Record<string, number> = {};
      for (const x of got) if (x.s.ended === 2) causes[x.s.cause] = (causes[x.s.cause] ?? 0) + 1;
      const sc = got.map((x) => x.score).sort((a, b) => a - b);
      console.log(`${level.padEnd(7)}${name.padEnd(9)} low ${sc[0]} mid ${sc[deals >> 1]} high ${sc.at(-1)}  parts ${[0, 1, 2, 3].map((k) => mid((x) => x.parts[k]!)).join("/")}  sun ${got.filter((x) => x.s.ended === 1).length}/${deals} time ${got.filter((x) => x.s.ended === 3).length} lost by ${JSON.stringify(causes)} bumps ${mid((x) => x.s.bumps)} skims ${mid((x) => x.s.skims)} r ${(mid((x) => x.s.r) / 256).toFixed(0)} t ${(mid((x) => x.s.tick) / 60).toFixed(0)}`);
    }
  }
}
