/**
 * Circuit Duel's made-up players for circuitRev 3 (1 Jan 2027; docs/arcade-standard/circuit.md): a beginner, a good player and
 * a master, and the witness that proves the deal. They send the same taps a thumb would, one a tick, and read only what
 * the board shows, with a thumb's limits: how long between taps (`gap`, ticks), how long to see something new (`see`), how
 * many tiles ahead they read (`depth`), how often they tap once too many (`slip`), how big a loop they can picture (`arm`,
 * tiles a side), how much time they leave themselves (`slack`), how far ahead the wire must be good before they hold
 * Overdrive (`odSpare`, seconds) and how often they miss that a loop is on (`miss`). They are guesses at people: read the
 * gaps between them.
 *
 *   bun scripts/circuit3-bots.ts [deals=24] [level,level|all] [strength|styles]
 */
import {
  CT_CELLS, CT_COLS, CT_CROSS, CT_DX, CT_DY, CT_INPUT_OVERDRIVE, CT_INPUT_TURN, CT_OPP, CT_P_ONE, CIRCUIT_REV_SPLIT, circuitGameFor, ctCheckpoint, CT_CHECKPOINT_INTERVAL, ctExitFor, ctIndex, ctOnBoard, ctRotate,
} from "../src/lib/arcade/circuit";
import {
  C3_DEAD, C3_GOLD, C3_SURGE, c3Enclose, c3Follow, c3Heads, c3LookTwins, c3Parts, c3SpeedMilli, c3SplitCells, c3Units, c3Ways, c3X, c3Y, type C3Head, type C3State,
} from "../src/lib/arcade/circuit3";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeCircuitRun } from "../src/lib/duel/circuit";
import { CIRCUIT3_DEALS } from "../src/lib/duel/circuit3Deal.server";
import { LEVELS, type Level } from "../src/lib/levels/levels";

export interface Skill {
  gap: number;
  see: number;
  depth: number;
  slip: number;
  arm: number;
  slack: number;
  odSpare: number;
  miss: number;
  /** Styles: no loops, no Overdrive, or only loops between these sizes (tiles a side). */
  loops?: boolean;
  od?: boolean;
  loopMin?: number;
  loopMax?: number;
  /** Routes weighed per look (the witness looks harder). */
  reach?: number;
  /** How much more than its points a loop is worth to it (the witness, which must fill that part). */
  keen?: number;
}
export const PLAYERS = {
  beginner: { gap: 26, see: 34, depth: 3, slip: 0.12, arm: 3, slack: 1.5, odSpare: 99, miss: 0.35 },
  good: { gap: 15, see: 20, depth: 6, slip: 0.05, arm: 5, slack: 1.35, odSpare: 3.2, miss: 0.12 },
  master: { gap: 9, see: 11, depth: 9, slip: 0.015, arm: 8, slack: 1.12, odSpare: 1.7, miss: 0.02 },
} as const satisfies Record<string, Skill>;
/** No player, the prover included, taps twice within 150 ms: nobody's thumb does. */
export const TAP_MIN = 9;
/** Ticks between two changes of the Overdrive thumb: a quarter of a second. */
export const OD_GAP = 15;
export type PlayerName = keyof typeof PLAYERS;

type Need = [cell: number, mask: number, due: number];
interface Way {
  to: number;
  m: number;
  taps: number;
}
interface Plan {
  i: number;
  m: number;
  taps: number;
}
interface LoopPlan {
  rate: number;
  list: Need[];
  c: number;
  way: Set<number>;
}

/** The bot's own dice (never the sim's). */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lit = (s: C3State, i: number) => s.split !== null && (s.split.c === i || s.split.a.includes(i) || s.split.b.includes(i));
const cellOf = (h: { x: number; y: number }) => (ctOnBoard(h.x, h.y) ? ctIndex(h.x, h.y) : -1);
const tapsTo = (m: number, want: number) => {
  let k = 0;
  for (let g = m; g !== want && k < 4; k++) g = ctRotate(g);
  return k;
};
/** The ways through a square entered by `from`: each way out, the wire it needs and the taps to get there. */
function ways(s: C3State, i: number, from: number): Way[] {
  const m = s.grid[i]!;
  if (s.kind[i] === C3_DEAD || m === 0) return [];
  if (lit(s, i) || m === CT_CROSS) return m & from ? [{ to: ctExitFor(m, from), m, taps: 0 }] : [];
  const out: Way[] = [];
  let t = m;
  for (let k = 0; k < 4; k++, t = ctRotate(t)) if (t & from && !out.some((o) => o.m === t)) out.push({ to: ctExitFor(t, from), m: t, taps: k });
  return out;
}

export function circuit3Player(me: Skill, seed: number): (s: C3State) => ArcadeInputEvent | null {
  const rand = dice(seed ^ 0x51ab);
  let free = 0;
  let odFree = 0;
  let thinkAt = 0;
  let seen = "";
  let need: Need[] = [];
  let loop: LoopPlan | null = null;
  let again = -1;

  const speed = (s: C3State) => c3Units(s.lv, s.tick, false) / CT_P_ONE;
  const part = (s: C3State) => (s.pulse ? s.pulse.p / CT_P_ONE : 0);
  const open = (s: C3State) => c3Parts(s).map((p) => p.points < p.max);
  /** Hundredths of a point for a fresh tile, a terminal and a loop tile, nothing once that part is full. */
  const pays = (s: C3State) => {
    const o = open(s);
    return { wire: o[0] ? 5000 / s.lv.coreFull : 4, gold: o[2] ? 4000 / s.lv.goldFull : 6, loop: o[1] ? ((me.keen ?? 1) * 9000) / s.lv.loopFull : 4 };
  };
  const fits = (s: C3State, list: readonly Need[]): boolean => {
    let t = Math.max(0, free - s.tick);
    for (const [i, m, due] of list) {
      const k = tapsTo(s.grid[i]!, m);
      t += k * me.gap;
      if (k && t * me.slack > due) return false;
    }
    return true;
  };
  /** Ticks from the split until the halves step into their (k+1)th tile, having run `done` already. */
  const armTime = (v: number, k: number, done: number) => {
    let t = 0;
    for (let j = 0; j <= k; j++) t += (j ? 1 : 0.5) / (v * (1 + (C3_SURGE / 100) * Math.min(12, done + j)));
    return t;
  };
  function arms(s: C3State, start: C3Head, used: ReadonlySet<number>): { cells: Plan[]; next: number }[] {
    const out: { cells: Plan[]; next: number }[] = [];
    const cells: Plan[] = [];
    const cap = me.reach ?? 260;
    const go = (h: C3Head) => {
      const i = cellOf(h);
      if (i < 0) return;
      out.push({ cells: cells.slice(), next: i });
      if (cells.length >= me.arm || used.has(i) || cells.some((c) => c.i === i) || out.length > cap) return;
      for (const w of ways(s, i, h.from)) {
        cells.push({ i, m: w.m, taps: w.taps });
        go({ x: h.x + CT_DX[w.to]!, y: h.y + CT_DY[w.to]!, from: CT_OPP[w.to]! });
        cells.pop();
      }
    };
    go(start);
    return out;
  }
  /** The best loop from a crossing (or for two halves already running): arms that come together, in time, and worth it. */
  function findLoop(s: C3State, c: number, sa: C3Head, sb: C3Head, pre: readonly Plan[], tCross: number, ta: readonly number[], tb: readonly number[]): LoopPlan | null {
    const used = new Set([c, ...pre.map((q) => q.i), ...ta, ...tb]);
    const byLen = new Map<number, { cells: Plan[]; next: number }[]>();
    for (const b of arms(s, sb, used)) {
      const list = byLen.get(b.cells.length) ?? [];
      list.push(b);
      byLen.set(b.cells.length, list);
    }
    const v = speed(s);
    const pay = pays(s);
    const want = s.lv.loopFull - s.loopTiles;
    let best: LoopPlan | null = null;
    let tries = 0;
    for (const a of arms(s, sa, used))
      for (const b of byLen.get(a.cells.length) ?? []) {
        if (tries++ > 14_000) return best;
        const n = a.cells.length;
        if (n < (me.loopMin ?? 0) || n > (me.loopMax ?? 99)) continue;
        if (a.cells.some((q) => b.cells.some((r) => r.i === q.i))) continue;
        const la = [...ta, ...a.cells.map((q) => q.i)];
        const lb = [...tb, ...b.cells.map((q) => q.i)];
        let ring: number[] | null = null;
        if (a.next === b.next && s.kind[a.next] !== C3_DEAD) ring = [c, ...la, a.next, ...lb];
        else if (a.next === c && la.length > 1) ring = [c, ...la];
        else if (b.next === c && lb.length > 1) ring = [c, ...lb];
        else if (lb.includes(a.next)) ring = [c, ...la, ...lb.slice(0, lb.indexOf(a.next) + 1)];
        else if (la.includes(b.next)) ring = [c, ...lb, ...la.slice(0, la.indexOf(b.next) + 1)];
        if (!ring) continue;
        const list: Need[] = pre.map((q, k) => [q.i, q.m, (k + 1 - part(s)) / v]);
        for (let k = 0; k < n; k++) {
          const due = tCross + armTime(v, k, ta.length);
          list.push([a.cells[k]!.i, a.cells[k]!.m, due], [b.cells[k]!.i, b.cells[k]!.m, due]);
        }
        if (!fits(s, list)) continue;
        const got = c3Enclose(s, ring);
        const taps = list.reduce((t, [i, m]) => t + tapsTo(s.grid[i]!, m), 0);
        const worth = Math.min(want > 0 ? want : got.worth, got.worth) * pay.loop + got.golds.length * 2 * pay.gold + got.ring.length * pay.wire;
        const rate = (worth - taps * 6) / (tCross + armTime(v, n, ta.length) + s.lv.loopWait);
        if (!best || rate > best.rate) best = { rate, list, c, way: new Set([...pre.map((q) => q.i), c]) };
      }
    return best;
  }
  /** Where to send one pulse: the best stretch it can wire in time, and the crossings on the ways it looked at. */
  function findRoute(s: C3State, h: C3Head, cap: number, avoid: readonly number[]) {
    const v = speed(s);
    const pay = pays(s);
    let best: { total: number; cells: Plan[]; val: number } | null = null;
    const crosses: { i: number; from: number; pre: Plan[]; at: number }[] = [];
    const cells: Plan[] = [];
    const used = new Set(avoid);
    let looked = 0;
    const dueAt = (k: number) => (s.pulse ? (k + 1 - part(s)) / v : s.wait + k / v);
    const nearGold = (x: number, y: number) => {
      let b = 9;
      for (let i = 0; i < CT_CELLS; i++) if (s.kind[i] === C3_GOLD) b = Math.min(b, Math.abs(c3X(i) - x) + Math.abs(c3Y(i) - y));
      return b;
    };
    const keep = (total: number, val: number) => {
      if (!best || total > best.total) best = { total, cells: cells.slice(), val };
    };
    const go = (q: C3Head, val: number, t: number) => {
      if (looked++ > (me.reach ? 20_000 : 5_000)) return;
      const k = cells.length;
      const i = cellOf(q);
      const on = i >= 0 && !used.has(i) ? ways(s, i, q.from) : [];
      if (k >= cap || !on.length) return keep(val + (k >= cap && on.length ? 120 : -900 / (k + 1)) + (i >= 0 ? -28 * nearGold(q.x, q.y) : -200), val);
      let went = false;
      for (const w of on) {
        const t2 = t + w.taps * me.gap;
        if (w.taps && t2 * me.slack > dueAt(k)) continue;
        went = true;
        if (w.m === CT_CROSS && k <= 6 && crosses.length < 14) crosses.push({ i, from: q.from, pre: cells.slice(), at: dueAt(k) });
        cells.push({ i, m: w.m, taps: w.taps });
        used.add(i);
        go({ x: q.x + CT_DX[w.to]!, y: q.y + CT_DY[w.to]!, from: CT_OPP[w.to]! }, val + (s.spent[i]! < 0 ? pay.wire * 0.5 : 0) + (s.kind[i] === C3_GOLD ? pay.gold : 0) - w.taps * 5, t2);
        used.delete(i);
        cells.pop();
      }
      if (!went) keep(val - 900 / (k + 1), val);
    };
    go(h, 0, Math.max(0, free - s.tick));
    return { best: best as { total: number; cells: Plan[]; val: number } | null, crosses };
  }

  function think(s: C3State): void {
    const heads = c3Heads(s);
    need = [];
    loop = null;
    if (!heads.length || s.closing) return;
    const v = speed(s);
    if (s.split && s.pulse) {
      if (me.loops !== false) loop = findLoop(s, s.split.c, heads[0]!, heads[1]!, [], (0.5 - part(s)) / v, s.split.a, s.split.b);
      if (loop) {
        need = loop.list;
        return;
      }
      const busy = [...s.split.a, ...s.split.b, s.split.c];
      const both = heads.map((h) => findRoute(s, h, Math.min(me.depth, 4), busy).best);
      for (let k = 0; k < 5; k++) for (const r of both) if (r?.cells[k]) need.push([r.cells[k]!.i, r.cells[k]!.m, 0]);
      return;
    }
    const { best, crosses } = findRoute(s, heads[0]!, me.depth, []);
    const base = best ? Math.max(0, best.val) / Math.max(60, (me.depth + 1) / v) : 0;
    if (me.loops !== false && open(s)[1] && rand() > me.miss)
      for (const c of crosses) {
        const [l, r] = c3Ways(c.from);
        const arm = (to: number): C3Head => ({ x: c3X(c.i) + CT_DX[to]!, y: c3Y(c.i) + CT_DY[to]!, from: CT_OPP[to]! });
        const got = findLoop(s, c.i, arm(l), arm(r), c.pre, c.at + 0.5 / v, [], []);
        if (got && got.rate > base * 0.85 && (!loop || got.rate > loop.rate)) loop = got;
      }
    if (loop) {
      if (s.pulse) loop.way.add(ctIndex(s.pulse.x, s.pulse.y));
      need = loop.list;
    } else if (best) need = best.cells.map((c) => [c.i, c.m, 0]);
  }
  /** The planned loop can still be made. */
  function holds(s: C3State, l: LoopPlan): boolean {
    if (s.kind[l.c] === C3_DEAD || s.grid[l.c] !== CT_CROSS) return false;
    const q = s.pulse;
    if (q && (!l.way.has(ctIndex(q.x, q.y)) || (ctIndex(q.x, q.y) === l.c && s.armed !== l.c && q.p > CT_P_ONE / 2))) return false;
    return l.list.every(([i, m]) => s.spent[i]! >= 0 || tapsTo(s.grid[i]!, m) < 4);
  }
  const todo = (s: C3State) =>
    need.filter(([i, m]) => s.grid[i] !== m && !lit(s, i) && s.kind[i] !== C3_DEAD && s.grid[i] !== CT_CROSS && s.grid[i] !== 0 && s.laid[i]! <= s.tick && cellOf(s.pulse ?? { x: -1, y: 0 }) !== i && cellOf(s.twin ?? { x: -1, y: 0 }) !== i);
  const ahead = (s: C3State, h: C3Head) => {
    const f = c3Follow(s, h, 12);
    return f.cells.length + (f.end ? 0 : 3);
  };

  return (s) => {
    if (s.ended) return null;
    const t = s.tick + 1;
    const send = (k: number, a: number, b = 0): ArcadeInputEvent => ({ t, k, a, b, c: 0, d: 0 });
    const press = (i: number) => send(CT_INPUT_TURN, c3X(i), c3Y(i));
    if (again >= 0) {
      const i = again;
      again = -1;
      return press(i);
    }
    // Something moved: a new look, after the time it takes to see it. A plan already being made is kept.
    const pulses = (s.pulse ? 1 : 0) + (s.twin ? 1 : 0);
    const now = `${pulses}|${cellOf(s.pulse ?? { x: -1, y: 0 })}|${cellOf(s.twin ?? { x: -1, y: 0 })}|${s.src.k}|${s.launch ? 1 : 0}|${s.split ? 1 : 0}`;
    if (now !== seen) {
      const fresh = seen === "" || pulses !== Number(seen[0]) || !need.length;
      thinkAt = fresh ? s.tick + me.see + (s.launch ? 32 : 0) : Math.max(thinkAt, s.tick + 2);
      seen = now;
    }
    if (loop && !s.split && !s.closing && !holds(s, loop)) {
      loop = null;
      need = [];
      thinkAt ||= s.tick + 2;
    }
    if (thinkAt && s.tick >= thinkAt) {
      thinkAt = 0;
      if (!(loop && !s.split && holds(s, loop))) think(s);
    }
    const left = todo(s);
    if (s.tick >= free) {
      if (loop && !s.split && left.length <= 3 && s.armed !== loop.c && c3SplitCells(s).includes(loop.c)) {
        free = s.tick + Math.max(TAP_MIN, me.gap);
        return press(loop.c);
      }
      if (left.length) {
        const i = left[0]![0];
        free = s.tick + Math.max(TAP_MIN, Math.round(me.gap * (0.75 + rand() * 0.5)));
        if (rand() < me.slip) again = i;
        return press(i);
      }
    }
    // Overdrive when enough good wire is built ahead; let go before it runs out, and never while a loop still needs wiring.
    let want = 0;
    if (s.pulse && me.od !== false && me.odSpare < 50) {
      let good = 99;
      if (s.split && !s.closing) good = c3LookTwins(s)?.loop ? 99 : Math.min(...c3Heads(s).map((h) => ahead(s, h)));
      else if (!s.split && !(loop && s.armed === loop.c && !left.length)) good = ahead(s, c3Heads(s)[0]!);
      const busy = loop !== null && !s.split && (left.length > 0 || s.armed !== loop.c);
      want = !busy && good > me.odSpare * (c3SpeedMilli(s.lv, s.tick) / 1000) * (s.od ? 0.62 : 1) ? 1 : 0;
    }
    if (want === s.od || s.tick < odFree) return null;
    odFree = s.tick + OD_GAP;
    return send(CT_INPUT_OVERDRIVE, want);
  };
}

export interface Run3 {
  state: C3State;
  score: number;
  events: ArcadeInputEvent[];
  raw: string;
}
/** Plays a seed as the phone does and encodes the log. */
export function circuit3Run(skill: Skill, seed: number, level: Level): Run3 {
  const game = circuitGameFor(level, CIRCUIT_REV_SPLIT);
  const act = circuit3Player(skill, seed);
  let s = game.init(seed) as C3State;
  const events: ArcadeInputEvent[] = [];
  const checkpoints = [];
  while (!s.ended) {
    const ev = act(s);
    if (ev) events.push(ev);
    s = game.step(s, ev) as C3State;
    if (s.tick % CT_CHECKPOINT_INTERVAL === 0) checkpoints.push(ctCheckpoint(s));
  }
  const score = game.score(s);
  return { state: s, score, events, raw: encodeCircuitRun({ seed, claimedScore: score, events, endTick: s.tick, checkpoints }) };
}

/** The check's and the table's deals: spread out, and none of them picked. */
export const sampleSeed = (n: number) => 1000 + n * 7919;
const mean = (a: number[]) => a.reduce((t, v) => t + v, 0) / Math.max(1, a.length);
export const quantile = (a: number[], q: number) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))]!;

export interface Row3 {
  name: string;
  scores: number[];
  runs: C3State[];
}
export function circuit3Row(name: string, skill: Skill, level: Level, deals: number): Row3 {
  const runs = CIRCUIT3_DEALS[level].slice(0, deals).map((seed) => circuit3Run(skill, seed, level));
  return { name, scores: runs.map((r) => r.score), runs: runs.map((r) => r.state) };
}
export const STYLES: readonly [string, Skill][] = [
  ["good", PLAYERS.good], ["good, no loops", { ...PLAYERS.good, loops: false }], ["good, no Overdrive", { ...PLAYERS.good, od: false }], ["good, small loops only", { ...PLAYERS.good, loopMax: 2 }],
  ["master", PLAYERS.master], ["master, no loops", { ...PLAYERS.master, loops: false }], ["master, no Overdrive", { ...PLAYERS.master, od: false }], ["master, small loops only", { ...PLAYERS.master, loopMax: 2 }],
];

if (import.meta.main) {
  const [deals = "24", levels = "all", what = "strength"] = process.argv.slice(2);
  for (const level of (levels === "all" ? LEVELS : levels.split(",")) as Level[]) {
    const rows = (what === "styles" ? STYLES : Object.entries(PLAYERS)).map(([name, skill]) => circuit3Row(name, skill, level, Number(deals)));
    console.table(
      rows.map(({ name, scores, runs }) => {
        const pts = runs.map((s) => c3Parts(s).map((p) => p.points));
        return {
          level, name, low: quantile(scores, 0.1), mid: quantile(scores, 0.5), high: quantile(scores, 0.9), full: scores.filter((v) => v === 200).length,
          ...Object.fromEntries(["wire", "loops", "gold", "sparks"].map((k, n) => [k, Math.round(mean(pts.map((p) => p[n]!)))])),
          charge: Math.round(mean(runs.map((s) => s.charge))), loopT: Math.round(mean(runs.map((s) => s.loopTiles))), golds: mean(runs.map((s) => s.golds)).toFixed(1),
          nLoops: mean(runs.map((s) => s.loops)).toFixed(1), best: quantile(runs.map((s) => s.bestLoop), 0.5), lost: mean(runs.map((s) => s.broken)).toFixed(1), burns: mean(runs.map((s) => s.burns)).toFixed(1), secs: Math.round(mean(runs.map((s) => s.tick / 60))),
        };
      }),
    );
  }
}
