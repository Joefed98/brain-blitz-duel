/**
 * Flail's skill table: three scripted players over `deals` deals a level (a tool). Each flies one steady style with a thumb's
 * slow looks and shaky aim; nothing is planned. bun scripts/flail-skill.ts [deals] [level] [flailRev]
 */
import { flailGameFor, flailStdParts, FLAIL_LEVELS, type FlailState } from "../src/lib/arcade/flail";
import type { Level } from "../src/lib/levels/levels";
import { fly, mindOf, rndOf, SKILLS, type Pilot } from "./flail-bots";

export const PLAYERS = SKILLS;
export function playFlail(seed: number, level: Level, who: Pilot, salt: number, rev?: number): FlailState {
  const g = flailGameFor(level, rev);
  let s = g.init(seed);
  const m = mindOf(s);
  const r = rndOf(salt);
  while (!s.ended) s = g.step(s, fly(s, m, who, r));
  return s;
}
if (import.meta.main) {
  const deals = Number(process.argv[2] ?? 24);
  for (const level of Object.keys(FLAIL_LEVELS).filter((l) => !process.argv[3] || l === process.argv[3]) as Level[]) {
    for (const [name, who] of Object.entries(PLAYERS)) {
      const got = Array.from({ length: deals }, (_, i) => playFlail(1000 + i * 7919, level, who, i * 31 + 5, Number(process.argv[4] ?? 1))).map((s) => ({ s, score: flailGameFor(level).score(s), parts: flailStdParts(s)!.map((p) => p.points) }));
      got.sort((a, b) => a.score - b.score);
      const mid = (f: (g: (typeof got)[number]) => number) => got.map(f).sort((a, b) => a - b)[deals >> 1]!;
      const causes: Record<string, number> = {};
      for (const x of got) if (x.s.ended === 2) causes[x.s.cause] = (causes[x.s.cause] ?? 0) + 1;
      console.log(`${level.padEnd(7)}${name.padEnd(9)} low ${got[0]!.score} mid ${mid((x) => x.score)} high ${got.at(-1)!.score} at 200 ${got.filter((x) => x.score === 200).length}/${deals}  parts ${[0, 1, 2, 3].map((k) => mid((x) => x.parts[k]!)).join("/")}  cleared ${got.filter((x) => x.s.ended === 1).length}/${deals} time ${got.filter((x) => x.s.ended === 3).length} lost by ${JSON.stringify(causes)} wave ${mid((x) => x.s.wave)} t ${(mid((x) => x.s.tick) / 60).toFixed(0)}`);
    }
  }
}
