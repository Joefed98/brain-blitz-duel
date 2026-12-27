/**
 * Flail's skill table: three scripted players over `deals` deals a level (a tool). A careless thumb circles by habit; the
 * good and great players also weigh a few ways to fly every `plan` ticks, with a shaky aim. bun scripts/flail-skill.ts [deals] [level]
 */
import { flailGameFor, flailStdParts, FLAIL_LEVELS, type FlailState } from "../src/lib/arcade/flail";
import type { Level } from "../src/lib/levels/levels";
import { fly, mindOf, rndOf, SKILLS, type Pilot } from "./flail-bots";
import { anyPilot, worth } from "./flail-oracle";

interface Player { base: Pilot; options: number; plan: number; ahead: number }
export const PLAYERS: Readonly<Record<string, Player>> = {
  careless: { base: SKILLS.careless, options: 0, plan: 0, ahead: 0 },
  good: { base: SKILLS.good, options: 3, plan: 36, ahead: 50 },
  great: { base: SKILLS.great, options: 7, plan: 24, ahead: 70 },
};
export function playFlail(seed: number, level: Level, who: Player, salt: number): FlailState {
  const g = flailGameFor(level);
  let s = g.init(seed);
  const m = mindOf(s);
  const r = rndOf(salt);
  let p = who.base;
  const shields = FLAIL_LEVELS[level].shields;
  while (!s.ended) {
    if (who.options && s.tick % who.plan === 0) {
      let best = -Infinity;
      let pick = p;
      for (let k = 0; k < who.options; k++) {
        const q = k === 0 ? p : { ...anyPilot(r, p), noise: who.base.noise, look: who.base.look, every: 1 };
        let t = s;
        const mm = { ...m };
        for (let i = 0; i < who.ahead && !t.ended; i++) t = g.step(t, fly(t, mm, q, r));
        const v = worth(t, shields);
        if (v > best) { best = v; pick = q; }
      }
      p = pick;
    }
    s = g.step(s, fly(s, m, p, r));
  }
  return s;
}
if (import.meta.main) {
  const deals = Number(process.argv[2] ?? 24);
  for (const level of Object.keys(FLAIL_LEVELS).filter((l) => !process.argv[3] || l === process.argv[3]) as Level[]) {
    for (const [name, who] of Object.entries(PLAYERS)) {
      const got = Array.from({ length: deals }, (_, i) => playFlail(1000 + i * 7919, level, who, i * 31 + 5)).map((s) => ({ s, score: flailGameFor(level).score(s), parts: flailStdParts(s)!.map((p) => p.points) }));
      got.sort((a, b) => a.score - b.score);
      const mid = (f: (g: (typeof got)[number]) => number) => got.map(f).sort((a, b) => a - b)[deals >> 1]!;
      const causes: Record<string, number> = {};
      for (const x of got) if (x.s.ended === 2) causes[x.s.cause] = (causes[x.s.cause] ?? 0) + 1;
      console.log(`${level.padEnd(7)}${name.padEnd(9)} low ${got[0]!.score} mid ${mid((x) => x.score)} high ${got.at(-1)!.score}  parts ${[0, 1, 2, 3].map((k) => mid((x) => x.parts[k]!)).join("/")}  cleared ${got.filter((x) => x.s.ended === 1).length}/${deals} time ${got.filter((x) => x.s.ended === 3).length} lost by ${JSON.stringify(causes)} wave ${mid((x) => x.s.wave)} t ${(mid((x) => x.s.tick) / 60).toFixed(0)}`);
    }
  }
}
