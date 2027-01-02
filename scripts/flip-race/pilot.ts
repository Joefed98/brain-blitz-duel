/**
 * Roofbound's computer players for the lava sprint (flipRev 19), and the plan they share: they press and lift one finger through the real
 * sim, and read only the cave in front of them as far as they can see it.
 *
 *   sees    metres read ahead               think   seconds lost to deciding
 *   settle  seconds wanted on a surface before its next danger       edge  seconds kept before a danger
 *   shake   timing error (seconds)          slip    how often the finger comes down one surface out
 *   blind   dangers noticed only `late` seconds before he is on them
 *   fast    how much crystal counts         brave   how hard he goes for the late kick
 *   plan    how often a charge is carried to cracked rock on purpose             slides  whether he slides at all
 */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { FR_INPUT_KIND, FR_MS, FR_RUN, frClone, frInit, frLateOf, frStep, type FrState } from "../../src/lib/arcade/flipRace";
import { FR_BAR, FR_BOULDER, FR_CRACKED, FR_CRYSTAL, FR_M, FR_ROUGH, FR_SPIKES, frAhead, frCourse, frDanger, frGround, frMod, frRing, type FrCourse, type FrLevel, type FrSpan } from "../../src/lib/arcade/flipRaceCourse";

export interface Skill {
  sees: number; think: number; settle: number; edge: number; shake: number; slip: number; blind: number;
  late: number; fast: number; brave: number; plan: number; slides: number;
}
export const SKILLS: Record<"master" | "good" | "beginner", Skill> = {
  master: { sees: 88, think: 0.2, settle: 0.2, edge: 0.1, shake: 0.022, slip: 0.003, blind: 0, late: 0.3, fast: 1, brave: 1, plan: 1, slides: 1 },
  good: { sees: 48, think: 0.5, settle: 0.28, edge: 0.24, shake: 0.085, slip: 0.05, blind: 0.09, late: 0.45, fast: 0.4, brave: 0.3, plan: 0.25, slides: 1 },
  beginner: { sees: 34, think: 0.7, settle: 0.3, edge: 0.34, shake: 0.12, slip: 0.08, blind: 0.14, late: 0.6, fast: 0.15, brave: 0, plan: 0, slides: 1 },
};
export const rngOf = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** The cave by the metre: the danger touching each metre of each surface, and its ground at the middle of it. */
interface Grid { danger: (FrSpan | null)[][]; kind: Uint8Array[]; glow: Float32Array[] }
let kept: { c: FrCourse; g: Grid } | null = null;
function gridOf(c: FrCourse): Grid {
  if (kept?.c === c) return kept.g;
  const n = Math.ceil(c.len / FR_M) + 120, g: Grid = { danger: [], kind: [], glow: [] };
  for (let l = 0; l < 6; l++) {
    const d: (FrSpan | null)[] = Array(n).fill(null), k = new Uint8Array(n), w = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      for (const at of [0, 0.25, 0.5, 0.75, 0.99]) d[i] ??= frDanger(c.seed, c.level, l, Math.floor((i + at) * FR_M));
      const s = frGround(c.seed, c.level, l, Math.floor((i + 0.5) * FR_M));
      k[i] = s?.kind ?? 0;
      if (s?.kind === FR_CRYSTAL) w[i] = Math.min(1, s.hot / 1000 + Math.max(0, i + 0.5 - s.z0 / FR_M) / FR_RUN.grow);
    }
    g.danger.push(d); g.kind.push(k); g.glow.push(w);
  }
  kept = { c, g };
  return g;
}

const Q = 6; // the charge, in fifths
type Move = { to?: number; slide?: FrSpan; in: number };
/** The best way on over what he can see: a value for every metre, surface and charge, worked back from as far as he sees. */
function plan(s: FrState, p: Skill, seen: (sp: FrSpan, me: number, v: number) => boolean): Move | null {
  const c = frCourse(s.seed, s.level), T = c.tune, g = gridOf(c), R = FR_RUN, v = Math.max(s.v / FR_MS, 10), z = s.z / FR_M, z0 = Math.floor(z);
  const H = Math.max(8, Math.min(90, Math.round(p.sees - p.think * v))), lift = Math.min(6, (s.clean / 60) * 0.3), per = (eq: number, k: number): number => (k * (eq - v)) / v, gain = (x: number): number => (x > 0 ? x * p.fast : x * Math.max(p.fast, 0.2));
  const N = H + 1, G: Uint8Array[] = [], W: Float32Array[] = [], C: Float32Array[] = [], next: Int16Array[] = [], bad: Int16Array[] = [];
  const rock = per(T.rock / 10 + lift, R.pull.rock / 1000), rough = gain(per(T.rough / 10, R.pull.rough / 1000));
  for (let l = 0; l < 6; l++) {
    const k = new Uint8Array(N), w = new Float32Array(N), q = new Float32Array(N), nx = new Int16Array(N), bd = new Int16Array(N + 1);
    for (let i = 0; i < N; i++) {
      const sp = g.danger[l]![z0 + i], ground = g.kind[l]![z0 + i];
      if (ground === FR_CRYSTAL) {
        const u = g.glow[l]![z0 + i]!;
        w[i] = gain(per(lift * 0.5 + (T.dull + (T.bright - T.dull) * u) / 10, (R.pull.dull + (R.pull.bright - R.pull.dull) * u) / 1000));
        q[i] = (((0.7 + 0.6 * u) * 60000) / R.charge / v) * (Q - 1);
      } else w[i] = ground === FR_ROUGH ? rough : rock;
      if (sp && !s.broken.includes(sp.id) && !(sp.kind === FR_CRACKED && l === s.lane && s.armed > ((sp.z0 / FR_M - z) / v) * 60) && seen(sp, s.z, v)) k[i] = sp.kind === FR_BAR && p.slides ? 2 : sp.kind === FR_CRACKED ? 3 : 1;
    }
    for (let i = N - 1, d = 999; i >= 0; i--) { d = k[i] ? 0 : d + 1; nx[i] = d; }
    for (let i = 0; i < N; i++) bd[i + 1] = bd[i]! + (k[i] ? 1 : 0);
    G.push(k); W.push(w); C.push(q); next.push(nx); bad.push(bd);
  }
  const size = 6 * Q, best = new Float32Array((N + 1) * size), act = new Int8Array(N * size).fill(-1), rest = Math.ceil(p.settle * v);
  const slideCost = (R.pull.slide / 1000) * (R.slide / 10 - v) * 0.3, air = (n: number): number => ((R.pull.air / 1000) * (R.air / 10 - v) * n) / v;
  const far = (list: readonly number[]): number[] => list.map((t) => Math.max(1, Math.round((t / 60) * v))), TN = far(R.leap), TD = far(R.dash);
  for (let l = 0; l < 6; l++) for (let q = 0; q < Q; q++) best[H * size + l * Q + q] = p.plan * q * 1.3;
  for (let i = H - 1; i >= 0; i--)
    for (let l = 0; l < 6; l++) {
      const k = G[l]![i]!, w = W[l]![i]!, up = C[l]![i]!;
      for (let q = 0; q < Q; q++) {
        const full = q === Q - 1, f = Math.min(Q - 1, q + up), f0 = Math.floor(f), fr = f - f0;
        const stay = best[(i + 1) * size + l * Q + f0]! * (1 - fr) + best[(i + 1) * size + l * Q + Math.min(Q - 1, f0 + 1)]! * fr;
        let b = stay + w + (k === 1 || k === 3 ? -60 : k === 2 ? slideCost : 0), a = -1;
        if (k === 3 && full) { let e = i; while (e < H && G[l]![e] === 3) e++; b = R.shoulder / 10 + best[e * size + l * Q]!; }
        if (k !== 1 && k !== 3) {
          const left = next[l]![i]! / v, kick = p.brave && next[l]![i]! < 900 && next[l]![i]! >= 1 ? ((frLateOf(Math.floor(Math.max(left, p.edge) * 60)) * 1.6) / 1000) * p.brave : 0;
          for (let m = 0; m < 6; m++) {
            if (m === l) continue;
            const d = frRing(l, m), less = -0.15 + kick - (left < p.edge - 0.6 / v ? 9 : 0);
            let x = -1e9;
            if (full && p.plan > 0) {
              const j = Math.min(H, i + TD[d]!), reach = Math.min(H, Math.round(j + (R.armed / 60) * v * 0.8));
              let at = -1;
              for (let y = j; y < reach; y++) { if (G[m]![y] === 3) { at = y; break; } if (G[m]![y]) break; }
              if (at >= 0) {
                let e = at;
                while (e < H && G[m]![e] === 3) e++;
                x = less + air(TD[d]!) + (R.smash / 10) * (1 + (R.burn / 60) * 0.24) * p.plan + best[e * size + m * Q]!;
                for (let y = j; y < e; y++) x += W[m]![y]!;
              }
            }
            if (x < -1e8) {
              const j = Math.min(H, i + TN[d]!);
              x = less + air(TN[d]!) + best[j * size + m * Q + q]!;
              if (bad[m]![Math.min(N, j + rest)]! - bad[m]![Math.max(0, j - 2)]!) x -= 60;
            }
            if (x > b + 1e-5) { b = x; a = m; }
          }
        }
        best[i * size + l * Q + q] = b;
        act[i * size + l * Q + q] = a;
      }
    }
  const off = z - z0, fill = s.charge / R.charge;
  let q = fill >= 1 ? Q - 1 : Math.min(Q - 1.01, fill * (Q - 1));
  for (let i = 0; i < H; i++) {
    const l = s.lane, a = act[i * size + l * Q + Math.floor(q)]!, sec = Math.max(0, i - off) / v;
    q = Math.min(Q - 1, q + C[l]![i]!);
    if (G[l]![i] === 2 && a < 0) {
      const sp = g.danger[l]![z0 + i]!;
      return { slide: sp, in: (sp.z0 / FR_M - z) / v - Math.max(0.08, p.edge) };
    }
    if (a >= 0) {
      const sp = frAhead(s.seed, s.level, l, s.z + Math.floor(Math.max(0, i - off) * FR_M), Math.floor(v * 0.45 * FR_M), s.broken);
      let t = sec;
      if (sp && seen(sp, s.z, v)) { const u = (sp.z0 / FR_M - z) / v - p.edge; if (Math.abs(u - t) < 1.1 / v) t = u; }
      return { in: Math.max(0, t), to: a };
    }
  }
  return null;
}

/** A finger on the cave: what it does each tick, as the input the stage would send. */
export function playerOf(skill: Skill, seed: number, level: FrLevel, salt: number): (s: FrState) => ArcadeInputEvent | null {
  const p = skill, r = rngOf(salt), c = frCourse(seed, level), blind = new Set<number>();
  for (const s of c.spans) if (s.kind >= FR_SPIKES && r() < p.blind) blind.add(s.id);
  const gauss = (): number => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
  const seen = (sp: FrSpan, me: number, v: number): boolean => !(sp.kind === FR_BOULDER && sp.z0 - me > 56 * FR_M) && !(blind.has(sp.id) && sp.z0 - me > v * p.late * FR_M);
  let next = 0, due: { t: number; to?: number; slide?: FrSpan } | null = null, letGo = 0;
  const ev = (t: number, a: number, b: number): ArcadeInputEvent => ({ t, k: FR_INPUT_KIND, a, b, c: 0, d: 0 });
  return (s) => {
    const t = s.tick + 1, now = s.tick;
    if (letGo && now >= letGo) { letGo = 0; return ev(t, Math.max(0, s.held), 0); }
    if (due) {
      if (now < due.t) return null;
      const d = due;
      due = null;
      next = now + 3;
      if (s.to >= 0 || s.hold > 0) return null;
      if (d.slide) {
        letGo = Math.round(now + 60 * Math.max(0.05, (d.slide.z1 - s.z) / FR_M / (s.v / FR_MS) + 0.06 + Math.abs(gauss()) * p.shake));
        return ev(t, s.lane, 1);
      }
      letGo = now + 5;
      return ev(t, d.to!, 1);
    }
    if (s.to >= 0 || s.hold > 0 || s.duck || now < next) return null;
    next = now + 3;
    const m = plan(s, p, seen);
    if (m && m.in < 0.1 + p.shake * 2) {
      if (m.slide) due = { t: now + 60 * Math.max(0, m.in + gauss() * p.shake * 0.8), slide: m.slide };
      else {
        let to = m.to!;
        if (r() < p.slip) to = frMod(to + (r() < 0.5 ? 1 : -1));
        if (to !== s.lane) due = { t: now + 60 * Math.max(0, m.in + gauss() * p.shake), to };
      }
    }
    return null;
  };
}
export interface Run { state: FrState; events: ArcadeInputEvent[]; hits: number[] }
export function play(seed: number, level: FrLevel, skill: Skill, salt: number): Run {
  const s = frInit(seed, level), hand = playerOf(skill, seed, level, salt), events: ArcadeInputEvent[] = [], hits: number[] = [];
  while (!s.done && s.tick < 5400) {
    const e = hand(s);
    if (e) events.push(e);
    frStep(s, e);
    if (s.cue & 128) hits.push(s.hitKind);
  }
  return { state: frClone(s), events, hits };
}
