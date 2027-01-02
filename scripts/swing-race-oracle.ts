/**
 * Grappler's race (swingRev 21): a planner that swings a course with the sim's own moves, keeping the best few catches on
 * every ring and platform. It proves the dealt courses and plays the archive's perfect run. Never closer than GAP ticks
 * between two inputs, and every release has STEADY ticks in a row that reach the same ring or platform: a thumb's pace.
 */
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  raceBlocked, raceBodyOf, raceCatch, raceKick, raceLanding, raceLetGo, raceMove, raceReel, raceRingAt, raceRoofOf, raceTarget, SR, type RaceBody, type SwingRaceState,
} from "../src/lib/arcade/swingRace";
import { icos, isin, TRIG_ONE } from "../src/lib/arcade/trig";

export const SWP = { gap: 8, steady: 4, swing: 150, fly: 90, keep: 10, walk: 14 } as const;
const FP = 256;
export const ev = (t: number, k: number, a: number): ArcadeInputEvent => ({ t, k, a, b: 0, c: 0, d: 0 });
export const press = (t: number) => ev(t, 12, 1);
export const release = (t: number) => ev(t, 12, 0);

/** Where a plan is: holding ring `at` (or on platform `at`) after the step of `tick`, in the body it caught with. */
export interface Hold {
  ledge: boolean;
  at: number;
  tick: number;
  /** The first tick another input may be sent. */
  free: number;
  b: RaceBody;
  /** The ring where it was caught (a sliding one stops there). */
  ax: number;
  ay: number;
  from: Hold | null;
  events: ArcadeInputEvent[];
  finish: boolean;
}
export const bodyOf = (s: SwingRaceState): RaceBody => ({ x: s.x, y: s.y, vx: s.vx, vy: s.vy, rope: s.rope, len: s.len, th: s.th, om: s.om, grabLen: s.grabLen, reelTo: s.reelTo, reelLeft: s.reelLeft, pumps: s.pumps, ...(s.flow ? { flow: 1 as const, turn: s.turn } : {}) });

/** What one release leads to: for each ring that can be taken on this flight its first moment, a landing or the line. */
interface Out {
  key: number;
  tick: number;
  b: RaceBody;
  ax: number;
  ay: number;
}
const LEDGE = 1000, LINE = 5000;
function flight(s: SwingRaceState, start: RaceBody, t0: number, earliest: number, every: number, limit: number = SWP.fly): Out[] {
  const outs: Out[] = [];
  const seen = new Set<number>();
  const b = { ...start };
  for (let t = t0; t < t0 + limit; t++) {
    // The press sent for tick t acts on the place after tick t - 1.
    if (t >= earliest && (t - earliest) % every === 0) {
      const j = raceTarget(s, b.x, b.y, t - 1);
      if (j >= 0 && !(every > 1 && seen.has(j * 1000 + Math.trunc((t - earliest) / 6)))) {
        seen.add(j * 1000 + Math.trunc((t - earliest) / 6));
        const a = raceRingAt(s, j, t - 1);
        const on = { ...b };
        raceCatch(on, j, a.x, a.y);
        raceMove(on, a.x, a.y);
        if (!raceBlocked(s.race.blocks, on.x, on.y, raceBodyOf(s)) && on.y + raceBodyOf(s) < SR.river * FP) outs.push({ key: j, tick: t, b: on, ax: a.x, ay: a.y });
      }
    }
    const py = b.y;
    raceMove(b, 0, 0, raceRoofOf(s));
    if (b.x >= s.race.finishX) {
      outs.push({ key: LINE, tick: t, b: { ...b }, ax: 0, ay: 0 });
      break;
    }
    if (b.vy > 0) {
      const l = raceLanding(s.ledges!, b.x, py, b.y, raceBodyOf(s));
      if (l >= 0) {
        outs.push({ key: LEDGE + l, tick: t, b: { ...b, y: s.ledges![l]!.top - raceBodyOf(s), vx: 0, vy: 0 }, ax: 0, ay: 0 });
        break;
      }
    }
    if (b.y + raceBodyOf(s) >= SR.river * FP || raceBlocked(s.race.blocks, b.x, b.y, raceBodyOf(s))) break;
  }
  return outs;
}

export interface SwingOption {
  to: number;
  ledge: boolean;
  finish: boolean;
  /** The release, and the press that catches (0 for a landing or the line). */
  let: number;
  take: number;
  tick: number;
  /** Ticks in a row, this one among them, whose release reaches the same place. */
  room: number;
  reel: number;
  b: RaceBody;
  ax: number;
  ay: number;
  events: ArcadeInputEvent[];
}
/** Everything a hold on a ring can lead to within `span` ticks (reels: also with the vine shortened at that moment). */
export function swingOptions(s: SwingRaceState, h: Hold, span: number = SWP.swing, reels: readonly number[] = [0], every = 3, fly: number = SWP.fly): SwingOption[] {
  const all: SwingOption[] = [];
  for (const reel of reels) {
    const b = { ...h.b };
    const rows: { t: number; outs: Out[] }[] = [];
    const at = reel ? Math.max(h.free, h.tick + 1) + reel - 1 : 0;
    for (let t = h.tick + 1; t <= h.tick + span; t++) {
      // A release sent for tick t lets go of the place after tick t - 1, then flies.
      if (t >= h.free && (!reel || t >= at + SWP.gap)) {
        const off = { ...b };
        raceLetGo(off);
        if (off.vx > 0) rows.push({ t, outs: flight(s, off, t, t + SWP.gap, every, fly) });
      }
      if (reel && t === at) raceReel(b, true);
      raceMove(b, h.ax, h.ay);
      if (b.y + raceBodyOf(s) >= SR.river * FP || raceBlocked(s.race.blocks, b.x, b.y, raceBodyOf(s))) break;
    }
    // The room of a release: how many in a row reach the same place.
    const reach = rows.map((r) => new Set(r.outs.map((o) => o.key)));
    rows.forEach((r, i) => {
      for (const o of r.outs) {
        if (o.key < LEDGE ? o.key <= h.at && !h.ledge : false) continue;
        let lo = i, hi = i;
        while (lo > 0 && rows[lo - 1]!.t === rows[lo]!.t - 1 && reach[lo - 1]!.has(o.key)) lo--;
        while (hi < rows.length - 1 && rows[hi + 1]!.t === rows[hi]!.t + 1 && reach[hi + 1]!.has(o.key)) hi++;
        const ledge = o.key >= LEDGE && o.key < LINE, line = o.key === LINE;
        all.push({
          to: ledge ? o.key - LEDGE : line ? -1 : o.key, ledge, finish: line, let: r.t, take: ledge || line ? 0 : o.tick, tick: o.tick, room: hi - lo + 1, reel: reel ? at : 0, b: o.b, ax: o.ax, ay: o.ay,
          events: [...(reel ? [ev(at, 4, 0)] : []), release(r.t), ...(ledge || line ? [] : [press(o.tick)])],
        });
      }
    });
  }
  return all;
}

/** Off a platform: to its middle, then the press. */
export function platformHold(s: SwingRaceState, l: number, x: number, tick: number, from: Hold | null, free: number): Hold | null {
  const mid = s.ledges![l]!.x;
  const walk = Math.ceil(Math.abs(x - mid) / SR.walk);
  // The step that ends the walk can take the press.
  const t = Math.max(free, tick + Math.max(1, walk));
  const b: RaceBody = { x: mid, y: s.ledges![l]!.top - raceBodyOf(s), vx: 0, vy: 0, rope: -1, len: SR.minRope, th: 0, om: 0, grabLen: SR.minRope, reelTo: 0, reelLeft: 0, pumps: 0, ...(s.flow ? { flow: 1 as const, turn: 0 } : {}) };
  const j = raceTarget(s, b.x, b.y, t - 1);
  if (j < 0) return null;
  const a = raceRingAt(s, j, t - 1);
  raceCatch(b, j, a.x, a.y);
  raceKick(b);
  raceMove(b, a.x, a.y);
  return { ledge: false, at: j, tick: t, free: t + SWP.gap, b, ax: a.x, ay: a.y, from, events: [press(t)], finish: false };
}
export function follow(s: SwingRaceState, h: Hold, o: SwingOption): Hold | null {
  const end: Hold = { ledge: o.ledge, at: o.to, tick: o.tick, free: Math.max(o.let, o.take) + SWP.gap, b: o.b, ax: o.ax, ay: o.ay, from: h, events: o.events, finish: o.finish };
  if (o.finish || !o.ledge) return end;
  return platformHold(s, o.to, o.b.x, o.tick, end, end.free);
}
const placeOf = (s: SwingRaceState, h: Hold): number => (h.finish ? Infinity : s.anchors[h.at]!.x);

export interface SwingRacePlan {
  finish: number | null;
  events: ArcadeInputEvent[];
  holds: Hold[];
}
/** The quickest run found (null when the line is not reached). */
export function swingRacePlan(s: SwingRaceState, opt: { keep?: number; reels?: readonly number[]; use?: (o: SwingOption, h: Hold) => boolean; steady?: number } = {}): SwingRacePlan {
  const keep = opt.keep ?? SWP.keep, steady = opt.steady ?? SWP.steady;
  const pools: Hold[][] = s.anchors.map(() => []);
  let best: Hold | null = null;
  const add = (h: Hold | null): void => {
    if (!h) return;
    if (h.finish) {
      if (!best || h.tick < best.tick) best = h;
      return;
    }
    pools[h.at]!.push(h);
  };
  add(platformHold(s, 0, s.x, s.tick, null, SWP.walk));
  for (let i = 0; i < pools.length; i++) {
    // The soonest few, spread over how fast and how far round the swing they are.
    const by = new Map<string, Hold>();
    for (const h of pools[i]!.sort((a, b) => a.tick - b.tick)) {
      const speed = Math.trunc((Math.abs(h.b.om) * (h.b.len >> 4)) / (10430 * FP)), long = Math.trunc(h.b.len / (40 * FP));
      const key = `${speed}/${long}`;
      if (!by.has(key)) by.set(key, h);
    }
    const list = [...by.values()].slice(0, keep);
    if (!list.length) continue;
    for (const h of list) {
      const next = new Map<string, SwingOption>();
      for (const o of swingOptions(s, h, SWP.swing, opt.reels ?? [0, 14])) {
        if (o.room < steady || (opt.use && !opt.use(o, h))) continue;
        const key = `${o.ledge ? "L" : ""}${o.to}/${Math.trunc((o.tick - h.tick) / 6)}/${Math.trunc((Math.abs(o.b.om) * (o.b.len >> 4)) / (10430 * FP))}`;
        const was = next.get(key);
        if (!was || o.tick < was.tick || (o.tick === was.tick && o.room > was.room)) next.set(key, o);
      }
      for (const o of next.values()) {
        const f = follow(s, h, o);
        if (f && (f.finish || placeOf(s, f) > placeOf(s, h))) add(f);
      }
    }
    pools[i] = list;
  }
  if (!best) return { finish: null, events: [], holds: [] };
  const holds: Hold[] = [];
  for (let h: Hold | null = best; h; h = h.from) holds.unshift(h);
  return { finish: (best as Hold).tick, events: holds.flatMap((h) => h.events), holds };
}

/** Hanging still on ring `i` as a fall puts the hero back, at `tick`. */
export function restHold(s: SwingRaceState, i: number, tick: number): Hold {
  const a = s.anchors[i]!;
  const b: RaceBody = { x: 0, y: 0, vx: 0, vy: 0, rope: i, len: SR.hangLen, th: SR.hangTh, om: 0, grabLen: SR.hangLen, reelTo: SR.hangLen, reelLeft: 0, pumps: 0, ...(s.flow ? { flow: 1 as const, turn: 0 } : {}) };
  const still = { ...b };
  // Place it: a move of no time.
  raceCatchAt(still, a.x, a.y);
  return { ledge: false, at: i, tick, free: tick + 1, b: still, ax: a.x, ay: a.y, from: null, events: [], finish: false };
}
function raceCatchAt(b: RaceBody, ax: number, ay: number): void {
  const t = b.th >> 4;
  b.x = ax + Math.trunc((b.len * isin(t)) / TRIG_ONE);
  b.y = ay + Math.trunc((b.len * icos(t)) / TRIG_ONE);
}
/** The soonest anything further on is reached from a standstill on ring `i` (hold and let go only), or null. */
export function fromRest(s: SwingRaceState, i: number, span = 330, steady: number = SWP.steady): SwingOption | null {
  let best: SwingOption | null = null;
  for (const o of swingOptions(s, restHold(s, i, 0), span, [0], 2)) if (o.room >= steady && (o.finish || o.ledge ? o.finish || s.ledges![o.to]!.x > s.anchors[i]!.x : o.to > i) && (!best || o.tick < best.tick)) best = o;
  return best;
}
/**
 * The ticks a shortcut saves from a standstill on the vine before its safe ring `low`: the soonest catch beyond it flown
 * straight there against the soonest by way of the safe ring (0 when the straight flight cannot be made or saves nothing).
 */
export function shortcutSaves(s: SwingRaceState, low: number): number {
  const soon = (os: SwingOption[], to: number) => os.filter((o) => !o.ledge && !o.finish && o.to === to && o.room >= SWP.steady).sort((a, b) => a.tick - b.tick);
  const h = restHold(s, low - 1, 0);
  const all = swingOptions(s, h, SWP.swing, [0], 2);
  const straight = soon(all, low + 1)[0]?.tick;
  if (straight === undefined) return 0;
  let via = Number.POSITIVE_INFINITY;
  for (const o of soon(all, low)) if (o.tick < via) via = Math.min(via, soon(swingOptions(s, follow(s, h, o)!, SWP.swing, [0], 2), low + 1)[0]?.tick ?? via);
  return via === Number.POSITIVE_INFINITY ? 1 : Math.max(0, via - straight);
}
