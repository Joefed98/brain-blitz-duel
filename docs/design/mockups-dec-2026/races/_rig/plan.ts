/**
 * The paper players of the race drawings (31 Dec 2026; a drawing tool, never part of the app). Each race has a small model of its
 * motion (<game>/model.ts). A player looks `ahead` seconds, tries the moves they know, keeps the best few lines (a beam search), plays
 * a little of the best one with hands that are `slip` ticks early or late, then looks again. Nothing here is a real person: it is a way
 * to test whether a course leaves room between players, before anything is built.
 */
export interface Who { id: string; ahead: number; beam: number; grain: number; commit: number; slip: number; lapse: number; [k: string]: any }
export interface Sim<S> {
  acts(s: S, who: Who): number[];
  /** One tick, 1/60 s. */
  step(s: S, a: number): void;
  clone(s: S): S;
  key(s: S): number;
  worth(s: S, who: Who): number;
  done(s: S): boolean;
  /** A whole move planned at once, tick by tick, if one is on here. */
  trick?(s: S): number[] | null;
}
export const rand = (seed: number) => { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

function best<S>(sim: Sim<S>, from: S, who: Who): number[] {
  type N = { s: S; path: number[]; w: number };
  let row: N[] = [{ s: from, path: [], w: 0 }];
  const deep = Math.round((who.ahead * 60) / who.grain);
  for (let d = 0; d < deep; d++) {
    const seen = new Map<number, N>();
    for (const n of row) for (const a of sim.acts(n.s, who)) {
      const s = sim.clone(n.s);
      for (let i = 0; i < who.grain; i++) sim.step(s, a);
      const w = sim.worth(s, who) - (n.path.length && n.path[n.path.length - 1] !== a ? 1.5 : 0), k = sim.key(s), h = seen.get(k);
      if (!h || w > h.w) seen.set(k, { s, path: [...n.path, a], w });
    }
    row = [...seen.values()].sort((p, q) => q.w - p.w).slice(0, who.beam);
  }
  return row[0]!.path;
}
/** A whole race: the state at every tick, and the move held on it. */
export function race<S>(sim: Sim<S>, from: S, who: Who, seed: number, maxTicks = 90 * 60): { states: S[]; acts: number[] } {
  const r = rand(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  let s = sim.clone(from), last = 0;
  const states = [sim.clone(s)], acts: number[] = [];
  while (states.length <= maxTicks && !sim.done(s)) {
    const whole = sim.trick?.(s);
    if (whole) {
      const late = Math.round(Math.abs(gauss()) * who.slip * 0.6);
      whole.unshift(...new Array<number>(late).fill(last));
      for (const a of whole) { sim.step(s, (last = a)); states.push(sim.clone(s)); acts.push(a); if (sim.done(s) || states.length > maxTicks) break; }
      continue;
    }
    const path = best(sim, s, who), n = who.commit * who.grain, now = new Array<number>(n);
    // Each change of move arrives early or late by the slip of the hands; now and then a move is not seen at all (a lapse).
    const changes: [number, number][] = [];
    for (let i = 0, held = last; i < who.commit; i++) if (path[i] !== held) { held = path[i]!; if (r() >= who.lapse) changes.push([i * who.grain + Math.round(Math.abs(gauss()) * who.slip), held]); }
    for (let i = 0; i < n; i++) { for (const c of changes) if (c[0] <= i) last = c[1]; now[i] = last; }
    for (const a of now) {
      sim.step(s, a); states.push(sim.clone(s)); acts.push(a);
      if (sim.done(s) || states.length > maxTicks) break;
    }
  }
  return { states, acts };
}
export const median = (v: number[]) => { const q = [...v].sort((a, b) => a - b); return q[Math.floor(q.length / 2)]!; };
export const pct = (v: number[], p: number) => { const q = [...v].sort((a, b) => a - b); return q[Math.min(q.length - 1, Math.floor(q.length * p))]!; };
