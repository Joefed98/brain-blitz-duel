/**
 * The fastest run through a cave of Roofbound's lava sprint (flipRev 19) that a wide search finds, by the real controls through the real
 * sim: the best run a round's time is measured against, and the proof that 200 can be had on it.
 *
 * The cave is worked through a metre at a time. At each metre, for each surface and each level of charge, the few runs that are furthest
 * on are kept (time taken, less what their speed is still worth), and each is carried on every way a finger could: run, leap to any other
 * surface, or slide under a bar. A run that is hit is dropped.
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { FR_INPUT_KIND, FR_MS, FR_RUN, FR_RUN_TICKS, frClone, frInit, frStep, type FrState } from "../../src/lib/arcade/flipRace";
import { FR_BAR, FR_M, frAhead, frCourse, type FrLevel } from "../../src/lib/arcade/flipRaceCourse";

interface Node { s: FrState; cost: number; from: Node | null; did: readonly (readonly [t: number, a: number, b: number])[] }
const CHARGES = 12;
/** Ticks so far, less the ticks its speed, a held one, its charge and the part of a metre it is on will still save. */
const costOf = (s: FrState, worth: number): number => {
  const v = s.v / FR_MS;
  return s.tick - worth * v - (v > 30 ? (s.burn * (v - 30)) / v : 0) - ((s.z % FR_M) / FR_M / v) * 60 - s.charge / 15000;
};
const ev = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: FR_INPUT_KIND, a, b, c: 0, d: 0 });

function search(seed: number, level: FrLevel, keep: number, worth: number): { state: FrState; events: ArcadeInputEvent[] } {
  const first = frInit(seed, level),
    LEN = Math.ceil(frCourse(seed, level).len / FR_M),
    layers: (Map<number, Node[]> | undefined)[] = [];
  let home: Node | null = null;
  const put = (n: Node): void => {
    const s = n.s;
    if (s.hits || s.doom >= 0 && !s.doomRun) return;
    if (s.done) {
      if (!home || s.done < home.s.done) home = n;
      return;
    }
    if (s.tick >= FR_RUN_TICKS) return;
    const m = Math.floor(s.z / FR_M),
      full = s.charge >= FR_RUN.charge,
      key = (s.lane * (CHARGES + 1) + (full ? CHARGES : Math.floor((s.charge * CHARGES) / FR_RUN.charge))) * 2 + (s.armed > 0 ? 1 : 0),
      layer = (layers[m] ??= new Map()),
      list = layer.get(key);
    if (!list) layer.set(key, [n]);
    else if (list.length < keep) list.push(n);
    else {
      let w = 0;
      for (let i = 1; i < list.length; i++) if (list[i]!.cost > list[w]!.cost) w = i;
      if (n.cost < list[w]!.cost) list[w] = n;
    }
  };
  put({ s: first, cost: costOf(first, worth), from: null, did: [] });
  for (let m = 0; m <= LEN; m++) {
    const layer = layers[m];
    if (!layer) continue;
    layers[m] = undefined;
    // What is far behind the best of its metre will not catch up.
    let lead = Infinity;
    for (const list of layer.values()) for (const n of list) lead = Math.min(lead, n.cost);
    for (const list of layer.values())
      for (const n of list) {
        if (n.cost > lead + 130) continue;
        const s = n.s;
        // Run on to the next metre.
        const run = frClone(s),
          next = (m + 1) * FR_M;
        do frStep(run, null);
        while (!run.done && !run.hits && run.z < next);
        put({ s: run, cost: costOf(run, worth), from: n, did: [] });
        const near = frAhead(seed, level, s.lane, s.z, 4 * FR_M, s.broken);
        if (near?.kind === FR_BAR && near.z0 - s.z < 1.4 * FR_M) {
          const q = frClone(s),
            t = q.tick + 1;
          frStep(q, ev(t, q.lane, 1));
          while (!q.done && !q.hits && (q.z < near.z1 || q.tick < q.duck - 1)) frStep(q, null);
          const u = q.tick + 1;
          frStep(q, ev(u, q.lane, 0));
          put({ s: q, cost: costOf(q, worth), from: n, did: [[t, s.lane, 1], [u, s.lane, 0]] });
        }
        // Leave only for something: a danger close ahead, or every other metre.
        if (!near && m & 1) continue;
        for (let to = 0; to < 6; to++) {
          if (to === s.lane) continue;
          const q = frClone(s),
            t = q.tick + 1;
          frStep(q, ev(t, to, 1));
          frStep(q, null);
          frStep(q, null);
          frStep(q, ev(t + 3, to, 0));
          while (q.to >= 0 && !q.done) frStep(q, null);
          put({ s: q, cost: costOf(q, worth), from: n, did: [[t, to, 1], [t + 3, to, 0]] });
        }
      }
  }
  const end = home as Node | null;
  if (!end) return { state: first, events: [] };
  const events: ArcadeInputEvent[] = [];
  const path: Node[] = [];
  for (let n: Node | null = end; n; n = n.from) path.push(n);
  for (const n of path.reverse()) for (const [t, a, b] of n.did) if (t <= end.s.done) events.push(ev(t, a, b));
  return { state: end.s, events };
}

/** The best of several searches, each prizing speed a little differently. */
export function prove(seed: number, level: FrLevel, keep = 3, worths: readonly number[] = [3, 5, 7]): { state: FrState; events: ArcadeInputEvent[] } {
  const all = worths.map((w) => search(seed, level, keep, w)).filter((r) => r.state.done);
  return all.sort((a, b) => a.state.done - b.state.done)[0] ?? { state: frInit(seed, level), events: [] };
}

if (import.meta.main) {
  const level = (process.argv[2] ?? "normal") as FrLevel;
  for (const seed of (process.argv[3] ?? "11,500").split(",").map(Number)) {
    const t = performance.now(),
      p = prove(seed, level, Number(process.argv[4] ?? 3), process.argv[5]?.split(",").map(Number)),
      again = frInit(seed, level);
    const by = new Map(p.events.map((e) => [e.t, e]));
    while (!again.done && again.tick < FR_RUN_TICKS) frStep(again, by.get(again.tick + 1) ?? null);
    console.log(level, seed, process.argv[4], process.argv[5], `${(p.state.done / 60).toFixed(2)} s, again ${(again.done / 60).toFixed(2)}, lates ${again.lates}, slides ${again.slides}, smashes ${again.smashes}, leaps ${again.leaps}, events ${p.events.length}, took ${((performance.now() - t) / 1000).toFixed(1)} s`);
  }
}
