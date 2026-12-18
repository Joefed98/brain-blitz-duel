/**
 * Night Shift's oracle (shiftRev 1): on each floor it plays the floor's own proof (`nsOracleFloor`, the fastest unseen
 * way from the start at beat 0, a search with the sim's rules), tapping the next tile on each beat's tick. It is never
 * seen, so it clears all three floors at the oracle's times, well inside par.
 *
 *   bun scripts/nightshift-oracle.ts [seeds…] [--level=normal]
 */
import { nsInit, nsOracleTap, nsStep } from "../src/lib/arcade/nightshift";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { levelOrNormal, type Level } from "../src/lib/levels/levels";
import { phoneRun } from "./nightshift-lib";

export function nightshiftOracleEvents(seed: number, level: Level = "normal"): ArcadeInputEvent[] {
  let s = nsInit(seed, level);
  const events: ArcadeInputEvent[] = [];
  while (!s.ended) {
    const e = nsOracleTap(s);
    if (e) events.push(e);
    s = nsStep(s, e);
  }
  return events;
}

export function nightshiftOracleRun(seed: number, level: Level = "normal") {
  return phoneRun(seed, level, nightshiftOracleEvents(seed, level));
}

if (import.meta.main) {
  const level = levelOrNormal(process.argv.find((a) => a.startsWith("--level="))?.slice(8));
  const seeds = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number);
  for (const seed of seeds.length ? seeds : [1, 2, 3, 4, 5]) {
    const { result: r } = nightshiftOracleRun(seed, level);
    console.log(`seed ${seed} ${level}: ${r.score} · ${r.floors} floors, seen ${r.seen}, finish ${(r.finishTick / 60).toFixed(1)} s, par ${(r.parTicks / 60).toFixed(1)} s, flagged ${r.flagged}`);
  }
}
