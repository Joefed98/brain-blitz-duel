/**
 * Rainbow Bridge's courses on inkRev 19 (flexible ink; docs/arcade-standard/inkbridge.md "inkRev 19").
 *
 * Every level is built round a drawing that works: a stroke or two are drawn at random, the coin is dropped on them by the
 * sim's own step, the pot goes where the coin comes down, and birds fill the rest of the sky. It is kept only when the same
 * drawing still pots after a hand's wobble. Ten kept levels make a course, and a course is kept only when a run drawn at a
 * human's pace (pauses of PAUSE ticks against HUMAN_LIMITS' 24) scores exactly 200 through the server's own replay, as
 * built and mirrored left to right.
 *
 *   bun scripts/ink-flex-courses.ts            builds the course file and its witnesses (4 workers)
 *   bun scripts/ink-flex-courses.ts --check    replays every witness: 200 on every deal, and the course file is theirs
 */
import { existsSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { decodeInputEvents, encodeInputEvents, isqrt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import * as ink from "../src/lib/arcade/inkBridge";
import type { InkLevel, InkSeg, InkState } from "../src/lib/arcade/inkBridge";
import {
  decodeInkFlexSpec, encodeInkFlexSpec, inkFlexDeal, inkFlexGiveAt, inkFlexHolds, inkFlexLevel, inkFlexLiveFrom, inkFlexParts, inkFlexGame, mirrorInkFlexSpec, moveFlexCoin,
  INK_FLEX, INK_FLEX_DEALS, INK_FLEX_LEVELS, type InkFlexCoin, type InkFlexLevel, type InkFlexSpec,
} from "../src/lib/arcade/inkFlex";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";

export const INK_FLEX_NAMES: readonly InkFlexLevel[] = ["normal", "easy", "hard", "expert"];
const COURSES = INK_FLEX_DEALS / 2;
const OUT = new URL("../src/lib/arcade/inkFlexCourses.data.ts", import.meta.url);
const WITNESS = new URL("./fixtures/ink-flex-witness.json.gz", import.meta.url);
/** The least ticks a stored run rests before touching the screen, and how fast its finger draws (px a tick). */
export const PAUSE = 24;
const DRAW = 9;
const DRAW_LIVE = 14;

export type P = { x: number; y: number };
/** A stroke as a finger draws it: two ends. A live one starts `at` ticks after Release. */
/** `via`: the points a phone sent for it, where they are not a dead straight, even drag's (ink-anchor-courses.ts's redraws). */
export interface Stroke { from: P; to: P; at?: number; via?: readonly number[] }

/* ------------------------------------------------ the sim, on its own ------------------------------------------------ */

export const points = (s: Stroke) => (s.via ? [...s.via] : ink.inkPhoneLine([s.from.x, s.from.y, s.to.x, s.to.y]));
const reach = (s: Stroke) => isqrt((s.to.x - s.from.x) ** 2 + (s.to.y - s.from.y) ** 2);
export function inkOf(strokes: readonly Stroke[]): { segs: InkSeg[]; starts: number[]; ink: number } {
  const pen = { segs: [] as InkSeg[], strokeStarts: [] as number[], penX: 0, penY: 0, penDown: 0, ink: 5000 * 256 };
  for (const s of strokes) {
    const p = points(s);
    for (let i = 0; i < p.length; i += 2) ink.inkAddStroke(pen, p[i]!, p[i + 1]!, i === 0);
  }
  return { segs: pen.segs, starts: pen.strokeStarts, ink: pen.segs.reduce((a, s) => a + s.len, 0) };
}
/** Ticks after Release that a live stroke turns solid (its points a finger's pace apart, then the lift). */
export function solidAt(s: Stroke): number {
  return s.at! + liveTicks(s).at(-1)! + 1;
}
/** Ticks after the finger goes down at which each of a stroke's points is sent. */
export function pace(s: Stroke, speed: number): number[] {
  const p = points(s);
  const out = [0];
  let far = 0;
  for (let i = 2; i < p.length; i += 2) {
    far += Math.hypot(p[i]! - p[i - 2]!, p[i + 1]! - p[i - 1]!);
    out.push(Math.max(out.at(-1)! + 1, Math.ceil(far / speed)));
  }
  return out;
}
export const liveTicks = (s: Stroke) => pace(s, DRAW_LIVE);

export interface Step { x: number; y: number; vx: number; vy: number; on: number; give: number; bend: boolean }
export interface Drop { result: number; path: Step[]; springs: number; landings: { x: number; y: number; give: number; into: number }[] }
/** Drops the coin on strokes, Release on tick t0. A live stroke drawn too near the coin fails the drop. */
export function drop(lvl: InkLevel, strokes: readonly Stroke[], t0: number, most = 600): Drop {
  return ink.inkSized(lvl, () => {
    const pre = strokes.filter((s) => s.at === undefined);
    const live = strokes.filter((s) => s.at !== undefined);
    let have = inkOf(pre);
    let holds = inkFlexHolds(have.segs, have.starts, lvl.anchors ?? []);
    const coin: InkFlexCoin = { ball: ink.inkSpoutBall(lvl), bend: null };
    const out: Drop = { result: 0, path: [], springs: 0, landings: [] };
    const drawing = live.map((s) => ({ p: points(s), t: liveTicks(s), s }));
    for (let i = 0; i < most; i++) {
      for (const d of drawing) {
        const k = d.t.indexOf(i - d.s.at!);
        if (k >= 0 && Math.hypot(d.p[2 * k]! - coin.ball.x / 256, d.p[2 * k + 1]! - coin.ball.y / 256) < 2 * ink.INK_RIBBON_COIN + 6) return { ...out, result: 2 };
        if (i === solidAt(d.s)) {
          have = inkOf([...pre, ...live.filter((s) => solidAt(s) <= i)]);
          holds = inkFlexHolds(have.segs, have.starts, lvl.anchors ?? []);
        }
      }
      const was = coin.ball.on;
      const { vx, vy } = coin.ball;
      const bent = coin.bend !== null;
      const r = moveFlexCoin(coin, have.segs, holds, lvl, t0 + i);
      const b = coin.ball;
      const give = b.on >= 0 ? inkFlexGiveAt(have.segs, holds, b.on, Math.trunc(b.u / 256)) : 0;
      if (was < 0 && b.on >= 0) out.landings.push({ x: b.x / 256, y: b.y / 256, give, into: Math.hypot(vx, vy) / 256 });
      if (!bent && coin.bend) out.springs++;
      out.path.push({ x: b.x / 256, y: b.y / 256, vx: b.vx / 256, vy: b.vy / 256, on: b.on, give, bend: coin.bend !== null });
      if (r) return { ...out, result: r };
      if (i >= 90 && Math.hypot(b.x / 256 - out.path[i - 90]!.x, b.y / 256 - out.path[i - 90]!.y) < 6) return { ...out, result: 2 };
    }
    return { ...out, result: 2 };
  });
}

/* ------------------------------------------------ a hand's wobble ------------------------------------------------ */

const WOBBLES: readonly [number, number, number][] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0.7, 0.7, 1], [-0.7, -0.7, -1], [0.7, -0.7, -1], [-0.7, 0.7, 1]];
export function wobbled(s: Stroke, k: number, px: number): Stroke {
  const [ox, oy, turn] = WOBBLES[k % WOBBLES.length]!;
  const cx = (s.from.x + s.to.x) / 2;
  const cy = (s.from.y + s.to.y) / 2;
  const a = (turn * px * 0.35 * Math.PI) / 180;
  const move = (p: P): P => ({ x: Math.max(0, Math.min(390, Math.round(cx + (p.x - cx) * Math.cos(a) - (p.y - cy) * Math.sin(a) + ox * px))), y: Math.round(cy + (p.x - cx) * Math.sin(a) + (p.y - cy) * Math.cos(a) + oy * px) });
  return { ...s, from: move(s.from), to: move(s.to) };
}
/** How many of the eight wobbles of `px` (each stroke wobbling its own way) still pot. */
export function steady(lvl: InkLevel, strokes: readonly Stroke[], t0: number, px: number): number {
  let n = 0;
  for (let k = 0; k < 8; k++) if (drop(lvl, strokes.map((s, i) => wobbled(s, k + 3 * i, px)), t0).result === 1) n++;
  return n;
}

/* ------------------------------------------------ building a level ------------------------------------------------ */

export type Kind = "bridge" | "ramp" | "spring" | "chain" | "live";
export interface Slot { kind: Kind; moving: boolean; birds: number; sway: number; extraAnchors: number }
export function slotOf(name: InkFlexLevel, i: number): Slot {
  const live = i >= inkFlexLiveFrom(name);
  const cycle = (kinds: Kind[]) => kinds[i % kinds.length]!;
  if (name === "easy") return { kind: i === 0 ? "bridge" : cycle(["spring", "ramp", "spring"]), moving: false, birds: i < 2 ? 0 : i < 6 ? 1 : 2, sway: 0, extraAnchors: i < 2 ? 0 : 1 };
  if (name === "normal") return { kind: live ? "live" : cycle(["ramp", "spring"]), moving: i >= 4 && !live, birds: i < 2 ? 1 : i < 6 ? 2 : 3, sway: 0, extraAnchors: 1 };
  // A chained launch has two landings to judge, so its pot stands still.
  if (name === "hard") return { kind: live ? "live" : cycle(["spring", "ramp", "chain"]), moving: i >= 3 && i % 3 !== 2 && !live, birds: i < 2 ? 2 : i < 6 ? 3 : 4, sway: 0, extraAnchors: 1 };
  return { kind: live ? "live" : cycle(["spring", "chain"]), moving: i >= 2 && i % 2 === 0 && !live, birds: i < 2 ? 2 : 4, sway: i < 2 ? 0 : live ? 1 : 2, extraAnchors: 2 };
}
/** The wobble (px) a level's drawing must survive, and how many of eight. */
const STEADY: Readonly<Record<InkFlexLevel, { px: number; of8: number }>> = { easy: { px: 5, of8: 8 }, normal: { px: 3, of8: 7 }, hard: { px: 3, of8: 6 }, expert: { px: 3, of8: 6 } };

type Rand = (from: number, to: number) => number;
export function stream(key: number): Rand {
  let a = Math.imul(key + 1, 0x9e3779b1) >>> 0;
  return (from, to) => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return from + Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (to - from + 1));
  };
}

const inside = (p: P) => p.x >= 12 && p.x <= 378 && p.y >= 120 && p.y <= 640;
/** A stroke of two half lengths through a point, its slope in degrees down towards `dir`. */
export function through(c: P, back: number, on: number, deg: number, dir: number): Stroke {
  const a = (deg * Math.PI) / 180;
  const dx = Math.cos(a) * dir;
  const dy = Math.sin(a);
  return { from: { x: Math.round(c.x - dx * back), y: Math.round(c.y - dy * back) }, to: { x: Math.round(c.x + dx * on), y: Math.round(c.y + dy * on) } };
}
export const tidy = (s: Stroke) => inside(s.from) && inside(s.to);

function bare(spoutX: number, name: InkFlexLevel, index: number): InkFlexSpec {
  void name;
  void index;
  return { spoutX, potX: 0, potY: 1200, amp: 0, period: 1, phase: 0, par: 1, anchors: [], birds: [] };
}

export interface Built { spec: InkFlexSpec; strokes: Stroke[] }
/** One try at a level; null when this drawing does not make one. */
export function tryLevel(name: InkFlexLevel, index: number, r: Rand): Built | null {
  const slot = slotOf(name, index);
  const rules = INK_FLEX_LEVELS[name];
  const spoutX = r(70, 320);
  const dir = spoutX < 130 ? 1 : spoutX > 260 ? -1 : r(0, 1) ? 1 : -1;
  const spec = bare(spoutX, name, index);
  const strokes: Stroke[] = [];
  const spring = (c: P, d: number, deg: number, least = 85, most = 115) => through(c, r(least, most), r(least, most), deg, d);
  if (slot.kind === "ramp") strokes.push(through({ x: spoutX, y: r(170, 330) }, r(12, 30), r(80, 170), r(14, 42), dir));
  else if (slot.kind === "live") strokes.push(r(0, 1) ? through({ x: spoutX, y: r(170, 260) }, r(12, 30), r(70, 120), r(12, 35), dir) : through({ x: spoutX, y: r(200, 300) }, r(74, 82), r(74, 82), r(4, 16), dir));
  else strokes.push(spring({ x: spoutX, y: slot.kind === "chain" ? r(200, 300) : r(260, 460) }, dir, r(3, slot.kind === "bridge" ? 10 : slot.kind === "chain" ? 12 : 16), ...(slot.kind === "chain" ? [78, 95] : [])));
  if (!strokes.every(tidy)) return null;
  if (slot.kind === "live" && inkOf(strokes).ink > ink.INK_LIVE_PRE_CAP) return null;
  const open = () => inkFlexLevel({ ...spec }, name, index);
  // Anchors at the ends of a long span: they mark where the loose ink is.
  const mark = (s: Stroke) => { for (const p of [s.from, s.to]) spec.anchors.push({ x: p.x, y: p.y }); };
  if (slot.kind === "bridge" || slot.kind === "spring") mark(strokes[0]!);
  let d = drop(open(), strokes, 0, 420);
  if (slot.kind === "chain" || slot.kind === "live") {
    // A second stroke under the falling coin.
    const last = d.path.findLastIndex((p) => p.on >= 0);
    if (last < 0 || (slot.kind === "chain" && !d.springs)) return null;
    const falls = d.path.map((p, i) => ({ p, i })).filter(({ p, i }) => i > last + 8 && p.vy > 2 && p.y > 300 && p.y < 560 && p.x > 60 && p.x < 330);
    if (!falls.length) return null;
    const at = falls[r(0, falls.length - 1)]!;
    const to = r(0, 3) ? (at.p.x < 195 ? 1 : -1) : r(0, 1) ? 1 : -1;
    const c = { x: Math.round(at.p.x), y: Math.round(at.p.y) + 24 };
    const second = slot.kind === "chain" ? spring(c, to, r(0, 16), 78, 95) : r(0, 2) ? spring(c, to, r(0, 16), 60, 100) : through(c, r(20, 36), r(50, 100), r(8, 32), to);
    if (!tidy(second)) return null;
    if (slot.kind === "live") {
      second.at = r(PAUSE, PAUSE + 12);
      if (solidAt(second) > at.i - 10) return null;
    }
    strokes.push(second);
    if (slot.kind === "chain") mark(strokes[r(0, 1)]!);
    d = drop(open(), strokes, 0, 520);
    if (d.landings.length < 2) return null;
  } else if (slot.kind !== "ramp" && !d.springs) return null;
  // The pot goes where the coin comes down after its last touch of ink.
  const last = d.path.findLastIndex((p) => p.on >= 0);
  if (last < 0) return null;
  const amp = slot.moving ? r(name === "normal" ? 22 : 30, name === "normal" ? 40 : 52) : 0;
  const half = rules.potW / 2;
  const spots = d.path.map((p, i) => ({ p, i })).filter(({ p, i }) => i > last + 6 && p.vy > 3 && p.y >= 400 && p.y <= 600);
  if (!spots.length) return null;
  const spot = spots[r(0, spots.length - 1)]!;
  spec.potY = Math.round(spot.p.y);
  spec.amp = amp;
  spec.period = slot.moving ? r(name === "normal" ? 300 : 240, name === "normal" ? 400 : 340) : 1;
  spec.phase = slot.moving ? r(0, 1023) : 0;
  spec.potX = Math.round(spot.p.x) - (amp ? r(-Math.trunc(amp * 0.7), Math.trunc(amp * 0.7)) : 0);
  if (spec.potX - half - amp < 6 || spec.potX + half + amp > 384) return null;
  if (Math.abs(spec.potX - spoutX) < half + amp + 26) return null;
  const pot = { x0: spec.potX - half - amp - 14, x1: spec.potX + half + amp + 14, y0: spec.potY - 16, y1: spec.potY + 80 };
  const segs = inkOf(strokes).segs;
  const boxGap = (b: { x0: number; x1: number; y0: number; y1: number }, p: P) => Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1));
  if (segs.some((s) => boxGap(pot, { x: s.x0, y: s.y0 }) < 8 || boxGap(pot, { x: s.x1, y: s.y1 }) < 8)) return null;
  // Birds: the first across the straight way to the pot, the rest wherever they fit.
  const birdFits = (b: { x0: number; y: number; n: number; amp: number }) => {
    const box = { x0: b.x0 - b.amp, x1: b.x0 + b.n * 52 + b.amp, y0: b.y, y1: b.y + 32 };
    if (box.x0 < 4 || box.x1 > 386 || box.y0 < 150 || box.y1 > 640) return false;
    if (box.x0 < pot.x1 && box.x1 > pot.x0 && box.y1 > pot.y0 - 34) return false;
    if (box.x0 < spoutX + 24 && box.x1 > spoutX - 24 && box.y0 < 200) return false;
    if (segs.some((s) => boxGap(box, { x: s.x0, y: s.y0 }) < 14 || boxGap(box, { x: s.x1, y: s.y1 }) < 14)) return false;
    if (d.path.some((p, i) => i <= spot.i && boxGap(box, p) < ink.INK_RIBBON_COIN + 9)) return false;
    return !spec.birds.some((o) => o.x0 - o.amp < box.x1 + 16 && o.x0 + o.n * 52 + o.amp > box.x0 - 16 && Math.abs(o.y - b.y) < 46);
  };
  let sways = 0;
  for (let k = 0; k < slot.birds; k++) {
    let put = false;
    for (let tries = 0; tries < 60 && !put; tries++) {
      const n = r(0, 3) ? 1 : 2;
      const u = r(25, 80) / 100;
      const on = k === 0 && tries < 30;
      const mid = on ? { x: spoutX + (spec.potX - spoutX) * u + r(-14, 14), y: 84 + (spec.potY - 84) * u } : { x: r(30, 360), y: r(170, 600) };
      const b = { x0: Math.round(mid.x - n * 26), y: Math.round(mid.y - 16), n, amp: sways < slot.sway ? r(14, 26) : 0, phase: r(0, 1023) };
      if (!birdFits(b)) continue;
      spec.birds.push({ ...b, phase: b.amp ? b.phase : 0 });
      if (b.amp) sways++;
      put = true;
    }
    if (!put && k === 0 && slot.birds > 1) return null;
  }
  if (spec.birds.length < slot.birds - 1 || sways < Math.min(1, slot.sway)) return null;
  // More anchors, where ink might be steadied.
  for (let k = 0, tries = 0; k < slot.extraAnchors && tries < 40; tries++) {
    const p = { x: r(40, 350), y: r(200, 520) };
    if (spec.anchors.some((a) => Math.hypot(a.x - p.x, a.y - p.y) < 70) || boxGap(pot, p) < 40 || spec.birds.some((b) => boxGap({ x0: b.x0 - b.amp, x1: b.x0 + b.n * 52 + b.amp, y0: b.y, y1: b.y + 32 }, p) < 22)) continue;
    if (segs.some((s) => Math.hypot(s.x0 - p.x, s.y0 - p.y) < INK_FLEX.anchor + 16)) continue;
    spec.anchors.push(p);
    k++;
  }
  if (new Set(spec.anchors.map((a) => `${a.x},${a.y}`)).size !== spec.anchors.length || spec.anchors.some((a, i) => spec.anchors.some((o, j) => j < i && Math.hypot(a.x - o.x, a.y - o.y) < 40))) return null;
  spec.par = Math.ceil((inkOf(strokes).ink * rules.parPct) / 100);
  if (spec.par > 1200) return null;
  // As packed and unpacked, it still works, and so does its mirror.
  const back = decodeInkFlexSpec(encodeInkFlexSpec(spec));
  const built = { spec: back, strokes };
  for (const b of [built, mirrored(built)]) {
    const lvl = inkFlexLevel(b.spec, name, index);
    if (release(lvl, b.strokes, 1000, name) === null) return null;
    if (slot.kind === "live" && preAlone(lvl)) return null;
  }
  return built;
}
export function mirrored(b: Built): Built {
  const turn = (p: P): P => ({ x: 390 - p.x, y: p.y });
  return { spec: mirrorInkFlexSpec(b.spec), strokes: b.strokes.map((s) => ({ ...s, from: turn(s.from), to: turn(s.to) })) };
}

/** The first tick from `from` on (within one swing of the pot and birds) on which Release pots the drawing steadily, or null. */
function release(lvl: InkLevel, strokes: readonly Stroke[], from: number, name: InkFlexLevel): number | null {
  const still = lvl.slideAmp === 0 && !lvl.blocks.some((b) => b.sway);
  const { px, of8 } = STEADY[name];
  for (let t = from; t < from + (still ? 1 : lvl.slidePeriod + 1); t += 3) {
    if (drop(lvl, strokes, t).result !== 1) continue;
    if (!still && (drop(lvl, strokes, t - 4).result !== 1 || drop(lvl, strokes, t + 4).result !== 1)) continue;
    if (steady(lvl, strokes, t, px) >= of8) return t;
  }
  return null;
}

/** Whether a line within a live level's first-line cap pots the coin steadily with nothing drawn in flight. */
export function preAlone(lvl: InkLevel): boolean {
  for (const dir of [1, -1])
    for (let y = 150; y <= 520; y += 37)
      for (const deg of [4, 12, 20, 30, 42])
        for (const [back, on] of [[20, 60], [20, 140], [80, 82]] as const) {
          const s = through({ x: lvl.spoutX, y }, back, on, deg, dir);
          if (tidy(s) && drop(lvl, [s], 1000).result === 1 && steady(lvl, [s], 1000, 3) >= 7) return true;
        }
  return false;
}

/* ------------------------------------------------ a course and its run ------------------------------------------------ */

/** A course's stored run: each level's strokes ([x0, y0, x1, y1] and a live one's start), and Release's ticks as built and mirrored. */
export interface FlexWitness { text: string; strokes: number[][][]; go: [number[], number[]] }
function buildCourse(name: InkFlexLevel, key: number): FlexWitness | null {
  const r = stream(key);
  const levels: Built[] = [];
  for (let i = 0; i < 10; i++) {
    let got: Built | null = null;
    for (let tries = 0; tries < 60_000 && !got; tries++) got = tryLevel(name, i, r);
    if (!got) return null;
    levels.push(got);
  }
  const text = levels.map((l) => encodeInkFlexSpec(l.spec)).join(" ");
  const runs = [levels, levels.map(mirrored)].map((ls) => play(name, ls));
  if (!runs[0] || !runs[1]) return null;
  const strokes = levels.map((l) => l.strokes.map((s) => [s.from.x, s.from.y, s.to.x, s.to.y, ...(s.at === undefined ? [] : [s.at])]));
  return { text, strokes, go: [runs[0].go, runs[1].go] };
}
/** The levels and drawings a stored run is made of, on deal 0 (as built) or 1 (mirrored) of its course. */
export function witnessLevels(w: FlexWitness, turned: number): Built[] {
  const specs = w.text.split(" ").map(decodeInkFlexSpec);
  const levels = specs.map((spec, i): Built => ({ spec, strokes: w.strokes[i]!.map(([x0, y0, x1, y1, at]) => ({ from: { x: x0!, y: y0! }, to: { x: x1!, y: y1! }, ...(at === undefined ? {} : { at }) })) }));
  return turned ? levels.map(mirrored) : levels;
}

/** The input log of a run that draws each level's strokes at a human's pace; Release's ticks are found, or `known`. */
export function play(name: InkFlexLevel, levels: readonly Built[], known?: readonly number[]): { log: string; go: number[] } | null {
  const went: number[] = [];
  const events: ArcadeInputEvent[] = [];
  const at = (t: number, k: number, a = 0, b = 0, c = 0) => events.push({ t, k, a, b, c, d: 0 });
  let t = 0;
  let press = 0;
  for (const [i, l] of levels.entries()) {
    const lvl = inkFlexLevel(l.spec, name, i);
    for (const s of l.strokes.filter((x) => x.at === undefined)) {
      const p = points(s);
      const ticks = pace(s, DRAW);
      t += PAUSE;
      ticks.forEach((dt, k) => at(t + dt, ink.INK_INPUT_STROKE, p[2 * k]!, p[2 * k + 1]!, k ? 0 : 1));
      t += ticks.at(-1)!;
    }
    const go = known ? known[i]! : release(lvl, l.strokes, t + PAUSE, name);
    if (go === null) return null;
    went.push(go);
    at(go, ink.INK_INPUT_RELEASE, ++press & 255);
    for (const s of l.strokes.filter((x) => x.at !== undefined)) {
      const p = points(s);
      liveTicks(s).forEach((dt, k) => at(go + s.at! + dt, ink.INK_INPUT_STROKE, p[2 * k]!, p[2 * k + 1]!, k ? 0 : 1));
      at(go + solidAt(s), ink.INK_INPUT_LIFT, ++press & 255);
    }
    t = go + drop(lvl, l.strokes, go).path.length - 1;
  }
  return { log: encodeInputEvents(events), go: went };
}

/** A seed that plays a deal. */
export function seedOf(deal: number): number {
  for (let s = 1; ; s++) if (inkFlexDeal(s) === deal) return s;
}

/** The run string the phone sends for a log on a deal. */
export function flexRunString(name: InkFlexLevel, seed: number, events: readonly ArcadeInputEvent[]): string {
  const game = inkFlexGame(name);
  const byTick = new Map(events.map((e) => [e.t, e]));
  const checkpoints = [];
  let s = game.init(seed) as InkState;
  while (!game.isOver(s)) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null) as InkState;
    if (s.tick % ink.INK_CHECKPOINT_INTERVAL === 0) checkpoints.push(ink.inkCheckpoint(s));
  }
  return encodeInkBridgeRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints });
}

/** Why a stored run is not a legal 200 on its deal, or null. */
export function flexProblem(name: InkFlexLevel, deal: number, log: string): string | null {
  const events = decodeInputEvents(log);
  const seed = seedOf(deal);
  const r = replayInkBridgeRun(seed, flexRunString(name, seed, events), ink.INK_REV_FLEX, name);
  if (r.flagged || r.score !== 200) return `replays to ${r.score}${r.flagged ? " (flagged)" : ""}: ${r.levels} coins`;
  if (inkFlexParts(r.state).some((p) => p.points !== p.max)) return "a part is short";
  // A hand's pace: never two events a tick, a rest before each new touch, no point further than a finger moves.
  for (let i = 1; i < events.length; i++) {
    const a = events[i - 1]!;
    const b = events[i]!;
    if (b.t <= a.t) return "two events on one tick";
    const touch = b.k === ink.INK_INPUT_RELEASE || (b.k === ink.INK_INPUT_STROKE && b.c === 1);
    if (touch && b.t - a.t < PAUSE) return `a touch ${b.t - a.t} ticks after the last`;
    if (b.k === ink.INK_INPUT_STROKE && b.c === 0 && Math.hypot(b.a - a.a, b.b - a.b) > (DRAW_LIVE + 2) * (b.t - a.t)) return "a finger too fast";
  }
  return null;
}

/* ------------------------------------------------ the files ------------------------------------------------ */

type Witnesses = Record<InkFlexLevel, FlexWitness[]>;
export const readFlexWitnesses = (): Witnesses => JSON.parse(gunzipSync(readFileSync(WITNESS)).toString()) as Witnesses;
function fileText(w: Witnesses): string {
  return `/**
 * Rainbow Bridge's courses on inkRev 19 (flexible ink). Built by \`bun scripts/ink-flex-courses.ts\`, do not edit.
 * Ten levels a course, as inkFlex.ts's encodeInkFlexSpec packs them: the spout, pot, ink target, anchors and birds only,
 * never a drawing that solves one. Every course has a run the server grades 200, as built and mirrored
 * (scripts/fixtures/ink-flex-witness.json.gz, ink-flex-check).
 */
export const INK_FLEX_COURSES: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly string[]>> = {
${INK_FLEX_NAMES.map((n) => `  ${n}: [\n${w[n].map((c) => `    "${c.text}",\n`).join("")}  ],`).join("\n")}
};
`;
}

/** Every stored run (or every step-th), and the course file against them. */
export function checkFlexCourses(step = 1): { problems: string[]; replayed: number } {
  const w = readFlexWitnesses();
  const problems: string[] = [];
  let replayed = 0;
  for (const name of INK_FLEX_NAMES) {
    if (w[name].length !== COURSES) problems.push(`${name}: ${w[name].length} courses, ${COURSES} wanted`);
    for (let deal = 0; deal < 2 * w[name].length; deal++) {
      if (deal % step) continue;
      replayed++;
      const own = w[name][deal >> 1]!;
      const why = flexProblem(name, deal, play(name, witnessLevels(own, deal & 1), own.go[deal & 1])!.log);
      if (why) problems.push(`${name} deal ${deal}: ${why}`);
    }
  }
  if (fileText(w) !== readFileSync(OUT, "utf8")) problems.push("the course file differs from the one its witnesses build");
  return { problems, replayed };
}

const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
async function main(): Promise<void> {
  if (process.argv.includes("--check")) {
    const { problems, replayed } = checkFlexCourses();
    for (const p of problems.slice(0, 30)) console.log(`  - ${p}`);
    console.log(problems.length ? `FAIL ink-flex-courses: ${problems.length} problems` : `PASS ink-flex-courses: ${replayed} runs replay to exactly 200 through the server; the course file is theirs`);
    process.exit(problems.length ? 1 : 0);
  }
  const want = Number(opt("want") ?? COURSES);
  if (opt("worker") !== undefined) {
    const k = Number(opt("worker"));
    const rows = [];
    for (const [n, name] of INK_FLEX_NAMES.entries())
      for (let c = k; c < want; c += 4) {
        const t0 = Date.now();
        let got = null;
        for (let again = 0; !got; again++) got = buildCourse(name, n * 1_000_000 + c * 1000 + again);
        rows.push({ name, c, ...got });
        if (opt("say")) console.error(name, c, `${Date.now() - t0} ms`);
      }
    writeFileSync(opt("to")!, JSON.stringify(rows));
    return;
  }
  const t0 = Date.now();
  const files = [0, 1, 2, 3].map((k) => `${tmpdir()}/ink-flex-${process.pid}-${k}.json`);
  await Promise.all(files.map((f, k) => new Promise<void>((done, fail) => {
    spawn(process.execPath, [new URL(import.meta.url).pathname, `--worker=${k}`, `--to=${f}`, `--want=${want}`, "--say=1"], { stdio: ["ignore", "ignore", "inherit"] }).on("exit", (code) => (code === 0 ? done() : fail(new Error(`worker ${k}: ${code}`))));
  })));
  const rows = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8")) as (FlexWitness & { name: InkFlexLevel; c: number })[]);
  for (const f of files) if (existsSync(f)) unlinkSync(f);
  const w = Object.fromEntries(INK_FLEX_NAMES.map((n) => [n, rows.filter((x) => x.name === n).sort((a, b) => a.c - b.c).map(({ text, strokes, go }) => ({ text, strokes, go }))])) as Witnesses;
  writeFileSync(OUT, fileText(w));
  writeFileSync(WITNESS, gzipSync(JSON.stringify(w), { level: 9 }));
  console.log(`built ${want} courses a level in ${Math.round((Date.now() - t0) / 1000)} s`);
}
if (import.meta.main) await main();
