/**
 * Rainbow Bridge inkRev 19 (flexible ink, Stage 1, 22 Dec 2026; docs/gameplay/games/inkbridge.md,
 * docs/arcade-standard/inkbridge.md "inkRev 19"): inkRev 18's world, coin, birds, pot and live drawing on new courses.
 *
 *  - Flexible ink, one rule. A stroke is held at its two ends and wherever it crosses an anchor. How far the coin lands
 *    from the nearest hold, along the ink, is how much the ink gives: up to `rigid` px it is stiff and the coin rolls, as
 *    ink always did; from there to `full` px it bends further and throws the coin back harder. So a short span between
 *    holds is rigid, a medium one flexes slightly and a long one is a springboard. Strokes that carry on from one another
 *    (an end within `join` px of another stroke) are one length of ink, so a chain of short strokes springs as a long one.
 *  - Clouds are scenery only; clovers and trick shots are gone.
 *  - A drop under way at the buzzer is played out on the last tick.
 *  - Scoring (rounded once): coins potted 120, ink efficiency 50, completion speed 30.
 *
 * This file and inkBridge.ts import each other, so nothing here reads inkBridge.ts while the module loads.
 */
import { clampInt, isqrt, TICKS_PER_SECOND, type ArcadeGame, type ArcadeInputEvent } from "./engine";
import { bandStep, BAND_STRICT_MARK } from "./scoreBands";
import { stdPart, stdRoundOnce, stdScore, type StdPart, type StdSpec } from "./arcadeStandard";
import { INK_FLEX_COURSES } from "./inkFlexCourses.data";
import * as ink from "./inkBridge";
import type { InkBall, InkBlock, InkDiff, InkLevel, InkSeg, InkState } from "./inkBridge";

const FP = 256;
export type InkFlexLevel = "normal" | InkDiff;

/* ============================== Trial values (Joe's tuning) ============================== */

/** The ink's one rule (px along the ink from the nearest hold; speeds 1/256 px a tick). A change needs a new stamp. */
export const INK_FLEX = {
  /** Up to this far from a hold the ink is stiff. */
  rigid: 40,
  /** From this far on it springs all it can. */
  full: 110,
  /** The share of the landing speed it throws back there (/256). */
  spring: 236,
  /** The deepest it bends, px, at `dipSpeed` or faster. */
  dip: 20,
  dipSpeed: 9 * FP,
  /** How long the coin stays on the ink while it bends and straightens, ticks. */
  bendTicks: 10,
  /** A throw slower than this is no bounce: the coin rolls on. */
  least: 2 * FP,
  /** A stroke's end this close to another stroke carries on into it, px. */
  join: 28,
  /** How close a stroke must pass to an anchor to be held by it, px. */
  anchor: 14,
} as const;

export interface InkFlexRules {
  /** The pot, rim cap to rim cap, px. */
  potW: number;
  /** A level's ink as a share of its ink target, percent. */
  inkPct: number;
  /** The ink target as a share of the proved line's ink, percent (read by the course builder). */
  parPct: number;
  /** The speed part is full with this many seconds left. */
  speedFullLeftS: number;
}
export const INK_FLEX_LEVELS: Readonly<Record<InkFlexLevel, InkFlexRules>> = {
  easy: { potW: 110, inkPct: 250, parPct: 140, speedFullLeftS: 40 },
  normal: { potW: 64, inkPct: 200, parPct: 125, speedFullLeftS: 40 },
  hard: { potW: 58, inkPct: 160, parPct: 118, speedFullLeftS: 35 },
  expert: { potW: 58, inkPct: 135, parPct: 112, speedFullLeftS: 30 },
};

export function inkFlexName(level: unknown): InkFlexLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/* ============================== Courses ============================== */

/** Courses a level; every one is dealt as built and mirrored left to right. */
export const INK_FLEX_DEALS = 120;

/** Which of a level's INK_FLEX_DEALS deals a seed plays. */
export function inkFlexDeal(seed: number): number {
  let x = (seed ^ 0x3c6ef372) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) % INK_FLEX_DEALS;
}

/** One level as the builder writes it: a list of whole numbers (two base-36 digits each in the data file). */
export interface InkFlexSpec {
  spoutX: number;
  potX: number;
  potY: number;
  amp: number;
  period: number;
  /** Phases are in 1/1024 turns. */
  phase: number;
  par: number;
  anchors: { x: number; y: number }[];
  birds: { x0: number; y: number; n: number; amp: number; phase: number }[];
}

export function encodeInkFlexSpec(l: InkFlexSpec): string {
  const nums = [l.spoutX, l.potX, l.potY, l.amp, l.period, l.phase, l.par, l.anchors.length, ...l.anchors.flatMap((a) => [a.x, a.y]), l.birds.length, ...l.birds.flatMap((b) => [b.x0, b.y, b.n, b.amp, b.phase])];
  return nums.map((n) => n.toString(36).padStart(2, "0")).join("");
}

export function decodeInkFlexSpec(text: string): InkFlexSpec {
  let at = 0;
  const next = () => {
    const n = parseInt(text.slice(at, at + 2), 36);
    at += 2;
    return n;
  };
  const head = { spoutX: next(), potX: next(), potY: next(), amp: next(), period: next(), phase: next(), par: next() };
  const anchors = Array.from({ length: next() }, () => ({ x: next(), y: next() }));
  const birds = Array.from({ length: next() }, () => ({ x0: next(), y: next(), n: next(), amp: next(), phase: next() }));
  return { ...head, anchors, birds };
}

export function mirrorInkFlexSpec(l: InkFlexSpec): InkFlexSpec {
  const W = 390;
  return {
    ...l,
    spoutX: W - l.spoutX,
    potX: W - l.potX,
    phase: (l.phase + 512) % 1024,
    anchors: l.anchors.map((a) => ({ x: W - a.x, y: a.y })),
    birds: l.birds.map((b) => ({ ...b, x0: W - b.x0 - b.n * ink.INK_RIBBON_BIRD_W, phase: (b.phase + 512) % 1024 })),
  };
}

/** A level as the sim plays it. `index` is 0-based. */
export function inkFlexLevel(l: InkFlexSpec, name: InkFlexLevel, index: number): InkLevel {
  return inkFlexBuild(l, INK_FLEX_LEVELS[name], index >= inkFlexLiveFrom(name), name === "easy" && index === 0);
}
/** A level from its spec, its difficulty's rules, whether it is live and whether it marks the bridge to draw. */
export function inkFlexBuild(l: InkFlexSpec, rules: Pick<InkFlexRules, "potW" | "inkPct">, live: boolean, guide: boolean, tips = false): InkLevel {
  return {
    worldH: ink.INK_SKY_H,
    gravity: live ? ink.INK_TALL_LIVE_GRAVITY : ink.INK_TALL_GRAVITY,
    potW: rules.potW,
    ...(tips ? { tips: 1 as const } : {}),
    ballR: ink.INK_RIBBON_COIN,
    spoutX: l.spoutX,
    bucketX: l.potX,
    bucketY: l.potY,
    slideAmp: l.amp,
    slidePeriod: l.period,
    slidePhase: l.phase * 64,
    blocks: l.birds.map((b): InkBlock => ({ x0: b.x0, x1: b.x0 + b.n * ink.INK_RIBBON_BIRD_W, y: b.y, h: ink.INK_RIBBON_BIRD_H * FP, ...(b.amp ? { sway: { amp: b.amp, phase: b.phase * 64 } } : {}) })),
    inkPar: l.par,
    ink: Math.trunc((l.par * rules.inkPct) / 100),
    anchors: l.anchors,
    // Easy's first level marks the bridge to draw between its two anchors.
    ...(guide ? { guide: 1 } : {}),
    ref: [],
    refT0: 0,
  };
}

/** The first live level (0-based) of a level; Easy has none. */
export function inkFlexLiveFrom(name: InkFlexLevel): number {
  return name === "normal" ? ink.INK_LEVEL_NORMAL.liveFrom : ink.INK_LEVEL_SETS[name].liveFrom;
}

/** The ten levels of a deal. */
export function inkFlexCourse(name: InkFlexLevel, deal: number): InkLevel[] {
  const rows = INK_FLEX_COURSES[name];
  const specs = rows[(deal >> 1) % rows.length]!.split(" ").map(decodeInkFlexSpec);
  return specs.map((l, i) => inkFlexLevel(deal & 1 ? mirrorInkFlexSpec(l) : l, name, i));
}

/* ============================== The ink's one rule ============================== */

/** Where a stroke is held apart from its ends: `v` px of ink from a hold at `u` px along segment `seg`. */
interface Pin {
  u: number;
  v: number;
}
/** Per segment: px along the ink to the nearest hold from each end, and the pins on it. */
export interface InkHolds {
  a: number[];
  b: number[];
  pins: (Pin[] | undefined)[];
}
const LOOSE = 100_000;

/** The nearest point of a segment to (x, y): its distance and how far along the segment it lies, px. */
function near(seg: InkSeg, x: number, y: number): { d: number; u: number } {
  const dx = seg.x1 - seg.x0;
  const dy = seg.y1 - seg.y0;
  const u = clampInt(Math.trunc(((x - seg.x0) * dx + (y - seg.y0) * dy) / seg.len), 0, seg.len);
  const px = seg.x0 + Math.trunc((dx * u) / seg.len);
  const py = seg.y0 + Math.trunc((dy * u) / seg.len);
  return { d: isqrt((x - px) * (x - px) + (y - py) * (y - py)), u };
}

/** Where every length of ink on the level is held (worked out again whenever the ink changes). */
export function inkFlexHolds(segs: readonly InkSeg[], starts: readonly number[], anchors: readonly { x: number; y: number }[]): InkHolds {
  const n = segs.length;
  const a = new Array<number>(n).fill(LOOSE);
  const b = new Array<number>(n).fill(LOOSE);
  const pins: (Pin[] | undefined)[] = new Array(n).fill(undefined);
  const strokes: [number, number][] = [];
  for (let i = 0; i < starts.length; i++) {
    const from = starts[i]!;
    const to = (starts[i + 1] ?? n) - 1;
    if (to >= from) strokes.push([from, to]);
  }
  for (let i = 0; i < n; i++)
    for (const p of anchors) {
      const at = near(segs[i]!, p.x, p.y);
      if (at.d <= INK_FLEX.anchor) (pins[i] ??= []).push({ u: at.u, v: 0 });
    }
  // A stroke's end holds, unless another stroke carries on from it there.
  type Link = { end: number; last: boolean; seg: number; u: number; gap: number };
  const links: Link[] = [];
  for (const [from, to] of strokes)
    for (const last of [false, true]) {
      const end = last ? to : from;
      const s = segs[end]!;
      const [x, y] = last ? [s.x1, s.y1] : [s.x0, s.y0];
      // Into the stroke from this end.
      const ix = last ? s.x0 - s.x1 : s.x1 - s.x0;
      const iy = last ? s.y0 - s.y1 : s.y1 - s.y0;
      let found: Link | null = null;
      for (const [f2, t2] of strokes) {
        if (f2 === from) continue;
        for (let j = f2; j <= t2; j++) {
          const at = near(segs[j]!, x, y);
          if (at.d > INK_FLEX.join || (found && at.d >= found.gap)) continue;
          // Beside another stroke's own end: only one that leads away from this stroke carries it on.
          const o = segs[j]!;
          const atFirst = j === f2 && at.u === 0;
          const atLast = j === t2 && at.u === o.len;
          if (atFirst && ix * (o.x1 - o.x0) + iy * (o.y1 - o.y0) >= 0) continue;
          if (atLast && ix * (o.x0 - o.x1) + iy * (o.y0 - o.y1) >= 0) continue;
          found = { end, last, seg: j, u: at.u, gap: at.d };
        }
      }
      if (found) links.push(found);
      else if (last) b[end] = 0;
      else a[end] = 0;
    }
  // The shortest way along the ink to a hold: along each stroke both ways, and across the joins, until nothing gets shorter.
  const along = () => {
    for (const [from, to] of strokes) {
      for (let i = from; i <= to; i++) {
        if (i > from) a[i] = Math.min(a[i]!, b[i - 1]!);
        for (const p of pins[i] ?? []) {
          a[i] = Math.min(a[i]!, p.v + p.u);
          b[i] = Math.min(b[i]!, p.v + segs[i]!.len - p.u);
        }
        b[i] = Math.min(b[i]!, a[i]! + segs[i]!.len);
      }
      for (let i = to; i >= from; i--) {
        if (i < to) b[i] = Math.min(b[i]!, a[i + 1]!);
        a[i] = Math.min(a[i]!, b[i]! + segs[i]!.len);
      }
    }
  };
  along();
  for (let pass = 0, moved = links.length > 0; moved && pass <= strokes.length; pass++) {
    moved = false;
    for (const l of links) {
      const own = l.last ? b : a;
      const there = inkFlexReach(segs, { a, b, pins }, l.seg, l.u);
      if (there + l.gap < own[l.end]!) {
        own[l.end] = there + l.gap;
        moved = true;
      } else if (own[l.end]! + l.gap < there) {
        (pins[l.seg] ??= []).push({ u: l.u, v: own[l.end]! + l.gap });
        moved = true;
      }
    }
    if (moved) along();
  }
  return { a, b, pins };
}

/** Px along the ink from a place on a segment to the nearest hold. */
export function inkFlexReach(segs: readonly InkSeg[], h: InkHolds, seg: number, u: number): number {
  let d = Math.min(h.a[seg]! + u, h.b[seg]! + segs[seg]!.len - u);
  for (const p of h.pins[seg] ?? []) d = Math.min(d, p.v + Math.abs(u - p.u));
  return d;
}

/** How much the ink gives `d` px from its nearest hold: 0 (stiff) … 256. */
export function inkFlexGive(d: number): number {
  return clampInt(Math.trunc(((d - INK_FLEX.rigid) * 256) / (INK_FLEX.full - INK_FLEX.rigid)), 0, 256);
}
export function inkFlexGiveAt(segs: readonly InkSeg[], h: InkHolds, seg: number, u: number): number {
  return inkFlexGive(inkFlexReach(segs, h, seg, u));
}

/** A bend under way: ticks into it, how deep (1/256 px) and the speed it throws the coin off the ink at. */
export interface InkBend {
  t: number;
  dip: number;
  out: number;
}
/** How far down the ink is pushed (1/256 px) a tick count into a bend. */
export function inkBendDepth(b: InkBend): number {
  const T = INK_FLEX.bendTicks;
  return Math.trunc((b.dip * 4 * b.t * (T - b.t)) / (T * T));
}

export interface InkFlexCoin {
  ball: InkBall;
  bend: InkBend | null;
}

/** One tick of the coin: 0 still going, 1 in the pot, 2 lost. Mutates `c`. Call within the coin's sizes (inkSized). */
export function moveFlexCoin(c: InkFlexCoin, segs: readonly InkSeg[], holds: InkHolds, lvl: InkLevel, tick: number): number {
  const ball = c.ball;
  if (c.bend) {
    const seg = segs[ball.on]!;
    const [nx, ny] = up(seg);
    const b: InkBend = { ...c.bend, t: c.bend.t + 1 };
    ink.inkPlaceOn(ball, seg);
    if (b.t < INK_FLEX.bendTicks) {
      const down = inkBendDepth(b);
      ball.x -= Math.trunc((nx * down) / seg.len);
      ball.y -= Math.trunc((ny * down) / seg.len);
      c.bend = b;
      return ink.inkHitsBird(ball, lvl, tick) ? 2 : 0;
    }
    ball.vx = held(Math.trunc(((seg.x1 - seg.x0) * ball.sp + nx * b.out) / seg.len));
    ball.vy = held(Math.trunc(((seg.y1 - seg.y0) * ball.sp + ny * b.out) / seg.len));
    ball.on = -1;
    ball.u = 0;
    ball.sp = 0;
    c.bend = null;
    return 0;
  }
  const free = ball.on < 0;
  const result = ink.inkMoveBall(ball, segs, lvl, tick);
  if (result === 0 && free && ball.on >= 0) {
    const seg = segs[ball.on]!;
    const [nx, ny] = up(seg);
    const into = -Math.trunc((ball.vx * nx + ball.vy * ny) / seg.len);
    const give = inkFlexGiveAt(segs, holds, ball.on, Math.trunc(ball.u / FP));
    const out = Math.trunc((Math.trunc((into * INK_FLEX.spring) / 256) * give) / 256);
    if (out >= INK_FLEX.least) c.bend = { t: 0, out, dip: Math.trunc((Math.trunc((INK_FLEX.dip * FP * give) / 256) * Math.min(into, INK_FLEX.dipSpeed)) / INK_FLEX.dipSpeed) };
  }
  return result;
}
const held = (v: number) => clampInt(v, -16 * FP, 16 * FP);
/** Up out of a segment the coin rolls on (never a vertical one), not made unit length. */
function up(seg: InkSeg): [number, number] {
  return seg.x1 > seg.x0 ? [seg.y1 - seg.y0, seg.x0 - seg.x1] : [seg.y0 - seg.y1, seg.x1 - seg.x0];
}

/* ============================== The run ============================== */

/** What inkRev 19 adds to the run's state. */
export interface InkFlexState {
  flex: InkFlexLevel;
  holds: InkHolds;
  bend: InkBend | null;
  /** inkRev 21: misses on the level being played. */
  tries?: number;
}
const NO_HOLDS: InkHolds = { a: [], b: [], pins: [] };

/** A fresh run of a stamp of the flexible ink on its levels. */
export function inkFlexInit(seed: number, name: InkFlexLevel, rev: number, list: InkLevel[]): InkState {
  return {
    tick: 0,
    rng: seed | 0,
    list,
    level: 0,
    levels: 0,
    fails: 0,
    segs: [],
    strokeStarts: [],
    penX: 0,
    penY: 0,
    penDown: 0,
    ink: list[0]!.ink! * FP,
    dropping: 0,
    ball: ink.inkSpoutBall(list[0]!),
    dropTicks: 0,
    positions: [],
    ended: 0,
    endedTick: 0,
    flashKind: 0,
    flashTick: -100,
    failedBall: null,
    rev,
    draftSegs: [],
    draftStrokeStarts: [],
    draftPenX: 0,
    draftPenY: 0,
    draftPenDown: 0,
    liveLifts: 0,
    preInkUsed: 0,
    worldH: ink.INK_SKY_H,
    inkPar: 0,
    parLevels: 0,
    lastInk: -1,
    flex: name,
    holds: NO_HOLDS,
    bend: null,
    ...(rev === ink.INK_REV_AIM ? { tries: 0 } : {}),
    ...(name === "normal" ? {} : { diff: name }),
    band: BAND_STRICT_MARK,
    acted: 0,
  };
}

function fresh(s: InkState): void {
  const lvl = s.list[s.level]!;
  s.segs = [];
  s.strokeStarts = [];
  s.penDown = 0;
  s.ink = lvl.ink! * FP;
  s.dropping = 0;
  s.ball = ink.inkSpoutBall(lvl);
  s.dropTicks = 0;
  s.positions = [];
  s.draftSegs = [];
  s.draftStrokeStarts = [];
  s.draftPenDown = 0;
  s.liveLifts = 0;
  s.preInkUsed = 0;
  s.holds = NO_HOLDS;
  s.bend = null;
}

/** A pre-release point on a live level: the first line alone has its own cap (INK_LIVE_PRE_CAP), as before. */
function drawCapped(s: InkState, x: number, y: number, start: boolean): void {
  if (start && s.strokeStarts.length >= 1) return;
  const before = s.ink;
  const room = Math.min(before, Math.max(0, ink.INK_LIVE_PRE_CAP * FP - s.preInkUsed));
  s.ink = room;
  ink.inkAddStroke(s, x, y, start);
  const used = room - s.ink;
  s.preInkUsed += used;
  s.ink = before - used;
}

function takeInput(s: InkState, input: ArcadeInputEvent, live: boolean): void {
  const x = clampInt(input.a, 0, ink.INK_WORLD_W);
  const y = clampInt(input.b, 0, ink.INK_SKY_H);
  if (!s.dropping) {
    if (input.k === ink.INK_INPUT_STROKE) {
      if (live) drawCapped(s, x, y, input.c === 1);
      else ink.inkAddStroke(s, x, y, input.c === 1);
    } else if (input.k === ink.INK_INPUT_RELEASE) {
      s.dropping = 1;
      s.penDown = 0;
    } else if (input.k === ink.INK_INPUT_UNDO) {
      const start = s.strokeStarts.pop();
      if (start !== undefined) {
        for (const seg of s.segs.splice(start)) {
          s.ink += seg.len * FP;
          if (live) s.preInkUsed = Math.max(0, s.preInkUsed - seg.len * FP);
        }
        s.penDown = 0;
      }
    } else if (input.k === ink.INK_INPUT_RESET) fresh(s);
    return;
  }
  if (!live) return;
  if (input.k === ink.INK_INPUT_STROKE) {
    // Too close to the coin: the stroke breaks there instead.
    const dx = x * FP - s.ball.x;
    const dy = y * FP - s.ball.y;
    const zone = 2 * ink.INK_RIBBON_COIN * FP;
    if (dx * dx + dy * dy < zone * zone) {
      s.draftPenDown = 0;
      return;
    }
    const draft = { segs: s.draftSegs, strokeStarts: [...s.draftStrokeStarts], penX: s.draftPenX, penY: s.draftPenY, penDown: s.draftPenDown, ink: s.ink };
    ink.inkAddStroke(draft, x, y, input.c === 1);
    s.draftSegs = draft.segs;
    s.draftStrokeStarts = draft.strokeStarts;
    s.draftPenX = draft.penX;
    s.draftPenY = draft.penY;
    s.draftPenDown = draft.penDown;
    s.ink = draft.ink;
  } else if (input.k === ink.INK_INPUT_LIFT && s.draftSegs.length > 0) {
    const offset = s.segs.length;
    s.segs = [...s.segs, ...s.draftSegs];
    s.strokeStarts = [...s.strokeStarts, ...s.draftStrokeStarts.map((i) => i + offset)];
    s.draftSegs = [];
    s.draftStrokeStarts = [];
    s.draftPenDown = 0;
    s.liveLifts += 1;
  }
}

/** How far the coin must have moved in `STALL_TICKS`, and the longest a drop lasts (as every revision's). */
const STALL_TICKS = 90;
const STALL_PX = 6;
const DROP_TICKS = 600;

/** One tick of a drop: 0 still going, 1 potted, 2 lost. */
function dropTick(s: InkState, tick: number): number {
  s.dropTicks += 1;
  s.positions.push({ x: s.ball.x, y: s.ball.y });
  if (s.positions.length > STALL_TICKS) s.positions.shift();
  const coin: InkFlexCoin = { ball: s.ball, bend: s.bend ?? null };
  const result = moveFlexCoin(coin, s.segs, s.holds!, s.list[s.level]!, tick);
  s.bend = coin.bend;
  if (result) return result;
  if (s.dropTicks >= DROP_TICKS) return 2;
  const old = s.positions[0]!;
  const dx = s.ball.x - old.x;
  const dy = s.ball.y - old.y;
  return s.positions.length === STALL_TICKS && dx * dx + dy * dy <= STALL_PX * STALL_PX * FP * FP ? 2 : 0;
}

function settle(s: InkState, result: number, tick: number): void {
  s.flashTick = tick;
  if (result === 2) {
    s.fails += 1;
    if (s.tries !== undefined) s.tries += 1;
    s.flashKind = 2;
    s.failedBall = { x: s.ball.x, y: s.ball.y };
    fresh(s);
    return;
  }
  const lvl = s.list[s.level]!;
  const used = Math.max(0, lvl.ink! * FP - s.ink);
  const par = lvl.inkPar! * FP;
  s.inkPar = (s.inkPar ?? 0) + ink.inkParCredit(used, par);
  if (used <= par) s.parLevels = (s.parLevels ?? 0) + 1;
  s.lastInk = Math.trunc((used + FP - 1) / FP);
  s.levels += 1;
  s.flashKind = 1;
  if (s.levels >= s.list.length) {
    s.dropping = 0;
    s.bend = null;
    s.ended = 1;
    s.endedTick = tick;
    return;
  }
  s.level += 1;
  if (s.tries !== undefined) s.tries = 0;
  fresh(s);
}

/** One tick of a run on the flexible ink. The stamp gives its clock and its live levels; the rest is the same on all of them. */
export function inkFlexStep(state: InkState, input: ArcadeInputEvent | null, runTicks: number, liveFrom: number): InkState {
  if (state.ended) return state;
  const tick = state.tick + 1;
  const s: InkState = { ...state, tick, ball: { ...state.ball }, segs: [...state.segs], strokeStarts: [...state.strokeStarts], positions: [...state.positions] };
  const live = s.level >= liveFrom;
  if (input) takeInput(s, input, live);
  if (s.segs.length !== state.segs.length) s.holds = inkFlexHolds(s.segs, s.strokeStarts, s.list[s.level]!.anchors ?? []);
  if (s.dropping) {
    const result = input?.k === ink.INK_INPUT_DROP_AGAIN ? 2 : ink.inkSized(s.list[s.level]!, () => dropTick(s, tick));
    if (result) settle(s, result, tick);
  }
  if (tick >= runTicks && !s.ended) {
    // The buzzer: a drop under way is played out, with no more ink and no more tries.
    if (s.dropping) {
      let result = 0;
      for (let t = tick + 1; !result; t++) result = ink.inkSized(s.list[s.level]!, () => dropTick(s, t));
      settle(s, result, tick);
    }
    s.ended = 1;
    s.endedTick = tick;
  }
  return s;
}

/* ============================== Scoring ============================== */

const CORE_MAX = 120;
const INK_MAX = 50;
const SPEED_MAX = 30;
const RUN_S = 120;

export const INK_V19_STD: StdSpec = {
  field: "inkRev",
  rev: 19,
  parts: [
    { key: "core", label: "Coins potted", max: CORE_MAX, how: "12 for each level’s coin in the pot" },
    { key: "ink", label: "Ink efficiency", max: INK_MAX, how: "5 for each coin potted within its ink target, less for more ink" },
    { key: "speed", label: "Completion speed", max: SPEED_MAX, how: `pot all ten with ${INK_FLEX_LEVELS.normal.speedFullLeftS} s left for all of it (Hard ${INK_FLEX_LEVELS.hard.speedFullLeftS} s, Expert ${INK_FLEX_LEVELS.expert.speedFullLeftS} s), falling to 0 at the buzzer` },
  ],
};

export function inkFlexParts(state: InkState): StdPart[] {
  const levels = clampInt(state.levels, 0, 10);
  const full = INK_FLEX_LEVELS[inkFlexName(state.flex)].speedFullLeftS * TICKS_PER_SECOND;
  const left = RUN_S * TICKS_PER_SECOND - (state.endedTick || state.tick);
  const done = levels >= 10;
  const { points } = stdRoundOnce([
    { max: CORE_MAX, got: levels, of: 10 },
    { max: INK_MAX, got: state.inkPar ?? 0, of: 10_000 },
    { max: SPEED_MAX, got: done ? left : 0, of: full },
  ]);
  return [
    stdPart(INK_V19_STD, "core", points[0]!, `${levels} of 10 coins`),
    stdPart(INK_V19_STD, "ink", points[1]!, `${state.parLevels ?? 0} of 10 within par`),
    stdPart(INK_V19_STD, "speed", points[2]!, done ? `${Math.floor(left / TICKS_PER_SECOND)} s left` : "not every coin"),
  ];
}

const games = new Map<InkFlexLevel, ArcadeGame<InkState, ArcadeInputEvent | null>>();
/** inkRev 19 at a level (anything else is Normal). */
export function inkFlexGame(level?: unknown): ArcadeGame<InkState, ArcadeInputEvent | null> {
  const name = inkFlexName(level);
  let game = games.get(name);
  if (!game) {
    game = {
      ...ink.inkBridgeGame,
      init: (seed) => inkFlexInit(seed, name, ink.INK_REV_FLEX, inkFlexCourse(name, inkFlexDeal(seed))),
      step: bandStep((s: InkState, e: ArcadeInputEvent | null) => inkFlexStep(s, e, ink.INK_RUN_TICKS, inkFlexLiveFrom(name))),
      score: (state) => stdScore(inkFlexParts(state), Boolean(state.acted)),
      inputRanges: ink.INK_FLEX_INPUT_RANGES,
    };
    games.set(name, game);
  }
  return game;
}
