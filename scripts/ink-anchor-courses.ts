/**
 * Rainbow Bridge's courses on inkRev 20 (six anchor puzzles; docs/arcade-standard/inkbridge.md "inkRev 20").
 *
 * Every level is built round a drawing that works, as inkRev 19's were (ink-flex-courses.ts), but each of the six places
 * on a course has its own question (KINDS), and a level is kept only when that question is really asked: the wrong sort
 * of line misses. `wrongLines` tries every plain line a player might draw first (about 1,100 a level), birds are put in
 * the way of the ones of the wrong sort that pot, and the level is thrown away if more than a few still do (`many`). `why` says what a level
 * fails to prove, and ink-anchor-check asks it again of every dealt level.
 *
 *   bun scripts/ink-anchor-courses.ts [--workers=2]   builds the course file and its witnesses
 *   bun scripts/ink-anchor-courses.ts --check         replays every witness: 200 on every deal, and the course file is theirs
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { decodeInputEvents, encodeInputEvents, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import * as ink from "../src/lib/arcade/inkBridge";
import type { InkLevel, InkState } from "../src/lib/arcade/inkBridge";
import { decodeInkFlexSpec, encodeInkFlexSpec, INK_FLEX, type InkFlexLevel, type InkFlexSpec } from "../src/lib/arcade/inkFlex";
import { INK_ANCHOR_DEALS, INK_ANCHOR_LEVELS, INK_ANCHOR_LEVELS_N, inkAnchorGame, inkAnchorLevel, inkAnchorLiveFrom, inkAnchorParts } from "../src/lib/arcade/inkAnchors";
import { encodeInkBridgeRun, replayInkBridgeRun } from "../src/lib/duel/inkBridge";
import { drop, inkOf, INK_FLEX_NAMES, liveTicks, mirrored, pace, PAUSE, points, solidAt, steady, stream, through, tidy, wobbled, type Built, type Drop, type P, type Stroke } from "./ink-flex-courses";

const COURSES = INK_ANCHOR_DEALS / 2;
const OUT = new URL("../src/lib/arcade/inkAnchorCourses.data.ts", import.meta.url);
const WITNESS = new URL("./fixtures/ink-anchor-witness.json.gz", import.meta.url);
/** How fast the stored runs' finger draws (px a tick), as inkRev 19's. */
const DRAW = 9;
const DRAW_LIVE = 14;

/* ------------------------------------------------ the six questions ------------------------------------------------ */

export type Kind = "spring" | "roll" | "half" | "both" | "slip" | "two";
export const KINDS: readonly Kind[] = ["spring", "roll", "half", "both", "slip", "two"];
export interface Slot { kind: Kind; live: boolean; moving: boolean; birds: number; sway: number; extraAnchors: number }
export function slotOf(name: InkFlexLevel, i: number): Slot {
  const live = i >= inkAnchorLiveFrom(name);
  const birds = { easy: [2, 2, 3, 4, 3, 3], normal: [2, 2, 3, 3, 3, 3], hard: [3, 3, 4, 4, 4, 4], expert: [3, 4, 4, 4, 4, 4] }[name][i]!;
  const moving = name === "easy" ? false : name === "normal" ? i === 4 : i === 2;
  return { kind: KINDS[i]!, live, moving, birds, sway: name === "expert" && i >= 2 ? 1 : 0, extraAnchors: name === "easy" || i === 0 ? 0 : name === "expert" ? 1 : name === "hard" && i % 2 ? 1 : 0 };
}
const steadyOf = (name: InkFlexLevel, kind: Kind) => (name === "easy" && (kind === "both" || kind === "two") ? { px: 4, of8: 7 } : STEADY[name]);
/** Whether the finale's first line must spring: not where it is short of ink (a live level) or the coin is only to be set off (Easy). */
const firstSprings = (name: InkFlexLevel, slot: Slot) => !slot.live && name !== "easy";
/** The wobble (px) a level's drawing must survive, and how many of eight (inkRev 19's). */
const STEADY: Readonly<Record<InkFlexLevel, { px: number; of8: number }>> = { easy: { px: 5, of8: 8 }, normal: { px: 3, of8: 7 }, hard: { px: 3, of8: 6 }, expert: { px: 3, of8: 6 } };

/** Each time the coin comes down on ink hard enough to count: where, on which stroke, how much it gives, and if it springs. */
export interface Touch { i: number; x: number; y: number; stroke: number; give: number; sprung: boolean }
const HARD = 3.2;
export function touches(d: Drop, strokes: readonly Stroke[]): Touch[] {
  // Segments are numbered in the order the strokes turn solid: the ones drawn before Release, then the live ones.
  const order = [...strokes.keys()].sort((a, b) => Number(strokes[a]!.at !== undefined) - Number(strokes[b]!.at !== undefined) || a - b);
  const ends: number[] = [];
  for (const k of order) ends.push((ends.at(-1) ?? 0) + points(strokes[k]!).length / 2 - 1);
  const out: Touch[] = [];
  for (let i = 1; i < d.path.length; i++) {
    const [a, b] = [d.path[i - 1]!, d.path[i]!];
    if (a.on >= 0 || b.on < 0 || Math.hypot(a.vx, a.vy) < HARD) continue;
    out.push({ i, x: b.x, y: b.y, stroke: order[ends.findIndex((e) => b.on < e)] ?? 0, give: b.give, sprung: b.bend });
  }
  return out;
}

/** The questions whose pot stands above the ink that springs the coin into it. */
export const highPot = (slot: Slot) => slot.kind === "spring" || slot.kind === "half" || (slot.kind === "slip" && !slot.live);
const mid = (s: Stroke, u: number): P => ({ x: Math.round(s.from.x + (s.to.x - s.from.x) * u), y: Math.round(s.from.y + (s.to.y - s.from.y) * u) });
const long = (s: Stroke) => Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y);
/** How far along a stroke (0 to 1) a place x px across is. */
const along = (s: Stroke, x: number) => (x - s.from.x) / (s.to.x - s.from.x || 1);
/** How far a place is from a stroke's line. */
export function gap(s: Stroke, p: P): number {
  const dx = s.to.x - s.from.x;
  const dy = s.to.y - s.from.y;
  const u = Math.max(0, Math.min(1, ((p.x - s.from.x) * dx + (p.y - s.from.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(p.x - s.from.x - u * dx, p.y - s.from.y - u * dy);
}
const phases = (lvl: InkLevel, n: number) => (lvl.slideAmp || lvl.blocks.some((b) => b.sway) ? Array.from({ length: n }, (_, k) => 1000 + Math.trunc((k * lvl.slidePeriod) / n)) : [1000]);
/** Whether a drawing pots the coin whenever it is let go, with a steady hand's luck: more than two of the eight wobbles. */
export function works(lvl: InkLevel, strokes: readonly Stroke[], n = 12): boolean {
  return phases(lvl, n).some((t) => drop(lvl, strokes, t).result === 1 && steady(lvl, strokes, t, 3) > 2);
}

/** The plain lines a player might try first, under the spout: short ramps, long ramps and bridges, both ways. */
export function* plainLines(spoutX: number): Generator<Stroke> {
  for (const dir of [1, -1])
    for (let y = 130; y <= 520; y += 30) {
      for (const deg of [5, 12, 20, 29, 39]) for (const back of [16, 32]) for (const on of [60, 110, 170, 230]) yield through({ x: spoutX, y }, back, on, deg, dir);
      for (const deg of [3, 8, 13, 18]) for (const half of [72, 92, 115]) yield through({ x: spoutX, y }, half, half, deg, dir);
    }
}
export type Sort = "roll" | "spring" | "any" | "not half";
/** Whether a drop is of a sort: "spring" throws the coin off the ink at least once, "roll" never does, "not half" rolls or springs all it can. */
const isSort = (d: Pick<Way, "springs" | "give">, sort: Sort) => sort === "any" || (sort === "not half" ? !d.springs || d.give >= 230 : d.springs > 0 === (sort === "spring"));
/** A plain line and the way the coin goes off it in an open sky with no anchors: a place every second tick. */
interface Way { s: Stroke; ink: number; springs: number; give: number; xs: Int16Array; ys: Int16Array }
const wayOf = (open: InkLevel, s: Stroke): Way => {
  const d = drop(open, [s], 0, 420);
  const at = d.path.filter((_, i) => i % 2 === 0);
  return { s, ink: inkOf([s]).ink, springs: d.springs, give: d.landings[0]?.give ?? 0, xs: Int16Array.from(at, (p) => p.x), ys: Int16Array.from(at, (p) => p.y) };
};
const ways = new Map<number, Way[]>();
/** Every plain line of a sort that pots the coin on a level, with the way the coin goes. */
export function wrongLines(lvl: InkLevel, sort: Sort, most = Infinity): { s: Stroke; d: Drop; t: number }[] {
  const open: InkLevel = { ...lvl, blocks: [], slideAmp: 0, bucketY: 1200 };
  const key = lvl.spoutX * 1000 + lvl.gravity!;
  let all = ways.get(key);
  if (!all) ways.set(key, (all = [...plainLines(lvl.spoutX)].filter(tidy).map((s) => wayOf({ ...open, anchors: [] }, s))));
  const half = lvl.potW! / 2 + lvl.slideAmp;
  const out: { s: Stroke; d: Drop; t: number }[] = [];
  for (const free of all) {
    if (free.ink > lvl.ink!) continue;
    const way = lvl.anchors!.some((a) => gap(free.s, a) <= INK_FLEX.anchor + 2) ? wayOf(open, free.s) : free;
    if (!isSort(way, sort)) continue;
    let over = false;
    for (let i = 1; i < way.ys.length && !over; i++) over = way.ys[i]! >= lvl.bucketY && way.ys[i - 1]! < lvl.bucketY && Math.min(Math.abs(way.xs[i]! - lvl.bucketX), Math.abs(way.xs[i - 1]! - lvl.bucketX)) < half + 6;
    if (!over) continue;
    for (const t of phases(lvl, 8)) {
      const d = drop(lvl, [way.s], t, 420);
      if (d.result !== 1 || steady(lvl, [way.s], t, 3) < 7) continue;
      out.push({ s: way.s, d, t });
      break;
    }
    if (out.length >= most) break;
  }
  return out;
}
/** The ramp everyone tries first: from under the spout, high or a little lower, straight at the pot, some or all of the way. */
export function straightRamps(lvl: InkLevel): Stroke[] {
  const dir = Math.sign(lvl.bucketX - lvl.spoutX) || 1;
  const rim = { x: lvl.bucketX - dir * (lvl.potW! / 2), y: lvl.bucketY - 26 };
  const out: Stroke[] = [];
  for (const y of [124, 150, 185, 225]) {
    const from = { x: lvl.spoutX - dir * 20, y };
    if (rim.y < y + 12) continue;
    for (const share of [0.45, 0.7, 0.95]) out.push({ from, to: { x: Math.round(from.x + (rim.x - from.x) * share), y: Math.round(y + (rim.y - y) * share) } });
  }
  return out.filter((s) => tidy(s) && inkOf([s]).ink <= lvl.ink!);
}
/**
 * How many of the 1,100 or so plain lines may still pot against the grain: a clever way round, never the obvious one.
 * Easy's first level only teaches the bridge (its two anchors are marked), so more than one way works there, and into
 * Easy's wide pot more lines roll past level 4's birds.
 */
export const many = (name: InkFlexLevel, index: number): number => (name === "easy" ? (index === 0 ? 40 : index === 3 ? 24 : 12) : name === "normal" ? 5 : 4);
/** With this many before the birds are placed, a level is not worth the birds. */
const MOST = 90;
/** The sort of plain line each question must defeat. */
export const WRONG: Readonly<Record<Kind, Sort>> = { spring: "roll", roll: "spring", both: "roll", half: "not half", slip: "roll", two: "any" };

/** The proved drawing's own near misses, each of which must fail: what it is called, on which level it is tried, and its strokes. */
export function nearLines(name: InkFlexLevel, index: number, lvl: InkLevel, strokes: readonly Stroke[]): { as: string; lvl: InkLevel; strokes: readonly Stroke[] }[] {
  const { kind, live } = slotOf(name, index);
  const line = strokes[0]!;
  const out: { as: string; lvl: InkLevel; strokes: readonly Stroke[] }[] = [];
  // Drawn just the same with the anchors taken away.
  if (kind !== "spring" && kind !== "slip") out.push({ as: "works without the anchor", lvl: { ...lvl, anchors: [] }, strokes });
  // Held stiff where the coin first lands.
  if (kind !== "roll" && !live && !(kind === "two" && name === "easy")) out.push({ as: "works held stiff", lvl: { ...lvl, anchors: [...lvl.anchors!, mid(line, along(line, lvl.spoutX))] }, strokes });
  // Moved up or down onto the anchor it slips past (the first one).
  if (kind === "slip") {
    const a = lvl.anchors![0]!;
    const off = Math.round(a.y - (line.from.y + (line.to.y - line.from.y) * along(line, a.x)));
    out.push({ as: "works through the anchor", lvl, strokes: strokes.map((s, i) => (i ? s : { from: { x: s.from.x, y: s.from.y + off }, to: { x: s.to.x, y: s.to.y + off } })) });
  }
  if (live) out.push({ as: "needs nothing drawn in flight", lvl, strokes: strokes.filter((s) => s.at === undefined) });
  return out;
}

/** What a level fails to prove of its question with the drawing it was built round, or null. `t` is a tick on which Release pots. */
export function why(name: InkFlexLevel, index: number, b: Built, t: number, plain = true): string | null {
  const slot = slotOf(name, index);
  const lvl = inkAnchorLevel(b.spec, name, index);
  const d = drop(lvl, b.strokes, t);
  if (d.result !== 1) return "the drawing does not pot";
  const hits = touches(d, b.strokes);
  const [one] = hits;
  if (!one) return "the coin never lands";
  if (slot.kind === "roll") {
    if (d.springs) return "the coin springs";
  } else if (one.stroke !== 0 || (!one.sprung && !(slot.kind === "two" && !firstSprings(name, slot)))) return "the first landing does not spring";
  if (slot.kind === "spring" && one.give < 200) return "not a full spring";
  if (slot.kind === "both" && (one.give < 90 || hits[1]?.stroke !== 0 || hits[1].sprung || hits[1].give > 0)) return "the coin does not spring off the free side and come down on the held one";
  if (slot.kind === "both" && !lvl.blocks.some((x) => d.path.some((p, i) => i > one.i && i < hits[1]!.i && p.x > x.x0 && p.x < x.x1 && p.y < x.y))) return "no bird to spring over";
  if (highPot(slot) && lvl.bucketY > hits.findLast((h) => h.sprung)!.y - 10) return "the pot is not above the ink";
  if (slot.kind === "half" && (one.give < 70 || one.give > 200)) return "not half a spring";
  if (slot.kind === "slip" && one.give < (slot.live ? 110 : 150)) return "not free of the anchor";
  if (slot.kind === "two") {
    const rail = hits.find((h) => h.stroke === 1);
    if (b.strokes.length !== 2 || !rail) return "the coin does not come down on the second line";
    if ((name === "hard" || name === "expert") !== rail.sprung) return rail.sprung ? "the second line springs" : "the second line does not spring";
  }
  if (plain) for (const n of nearLines(name, index, lvl, b.strokes)) if (works(n.lvl, n.strokes)) return `the drawing ${n.as}`;
  // A bird stands in the straight way on the levels that say so.
  if ((slot.kind === "slip" || slot.kind === "spring") && !birdAcross(lvl)) return "no bird in the straight way";
  if (plain) {
    if (WRONG[slot.kind] !== "spring") for (const s of straightRamps(lvl)) if (works(lvl, [s])) return `the ramp straight to the pot works: ${JSON.stringify(s)}`;
    const w = wrongLines(lvl, WRONG[slot.kind]);
    if (w.length > many(name, index)) return `too many plain ${WRONG[slot.kind]} lines pot: ${w.length}`;
  }
  return null;
}
/** Whether a bird stands in the straight way from the spout to the pot, a coin's width either side. */
export function birdAcross(lvl: InkLevel): boolean {
  return lvl.blocks.some((b) => {
    for (let k = 0; k <= 40; k++) {
      const x = lvl.spoutX + ((lvl.bucketX - lvl.spoutX) * k) / 40;
      const y = 84 + ((lvl.bucketY - 84) * k) / 40;
      if (x > b.x0 - 20 && x < b.x1 + 20 && y > b.y - 20 && y < b.y + 52) return true;
    }
    return false;
  });
}

/* ------------------------------------------------ building a level ------------------------------------------------ */

type Rand = (from: number, to: number) => number;
const within = (s: Stroke) => inside(s.from) && inside(s.to);
const inside = (p: P) => p.x >= 14 && p.x <= 376 && p.y >= 122 && p.y <= 636;
type Box = { x0: number; x1: number; y0: number; y1: number };
const boxGap = (b: Box, p: P) => Math.hypot(Math.max(b.x0 - p.x, 0, p.x - b.x1), Math.max(b.y0 - p.y, 0, p.y - b.y1));
const birdBox = (b: { x0: number; y: number; n: number; amp: number }): Box => ({ x0: b.x0 - b.amp, x1: b.x0 + b.n * 52 + b.amp, y0: b.y, y1: b.y + 32 });

/** Why tries were thrown away, for whoever tunes the search. */
export const TALLY = new Map<string, number>();
const no = (kind: Kind, reason: string): null => {
  const k = `${kind}: ${reason.replace(/: .*/, "")}`;
  TALLY.set(k, (TALLY.get(k) ?? 0) + 1);
  return null;
};

/** A line used twice that lands where it should, kept for more tries at its anchor, pot and birds. */
let kept: { s: Stroke; spoutX: number; x: number; tries: number } | null = null;
const KEEP = 12;

/** One try at a level; null when this drawing does not make one. */
export function tryLevel(name: InkFlexLevel, index: number, r: Rand): Built | null {
  const slot = slotOf(name, index);
  const { kind } = slot;
  const rules = INK_ANCHOR_LEVELS[name];
  const hardOn = name === "hard" || name === "expert";
  // A line used twice needs room past it for the pot: that spout stands to one side.
  const aside = kind === "both";
  if (!aside || !kept?.tries) kept = null;
  const spoutX = kept?.spoutX ?? 6 * (aside ? (r(0, 1) ? r(16, 19) : r(46, 49)) : 3 * r(4, 17));
  const dir = spoutX < 140 ? 1 : spoutX > 250 ? -1 : r(0, 1) ? 1 : -1;
  const spec: InkFlexSpec = { spoutX, potX: 0, potY: 1200, amp: 0, period: 1, phase: 0, par: 1, anchors: [], birds: [] };
  const strokes: Stroke[] = [];
  const open = () => inkAnchorLevel({ ...spec }, name, index);
  /* The line, and the anchors that make it what it is. */
  if (kind === "spring") {
    const s = through({ x: spoutX, y: r(330, 580) }, r(98, 122), r(98, 122), r(3, 15), dir);
    strokes.push(s);
    if (!tidy(s)) return null;
    spec.anchors.push({ ...s.from }, { ...s.to });
  } else if (kind === "roll") {
    const s = through({ x: spoutX, y: r(200, 420) }, r(62, 110), r(70, 160), r(10, 32), dir);
    strokes.push(s);
    if (!tidy(s)) return null;
    spec.anchors.push(mid(s, along(s, spoutX + r(-16, 16))));
  } else if (kind === "both") {
    if (!kept) {
      const s = through({ x: spoutX, y: r(290, 520) }, r(80, 98), r(145, 215), r(3, 16), dir);
      if (!tidy(s)) return null;
      strokes.push(s);
      const free = drop(open(), strokes, 0, 300);
      const seen = touches(free, strokes);
      if (!seen[0]?.sprung || !seen[1]?.sprung || seen[1].give < 110) return no(kind, "no second landing");
      // It clears a bird's height half way between the two.
      const half = (seen[1].x + spoutX) / 2;
      if (free.path.some((p, i) => i > seen[0]!.i && i < seen[1]!.i && Math.abs(p.x - half) < 44 && mid(s, along(s, p.x)).y - p.y < 72)) return no(kind, "too low a hop");
      kept = { s, spoutX, x: seen[1].x, tries: KEEP };
    } else strokes.push(kept.s);
    kept.tries--;
    // Where the coin comes down again on the open line is where the anchor goes, or near it.
    spec.anchors.push(mid(kept.s, along(kept.s, kept.x + dir * r(-22, 26))));
  } else if (kind === "half") {
    const s = through({ x: spoutX, y: r(305, 465) }, r(95, 125), r(95, 125), r(6, 18), dir);
    strokes.push(s);
    if (!tidy(s)) return null;
    spec.anchors.push(mid(s, along(s, spoutX + (r(0, 1) ? 1 : -1) * r(66, 92))));
  } else if (kind === "slip") {
    const s = through({ x: spoutX, y: r(slot.live ? 200 : 300, slot.live ? 300 : 480) }, r(...(slot.live ? [76, 84] as const : [90, 120] as const)), r(...(slot.live ? [76, 84] as const : [90, 120] as const)), r(3, 15), dir);
    strokes.push(s);
    if (!tidy(s)) return null;
    const at = mid(s, along(s, spoutX + r(-24, 24)));
    spec.anchors.push({ x: at.x, y: at.y + (r(0, 1) ? 1 : -1) * r(name === "easy" ? 28 : 24, 50) });
  } else {
    // The first line of a live level has only so much ink (INK_LIVE_PRE_CAP): a ramp or a small spring.
    const s = firstSprings(name, slot) ? through({ x: spoutX, y: r(220, 400) }, r(90, 116), r(90, 116), r(3, 15), dir) : r(0, 1) ? through({ x: spoutX, y: r(170, 270) }, r(12, 30), r(70, 120), r(10, 32), dir) : through({ x: spoutX, y: r(190, 300) }, r(76, 84), r(76, 84), r(3, 15), dir);
    strokes.push(s);
    if (!tidy(s)) return null;
  }
  if (!spec.anchors.every(inside)) return null;
  if (slot.live && inkOf(strokes).ink > ink.INK_LIVE_PRE_CAP) return no(kind, "too long to draw first");
  let d = drop(open(), strokes, 0, 420);
  let hits = touches(d, strokes);
  if (!hits[0]) return no(kind, "no landing");
  const rolls = kind === "roll";
  if (!rolls && !(kind === "two" && !firstSprings(name, slot)) && !hits[0].sprung) return no(kind, "no spring");
  if (kind === "spring" && hits[0].give < 200) return no(kind, "give");
  if (kind === "slip" && hits[0].give < (slot.live ? 110 : 150)) return no(kind, "not free of the anchor");
  if (kind === "half" && (hits[0].give < 70 || hits[0].give > 200)) return no(kind, "give");
  if (kind === "both" && (hits[0].give < 90 || !hits[1] || hits[1].sprung || hits[1].give > 0)) return no(kind, "the held side");
  if (rolls && d.springs) return no(kind, "springs");
  if (kind === "two" || slot.live) {
    // A second line under the falling coin.
    const last = d.path.findLastIndex((p) => p.on >= 0);
    const springs = kind === "two" && hardOn;
    const falls = d.path.map((p, i) => ({ p, i })).filter(({ p, i }) => i > last + 8 && p.vy > (springs ? 5 : 2.5) && p.y > 300 && p.y < 560 && p.x > 50 && p.x < 340);
    if (!falls.length) return no(kind, "no fall");
    const at = falls[r(0, falls.length - 1)]!;
    const to = r(0, 3) ? (at.p.x < 195 ? 1 : -1) : r(0, 1) ? 1 : -1;
    const c = { x: Math.round(at.p.x), y: Math.round(at.p.y) + 24 };
    const second = kind === "slip" ? through(c, r(18, 34), r(46, 90), r(8, 32), to) : springs ? through(c, r(80, 112), r(80, 112), r(2, 20), to) : through(c, r(92, 114), r(92, 118), r(5, 26), to);
    if (!tidy(second)) return null;
    if (slot.live) {
      second.at = r(PAUSE, PAUSE + 12);
      if (solidAt(second) > at.i - 10) return no(kind, "too late to draw");
    }
    strokes.push(second);
    if (kind === "two") spec.anchors.push(mid(second, along(second, c.x + (springs ? (r(0, 1) ? 1 : -1) * r(62, 90) : r(-14, 14)))));
    if (!spec.anchors.every(inside)) return null;
    d = drop(open(), strokes, 0, 520);
    hits = touches(d, strokes);
    const rail = hits.find((h) => h.stroke === 1);
    if (!rail) return no(kind, "second line missed");
    if (kind !== "slip" && rail.sprung !== springs) return no(kind, "second line's spring");
  }
  /* The pot goes where the coin comes down after its last touch of ink. */
  const last = d.path.findLastIndex((p) => p.on >= 0);
  if (last < 0) return null;
  const amp = slot.moving ? r(name === "normal" ? 22 : 30, name === "normal" ? 40 : 52) : 0;
  const half = rules.potW / 2;
  // A springing question has its pot up where nothing rolls to: above the ink that throws the coin.
  const thrown = d.path.findLastIndex((p) => p.bend);
  const [top, foot] = highPot(slot) ? [185, Math.min(430, Math.trunc(d.path[thrown]?.y ?? 0) - 12)] : kind === "both" ? [300, Math.max(...strokes.map((s) => s.to.y)) + 75] : [340, 600];
  const segs = inkOf(strokes).segs;
  const potBox = (x: number, y: number): Box => ({ x0: x - half - amp - 14, x1: x + half + amp + 14, y0: y - 16, y1: y + 80 });
  const leans = amp ? [r(-Math.trunc(amp * 0.7), Math.trunc(amp * 0.7))] : name === "easy" ? [0, -13, 13, -26, 26] : [0];
  // Where the drawing's own near misses go: a pot they come down in is no use.
  const near = amp || kind === "both" ? [] : nearLines(name, index, open(), strokes).map((n) => drop(n.lvl, n.strokes, 0, 520).path);
  const caught = (x: number, y: number) => near.some((way) => way.some((q, i) => i > 0 && q.y >= y && way[i - 1]!.y < y && Math.abs(q.x - x) < half));
  const potFits = (p: P, lean: number) => {
    const x = Math.round(p.x) - lean;
    const box = potBox(x, Math.round(p.y));
    return x - half - amp >= 6 && x + half + amp <= 384 && Math.abs(x - spoutX) >= half + amp + (highPot(slot) ? 60 : 26) && !segs.some((s) => boxGap(box, { x: s.x0, y: s.y0 }) < 8 || boxGap(box, { x: s.x1, y: s.y1 }) < 8) && !spec.anchors.some((a) => boxGap(box, a) < 26);
  };
  const spots = d.path
    .map((p, i) => ({ p, i }))
    .filter(({ p, i }) => i > last + 6 && p.vy > 2.5 && p.y >= top && p.y <= foot && !d.path.some((q, k) => k < i - 10 && Math.abs(q.x - p.x) < half + amp + 24 && q.y > p.y - 24 && q.y < p.y + 84))
    .flatMap(({ p, i }) => leans.map((lean) => ({ p, i, lean })))
    .filter(({ p, lean }) => potFits(p, lean) && !caught(Math.round(p.x) - lean, Math.round(p.y)));
  if (!spots.length) return no(kind, "nowhere for the pot");
  spec.amp = amp;
  spec.period = slot.moving ? r(name === "normal" ? 300 : 240, name === "normal" ? 400 : 340) : slot.sway ? r(260, 340) : 1;
  spec.phase = slot.moving ? r(0, 1023) : 0;
  // Of a few places, the first where the drawing's own near misses (nearLines) miss with no bird's help.
  let spot = spots[0]!;
  let clean = false;
  for (let tries = 0; tries < 16 && !clean; tries++) {
    spot = spots[r(0, spots.length - 1)]!;
    spec.potY = Math.round(spot.p.y);
    spec.potX = Math.round(spot.p.x) - spot.lean;
    const miss = nearLines(name, index, open(), strokes).find((n) => works(n.lvl, n.strokes, 6)); 
    clean = !miss;
  }
  if (!clean && kind !== "both") return no(kind, "a near miss pots");
  const pot = potBox(spec.potX, spec.potY);
  spec.par = Math.ceil((inkOf(strokes).ink * rules.parPct) / 100);
  if (spec.par > 1200) return null;
  /* What the anchor does is proved before the birds, which are slower to place. */
  const quick = why(name, index, { spec, strokes }, potsAt(open(), strokes) ?? 0, false);
  if (quick && !quick.startsWith("no bird")) return no(kind, quick);
  // Steady before anything slow is asked of it (birds cannot make it steadier).
  if (release(open(), strokes, 1000, name, kind) === null) return no(kind, "not steady");
  if (kind === "slip" && !slot.live && !within(nearLines(name, index, open(), strokes)[1]!.strokes[0]!)) return no(kind, "off the sky through the anchor");
  // The ways the coin goes when the hand shakes, which the birds must leave clear too.
  const shaken = Array.from({ length: 8 }, (_, k) => drop(open(), strokes.map((s, i) => wobbled(s, k + 3 * i, steadyOf(name, kind).px)), 1000)).filter((x) => x.result === 1).map((x) => x.path);
  type Trail = { way: P[]; must: string };
  const trail = (d: Drop, must: string): Trail => ({ way: d.path.filter((_, i) => i % 3 === 0), must });
  const wrongNow = (): Trail[] => {
    const out = wrongLines(open(), WRONG[kind], MOST).map((w) => trail(w.d, ""));
    if (out.length >= MOST) return out;
    for (const n of [...nearLines(name, index, open(), strokes), ...(WRONG[kind] === "spring" ? [] : straightRamps(open()).map((s, i) => ({ as: `ramp ${i}`, lvl: open(), strokes: [s] })))]) {
      if (!works(n.lvl, n.strokes)) continue;
      const t = potsAt(n.lvl, n.strokes);
      if (t !== null) out.push(trail(drop(n.lvl, n.strokes, t), n.as));
    }
    return out;
  };
  /* Birds: first in the way of the wrong sort of line, then across the straight way, then wherever they fit. */
  const birdFits = (b: { x0: number; y: number; n: number; amp: number }) => {
    const box = birdBox(b);
    if (box.x0 < 4 || box.x1 > 386 || box.y0 < 92 || box.y1 > 640) return false;
    if (box.x0 < pot.x1 && box.x1 > pot.x0 && box.y1 > pot.y0 - 34) return false;
    if (box.x0 < spoutX + 27 && box.x1 > spoutX - 27 && box.y0 < 200) return false;
    if (segs.some((s) => boxGap(box, { x: s.x0, y: s.y0 }) < 14 || boxGap(box, { x: s.x1, y: s.y1 }) < 14)) return false;
    if (spec.anchors.some((a) => boxGap(box, a) < 22)) return false;
    if (d.path.some((p, i) => i <= spot.i && boxGap(box, p) < ink.INK_RIBBON_COIN + 6) || shaken.some((way) => way.some((p) => boxGap(box, p) < ink.INK_RIBBON_COIN + 1))) return false;
    return !spec.birds.some((o) => o.x0 - o.amp < box.x1 + 16 && o.x0 + o.n * 52 + o.amp > box.x0 - 16 && Math.abs(o.y - b.y) < 46);
  };
  // On the line used twice, a bird between the two landings, hopped over and in the way of a coin that only rolls, and one
  // above the held side, rolled under and in the way of a coin that springs again.
  if (kind === "both") {
    const fails = (as: string) => nearLines(name, index, open(), strokes).every((n) => n.as !== as || !works(n.lvl, n.strokes, 6));
    const again = drop({ ...open(), anchors: [] }, strokes, 0, 420).path.filter((p, i) => i > hits[1]!.i && Math.abs(p.x - spoutX) > Math.abs(hits[1]!.x - spoutX));
    const put = (as: string, place: () => P, always = false) => {
      if (!always && fails(as)) return true;
      for (let tries = 0, tried = 0; tries < 50 && tried < 5; tries++) {
        const c = place();
        const b = { x0: Math.round(c.x) - 26, y: Math.round(c.y), n: 1, amp: 0, phase: 0 };
        if (!birdFits(b)) continue;
        tried++;
        spec.birds.push(b);
        if (fails(as)) return true;
        spec.birds.pop();
      }
      return false;
    };
    const under = () => { const x = spoutX + ((hits[1]!.x - spoutX) * r(35, 65)) / 100; return { x, y: mid(strokes[0]!, along(strokes[0]!, x)).y - r(48, 70) }; };
    if (!put("works held stiff", under, true)) return no(kind, "no bird to hop");
    if (!again.length || !put("works without the anchor", () => { const q = again[r(0, again.length - 1)]!; return { x: q.x + r(-20, 20), y: q.y - 16 + r(-14, 14) }; })) return no(kind, "no bird to roll under");
  }
  // The ways the wrong lines go, a point every third tick: a bird anywhere on one stops it.
  let wrong = wrongNow();
  if (wrong.length >= MOST) return no(kind, "far too many wrong lines pot");
  let sways = 0;
  for (let k = spec.birds.length; k < slot.birds; k++) {
    const need = wrong.length > 0;
    const straight = !need && !birdAcross(open());
    let best: { b: InkFlexSpec["birds"][number]; left: Trail[]; worth: number } | null = null;
    for (let tries = 0; tries < (need ? 140 : 60) && (!best || need); tries++) {
      const n = r(0, 1) ? 2 : 1;
      const u = r(25, 80) / 100;
      const w = need ? wrong[r(0, wrong.length - 1)]!.way : [];
      const on = w[r(Math.min(6, w.length - 1), w.length - 1)];
      // Beside the spout's column birds stack into a wall no ramp gets through; elsewhere they sit on a wrong line's way.
      const m = need && tries % 2 ? { x: spoutX + dir * (28 + n * 26 + r(0, 24)), y: r(108, 330) } : on ? { x: on.x + r(-30, 30), y: on.y + r(-14, 14) } : straight ? { x: spoutX + (spec.potX - spoutX) * u + r(-14, 14), y: 84 + (spec.potY - 84) * u } : { x: r(30, 360), y: r(170, 600) };
      const b = { x0: Math.round(m.x - n * 26), y: Math.round(m.y - 16), n, amp: sways < slot.sway ? r(12, 22) : 0, phase: r(0, 1023) };
      if (!b.amp) b.phase = 0;
      if (!birdFits(b)) continue;
      const box = birdBox({ ...b, amp: 0 });
      const left = wrong.filter((x) => !x.way.some((q) => boxGap(box, q) < ink.INK_RIBBON_COIN - 1));
      const worth = left.reduce((a, x) => a + (x.must ? 30 : 1), 0);
      if (!best || worth < best.worth) best = { b, left, worth };
    }
    if (!best) break;
    spec.birds.push(best.b);
    if (best.b.amp) sways++;
    wrong = best.left;
  }
  if (wrong.length > many(name, index) || wrong.some((x) => x.must)) return no(kind, "wrong lines still pot");
  if (spec.birds.length < Math.max(1, slot.birds - 1) || sways < slot.sway) return no(kind, "too few birds");
  /* More anchors on the harder levels, to hold a line drawn without care. */
  for (let k = 0, tries = 0; k < slot.extraAnchors && tries < 40; tries++) {
    // Under the spout, where most lines go.
    const p = { x: Math.max(20, Math.min(370, spoutX + r(-60, 60))), y: r(190, 520) };
    if (spec.anchors.some((a) => Math.hypot(a.x - p.x, a.y - p.y) < 70) || boxGap(pot, p) < 40 || spec.birds.some((b) => boxGap(birdBox(b), p) < 22)) continue;
    if (strokes.some((s) => gap(s, p) < INK_FLEX.anchor + 16)) continue;
    spec.anchors.push(p);
    k++;
  }
  if (spec.anchors.some((a, i) => spec.anchors.some((o, j) => j < i && Math.hypot(a.x - o.x, a.y - o.y) < 40))) return null;
  /* As packed and unpacked it still works and still asks its question, and so does its mirror. */
  const built = { spec: decodeInkFlexSpec(encodeInkFlexSpec(spec)), strokes };
  for (const [turned, b] of [built, mirrored(built)].entries()) {
    const t = release(inkAnchorLevel(b.spec, name, index), b.strokes, 1000, name, kind);
    if (t === null) return no(kind, "not steady");
    const w = why(name, index, b, t, !turned);
    if (w) return no(kind, `final ${w}`);
  }
  return built;
}
/** A tick from 1000 on, within one swing, on which Release pots the drawing, or null. */
function potsAt(lvl: InkLevel, strokes: readonly Stroke[]): number | null {
  return phases(lvl, 40).find((t) => drop(lvl, strokes, t).result === 1) ?? null;
}

/** The first tick from `from` on (within one swing of the pot and birds) on which Release pots the drawing steadily, or null. */
export function release(lvl: InkLevel, strokes: readonly Stroke[], from: number, name: InkFlexLevel, kind: Kind, hands = 0): number | null {
  const still = lvl.slideAmp === 0 && !lvl.blocks.some((b) => b.sway);
  const { px, of8 } = steadyOf(name, kind);
  for (let t = from; t < from + (still ? 1 : lvl.slidePeriod + 1); t += 3) {
    if (drop(lvl, strokes, t).result !== 1) continue;
    if (!still && (drop(lvl, strokes, t - 4).result !== 1 || drop(lvl, strokes, t + 4).result !== 1)) continue;
    if (steady(lvl, strokes, t, px) >= of8 && (!hands || redraws(lvl, strokes, t) >= hands)) return t;
  }
  return null;
}

/**
 * The same line as a finger really draws it: at its own speed, easing in and out, with a slight bow, sampled once a tick
 * and rounded to whole px, a point sent every 12 px or more (inkInputQueue.ts). Each short piece of ink then lies a little
 * differently, which the coin feels, so a level that pots only along the builder's own even points is no good to a player.
 */
export function redrawn(s: Stroke, speed: number, bow: number): Stroke {
  const far = Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y);
  const n = Math.max(2, Math.ceil(far / speed));
  const [nx, ny] = [-(s.to.y - s.from.y) / far, (s.to.x - s.from.x) / far];
  const via = [s.from.x, s.from.y];
  for (let j = 1; j <= n; j++) {
    const f = j / n;
    const u = f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f);
    const x = Math.round(s.from.x + (s.to.x - s.from.x) * u + nx * bow * Math.sin(u * Math.PI));
    const y = Math.round(s.from.y + (s.to.y - s.from.y) * u + ny * bow * Math.sin(u * Math.PI));
    const [lx, ly] = via.slice(-2) as [number, number];
    if (Math.hypot(x - lx, y - ly) >= ink.INK_STEP_PX || (j === n && (x !== lx || y !== ly))) via.push(x, y);
  }
  return { ...s, via };
}
/** Twelve fingers: four speeds (px a tick), each straight and bowed a little either way. */
const FINGERS = [3, 4.5, 7, 10].flatMap((speed) => [0, 1.5, -1.5].map((bow) => ({ speed, bow })));
/** How many of the twelve redraw a drawing so that it still pots, let go on tick t. */
export const redraws = (lvl: InkLevel, strokes: readonly Stroke[], t: number): number =>
  FINGERS.filter(({ speed, bow }) => drop(lvl, strokes.map((s) => redrawn(s, s.at === undefined ? speed : speed / 2 + 8, bow)), t).result === 1).length;

/** The fewest of the twelve a level's stored drawing may pot with (inkRev 19's lines average some 11, 7, 6 and 7). */
export const HANDS: Readonly<Record<InkFlexLevel, number>> = { easy: 8, normal: 6, hard: 5, expert: 5 };
/** Small moves of a line (px: both ends' x, then each end's y), nearest first. */
export const NUDGES: readonly (readonly [number, number, number])[] = [0, 3, -3].flatMap((x) => [0, 1, -1, 2, -2, 3, -3, 4, -4].flatMap((a) => [0, 1, -1, 2, -2, 3, -3, 4, -4].map((b) => [x, a, b] as const)))
  .filter(([, a, b]) => Math.abs(a - b) <= 2 || a === -b)
  .sort((a, b) => Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) - Math.abs(b[0]) - Math.abs(b[1]) - Math.abs(b[2]));
/** A found level with its drawing moved a few px to where the most fingers pot it, or null when too few do anywhere near. */
export function settled(name: InkFlexLevel, index: number, b: Built): Built | null {
  const kind = KINDS[index]!;
  const tries = NUDGES.map(([x, a, c]) => ({ spec: b.spec, strokes: b.strokes.map((s) => ({ ...s, from: { x: s.from.x + x, y: s.from.y + a }, to: { x: s.to.x + x, y: s.to.y + c } })) }))
    .filter((t) => t.strokes.every((s) => [s.from, s.to].every((p) => p.x >= 0 && p.x <= 390)) && inkOf(t.strokes).ink <= t.spec.par * 256);
  const lvl = inkAnchorLevel(b.spec, name, index);
  const at = release(lvl, b.strokes, 1000, name, kind) ?? 1000;
  const ranked = tries.map((t) => ({ t, n: redraws(lvl, t.strokes, at) })).filter((x) => x.n >= HANDS[name]).sort((x, y) => y.n - x.n);
  for (const { t } of ranked.slice(0, 80)) {
    const good = [t, mirrored(t)].every((side, turned) => {
      const own = inkAnchorLevel(side.spec, name, index);
      const go = release(own, side.strokes, 1000, name, kind, HANDS[name]);
      return go !== null && why(name, index, side, go, !turned) === null;
    });
    if (good) return t;
  }
  return null;
}

/* ------------------------------------------------ a course and its run ------------------------------------------------ */

/** A course's stored run: each level's strokes ([x0, y0, x1, y1] and a live one's start), and Release's ticks as built and mirrored. */
export interface AnchorWitness { text: string; strokes: number[][][]; go: [number[], number[]] }

/** A level found for one place on the courses (`n` of COURSES), from its own stream. */
function findLevel(name: InkFlexLevel, index: number, n: number): Built {
  kept = null;
  const r = stream(30_000_000 + INK_FLEX_NAMES.indexOf(name) * 1_000_000 + index * 100_000 + n);
  for (;;) {
    const got = tryLevel(name, index, r);
    const good = got && settled(name, index, got);
    if (good) return good;
  }
}
/** No drawing of a course pots the coin on another of its levels. */
export function alike(name: InkFlexLevel, levels: readonly Built[]): [number, number] | null {
  for (const [i, a] of levels.entries())
    for (const [j, b] of levels.entries())
      if (i !== j && works(inkAnchorLevel(b.spec, name, j), a.strokes.map((s) => (s.at !== undefined && j < inkAnchorLiveFrom(name) ? { from: s.from, to: s.to } : s)), 6)) return [i, j];
  return null;
}
/** The found levels in courses: pots to both sides on every one, and no two of a course the same drawing. */
function deal(name: InkFlexLevel, found: Built[][]): Built[][] {
  const r = stream(77 + INK_FLEX_NAMES.indexOf(name));
  const rows = found.map((x) => x.map((_, n) => n));
  const n = rows[0]!.length;
  const live = inkAnchorLiveFrom(name);
  const known = new Map<string, boolean>();
  /** Whether level i's drawing pots level j's coin, for the levels numbered a and b of those places. */
  const same = (i: number, a: number, j: number, b: number) => {
    const key = `${i} ${a} ${j} ${b}`;
    if (!known.has(key)) known.set(key, [(x: Built) => x, mirrored].some((turn) => works(inkAnchorLevel(turn(found[j]![b]!).spec, name, j), turn(found[i]![a]!).strokes.map((s) => (s.at !== undefined && j < live ? { from: s.from, to: s.to } : s)), 6)));
    return known.get(key)!;
  };
  const course = (c: number) => rows.map((x, i) => found[i]![x[c]!]!);
  /** How far a course is from right: its pairs that share a drawing, and pots too many on one side. */
  const cost = (c: number) => {
    const right = course(c).filter((l) => l.spec.potX > l.spec.spoutX).length;
    let k = Math.max(0, 2 - right, right - 4);
    for (let i = 0; i < rows.length; i++) for (let j = 0; j < rows.length; j++) if (i !== j && same(i, rows[i]![c]!, j, rows[j]![c]!)) k++;
    return k;
  };
  const played = new Map<string, boolean>();
  /** Whether a course has a run, as built and mirrored. */
  const plays = (c: number) => {
    const key = rows.map((x) => x[c]!).join(" ");
    if (!played.has(key)) played.set(key, play(name, course(c)) !== null && play(name, course(c).map(mirrored)) !== null);
    return played.get(key)!;
  };
  const swap = (i: number, c: number, o: number) => ([rows[i]![c], rows[i]![o]] = [rows[i]![o]!, rows[i]![c]!]);
  const costs = rows[0]!.map((_, c) => cost(c));
  for (let tries = 0; tries < 200_000; tries++) {
    let wrong = costs.flatMap((k, c) => (k ? [c] : []));
    if (!wrong.length) {
      wrong = costs.flatMap((_, c) => (plays(c) ? [] : [c]));
      if (!wrong.length) return costs.map((_, c) => course(c));
    }
    // A swap is kept unless it makes the two courses worse together.
    const c = wrong[r(0, wrong.length - 1)]!;
    const i = r(0, rows.length - 1);
    const o = r(0, n - 1);
    if (o === c) continue;
    swap(i, c, o);
    const [a, b] = [cost(c), cost(o)];
    if (a + b <= costs[c]! + costs[o]!) [costs[c], costs[o]] = [a, b];
    else swap(i, c, o);
  }
  throw new Error(`${name}: no deal of the levels into courses (${costs.join(" ")})`);
}
function witnessOf(name: InkFlexLevel, levels: Built[]): AnchorWitness {
  const runs = [levels, levels.map(mirrored)].map((ls) => play(name, ls)!);
  const strokes = levels.map((l) => l.strokes.map((s) => [s.from.x, s.from.y, s.to.x, s.to.y, ...(s.at === undefined ? [] : [s.at])]));
  return { text: levels.map((l) => encodeInkFlexSpec(l.spec)).join(" "), strokes, go: [runs[0]!.go, runs[1]!.go] };
}
/** The levels and drawings a stored run is made of, as built (0) or mirrored (1). */
export function witnessLevels(w: AnchorWitness, turned: number): Built[] {
  const levels = w.text.split(" ").map(decodeInkFlexSpec).map((spec, i): Built => ({ spec, strokes: w.strokes[i]!.map(([x0, y0, x1, y1, at]) => ({ from: { x: x0!, y: y0! }, to: { x: x1!, y: y1! }, ...(at === undefined ? {} : { at }) })) }));
  return turned ? levels.map(mirrored) : levels;
}

/** The input log of a run that draws each level's strokes at a human's pace; Release's ticks are found, or `known`. */
export function play(name: InkFlexLevel, levels: readonly Built[], known?: readonly number[]): { log: string; go: number[]; end: number } | null {
  const went: number[] = [];
  const events: ArcadeInputEvent[] = [];
  const at = (t: number, k: number, a = 0, b = 0, c = 0) => events.push({ t, k, a, b, c, d: 0 });
  let t = 0;
  let press = 0;
  for (const [i, l] of levels.entries()) {
    const lvl = inkAnchorLevel(l.spec, name, i);
    for (const s of l.strokes.filter((x) => x.at === undefined)) {
      const p = points(s);
      const ticks = pace(s, DRAW);
      t += PAUSE;
      ticks.forEach((dt, k) => at(t + dt, ink.INK_INPUT_STROKE, p[2 * k]!, p[2 * k + 1]!, k ? 0 : 1));
      t += ticks.at(-1)!;
    }
    const go = known ? known[i]! : release(lvl, l.strokes, t + PAUSE, name, KINDS[i]!, HANDS[name]);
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
  return { log: encodeInputEvents(events), go: went, end: t };
}

/** The seed rooms deal for a deal. */
export const seedOf = (deal: number) => deal + 1;

/** The run string the phone sends for a log on a seed. */
export function anchorRunString(name: InkFlexLevel, seed: number, events: readonly ArcadeInputEvent[]): string {
  const game = inkAnchorGame(name);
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
export function anchorProblem(name: InkFlexLevel, deal: number, log: string): string | null {
  const events = decodeInputEvents(log);
  const seed = seedOf(deal);
  const r = replayInkBridgeRun(seed, anchorRunString(name, seed, events), ink.INK_REV_ANCHORS, name);
  if (r.flagged || r.score !== 200) return `replays to ${r.score}${r.flagged ? " (flagged)" : ""}: ${r.levels} coins`;
  if (inkAnchorParts(r.state).some((p) => p.points !== p.max)) return "a part is short";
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

type Witnesses = Record<InkFlexLevel, AnchorWitness[]>;
let stored: Witnesses | null = null;
export const readAnchorWitnesses = (): Witnesses => (stored ??= JSON.parse(gunzipSync(readFileSync(WITNESS)).toString()) as Witnesses);
/** The stored run of a deal, as the phone's events. */
export function anchorWitnessEvents(name: InkFlexLevel, deal: number): ArcadeInputEvent[] {
  const own = readAnchorWitnesses()[name][deal >> 1]!;
  return decodeInputEvents(play(name, witnessLevels(own, deal & 1), own.go[deal & 1])!.log);
}
function fileText(w: Witnesses): string {
  return `/**
 * Rainbow Bridge's courses on inkRev 20 (six anchor puzzles). Built by \`bun scripts/ink-anchor-courses.ts\`, do not edit.
 * Six levels a course, as inkFlex.ts's encodeInkFlexSpec packs them: the spout, pot, ink target, anchors and birds only,
 * never a drawing that solves one. Every course has a run the server grades 200, as built and mirrored
 * (scripts/fixtures/ink-anchor-witness.json.gz, ink-anchor-check).
 */
export const INK_ANCHOR_COURSES: Readonly<Record<"normal" | "easy" | "hard" | "expert", readonly string[]>> = {
${INK_FLEX_NAMES.map((n) => `  ${n}: [\n${w[n].map((c) => `    "${c.text}",\n`).join("")}  ],`).join("\n")}
};
`;
}

/** Every stored run (or every step-th), and the course file against them. */
export function checkAnchorCourses(step = 1): { problems: string[]; replayed: number; slowest: Record<string, number> } {
  const w = readAnchorWitnesses();
  const problems: string[] = [];
  const slowest: Record<string, number> = {};
  let replayed = 0;
  for (const name of INK_FLEX_NAMES) {
    if (w[name].length !== COURSES) problems.push(`${name}: ${w[name].length} courses, ${COURSES} wanted`);
    for (let deal = 0; deal < 2 * w[name].length; deal++) {
      const own = w[name][deal >> 1]!;
      if (deal % step) continue;
      replayed++;
      const run = play(name, witnessLevels(own, deal & 1), own.go[deal & 1])!;
      slowest[name] = Math.max(slowest[name] ?? 0, run.end / 60);
      const wrong = anchorProblem(name, deal, run.log);
      if (wrong) problems.push(`${name} deal ${deal}: ${wrong}`);
    }
  }
  if (fileText(w) !== readFileSync(OUT, "utf8")) problems.push("the course file differs from the one its witnesses build");
  return { problems, replayed, slowest };
}

const opt = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
/** The found levels, one a line, kept so a stopped build carries on where it was. */
const POOL = opt("pool") ?? `${tmpdir()}/ink-anchor-pool`;
interface Row { name: InkFlexLevel; index: number; n: number; b: Built; ms?: number }
const rowsIn = (f: string) => (existsSync(f) ? readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Row) : []);
async function main(): Promise<void> {
  if (process.argv.includes("--check")) {
    const { problems, replayed, slowest } = checkAnchorCourses();
    for (const p of problems.slice(0, 30)) console.log(`  - ${p}`);
    console.log(`  slowest stored run, s: ${JSON.stringify(slowest)}`);
    console.log(problems.length ? `FAIL ink-anchor-courses: ${problems.length} problems` : `PASS ink-anchor-courses: ${replayed} runs replay to exactly 200 through the server; the course file is theirs`);
    process.exit(problems.length ? 1 : 0);
  }
  const workers = Number(opt("workers") ?? 2);
  const file = (k: number) => `${POOL}-${k}.jsonl`;
  if (opt("worker") !== undefined) {
    const k = Number(opt("worker"));
    const have = new Set(Array.from({ length: 8 }, (_, w) => rowsIn(file(w))).flat().map((x) => `${x.name} ${x.index} ${x.n}`));
    for (let n = 0; n < COURSES; n++)
      for (const name of INK_FLEX_NAMES)
        for (let index = 0; index < INK_ANCHOR_LEVELS_N; index++) {
          if ((n + index) % workers !== k || have.has(`${name} ${index} ${n}`)) continue;
          const was = process.cpuUsage().user;
          const b = findLevel(name, index, n);
          appendFileSync(file(k), `${JSON.stringify({ name, index, n, b, ms: Math.round((process.cpuUsage().user - was) / 1000) })}\n`);
        }
    return;
  }
  const t0 = Date.now();
  await Promise.all(Array.from({ length: workers }, (_, k) => new Promise<void>((done, fail) => {
    spawn(process.execPath, [new URL(import.meta.url).pathname, `--worker=${k}`, `--workers=${workers}`, `--pool=${POOL}`], { stdio: "inherit" }).on("exit", (code) => (code === 0 ? done() : fail(new Error(`worker ${k}: ${code}`))));
  })));
  const rows = Array.from({ length: 8 }, (_, w) => rowsIn(file(w))).flat();
  const w = Object.fromEntries(INK_FLEX_NAMES.map((name) => {
    const found = KINDS.map((_, i) => rows.filter((x) => x.name === name && x.index === i).sort((a, b) => a.n - b.n).map((x) => x.b));
    return [name, deal(name, found).map((c) => witnessOf(name, c))];
  })) as Witnesses;
  writeFileSync(OUT, fileText(w));
  writeFileSync(WITNESS, gzipSync(JSON.stringify(w), { level: 9 }));
  console.log(`built ${COURSES} courses a level in ${Math.round((Date.now() - t0) / 1000)} s`);
}
if (import.meta.main) await main();
