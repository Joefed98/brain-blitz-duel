/**
 * One Bolt's scripted players for boltRev 2, the drawn line (docs/arcade-standard/onebolt.md): the prover that takes a deal to
 * 200, and stand-ins for people. A finger touches near the bolt, slides at a human pace and lays a point every few ticks.
 * The prover works hall by hall: from each robot it tries the nearest few next ones, straight and round what is in the way, a
 * dome from several sides, on the real sim, and keeps the quickest lines.
 */
import {
  BOLT_REV_DRAW, OB_BOLT_R, OB_BOTTOM, OB_CHECKPOINT_INTERVAL, OB_DOME_R, OB_INPUT, OB_LEFT, OB_LIFT, OB_POST_R, OB_RIGHT, OB_START_X, OB_TOP, obBotX, obHall, obSteelAt, oneboltAdvance, oneboltCheckpoint, oneboltCopy,
  oneboltInit, oneboltScore, oneboltStdParts, oneboltStep, type ObState,
} from "../src/lib/arcade/onebolt";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeOneboltRun, replayOneboltRun, type OneboltResult } from "../src/lib/duel/onebolt";
import type { Level } from "../src/lib/levels/levels";
import { noise } from "./onebolt-lib";

/** px a tick the finger slides, ticks between the points it lays, and the least time it is up or down. */
export const FINGER = 9;
export const LAY_EVERY = 3;
export const REGRIP2 = 8;
export const READ2 = 14;
const TAU = Math.PI * 2;
interface Pt { x: number; y: number }
interface Finger { x: number; y: number; down: boolean; t: number }
export interface Stroke { via: Pt[]; lift: boolean; bot: number }

const spot = (s: ObState, i: number, ahead = 0): Pt => {
  const b = obHall(s).bots[i]!;
  return { x: obBotX(b, s.ht + ahead) / 256, y: b.y };
};
const clampPt = (p: Pt): Pt => ({ x: Math.max(OB_LEFT + 9, Math.min(OB_RIGHT - 9, p.x)), y: Math.max(OB_TOP + 9, Math.min(OB_BOTTOM - 9, p.y)) });

/** What a line from a to b would run into (posts, and domes other than `skip`). */
function inWay(s: ObState, a: Pt, b: Pt, skip: number): (Pt & { r: number })[] {
  const hall = obHall(s);
  const round = hall.posts.map((p) => ({ x: p.x, y: p.y, r: OB_POST_R + OB_BOLT_R + 3 }));
  hall.bots.forEach((q, i) => {
    if (q.dome && i !== skip && !s.wired.includes(i)) round.push({ x: q.x, y: q.y, r: OB_DOME_R + OB_BOLT_R + 3 });
  });
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  return round.filter((p) => {
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y) < p.r;
  }).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
}
/** The ways from a to b: straight, or round the first thing in the way on either side. */
function paths(s: ObState, a: Pt, b: Pt, skip: number): Pt[][] {
  const block = inWay(s, a, b, skip)[0];
  if (!block) return [[b]];
  const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const px = -(b.y - a.y) / d;
  const py = (b.x - a.x) / d;
  return [1, -1].map((side) => [clampPt({ x: block.x + px * side * (block.r + 11), y: block.y + py * side * (block.r + 11) }), b]);
}
export function strokesFor(s: ObState, i: number, few = false): Stroke[] {
  const at = { x: s.x / 256, y: s.y / 256 };
  const b = obHall(s).bots[i]!;
  const t = spot(s, i, Math.min(50, Math.trunc(Math.hypot(spot(s, i).x - at.x, spot(s, i).y - at.y) / 4)));
  if (!b.dome) return paths(s, at, t, i).map((via) => ({ via, lift: false, bot: i }));
  const out: Stroke[] = [];
  const own = Math.atan2(at.y - t.y, at.x - t.x);
  const steel = obSteelAt(b, s.ht + 45);
  const away = steel < 0 ? own : (steel * TAU) / 65536 + Math.PI;
  const sides = steel < 0 ? [own, own + 0.8, own - 0.8] : few ? [away] : [own, away, away + 0.6, away - 0.6, away + 1.15, away - 1.15];
  for (const side of sides) {
    const near = clampPt({ x: t.x + Math.cos(side) * 50, y: t.y + Math.sin(side) * 50 });
    const far = clampPt({ x: t.x + Math.cos(side) * 84, y: t.y + Math.sin(side) * 84 });
    for (const way of paths(s, at, far, -1)) out.push({ via: [...way, near], lift: true, bot: i });
  }
  return out;
}

export interface Line2 { s: ObState; ev: ArcadeInputEvent[]; f: Finger; cost: number }
const newFinger = (t = -99): Finger => ({ x: 0, y: 0, down: false, t });

/** The finger's next move in a stroke; `leg` is how far along it is. Returns the event it makes. */
function slide(s: ObState, f: Finger, st: Stroke, leg: { k: number; c: number }, speed: number, every: number, wob: Pt): ArcadeInputEvent | null {
  if (!f.down) {
    if (s.tick - f.t < REGRIP2 || leg.k >= st.via.length) return null;
    const v = st.via[0]!;
    const x = s.x / 256;
    const y = s.y / 256;
    const d = Math.hypot(v.x - x, v.y - y) || 1;
    const k = Math.min(1, 34 / d);
    f.x = x + (v.x - x) * k;
    f.y = y + (v.y - y) * k;
    f.down = true;
    f.t = s.tick;
    leg.c = 0;
  } else {
    if (leg.k >= st.via.length) {
      if (st.lift && s.tick - f.t >= REGRIP2) {
        f.down = false;
        f.t = s.tick;
        return { t: s.tick + 1, k: OB_LIFT, a: Math.round(f.x), b: Math.round(f.y), c: 0, d: 0 };
      }
      return null;
    }
    const v = st.via[leg.k]!;
    const dx = v.x + wob.x - f.x;
    const dy = v.y + wob.y - f.y;
    const d = Math.hypot(dx, dy);
    if (d <= speed) {
      f.x = v.x + wob.x;
      f.y = v.y + wob.y;
      leg.k++;
      leg.c = 0;
    } else {
      f.x += (dx * speed) / d;
      f.y += (dy * speed) / d;
      if (++leg.c % every) return null;
    }
  }
  return { t: s.tick + 1, k: OB_INPUT, a: Math.max(0, Math.min(390, Math.round(f.x))), b: Math.max(0, Math.min(735, Math.round(f.y))), c: 0, d: 0 };
}

function reach2(from: Line2, st: Stroke): Line2 | null {
  const s = oneboltCopy(from.s);
  const f = { ...from.f };
  const ev = from.ev.slice();
  const bounces = s.bounces;
  const leg = { k: 0, c: 0 };
  const none = { x: 0, y: 0 };
  for (let t = 0; t < 170; t++) {
    const e = slide(s, f, st, leg, FINGER, LAY_EVERY, none);
    if (e) ev.push(e);
    oneboltAdvance(s, e);
    if (s.wait || s.ended || s.bounces > bounces) return null;
    if (s.wired.includes(st.bot)) return { s, ev, f, cost: 0 };
  }
  return null;
}
function toGo2(s: ObState): number {
  const left = obHall(s).bots.map((_, i) => i).filter((i) => !s.wired.includes(i));
  if (!left.length) return 0;
  const pts = left.map((i) => spot(s, i));
  const dist = pts.map((p) => Math.hypot(p.x - s.x / 256, p.y - s.y / 256));
  const done = pts.map(() => false);
  let sum = 0;
  for (let k = 0; k < pts.length; k++) {
    let m = -1;
    dist.forEach((d, i) => {
      if (!done[i] && (m < 0 || d < dist[m]!)) m = i;
    });
    sum += dist[m]!;
    done[m] = true;
    pts.forEach((p, i) => {
      dist[i] = Math.min(dist[i]!, Math.hypot(p.x - pts[m]!.x, p.y - pts[m]!.y));
    });
  }
  return sum / 4 + left.filter((i) => obHall(s).bots[i]!.dome).length * 25;
}
export function clearHall2(start: Line2, width: number): Line2 | null {
  let beam: Line2[] = [start];
  const n = obHall(start.s).bots.length - start.s.wired.length;
  for (let k = 0; k < n; k++) {
    const next: Line2[] = [];
    for (const q of beam) {
      if (q.s.wired.length === obHall(q.s).bots.length) return q;
      const left = obHall(q.s).bots.map((_, i) => ({ i, d: Math.hypot(spot(q.s, i).x - q.s.x / 256, spot(q.s, i).y - q.s.y / 256) })).filter((e) => !q.s.wired.includes(e.i)).sort((a, b) => a.d - b.d);
      for (const { i } of left.slice(0, 5)) for (const st of strokesFor(q.s, i)) {
        const r = reach2(q, st);
        if (!r) continue;
        r.cost = r.s.ht + toGo2(r.s) + (r.s.charge < 24000 ? (24000 - r.s.charge) / 600 : 0);
        next.push(r);
      }
    }
    next.sort((a, b) => a.cost - b.cost);
    const seen = new Map<string, number>();
    beam = [];
    for (const q of next) {
      const key = `${q.s.wired.at(-1)}|${q.s.wired.slice().sort((a, b) => a - b).join(".")}`;
      const c = seen.get(key) ?? 0;
      if (c >= 2) continue;
      seen.set(key, c + 1);
      beam.push(q);
      if (beam.length >= width) break;
    }
    if (!beam.length) return null;
    if (beam[0]!.s.wired.length === obHall(beam[0]!.s).bots.length) return beam[0]!;
  }
  return beam[0]!;
}

export interface Onebolt2Run { raw: string; events: ArcadeInputEvent[]; state: ObState; result: OneboltResult }
export function onebolt2RunOf(seed: number, level: Level, events: readonly ArcadeInputEvent[], rev: number = BOLT_REV_DRAW): Onebolt2Run {
  let s = oneboltInit(seed, level, rev);
  const checkpoints: ReturnType<typeof oneboltCheckpoint>[] = [];
  let at = 0;
  while (!s.ended) {
    const e = events[at] && events[at]!.t === s.tick + 1 ? events[at++]! : null;
    s = oneboltStep(s, e);
    if (s.tick % OB_CHECKPOINT_INTERVAL === 0) checkpoints.push(oneboltCheckpoint(s));
  }
  const raw = encodeOneboltRun({ seed, claimedScore: oneboltScore(s), events: [...events], endTick: s.tick, checkpoints });
  return { raw, events: [...events], state: s, result: replayOneboltRun(seed, raw, level, undefined, rev) };
}
export function proveEvents2(seed: number, level: Level, width = 10, rev: number = BOLT_REV_DRAW): ArcadeInputEvent[] | null {
  let at: Line2 = { s: oneboltInit(seed, level, rev), ev: [], f: newFinger(), cost: 0 };
  while (!at.s.ended) {
    const s = oneboltCopy(at.s);
    const from: Line2 = { s, ev: at.ev.slice(), f: newFinger(), cost: 0 };
    for (let k = 0; k < READ2; k++) oneboltAdvance(s, null);
    const line = clearHall2(from, width) ?? clearHall2(from, width * 4);
    if (!line) return null;
    const hall = line.s.hall;
    while (line.s.hall === hall && !line.s.ended) oneboltAdvance(line.s, null);
    if (line.s.ended > 1) return null;
    at = line;
  }
  return at.ev;
}
export function proveRun2(seed: number, level: Level, rev: number = BOLT_REV_DRAW): Onebolt2Run | null {
  let best: Onebolt2Run | null = null;
  for (const width of [6, 24]) {
    const ev = proveEvents2(seed, level, width, rev);
    if (!ev) continue;
    const r = onebolt2RunOf(seed, level, ev, rev);
    if (!best || r.result.score > best.result.score) best = r;
    if (best.result.score === 200 && !best.result.flagged) break;
  }
  return best;
}

/* ================================ The people ================================ */

export type Hands2 = "masher" | "beginner" | "good" | "great";
const SKILL2 = {
  beginner: { read: 45, lag: 26, wob: 15, speed: 4.5 },
  good: { read: 34, lag: 13, wob: 8, speed: 6.5 },
  great: { read: 26, lag: 5, wob: 4, speed: 8.5 },
} as const;
export function playAs2(hands: Hands2, seed: number, level: Level, salt = 1, log?: ArcadeInputEvent[], rev: number = BOLT_REV_DRAW): ObState {
  const s = oneboltInit(seed, level, rev);
  const r = noise(seed * 31 + salt * 977 + hands.length);
  let f = newFinger();
  let key = "";
  let lag = 0;
  let st: Stroke | null = null;
  let leg = { k: 0, c: 0 };
  let wob = { x: 0, y: 0 };
  const K = SKILL2[hands === "masher" ? "good" : hands];
  // A great player who loses a bolt doesn't run the same order into the same dead end again: how often each step was among the last
  // four of a lost bolt in this hall.
  const wrong = new Map<string, number>();
  const way = (at: string, st: Stroke) => `${at}>${st.bot}`;
  let route: string[] = [];
  while (!s.ended) {
    let e: ArcadeInputEvent | null = null;
    const now = `${s.hall}:${s.tries}:${s.wired.length}:${s.bounces}`;
    if (hands === "masher") {
      if (s.tick % 11 === 0) e = r() < 0.75 ? { t: s.tick + 1, k: OB_INPUT, a: Math.floor(r() * 390), b: Math.floor(r() * 735), c: 0, d: 0 } : { t: s.tick + 1, k: OB_LIFT, a: 195, b: 300, c: 0, d: 0 };
    } else if (s.blast || s.wait) {
      f = newFinger(s.tick);
      key = "";
      if (hands === "great" && s.wait) for (const step of new Set(route.slice(-4))) wrong.set(step, (wrong.get(step) ?? 0) + 1);
      route = [];
    } else {
      if (now !== key) {
        if (key.split(":").slice(0, 2).join() !== now.split(":").slice(0, 2).join()) f = newFinger(s.tick);
        key = now;
        lag = s.go ? K.lag : K.read;
        st = null;
      }
      if (lag > 0) lag--;
      else {
        if (!st || (leg.k >= st.via.length && !f.down && s.tick - f.t > 70) || (leg.k >= st.via.length && f.down && !s.way!.length && !st.lift)) {
          const left = obHall(s).bots.map((b, i) => ({ i, d: Math.hypot(spot(s, i).x - s.x / 256, b.y - s.y / 256) + (b.dome ? 60 : 0) })).filter((q) => !s.wired.includes(q.i)).sort((a, b) => a.d - b.d);
          let least = Infinity;
          st = null;
          // A beginner goes for the nearest; the others picture the next stroke first, a great one what it leaves too.
          for (const { i } of left.slice(0, hands === "beginner" ? 1 : hands === "good" ? 2 : 4)) for (const line of strokesFor(s, i, hands === "beginner")) {
            if (hands === "beginner") {
              st ??= line;
              continue;
            }
            const got = reach2({ s, ev: [], f, cost: 0 }, line);
            if (!got) continue;
            const c = got.s.ht + (hands === "great" ? toGo2(got.s) + 60 * (wrong.get(way(`${s.hall}:${s.wired.at(-1) ?? -1}`, line)) ?? 0) : 0);
            if (c < least) {
              least = c;
              st = line;
            }
          }
          st ??= strokesFor(s, left[0]!.i, true)[0]!;
          route.push(way(`${s.hall}:${s.wired.at(-1) ?? -1}`, st));
          leg = { k: 0, c: 0 };
        }
        const was = leg.k;
        e = slide(s, f, st, leg, K.speed, LAY_EVERY, wob);
        if (leg.k !== was || (f.down && s.tick === f.t)) wob = { x: (r() + r() - 1) * K.wob, y: (r() + r() - 1) * K.wob };
      }
    }
    if (e && log) log.push(e);
    oneboltAdvance(s, e);
  }
  return s;
}
/** Lazy play: every bolt launched straight up and let go. */
export function launchOnly2(seed: number, level: Level): ObState {
  const s = oneboltInit(seed, level, BOLT_REV_DRAW);
  while (!s.ended) {
    const t = s.tick + 1;
    oneboltAdvance(s, !s.go && !s.blast && !s.wait ? { t, k: OB_INPUT, a: OB_START_X, b: 640, c: 0, d: 0 } : s.go && s.held ? { t, k: OB_LIFT, a: OB_START_X, b: 640, c: 0, d: 0 } : null);
  }
  return s;
}

if (import.meta.main) {
  const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const N = Number(arg("n") ?? 6);
  const mid = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1]!;
  for (const level of (arg("level")?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[]) {
    for (const h of ["masher", "beginner", "good", "great"] as const) {
      const runs = Array.from({ length: N * 2 }, (_, i) => playAs2(h, 1000 + (i % N) * 77, level, i));
      console.log(level.padEnd(7), h, mid(runs.map(oneboltScore)), `(${Math.min(...runs.map(oneboltScore))}-${Math.max(...runs.map(oneboltScore))})`, `won ${runs.filter((s) => s.ended === 1).length}/${runs.length}`, `${mid(runs.map((s) => Math.round(s.endTick / 60)))} s`, `[${[0, 1, 2].map((k) => mid(runs.map((s) => oneboltStdParts(s)![k]!.points)))}]`);
    }
    console.log(level.padEnd(7), "launch only", mid(Array.from({ length: N }, (_, i) => oneboltScore(launchOnly2(1000 + i * 77, level)))));
    const t1 = Date.now();
    const p = Array.from({ length: N }, (_, i) => proveRun2(1000 + i * 77, level));
    console.log(`        prover ${p.map((q) => (q ? `${q.result.score}${q.result.flagged ? "!" : ""}@${(q.state.endTick / 60).toFixed(1)}` : "none")).join(" ")}  ${((Date.now() - t1) / N).toFixed(0)} ms each`);
  }
}
