/** Swallow the Sun's skill table: three scripted players over `deals` deals a level (a tool). bun scripts/swallow-skill.ts [deals] [level|all] [rev] */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { DUST, SUN, SWALLOW_FEEL, SWALLOW_LEVELS, swallowAt, swallowBand, swallowClampStick, swallowGameFor, swallowStdParts, type SwallowRev, type SwallowState } from "../src/lib/arcade/swallow";
import type { Level } from "../src/lib/levels/levels";
import { HUNTERS, hunt, mindOf, rndOf, type Hunter } from "./swallow-bots";

export function playSwallow(seed: number, level: Level, p: Hunter, salt: number, rev: SwallowRev = 1): SwallowState {
  const g = swallowGameFor(level, rev);
  let s = g.init(seed);
  const m = mindOf();
  const r = rndOf(salt);
  while (!s.ended) s = g.step(s, hunt(s, m, p, r));
  return s;
}
/**
 * The lazy player Codex found in the sketch: straight to the best world near it, and beside a bigger one it stops in the band and
 * hangs there until that is the smaller. swallow-check holds its score down.
 */
export function hoverSwallow(seed: number, level: Level, rev: SwallowRev = 1): SwallowState {
  const g = swallowGameFor(level, rev);
  let s = g.init(seed);
  let lean = { x: 0, y: 0 };
  while (!s.ended) {
    let e: ArcadeInputEvent | null = null;
    if (s.tick % 6 === 0) {
      let best = -1;
      let to = { x: 0, y: 0 };
      s.plan.bodies.forEach((b, i) => {
        if (!s.size[i]) return;
        const br = Math.sqrt(s.size[i]!);
        if ((b.kind === DUST && br > s.r) || br > s.r * 1.9 || (b.kind === SUN && s.eaten < 33 && s.tick < 2600)) return;
        const at = swallowAt(s, i);
        const [dx, dy] = [at.x - s.x, at.y - s.y];
        const d = Math.max(1, Math.hypot(dx, dy));
        const worth = ((b.kind === DUST ? 0.05 : 1) * (br * br + s.r * s.r * 0.4)) / (Math.max(1, d - s.r - br) + s.r);
        if (worth <= best) return;
        best = worth;
        const off = swallowBand(level, s.r) * 0.55;
        const more = br >= s.r ? d - (s.r + br + off) : d * 9;
        to = br >= s.r && Math.abs(more) < off * 0.4 ? { x: 0, y: 0 } : { x: (dx / d) * more, y: (dy / d) * more };
      });
      const now = swallowClampStick(Math.trunc(to.x / 16), Math.trunc(to.y / 16), SWALLOW_FEEL[rev].stick);
      if (now.x !== lean.x || now.y !== lean.y) {
        lean = now;
        e = { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: lean.x, b: lean.y, c: 0, d: 0 };
      }
    }
    s = g.step(s, e);
  }
  return s;
}
if (import.meta.main) {
  const deals = Number(process.argv[2] ?? 24);
  const rev: SwallowRev = process.argv[4] === "1" ? 1 : 2;
  for (const level of Object.keys(SWALLOW_LEVELS).filter((l) => !process.argv[3] || process.argv[3] === "all" || l === process.argv[3]) as Level[]) {
    for (const [name, p] of Object.entries(HUNTERS)) {
      const got = Array.from({ length: deals }, (_, i) => playSwallow(1000 + i * 7919, level, p, i * 31 + 5, rev)).map((s) => ({ s, score: swallowGameFor(level).score(s), parts: swallowStdParts(s)!.map((q) => q.points) }));
      const mid = (f: (g: (typeof got)[number]) => number) => got.map(f).sort((a, b) => a - b)[deals >> 1]!;
      const causes: Record<string, number> = {};
      for (const x of got) if (x.s.ended === 2) causes[x.s.cause] = (causes[x.s.cause] ?? 0) + 1;
      const sc = got.map((x) => x.score).sort((a, b) => a - b);
      console.log(`${level.padEnd(7)}${name.padEnd(9)} low ${sc[0]} mid ${sc[deals >> 1]} high ${sc.at(-1)}  parts ${[0, 1, 2, 3].map((k) => mid((x) => x.parts[k]!)).join("/")}  sun ${got.filter((x) => x.s.ended === 1).length}/${deals} time ${got.filter((x) => x.s.ended === 3).length} lost by ${JSON.stringify(causes)} bumps ${mid((x) => x.s.bumps)} skims ${mid((x) => x.s.skims)} r ${(mid((x) => x.s.r) / 256).toFixed(0)} t ${(mid((x) => x.s.tick) / 60).toFixed(0)}`);
    }
  }
}
