/**
 * Home Run's three innings (homerunRev 10) by level and skill: homerunRev 5's batter (arcade-skill-bands/bots/homerun.ts
 * botV5: its zone reading, its choice of a gap, its timing), swinging as homerunRev 9's swipes, under human limits. Beside
 * it, what doing little earns: one swing and every other pitch left alone, one swing an innings, and swipes at random.
 * A measuring tool, not a check:
 *
 *   bun scripts/homerun-v10-bands.ts [--seeds=120] [--levels=normal,hard]
 */
import { homerunGameFor, homerunStdParts, HOMERUN_REV_10, HOMERUN_SWING_TICKS, type HomerunState } from "../src/lib/arcade/homerun";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { homerunInningsPlan, HR10_INNINGS, HR10_PITCHES, hr10Kept, HR_LEVELS, hrLevelOf, PITCH_SLIDER, PITCH_SPLITTER, type HrLevel } from "../src/lib/arcade/homerunInnings";
import { HOMERUN_DEAL_V8 } from "../src/lib/duel/homerunDealV8.server";
import { ALL_LEVELS, Human, HUMAN_LIMITS, LEVEL_LABEL, type SkillLevel } from "./arcade-skill-bands/human";
import { oracleRunV10 } from "./homerun-v10-oracle";
import { HR9_PROOF_SPEED, swipeEvents } from "./homerun-v9-oracle";

const MISREAD: Record<SkillLevel, number> = { weak: 0.34, average: 0.24, good: 0.15, great: 0.08, near: 0.035, elite: 0.022, perfect: 0 };
const READ: Record<number, number> = { 0: 1, 1: 1.15, 3: 1.25, [PITCH_SLIDER]: 1.15, [PITCH_SPLITTER]: 1.15 };
const POWER: Record<SkillLevel, number> = { weak: 0.1, average: 0.25, good: 0.5, great: 0.8, near: 0.95, elite: 1, perfect: 1 };

export interface Swing {
  t: number;
  aim: number;
  speed: number;
}

/** Plays a run, asking `choose` once a pitch (as it is released) for a swing or null. */
export function play(seed: number, level: HrLevel, choose: (s: HomerunState) => Swing | null): HomerunState {
  const game = homerunGameFor(HOMERUN_REV_10, level);
  let s = game.init(seed);
  let faced = -1;
  let mine = new Map<number, ArcadeInputEvent>();
  while (!game.isOver(s)) {
    const inn = s.inn!;
    if (inn.i !== faced && inn.endAt === 0 && inn.i < HR10_INNINGS * HR10_PITCHES && s.tick >= inn.release - 1) {
      faced = inn.i;
      const w = choose(s);
      if (w) mine = new Map(swipeEvents([w]).map((e) => [e.t, e]));
    }
    s = game.step(s, mine.get(s.tick + 1) ?? null);
  }
  return s;
}

/** The batter's swing at the pitch being released, or null to leave it. `power` null: the level's own habit. */
export function batter(human: Human, seed: number, s: HomerunState, power: boolean | null = null): Swing | null {
  const inn = s.inn!;
  const plan = homerunInningsPlan(seed, inn.level);
  const p = plan.pitches[inn.i]!;
  const lv = human.level;
  const edge = p.zone ? Math.min(p.plateX - 212, 304 - p.plateX, p.plateY - 446, 566 - p.plateY) : 0;
  const near = p.zone ? edge < 14 : true;
  const moves = Math.abs(p.breakX) + Math.abs(p.breakY);
  const misread = human.chance(MISREAD[lv] * (near ? 2 : 1) * Math.max(1, moves / 45));
  const reads = misread ? !p.zone : p.zone;
  if (!reads && !(inn.strikes >= 2 && human.chance(0.5))) return null;
  const protect = inn.strikes >= 2 && !["great", "near", "elite"].includes(lv);
  const full = power ?? (!protect && human.chance(POWER[lv]));
  const f = plan.fielders[inn.b ?? 0]!.filter((x) => x.out);
  let best = 0;
  let bestV = -Infinity;
  for (let a = -380; a <= 380; a += 20) {
    const gap = Math.min(...f.map((x) => Math.abs(a - x.spray))) + human.normal() * human.p.judgement * 120;
    if (gap > bestV) {
      bestV = gap;
      best = a;
    }
  }
  let t = inn.release + p.flight - HOMERUN_SWING_TICKS + human.timingTicks(READ[p.kind] ?? 1);
  if (human.slip()) t += (human.chance(0.5) ? -1 : 1) * human.int(6, 10);
  t = Math.max(t, inn.release + human.reactTicks() + human.moveTicks());
  return { t, aim: Math.max(-900, Math.min(900, Math.round(best + human.aim(9, 1)))), speed: HR9_PROOF_SPEED[full ? "power" : "contact"] };
}

const q = (xs: number[], p = 0.5) => [...xs].sort((a, b) => a - b)[Math.floor(p * (xs.length - 1))]!;

if (import.meta.main) {
  const opt = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
  const N = Number(opt("seeds") ?? 120);
  const line = (label: string, runs: HomerunState[], level: HrLevel) => {
    const game = homerunGameFor(HOMERUN_REV_10, level);
    const sc = runs.map((s) => game.score(s));
    const part = (k: string) => q(runs.map((s) => homerunStdParts(s)!.find((x) => x.key === k)!.points));
    console.log(
      `  ${label.padEnd(26)} ${String(q(sc)).padStart(3)} (${q(sc, 0.1)}–${q(sc, 0.9)}, 200 on ${Math.round((100 * sc.filter((x) => x === 200).length) / sc.length)}%) · runs ${q(runs.map((s) => s.inn!.runs))} on base ${q(runs.map((s) => s.inn!.onBase!))} outs left ${q(runs.map((s) => hr10Kept(s.inn!)))} · points ${part("core")} + ${part("onbase")} + ${part("outs")}`,
    );
  };
  for (const level of (opt("levels")?.split(",") ?? HR_LEVELS).map(hrLevelOf)) {
    const seeds = Array.from({ length: N }, (_, i) => HOMERUN_DEAL_V8[level][i % HOMERUN_DEAL_V8[level].length]!);
    console.log(level);
    for (const skill of ALL_LEVELS) {
      if (skill === "perfect") {
        line("Flawless, full", seeds.map((seed) => oracleRunV10(seed, level, "power").state), level);
        line("Flawless, smooth", seeds.map((seed) => oracleRunV10(seed, level, "contact").state), level);
        continue;
      }
      line(LEVEL_LABEL[skill], seeds.map((seed, i) => { const h = new Human("homerun", seed + i, skill, HUMAN_LIMITS); return play(seed, level, (s) => batter(h, seed, s)); }), level);
    }
    const one = (when: (i: number) => boolean) => seeds.map((seed) => play(seed, level, (s) => (when(s.inn!.i) ? { t: s.inn!.release + 2, aim: 0, speed: 2400 } : null)));
    line("One swing, then nothing", one((i) => i === 0), level);
    line("One swing an innings", one((i) => i % HR10_PITCHES === 0), level);
    line("Swipes at random", seeds.map((seed, i) => { const h = new Human("homerun", seed + i, "average", HUMAN_LIMITS); return play(seed, level, (s) => (h.chance(0.8) ? { t: s.inn!.release + h.int(0, 70), aim: h.int(-900, 900), speed: h.int(300, 3000) } : null)); }), level);
  }
}
