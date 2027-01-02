/**
 * Does leaving a gate out ever pay? (a tool, not a check; its worst cases are asserted by downhill-race-check). The planner's quickest way from
 * two gates above to three below, with the gate and with it taken out of the hill, on the gates that turn him hardest; and three of them, every
 * other one from the hardest on. A missed gate costs DR_MISS_TICKS (120). A mountain where one saves nearly that is not dealt (downhill-race-deal.ts).
 *
 *   bun scripts/downhill-race/shortcuts.ts [--level=<level>] [--from=0] [--to=60] [--gates=3] [--beam=200]
 */
import { DR_MISS_TICKS, downhillRaceDeal, type DownhillRacePlan, type SkiBody } from "../../src/lib/arcade/downhillRace";
import { DOWNHILL6_DEAL } from "../../src/lib/duel/downhillDealV6.server";
import { quickest } from "../downhill-race-players";
import { LEVELS, type Level } from "../sports-gameplay/proof";
import { bestTrail } from "./proof";

/** How many lines the planner keeps going. */
const WIDE = Number(process.argv.find((a) => a.startsWith("--beam="))?.slice(7) ?? 200);

/** The gates on the way he took, in order; a pair over the fork's mouth (`twin`) is one of them. */
interface Taken { at: number; both: number[]; x: number; y: number; hw: number }
export function taken(p: DownhillRacePlan, way: number): Taken[] {
  const out: Taken[] = [];
  p.gates.forEach((g, i) => {
    if (g.way && way && g.way !== way) return;
    if (!way && g.way === 2 && p.gates[i - 1]?.twin) return;
    const pair = g.twin ? [i, i + 1] : p.gates[i - 1]?.twin ? [i - 1, i] : [i];
    out.push({ at: i, both: pair, x: g.x, y: g.y, hw: g.hw });
  });
  return out;
}
/** How hard each gate makes him turn: how far across he has to come from the one above and go to the one below, for the hill between. */
export function demand(g: readonly Taken[], i: number): number {
  const leg = (a: Taken, b: Taken) => Math.max(0, Math.abs(b.x - a.x) - a.hw - b.hw + 40) / (b.y - a.y);
  return leg(g[i - 1]!, g[i]!) + leg(g[i]!, g[i + 1]!);
}
export function sharpest(g: readonly Taken[], n: number): number[] {
  return g.map((_, i) => i).filter((i) => i > 1 && i < g.length - 2).sort((a, b) => demand(g, b) - demand(g, a)).slice(0, n);
}

/** Ticks saved for each gate when these (places in `taken`) are left out; null when the planner finds no clean way without them. */
export function saving(p: DownhillRacePlan, g: readonly Taken[], trail: readonly SkiBody[], out: readonly number[]): number | null {
  const above = g[Math.max(0, out[0]! - 2)]!, until = g[Math.min(g.length - 1, out.at(-1)! + 3)]!.y;
  const at = trail.findIndex((q) => q.y > above.y * 256 && !q.hold && !q.air), from = trail[at]!, own = trail.findIndex((q) => q.y >= until * 256) - at;
  const gone = new Set(out.flatMap((i) => g[i]!.both)), cut = quickest({ ...p, gates: p.gates.filter((_, i) => !gone.has(i)) }, from, until, WIDE);
  if (cut === null) return null;
  // The proved run itself is a clean way down the same stretch; the planner may know a quicker one.
  let clean = own;
  if ((own - cut) / out.length > DR_MISS_TICKS - 30) clean = Math.min(own, quickest(p, from, until, WIDE) ?? own);
  return (clean - cut) / out.length;
}
/** The most any gate left out of a dealt mountain saves (ticks), with the gates tried: the sharpest `n`, and every other one from the sharpest on. */
export function worstSaving(level: Level, seed: number, trail: readonly SkiBody[], n = 3, rev: 5 | 6 = 6): { s: number; out: number[]; all: string } {
  const p = downhillRaceDeal(seed, level, rev), g = taken(p, trail.at(-1)!.way), top = sharpest(g, n), a = top[0]!;
  const got = [...top.map((i) => [i]), [a, a + 2, a + 4].filter((i) => i < g.length - 2)].map((out) => ({ out, s: saving(p, g, trail, out) ?? -999 })).sort((x, y) => y.s - x.s);
  return { ...got[0]!, all: got.map((q) => `${q.out.join("+")} ${(q.s / 60).toFixed(2)}`).join(", ") };
}

if (import.meta.main) {
  const arg = (k: string, d: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
  for (const level of LEVELS) {
    if (arg("level", level) !== level) continue;
    for (const [seed] of DOWNHILL6_DEAL[level].slice(Number(arg("from", "0")), Number(arg("to", "60")))) {
      const trail = bestTrail(level, seed!), w = worstSaving(level, seed!, trail, Number(arg("gates", "3")));
      const g = taken(downhillRaceDeal(seed!, level, 6), trail.at(-1)!.way);
      console.log(`${level} ${seed}: ${(w.s / 60).toFixed(2)} s at most; ${w.all}; demand ${sharpest(g, 3).map((i) => demand(g, i).toFixed(2)).join(" ")}`);
    }
  }
}
