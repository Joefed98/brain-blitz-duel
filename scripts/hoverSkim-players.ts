/**
 * Hover hoverRev 17's computer players (a tool: hoverSkim-deal.ts proves the deal with the best of them, hoverSkim-table.ts measures the
 * spread). Each looks as far ahead as a phone shows (HK_AHEAD) or less, tries the engines it can think of, keeps the best few lines (a
 * beam search on the real sim), flies a little of the best one with hands that are `slip` ticks early or late, then looks again.
 * Nothing here is a real person: it is a way to test whether a course leaves room between players.
 */
import {
  HK_AHEAD, HK_BOTH, HK_CHECKPOINT_INTERVAL, HK_INPUT, HK_SHIP_R, HK_START_TICKS, hkNear, hkWrap, hoverSkimAdvance, hoverSkimCheckpoint, hoverSkimGameFor, hoverSkimTicks,
  type HoverSkimCheckpoint, type HoverSkimState,
} from "../src/lib/arcade/hoverSkim";
import type { HkCourse } from "../src/lib/arcade/hoverSkimCourse";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeHoverSkimRun, replayHoverSkimRun } from "../src/lib/duel/hoverSkim";
import type { Level } from "../src/lib/levels/levels";

export interface HkPlayer {
  id: string;
  /** Ticks looked ahead, lines kept, ticks a move is held at the least, moves flown before looking again. */
  ahead: number;
  beam: number;
  grain: number;
  commit: number;
  /** Ticks (one standard deviation) a press is late; the share of changes missed altogether. */
  slip: number;
  lapse: number;
  acts: readonly number[];
  /** The most it will lean (radians); whether it values momentum, and how much. */
  lean: number;
  greed: number;
  /** The room it likes round it (px). */
  margin: number;
  /** How closely it keeps to the line it means to fly. */
  hug: number;
  /** How little it likes to be left leaning, or about to hit something, where its look ahead ends. */
  steady: number;
  /** Which way it takes where there are several: 0 the quickest, 1 the next, 2 the safest. */
  way: number;
  /** Knows the course: looks past the screen's edge (the proved run only). */
  knows?: boolean;
  /** Keeps off every surface, to see what the skip is worth. */
  noSkip?: boolean;
}
export const HK_PLAYERS: Record<string, HkPlayer> = {
  best: { id: "best", knows: true, ahead: 115, beam: 220, grain: 5, commit: 4, slip: 0, lapse: 0, acts: [0, 1, 2, 3], lean: 99, greed: 1.6, margin: 4, hug: 0.25, steady: 15, way: 0 },
  master: { id: "master", ahead: 78, beam: 120, grain: 6, commit: 2, slip: 1.1, lapse: 0, acts: [0, 1, 2, 3], lean: 99, greed: 1, margin: 18, hug: 0.55, steady: 110, way: 0 },
  good: { id: "good", ahead: 66, beam: 60, grain: 7, commit: 3, slip: 1.7, lapse: 0.01, acts: [0, 1, 2, 3], lean: 99, greed: 1, margin: 20, hug: 0.55, steady: 150, way: 0 },
  beginner: { id: "beginner", ahead: 54, beam: 16, grain: 9, commit: 3, slip: 4, lapse: 0.05, acts: [0, 1, 3], lean: 0.6, greed: 0, margin: 34, hug: 0.45, steady: 0, way: 2 },
};
/** The good player's hands flying it safe: no rolls, and hardly a skip. */
HK_PLAYERS["careful"] = { ...HK_PLAYERS["good"]!, id: "careful", lean: 1, greed: 0.5, margin: 24, hug: 0.5, steady: 60, way: 1 };
HK_PLAYERS["good-noroll"] = { ...HK_PLAYERS["good"]!, id: "good-noroll", lean: 1.2 };
HK_PLAYERS["good-noskip"] = { ...HK_PLAYERS["good"]!, id: "good-noskip", noSkip: true, margin: 26 };
/** The proved best run: the master's eyes (no further than a phone shows) with hands that never slip. */
HK_PLAYERS["proof"] = { ...HK_PLAYERS["best"]!, id: "proof", knows: false, ahead: 90, beam: 160, margin: 6, steady: 90 };
HK_PLAYERS["noroll"] = { ...HK_PLAYERS["best"]!, id: "noroll", lean: 1.15 };
HK_PLAYERS["noskip"] = { ...HK_PLAYERS["best"]!, id: "noskip", noSkip: true, margin: 26 };
HK_PLAYERS["master-noroll"] = { ...HK_PLAYERS["master"]!, id: "master-noroll", lean: 1.3 };
HK_PLAYERS["master-noskip"] = { ...HK_PLAYERS["master"]!, id: "master-noskip", noSkip: true, margin: 26 };
HK_PLAYERS["longway"] = { ...HK_PLAYERS["best"]!, id: "longway", way: 2 };

const FP = 256;
export const pxs = (v: number): number => (v * 60) / 65_536;

/** The line a player means to fly, by the way it takes, every px of course. */
export function hkLine(c: HkCourse, way: number): Float32Array {
  const p: [number, number][] = [[0, 430]];
  for (const part of c.parts) p.push(...part.ways[Math.min(part.ways.length - 1, way)]!.pts);
  p.push([c.len + 900, 500]);
  p.sort((a, b) => a[0] - b[0]);
  const out = new Float32Array(c.len + 900);
  let i = 1;
  for (let x = 0; x < out.length; x++) {
    while (i < p.length - 1 && p[i]![0] < x) i++;
    const a = p[i - 1]!;
    const b = p[i]!;
    out[x] = a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / Math.max(1, b[0] - a[0])));
  }
  return out;
}
function dice(seed: number) {
  let s = Math.imul(seed, 2654435761) >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { r, gauss: () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r()) };
}

export interface HkFlight {
  state: HoverSkimState;
  events: ArcadeInputEvent[];
  checkpoints: HoverSkimCheckpoint[];
  /** Every tick's state, when asked for. */
  states: HoverSkimState[];
}
export interface HkFlyOptions {
  /** Keep every state. */
  keep?: boolean;
  /** Fly on past the 90 s, to see when it would have finished. */
  beyond?: boolean;
  /** The stamp flown (17 when absent). */
  rev?: number;
}
/** A state copied field by field into another (a spread's copy, without making a new one each time). */
const copyInto = new Function("a", "b", `${Object.keys(hoverSkimGameFor("normal").init(1)).map((k) => `b.${k}=a.${k};`).join("")}return b;`) as (a: HoverSkimState, b: HoverSkimState) => HoverSkimState;
/** The looks ahead reuse these. */
const pool: HoverSkimState[] = [];
const spare = {} as HoverSkimState;
/** A whole race by one player. */
export function hkFly(seed: number, level: Level, who: HkPlayer, luck = 1, best = 66, o: HkFlyOptions = {}): HkFlight & { finish: number; at90: number } {
  const game = hoverSkimGameFor(level, best, o.rev);
  const { r, gauss } = dice(luck * 7919 + (seed % 100_003));
  let s: HoverSkimState = { ...game.init(seed) };
  const line = hkLine(s.course, who.way);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: HoverSkimCheckpoint[] = [];
  const states: HoverSkimState[] = o.keep ? [{ ...s }] : [];
  let act = 0;
  let at90 = 0;
  const go = (a: number) => {
    if (a !== act) {
      act = a;
      if (!s.ended) events.push({ t: s.tick + 1, k: HK_INPUT, a, b: 0, c: 0, d: 0 });
    }
    hoverSkimAdvance(s, act);
    if (s.ended === 2 && o.beyond) s.ended = 0;
    if (hoverSkimTicks(s) === 5_400) at90 = s.x;
    if (s.tick % HK_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverSkimCheckpoint(s));
    if (o.keep) states.push({ ...s });
  };
  // On the lights: both thumbs down soon after green, as late as the hands are slow.
  const off = HK_START_TICKS + 2 + Math.round(Math.abs(gauss()) * who.slip * 1.5);
  while (s.tick < off) go(0);
  const base = s.base;
  const worth = (q: HoverSkimState, from: HoverSkimState): number => {
    const px = q.x / FP;
    let w = px - from.x / FP + pxs(q.gain) * who.greed - (q.crashes - from.crashes) * 900 - (q.scrapes - from.scrapes) * 60;
    const y = q.y / FP;
    w -= Math.max(0, Math.abs(y - line[Math.min(line.length - 1, Math.round(px + 60))]!) - 14) * who.hug;
    const lean = Math.abs(hkWrap(q.a)) / 10_430;
    if (lean > who.lean) w -= 700;
    else if (who.lean < 9) w -= lean * 10;
    for (const b of hkNear(q.course, q.x)) {
      const cx = Math.max(b.x, Math.min(b.x + b.w, px));
      const cy = Math.max(b.y, Math.min(b.y + b.h, y));
      const d = Math.hypot(px - cx, y - cy) - HK_SHIP_R / FP;
      if (d < who.margin) w -= (who.margin - d) * (Math.abs(px - cx) < 1 && b.lit && who.greed > 0.3 && !who.noSkip ? 0.12 : 1.6);
    }
    if (who.noSkip) w -= (q.skips - from.skips) * 80;
    return w;
  };
  interface Node {
    s: HoverSkimState;
    back: Node | null;
    /** The engines it got here by (-1 at the start of a look). */
    act: number;
    w: number;
  }
  const pathOf = (n: Node): number[] => {
    const out: number[] = [];
    for (let q: Node | null = n; q && q.act >= 0; q = q.back) out.push(q.act);
    return out.reverse();
  };
  let used = 0;
  const take = (from: HoverSkimState): HoverSkimState => copyInto(from, (pool[used++] ??= {} as HoverSkimState));
  const over = () => (o.beyond ? s.ended === 1 || s.tick > 12_000 : s.ended !== 0);
  while (!over()) {
    if (s.hold > 1) {
      go(who.acts.includes(3) && s.hold < 8 ? 0 : act);
      continue;
    }
    const seen = who.knows ? Infinity : s.x + HK_AHEAD * FP;
    used = 0;
    let row: Node[] = [{ s, back: null, act: -1, w: 0 }];
    const deep = Math.round(who.ahead / who.grain);
    for (let d = 0; d < deep; d++) {
      const by = new Map<number, Node>();
      for (const n of row) {
        for (const a of who.acts) {
          const q = take(n.s);
          for (let i = 0; i < who.grain; i++) hoverSkimAdvance(q, a);
          if (q.ended === 2) q.ended = 0;
          const w = worth(q, s) - (n.act >= 0 && n.act !== a ? 1.5 : 0);
          const k = (((Math.floor(q.y / 1_900) * 97 + Math.floor(q.vy / 48_000) + 40) * 61 + Math.floor((q.a & 65_535) / 3_800)) * 41 + Math.floor(q.w / 60_000) + 14) * 7 + Math.min(6, q.crashes % 7);
          const h = by.get(k);
          if (!h) by.set(k, { s: q, back: n, act: a, w });
          else if (w > h.w) {
            h.s = q;
            h.back = n;
            h.act = a;
            h.w = w;
          } else used--;
        }
      }
      row = [...by.values()].sort((p, q) => q.w - p.w).slice(0, who.beam);
      if (row[0]!.s.x > seen || row[0]!.s.ended) break;
    }
    // The last look: of the best lines, the one it could level out of and fly on from.
    let pick = row[0]!;
    if (who.steady) {
      let top = -Infinity;
      for (const n of row.slice(0, 24)) {
        const q = copyInto(n.s, spare);
        const lean = Math.abs(hkWrap(q.a)) / 10_430;
        const crashes = q.crashes;
        for (let i = 0; i < 26 && !q.ended; i++) hoverSkimAdvance(q, q.vy > 60_000 || Math.abs(hkWrap(q.a)) > 6_000 ? 3 : 0);
        const w = n.w - who.steady * lean - (q.crashes > crashes ? who.steady * 5 : 0);
        if (w > top) {
          top = w;
          pick = n;
        }
      }
    }
    const path = pathOf(pick);
    const n = Math.min(path.length, who.commit) * who.grain;
    const changes: [number, number][] = [];
    for (let i = 0, held = act; i < Math.min(path.length, who.commit); i++) {
      if (path[i] === held) continue;
      held = path[i]!;
      if (r() >= who.lapse) changes.push([i * who.grain + Math.round(Math.abs(gauss()) * who.slip), held]);
    }
    let now = act;
    for (let i = 0; i < n && !over(); i++) {
      for (const c of changes) if (c[0] <= i) now = c[1];
      go(now);
    }
  }
  void base;
  void HK_BOTH;
  return { state: s, events, checkpoints, states, finish: s.ended === 1 ? hoverSkimTicks(s) / 60 : 999, at90: s.ended === 1 && hoverSkimTicks(s) <= 5_400 ? 1 : (at90 / FP - 60) / (s.course.len - 60) };
}
/** The flight as the phone would send it, through the server's own replay. */
export function hkServer(seed: number, level: Level, best: number, f: HkFlight, rev?: number) {
  const game = hoverSkimGameFor(level, best, rev);
  const raw = encodeHoverSkimRun({ seed, claimedScore: game.score(f.state), events: f.events, endTick: f.state.tick, checkpoints: f.checkpoints });
  return { raw, result: replayHoverSkimRun(seed, raw, level, best, undefined, rev) };
}
/** A list of held engines a tick, from a run's events (the witness fixture keeps only the changes). */
export function hkPlay(seed: number, level: Level, best: number, changes: readonly (readonly [number, number])[], rev?: number): HkFlight {
  const game = hoverSkimGameFor(level, best, rev);
  let s = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const checkpoints: HoverSkimCheckpoint[] = [];
  let i = 0;
  while (!s.ended) {
    let e: ArcadeInputEvent | null = null;
    if (i < changes.length && changes[i]![0] === s.tick + 1) {
      e = { t: s.tick + 1, k: HK_INPUT, a: changes[i]![1], b: 0, c: 0, d: 0 };
      events.push(e);
      i++;
    }
    s = game.step(s, e);
    if (s.tick % HK_CHECKPOINT_INTERVAL === 0) checkpoints.push(hoverSkimCheckpoint(s));
  }
  return { state: s, events, checkpoints, states: [] };
}
