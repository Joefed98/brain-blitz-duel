/**
 * Stampede (Arcade, stampedeRev 1, 27 Dec 2026; docs/arcade-standard/stampede.md). Five men run up the road at pairs of
 * gates. A gate works only on the men who go through IT, so where the squad straddles the line is the game: +20 pays twenty
 * for a single man, ×3 needs the crowd. Drag to steer. Hold for a tight pack; lift and they fan out, which sweeps up the men
 * waiting on the road and reaches both outside gates of a three. Saws and red mobs take whoever touches them. Three walls,
 * each with its number: bring fewer and the run ends there; bring enough and they pile over it, and one in five runs on.
 *
 * The phone sends what the thumb holds (k1: where the squad is steered to, thumb down or up) on the tick it changes.
 * Integer only (CLAUDE.md rule 1): positions in 1/256 px, angles in 65536ths (trig.ts). The road is dealt from the seed at
 * init, by playing it through with the best split at every gate, so every number fits the squad that reaches it.
 */
import { clampInt, inputRange, rngBelow, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent, type InputRange } from "./engine";
import { stdLine, stdPart, stdScore, stdSum, type StdPart, type StdSpec } from "./arcadeStandard";
import { hashInts } from "./cards/cards";
import { STAMPEDE_LEVELS, type StampedeLevel } from "./stampedeLevels";
import { icos, isin, isqrt } from "./trig";
import type { Level } from "@/lib/levels/levels";

export const STAMPEDE_REV = 1;
const P = 256;

/* ================================ World ================================= */

/** The clock (a full run is over well before it). */
export const ST_RUN_TICKS = 75 * TICKS_PER_SECOND;
/** The road's half width, and how far the squad's middle may steer (px). */
export const ST_HALF = 150;
export const ST_EDGE = 142;
/** Steering (px a tick). */
export const ST_STEER = 7;
/** Fan steps from a tight pack to spread right out, one a tick. */
export const ST_FAN = 12;
export const ST_START = 5;
export const ST_MAX = 999;
/** How far from the squad's spread a waiting man may stand and still be picked up (px). */
export const ST_REACH = 9;
/** Ticks the squad climbs a wall; of those who climb, one in this many runs on (the rest hold it). */
export const ST_CLIMB = 72;
export const ST_RUN_ON = 5;
/** A gate split this close to the best pays in full (hundredths). */
export const ST_FULL_AT = 95;
/** Of a gate's hundred: what sending everyone through the better gate pays; the split earns the rest. */
export const ST_SIDE_PAYS = 35;
/** The waiting men that pay in full (hundredths of those on the road). */
export const ST_MEN_FULL = 80;
/** Sliding lines and movers: turn a tick (65536ths). */
const SLIDE_W = 300;
const MOVE_W = 350;

export const ST_INPUT = 1;
export const ST_INPUT_RANGES: readonly InputRange[] = [inputRange(ST_INPUT, [-ST_EDGE, ST_EDGE], [0, 1])];

/* ================================ The squad ================================= */

/** The tight pack's radius (px) for `n` men, and the spread at fan step `f`. */
export const stPack = (n: number): number => Math.min(56, 9 + Math.floor((52 * isqrt(n * 10_000)) / 1_000));
export function stWide(n: number, f: number): number {
  const r = stPack(n);
  const wide = Math.min(136, Math.floor((r * 12) / 5) + 22);
  return r + Math.floor(((wide - r) * f) / ST_FAN);
}
/** Man `k`'s place in the squad (1/256 px from its middle): a sunflower, `x` across and `y` up the road. */
export function stSlot(k: number, n: number, f: number): { x: number; y: number } {
  const a = (k * 25_032) & 65_535;
  // 256 × √((k + ½) ÷ n)
  const q = isqrt(Math.floor(((2 * k + 1) * 32_768) / n));
  const r = stPack(n);
  const deep = Math.floor((r * (82 - Math.floor((46 * f) / ST_FAN))) / 100);
  return { x: Math.floor((icos(a) * q * stWide(n, f)) / 16_384), y: Math.floor((isin(a) * q * deep) / 16_384) };
}
const slotX = (k: number, n: number, f: number): number => stSlot(k, n, f).x;
/** Man `k` across the road (1/256 px): nobody leaves it. */
export const stManX = (k: number, n: number, f: number, x: number): number => clampInt(x + slotX(k, n, f), -ST_HALF * P, ST_HALF * P);

/* ================================ The road ================================= */

export type GateKind = "+" | "x" | "-" | "/";
export interface StGate {
  k: GateKind;
  v: number;
}
export const ST_GATE = 1;
export const ST_MAN = 2;
export const ST_SAW = 3;
export const ST_MOB = 4;
export const ST_WALL = 5;

export interface StRow {
  t: number;
  /** Where on the road (1/256 px). */
  z: number;
  /** Gates: left to right, and the lines between them (px), all sliding by `amp` (px) from phase `ph`. */
  gates?: StGate[];
  cuts?: number[];
  /** A man, saw or mob: its middle across (px), swinging by `amp`. */
  x: number;
  amp: number;
  ph: number;
  /** A man's worth, a mob's count, a wall's number. */
  v: number;
  /** A saw's or mob's width (px). */
  w: number;
}

export interface StRoad {
  rows: StRow[];
  gates: number;
  men: number;
  traps: number;
  /** The squad that reaches each wall with every gate split best. */
  best: number[];
  end: number;
}

export function stGateOut(g: StGate, m: number): number {
  if (m <= 0) return 0;
  if (g.k === "+") return m + g.v;
  if (g.k === "x") return m * g.v;
  return g.k === "-" ? Math.max(0, m - g.v) : Math.floor((m + g.v - 1) / g.v);
}

/** A row's lines (1/256 px) on tick `t`. */
export const stCuts = (row: StRow, t: number): number[] => {
  const slide = row.amp ? (row.amp * isin(row.ph + SLIDE_W * t)) >> 6 : 0;
  return row.cuts!.map((c) => c * P + slide);
};
/** A saw's or mob's middle (1/256 px) on tick `t`. */
export const stAt = (row: StRow, t: number): number => row.x * P + (row.amp ? (row.amp * isin(row.ph + MOVE_W * t)) >> 6 : 0);

/** How many of the squad go through each gate. */
export function stSplit(n: number, x: number, f: number, cuts: readonly number[]): number[] {
  const out = [...cuts.map(() => 0), 0];
  for (let k = 0; k < n; k++) {
    const m = stManX(k, n, f, x);
    let g = 0;
    while (g < cuts.length && m >= cuts[g]!) g++;
    out[g]! += 1;
  }
  return out;
}
export const stOut = (gates: readonly StGate[], split: readonly number[]): number => Math.min(ST_MAX, gates.reduce((a, g, i) => a + stGateOut(g, split[i]!), 0));

export interface StBest {
  v: number;
  /** The middle of the best places to be (px), and the fan. */
  x: number;
  f: number;
}
const sorted = new Map<number, number[]>();
/** The squad's offsets, left to right (kept: the search below asks for the same few sizes again and again). */
function offsets(n: number, f: number): number[] {
  const key = n * 16 + f;
  let xs = sorted.get(key);
  if (!xs) {
    if (sorted.size > 400) sorted.clear();
    xs = Array.from({ length: n }, (_, k) => slotX(k, n, f)).sort((a, b) => a - b);
    sorted.set(key, xs);
  }
  return xs;
}
/** The best any place across the road makes of a gate row; three gates are also searched with the squad fanned. */
export function stBest(n: number, gates: readonly StGate[], cuts: readonly number[]): StBest {
  let best: StBest = { v: 0, x: 0, f: 0 };
  let runs = 0;
  for (const f of cuts.length > 1 ? [ST_FAN, 9, 6, 3, 0] : [0]) {
    const xs = offsets(n, f);
    let from = 0;
    for (let x = -ST_EDGE; x <= ST_EDGE; x += 2) {
      let before = 0;
      let v = 0;
      for (let g = 0; g < gates.length; g++) {
        let lo = n;
        if (g < cuts.length) {
          // Men left of the line, counted as stSplit does (nobody stands left of the road's edge).
          const c = cuts[g]! <= -ST_HALF * P ? -1e9 : cuts[g]! > ST_HALF * P ? 1e9 : cuts[g]! - x * P;
          lo = 0;
          let hi = n;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (xs[mid]! < c) lo = mid + 1;
            else hi = mid;
          }
        }
        v += stGateOut(gates[g]!, lo - before);
        before = lo;
      }
      v = Math.min(ST_MAX, v);
      if (v > best.v) {
        best = { v, x, f };
        from = x;
        runs = 1;
      } else if (v === best.v && f === best.f && x === from + 2 * runs) {
        runs += 1;
        best = { v, x: from + runs - 1, f };
      }
    }
  }
  return best;
}

/** A gate's pay in hundredths: up to ST_SIDE_PAYS from the worse gate to the better one alone, the rest for the split. */
export function stGatePay(n: number, gates: readonly StGate[], v: number, best: number): number {
  const full = Math.floor((best * ST_FULL_AT + 99) / 100);
  if (v >= full) return 100;
  const alone = gates.map((g) => Math.min(ST_MAX, stGateOut(g, n))).sort((a, b) => a - b);
  const lo = alone[0]!;
  const hi = Math.min(full, alone[alone.length - 1]!);
  if (v >= hi) return ST_SIDE_PAYS + Math.floor(((100 - ST_SIDE_PAYS) * (v - hi)) / Math.max(1, full - hi));
  return v <= lo ? 0 : Math.floor((ST_SIDE_PAYS * (v - lo)) / Math.max(1, hi - lo));
}

/** Who is left to run on past a wall. */
export const stPast = (n: number): number => Math.max(ST_START, Math.floor(n / ST_RUN_ON));

/** What the squad should have grown to by share `u` (of 1024) of a leg: a doubling curve, whole numbers. */
const GROW = [0, 35, 82, 145, 229, 341, 491, 691, 1000];
function grown(from: number, to: number, done: number, of: number): number {
  const at = Math.floor((done * 8 * 100) / of);
  const i = Math.min(7, Math.floor(at / 100));
  const g = GROW[i]! + Math.floor(((GROW[i + 1]! - GROW[i]!) * (at - i * 100)) / 100);
  return from + Math.floor(((to - from) * g) / 1000);
}
const AIM = [65, 200, 520];
/** Gate numbers people can work with. */
function round(v: number): number {
  if (v < 12) return Math.max(2, v);
  if (v < 60) return Math.floor((v + 1) / 2) * 2;
  return v < 200 ? Math.floor((v + 2) / 5) * 5 : Math.floor((v + 5) / 10) * 10;
}

const roads = new Map<string, StRoad>();
export function stRoad(seed: number, level: Level): StRoad {
  const key = `${seed}|${level}`;
  let road = roads.get(key);
  if (!road) {
    if (roads.size > 24) roads.clear();
    road = deal(seed, STAMPEDE_LEVELS[level]);
    roads.set(key, road);
  }
  return road;
}

function deal(seed: number, L: StampedeLevel): StRoad {
  let rng = Math.imul(seed | 0, 0x9e3779b1) ^ 0x57a3;
  const below = (n: number): number => {
    const r = rngBelow(rng, n);
    rng = r.state;
    return r.value;
  };
  const pct = (p: number): boolean => below(100) < p;
  const pick = <T>(xs: readonly T[]): T => xs[below(xs.length)]!;
  const rows: StRow[] = [];
  const row = (t: number, z: number, more: Partial<StRow>): void => void rows.push({ t, z: z * P, x: 0, amp: 0, ph: 0, v: 0, w: 0, ...more });
  const best: number[] = [];
  // `n`: the squad with every split best. `low`: one that only ever takes the better gate and half the waiting men.
  let n = ST_START;
  let low = ST_START;
  let z = 520;
  let last = "";
  let since = 2;
  const pair = (kind: string, n: number): { gates: StGate[]; cuts: number[] } => {
    const k = pick(L.times);
    const some = (lo: number, hi: number): number => round(Math.floor((n * (lo + below(hi - lo))) / 100));
    const plus = (): StGate => ({ k: "+", v: round(4 + Math.floor((n * (15 + below(30))) / 100)) });
    const times: StGate = { k: "x", v: k };
    if (kind === "px" && n >= 12 && pct(L.triple)) {
      // Three side by side: the crowd's gate in the middle, just narrower than the squad fanned right out.
      const half = Math.floor((stWide(n, ST_FAN) * (86 + below(8))) / 100);
      const mid = below(41) - 20;
      return { gates: [{ k: "+", v: some(25, 70) }, times, { k: "+", v: some(25, 70) }], cuts: [Math.max(-118, mid - half), Math.min(118, mid + half)] };
    }
    let gates: StGate[];
    if (kind === "px") gates = [{ k: "+", v: some((k - 1) * 50, (k - 1) * 130) }, times];
    else if (kind === "pp") {
      gates = [plus(), plus()];
      if (gates[0]!.v === gates[1]!.v) gates[1]!.v += 3;
    } else if (kind === "xm") gates = [times, { k: "-", v: some(30, 80) }];
    else if (kind === "md") gates = [{ k: "-", v: some(35, 80) }, { k: "/", v: 2 + below(2) }];
    else gates = [times, { k: "/", v: 2 }];
    if (below(2)) gates.reverse();
    return { gates, cuts: [pct(L.aside) ? (below(2) ? 1 : -1) * (48 + below(24)) : below(61) - 30] };
  };
  L.gates.forEach((count, leg) => {
    const from = n;
    for (let q = 0; q < count; q++) {
      // Draws gates until the best split leaves about the squad this stretch of the leg should hold (else the nearest seen).
      const want = grown(from, AIM[leg]!, q + 1, count);
      let got: { gates: StGate[]; cuts: number[]; v: number; kind: string; miss: number } | null = null;
      for (let tries = 0; tries < 14 && (!got || got.miss > 0); tries++) {
        let kind = pick(["px", "px", "px", "px", "px", "pp", "xm", "xd", "md"]);
        if (q === 0 && leg === 0) kind = "pp";
        else if (kind === last && kind !== "px") kind = "px";
        // Gates that can only cost come at most once in three.
        if (kind === "md" && since < 2) kind = "pp";
        const g = pair(kind, n);
        const v = Math.max(1, stBest(n, g.gates, g.cuts.map((c) => c * P)).v);
        const low = q === count - 1 ? 85 : 60;
        const high = q === count - 1 ? 118 : 200;
        const miss = v * 100 < want * low ? want * low - v * 100 : v * 100 > want * high ? v * 100 - want * high : 0;
        if (!got || miss < got.miss) got = { ...g, v, kind, miss };
      }
      const { gates, cuts, kind } = got!;
      last = kind;
      since = kind === "md" ? 0 : since + 1;
      const amp = cuts.length === 1 && q > 0 && pct(L.slide) ? 26 : 0;
      row(ST_GATE, z, { gates, cuts, amp, ph: below(65_536) });
      n = got!.v;
      low = Math.max(1, Math.min(ST_MAX, Math.max(...gates.map((g) => stGateOut(g, low)))));
      z += 165;
      const men = 5 + below(4);
      const each = Math.max(1, Math.floor((n * 15 + 500) / 1000));
      const start = below(65_536);
      for (let e = 0; e < men; e++) row(ST_MAN, z + e * 17, { x: clampInt(((95 * isin(start + e * 5_700)) >> 14) + below(49) - 24, -132, 132), v: each });
      n = Math.min(ST_MAX, n + Math.floor((men * each * 4) / 5));
      low = Math.min(ST_MAX, low + Math.floor((men * each) / 2));
      z += men * 17 + 80;
      if (leg + q > 0 && pct(L.traps)) {
        const side = below(2) ? 1 : -1;
        const ph = below(65_536);
        if (below(2)) row(ST_MOB, z, { v: Math.max(2, Math.floor((n * (20 + below(20))) / 100)), w: 60 + below(26), x: side * (56 + below(44)), amp: below(2) ? 30 : 0, ph });
        else row(ST_SAW, z, { w: 72 + below(24), x: side * (50 + below(46)), amp: 24 + below(24), ph });
        z += 185;
      } else z += 20;
    }
    const need = Math.max(8, Math.floor((low + Math.floor(((n - low) * L.wall[leg]!) / 100)) / 5) * 5);
    best.push(n);
    row(ST_WALL, z + 70, { v: need });
    n = stPast(n);
    low = stPast(need);
    z += 360;
  });
  const has = (...kinds: number[]) => rows.filter((r) => kinds.includes(r.t)).length;
  return { rows, gates: has(ST_GATE), men: has(ST_MAN), traps: has(ST_SAW, ST_MOB), best, end: rows[rows.length - 1]!.z };
}

/* ================================ The run ================================= */

export interface StLastGate {
  row: number;
  tick: number;
  was: number;
  out: number;
  best: number;
  pay: number;
  split: number[];
}

export interface StState {
  tick: number;
  seed: number;
  level: Level;
  rev: number;
  /** The squad's middle across, where the thumb steers it, and up the road (1/256 px). */
  x: number;
  tx: number;
  z: number;
  /** Thumb down; fan step. */
  held: number;
  f: number;
  n: number;
  /** The next row. */
  ri: number;
  /** Ticks into a wall's climb, 0 on the road. */
  climb: number;
  /** Walls beaten. */
  walls: number;
  /** Gate pay so far (hundredths), gates passed, waiting men picked up, traps passed with nobody lost. */
  pay: number;
  passed: number;
  men: number;
  clean: number;
  traps: number;
  top: number;
  /** Rows whose waiting man was picked up (drawing). */
  got: number[];
  gate: StLastGate | null;
  lostAt: number;
  lost: number;
  /** 0 running, 1 over the last wall, 2 short at a wall, 3 nobody left, 4 out of time. */
  ended: number;
  endTick: number;
  acted: number;
}

export function stInit(seed: number, level: Level = "normal", rev: number = STAMPEDE_REV): StState {
  return {
    tick: 0, seed, level, rev, x: 0, tx: 0, z: 0, held: 0, f: 0, n: ST_START, ri: 0, climb: 0, walls: 0, pay: 0, passed: 0, men: 0, clean: 0, traps: 0,
    top: ST_START, got: [], gate: null, lostAt: -1, lost: 0, ended: 0, endTick: 0, acted: 0,
  };
}

const end = (s: StState, how: number): StState => {
  s.ended = how;
  s.endTick = s.tick;
  return s;
};

export function stStep(prev: StState, input: ArcadeInputEvent | null): StState {
  if (prev.ended) return prev;
  const s: StState = { ...prev, tick: prev.tick + 1 };
  const L = STAMPEDE_LEVELS[s.level];
  const road = stRoad(s.seed, s.level);
  if (input && input.k === ST_INPUT) {
    s.tx = clampInt(input.a, -ST_EDGE, ST_EDGE) * P;
    s.held = input.b ? 1 : 0;
    s.acted = 1;
  }
  s.x += clampInt(s.tx - s.x, -ST_STEER * P, ST_STEER * P);
  s.f = clampInt(s.f + (s.held || !s.acted ? -1 : 1), 0, ST_FAN);
  if (s.climb) {
    s.climb += 1;
    if (s.climb <= ST_CLIMB) return s;
    s.climb = 0;
    s.n = stPast(s.n);
  }
  s.z += L.speed;
  while (s.ri < road.rows.length && road.rows[s.ri]!.z <= s.z) {
    const index = s.ri++;
    const row = road.rows[index]!;
    if (row.t === ST_GATE) {
      const cuts = stCuts(row, s.tick);
      const split = stSplit(s.n, s.x, s.f, cuts);
      const out = stOut(row.gates!, split);
      const best = stBest(s.n, row.gates!, cuts).v;
      const pay = stGatePay(s.n, row.gates!, out, best);
      s.gate = { row: index, tick: s.tick, was: s.n, out, best, pay, split };
      s.pay += pay;
      s.passed += 1;
      s.n = out;
    } else if (row.t === ST_MAN) {
      if (Math.abs(row.x * P - s.x) <= (stWide(s.n, s.f) + ST_REACH) * P) {
        s.n = Math.min(ST_MAX, s.n + row.v);
        s.men += 1;
        s.got = [...s.got, index];
      }
    } else if (row.t === ST_WALL) {
      if (s.n < row.v) return end(s, 2);
      s.walls += 1;
      if (s.ri >= road.rows.length) return end(s, 1);
      s.climb = 1;
      return s;
    } else {
      const at = stAt(row, s.tick);
      let hit = 0;
      for (let k = 0; k < s.n; k++) if (Math.abs(stManX(k, s.n, s.f, s.x) - at) * 2 < row.w * P) hit += 1;
      if (hit && row.t === ST_MOB) hit = Math.min(row.v, s.n);
      s.traps += 1;
      if (hit) {
        s.n -= hit;
        s.lost = hit;
        s.lostAt = s.tick;
      } else s.clean += 1;
    }
    s.top = Math.max(s.top, s.n);
    if (s.n <= 0) return end(s, 3);
  }
  return s.tick >= ST_RUN_TICKS ? end(s, 4) : s;
}

/* ================================ Score ================================= */

const ST_GATES_MAX = 100;
const ST_WALLS_MAX = 50;
const ST_TRAPS_MAX = 30;
const ST_MEN_MAX = 20;
const stMenFull = (men: number): number => Math.floor((men * ST_MEN_FULL) / 100);

export const ST_STD_SPEC: StdSpec = {
  field: "stampedeRev",
  rev: STAMPEDE_REV,
  parts: [
    { key: "core", label: "Gates", max: ST_GATES_MAX, how: "an even share for each gate, by how close you got to its best split" },
    { key: "walls", label: "Walls", max: ST_WALLS_MAX, how: "16 or 17 for each wall you get over" },
    { key: "traps", label: "Clean passes", max: ST_TRAPS_MAX, how: "an even share for each saw and mob you pass without losing anyone" },
    { key: "men", label: "Men picked up", max: ST_MEN_MAX, how: `a share for each waiting man you pick up, all of it for ${ST_MEN_FULL} in every 100 of them` },
  ],
};

export function stStdParts(s: StState): StdPart[] | null {
  if (!s || s.rev < STAMPEDE_REV) return null;
  const road = stRoad(s.seed, s.level);
  return [
    stdPart(ST_STD_SPEC, "core", stdLine(ST_GATES_MAX, s.pay, road.gates * 100), `${s.passed} of ${road.gates} gates`),
    stdPart(ST_STD_SPEC, "walls", stdLine(ST_WALLS_MAX, s.walls, 3), `${s.walls} of 3`),
    stdPart(ST_STD_SPEC, "traps", stdLine(ST_TRAPS_MAX, s.clean, road.traps), `${s.clean} of ${road.traps}`),
    stdPart(ST_STD_SPEC, "men", stdLine(ST_MEN_MAX, s.men, stMenFull(road.men)), `${s.men} of ${road.men}`),
  ];
}

export const stScore = (s: StState): number => stdScore(stStdParts(s) ?? [], Boolean(s.acted));
/** The parts' sum before the at-least-1 rule (the live HUD). */
export const stPartsSum = (s: StState): number => stdSum(stStdParts(s) ?? []);

/* ============================== Checkpoints ============================== */

export const ST_CHECKPOINT_INTERVAL = 300;
export const ST_CHECKPOINT_KEYS = ["tick", "n", "walls", "checksum"] as const;
export interface StCheckpoint {
  tick: number;
  n: number;
  walls: number;
  checksum: number;
}
export function stCheckpoint(s: StState): StCheckpoint {
  return { tick: s.tick, n: s.n, walls: s.walls, checksum: hashInts([s.tick, s.x, s.tx, s.z, s.held, s.f, s.n, s.ri, s.climb, s.walls, s.pay, s.passed, s.men, s.clean, s.traps, s.lostAt, s.ended, s.acted]) };
}

/* ================================ Game ================================ */

export const stLevelOf = (level?: string | null): Level => (level === "easy" || level === "hard" || level === "expert" ? level : "normal");
const games = new Map<string, ArcadeGame<StState, ArcadeInputEvent | null>>();
/** Stampede at a level: what the phone plays and the server replays. */
export function stampedeGameFor(levelName?: string | null, rev: number = STAMPEDE_REV): ArcadeGame<StState, ArcadeInputEvent | null> {
  const level = stLevelOf(levelName);
  const key = `${rev}|${level}`;
  let g = games.get(key);
  if (!g) {
    g = { key: "stampede", runTicks: ST_RUN_TICKS, init: (seed) => stInit(seed, level, rev), step: stStep, isOver: (s) => s.ended !== 0, score: stScore, draw: () => {}, inputRanges: ST_INPUT_RANGES };
    games.set(key, g);
  }
  return g;
}
export const stampedeGame = stampedeGameFor("normal");
