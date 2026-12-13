/**
 * Charge & Bank's oracle (bankRev 1): it sees the whole dealt surge schedule and plays only legal phone inputs, one a
 * tick. It hammers CHARGE at the fair cadence (a tap every CB_TAP_GAP ticks whenever the pad is live), so the meter sits
 * at its top, and banks once a warning is sure to surge, on the last tick before it hits (a clutch bank, the multiplier
 * as high as it gets), and on the buzzer's tick. It never rides a surge, so it is never wiped.
 *
 *   bun scripts/chargebank-oracle.ts [seeds…] [--level=normal]
 */
import { CB_INPUT_BANK, CB_INPUT_CHARGE, CB_RUN_TICKS, CB_TAP_GAP, cbCycleAt, cbInit, cbPhase, cbStep } from "../src/lib/arcade/chargebank";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { levelOrNormal, type Level } from "../src/lib/levels/levels";
import { ev, phoneRun } from "./chargebank-lib";

/** The oracle's input log on `seed` at `level`. */
export function chargebankOracleEvents(seed: number, level: Level = "normal"): ArcadeInputEvent[] {
  let s = cbInit(seed, level);
  const bankAt = new Set<number>([CB_RUN_TICKS]);
  for (const c of s.cycles) if (c.surge && c.end - 1 <= CB_RUN_TICKS) bankAt.add(c.end - 1);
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
  return events;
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
    console.log(`seed ${seed} ${level}: ${r.score} · banked ${r.banked} in ${r.deposits}, ${r.clutches} clutch, biggest ${r.biggest}, ${r.wipes} wipes, ${r.surges} surges, flagged ${r.flagged}`);
  }
}
