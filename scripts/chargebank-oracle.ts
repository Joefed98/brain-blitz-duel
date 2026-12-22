/**
 * Charge & Bank's oracle (bankRev 1): it sees the whole dealt surge schedule and plays only legal phone inputs, one a
 * tick. It hammers CHARGE at the fair cadence (a tap every CB_TAP_GAP ticks whenever the pad is live), so the meter sits
 * at its top, and banks once a warning is sure to surge, on the last tick before it hits (a clutch bank, the multiplier
 * as high as it gets), and on the buzzer's tick. It never rides a surge, so it is never wiped.
 *
 * Banked under pressure wants the level's `pressureFull` deposits made under a lit light. Each clutch is one; when a
 * run deals fewer surges than that, the oracle adds deposits under other lit lights: a fizzle's last lit tick, or a
 * surge's first light (then it charges again and still clutches). It tries a few fixed orders of those extra banks and
 * keeps the first plan that scores 200 (else the plan with the best score), so the plan is a fixed function of the seed.
 *
 *   bun scripts/chargebank-oracle.ts [seeds…] [--level=normal]
 */
import {
  CB_INPUT_BANK, CB_INPUT_CHARGE, CB_RUN_TICKS, CB_TAP_GAP, cbCycleAt, cbInit, cbPhase, cbStep, chargebankScore, type CbState,
} from "../src/lib/arcade/chargebank";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { levelOrNormal, type Level } from "../src/lib/levels/levels";
import { ev, phoneRun } from "./chargebank-lib";

/** Plays the oracle's cadence with banks on exactly `bankAt`; returns the log and the final state. */
function playPlan(seed: number, level: Level, bankAt: ReadonlySet<number>): { events: ArcadeInputEvent[]; state: CbState } {
  let s = cbInit(seed, level);
  const events: ArcadeInputEvent[] = [];
  while (!s.ended) {
    const t = s.tick + 1;
    const phase = cbPhase(s.cycles, cbCycleAt(s.cycles, s.ci, t), t);
    let e: ArcadeInputEvent | null = null;
    if (bankAt.has(t) && s.charge > 0) e = ev(t, CB_INPUT_BANK);
    else if (!phase.surge && t >= s.sealUntil && t - s.lastTap >= CB_TAP_GAP) e = ev(t, CB_INPUT_CHARGE);
    if (e) events.push(e);
    s = cbStep(s, e);
  }
  return { events, state: s };
}

/** The oracle's input log on `seed` at `level`. */
export function chargebankOracleEvents(seed: number, level: Level = "normal"): ArcadeInputEvent[] {
  const s0 = cbInit(seed, level);
  const base = new Set<number>([CB_RUN_TICKS]);
  for (const c of s0.cycles) if (c.surge && c.end - 1 <= CB_RUN_TICKS) base.add(c.end - 1);
  const first = playPlan(seed, level, base);
  if (chargebankScore(first.state) === 200) return first.events;
  // Extra deposits under a lit light: each fizzle's last lit tick, each surge's first light.
  const fizzles = s0.cycles.filter((c) => !c.surge && c.end - 1 <= CB_RUN_TICKS).map((c) => c.end - 1);
  const surgeFirst = s0.cycles.filter((c) => c.surge && c.end - 1 <= CB_RUN_TICKS).map((c) => c.lights[0]!);
  const orders: number[][] = [
    [...fizzles].reverse(), fizzles, [...fizzles].reverse().concat([...surgeFirst].reverse()), fizzles.concat(surgeFirst),
    [...surgeFirst].reverse(), surgeFirst,
  ];
  let best = first;
  for (const order of orders) {
    const plan = new Set(base);
    for (const t of order) {
      plan.add(t);
      const run = playPlan(seed, level, plan);
      const score = chargebankScore(run.state);
      if (score === 200) return run.events;
      if (score > chargebankScore(best.state)) best = run;
    }
  }
  return best.events;
}

/** The oracle's run as the phone encodes it, and its server replay. */
export function chargebankOracleRun(seed: number, level: Level = "normal") {
  return phoneRun(seed, level, chargebankOracleEvents(seed, level));
}

if (import.meta.main) {
  const level = levelOrNormal(process.argv.find((a) => a.startsWith("--level="))?.slice(8));
  const seeds = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number);
  for (const seed of seeds.length ? seeds : [1, 2, 3, 4, 5]) {
    const { result: r } = chargebankOracleRun(seed, level);
    console.log(`seed ${seed} ${level}: ${r.score} · banked ${r.banked} in ${r.deposits}, ${r.clutches} clutch, ${r.pressured} under pressure, biggest ${r.biggest}, ${r.wipes} wipes, ${r.surges} surges, flagged ${r.flagged}`);
  }
}
