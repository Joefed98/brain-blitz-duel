/**
 * Night Shift's oracle (shiftRev 1): on each floor it plays the floor's own proof (`nsOracleFloor`, the fastest unseen
 * way from the start at beat 0, a search with the sim's rules), tapping the next tile on each beat's tick. It is never
 * seen, so it clears all three floors at the oracle's times, well inside par.
 *
 *   bun scripts/nightshift-oracle.ts [seeds…] [--level=normal]
 */
import { NS_BEAT, nsCol, nsInit, nsNeighbours, nsOracleTap, nsRow, nsStep } from "../src/lib/arcade/nightshift";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { levelOrNormal, type Level } from "../src/lib/levels/levels";
import { phoneRun } from "./nightshift-lib";

export function nightshiftOracleEvents(seed: number, level: Level = "normal", rev = 1): ArcadeInputEvent[] {
  let s = nsInit(seed, level, rev);
  const events: ArcadeInputEvent[] = [];
  while (!s.ended) {
    const e = nsOracleTap(s);
    if (e) events.push(e);
    s = nsStep(s, e);
  }
  return events;
}

export function nightshiftOracleRun(seed: number, level: Level = "normal", rev = 1) {
  return phoneRun(seed, level, nightshiftOracleEvents(seed, level, rev), rev);
}

/**
 * The oracle's run played with a person's hands (shiftRev 2): the same walk on the same beats, but each tap is on the
 * furthest tile the walk reaches by itself, so there are only as many taps as the way needs.
 */
export function nightshiftHandsEvents(seed: number, level: Level = "normal", rev = 2): ArcadeInputEvent[] {
  // Where the oracle stands at each tick, and the tile it stepped onto.
  const plain = nightshiftOracleEvents(seed, level, rev);
  const at = new Map(plain.map((e) => [e.t, e]));
  const want: { fi: number; pos: number }[] = [];
  let s = nsInit(seed, level, rev);
  while (!s.ended) {
    s = nsStep(s, at.get(s.tick + 1) ?? null);
    want[s.tick] = { fi: s.fi, pos: s.pos };
  }
  const events: ArcadeInputEvent[] = [];
  s = nsInit(seed, level, rev);
  while (!s.ended) {
    const beatTick = (s.fTick + 1) % NS_BEAT === 0;
    let e: ArcadeInputEvent | null = null;
    if (beatTick) {
      // How many beats a target keeps to the oracle's walk (on this floor).
      const keeps = (tap: ArcadeInputEvent | null): number => {
        let x = s;
        let n = 0;
        for (let first = true; !x.ended && x.fi === s.fi; first = false) {
          x = nsStep(x, first ? tap : null);
          const w = want[x.tick];
          if (!w || w.fi !== x.fi || w.pos !== x.pos) break;
          n += 1;
        }
        return n;
      };
      let best = keeps(null);
      const near = want.slice(s.tick + 1, s.tick + 1 + NS_BEAT * 40).filter((w) => w.fi === s.fi).map((w) => w.pos);
      const floor = s.floors[s.fi]!;
      for (const t of new Set([...near, s.pos, ...near.flatMap((x) => nsNeighbours(floor.grid, x)), floor.exit])) {
        const tap: ArcadeInputEvent = { t: s.tick + 1, k: 1, a: nsCol(t), b: nsRow(t), c: 0, d: 0 };
        const n = keeps(tap);
        if (n > best) {
          best = n;
          e = tap;
        }
      }
    }
    if (e) events.push(e);
    s = nsStep(s, e);
  }
  return events;
}

if (import.meta.main) {
  const level = levelOrNormal(process.argv.find((a) => a.startsWith("--level="))?.slice(8));
  const seeds = process.argv.slice(2).filter((a) => !a.startsWith("--")).map(Number);
  for (const seed of seeds.length ? seeds : [1, 2, 3, 4, 5]) {
    const { result: r } = nightshiftOracleRun(seed, level);
    console.log(`seed ${seed} ${level}: ${r.score} · ${r.floors} floors, seen ${r.seen}, finish ${(r.finishTick / 60).toFixed(1)} s, par ${(r.parTicks / 60).toFixed(1)} s, flagged ${r.flagged}`);
  }
}
