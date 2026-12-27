/**
 * One Bolt's scripted players (boltRev 1; docs/arcade-standard/onebolt.md): the prover that takes a deal to 200, and four
 * stand-ins for people (a masher, a beginner, a good and a great hand). None of them is a person.
 *
 * The prover works hall by hall, because every hall starts afresh on its own clock. From each robot it tries the nearest
 * few next ones, each from several sides and with or without a strike, on the real sim, and keeps the quickest lines. Its
 * thumb moves at most once every STEER_EVERY ticks and rests READ ticks before each launch.
 */
import {
  BOLT_REV, OB_BOLT_R, OB_BOTTOM, OB_DOME_R, OB_INPUT, OB_LEFT, OB_POST_R, OB_RIGHT, OB_TOP, OB_UP, obBotX, obHall, obSpeed, obSteelAt, oneboltAdvance, oneboltCheckpoint, oneboltCopy, oneboltInit,
  oneboltScore, oneboltStdParts, oneboltStep, OB_CHECKPOINT_INTERVAL, type ObState,
} from "../src/lib/arcade/onebolt";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { encodeOneboltRun, replayOneboltRun, type OneboltResult } from "../src/lib/duel/onebolt";
import type { Level } from "../src/lib/levels/levels";

export const STEER_EVERY = 4;
export const READ = 14;
/** The least time its thumb is up, or down, before it moves the other way (ticks). */
export const REGRIP = 8;
const TAU = Math.PI * 2;
const wrap = (d: number) => d - TAU * Math.round(d / TAU);
const rad = (a: number) => (a * TAU) / 65536;
export interface Hand { a: number; b: number }
/** A heading as the stage's stick gives it: 256 in a turn (onebolt.tsx `heading`). */
const held = (angle: number): Hand => ({ a: (Math.round((angle * 256) / TAU) & 255) * 4, b: 1 });
const UP: Hand = { a: 0, b: 0 };

/** How a player goes for one robot. */
interface Go {
  bot: number;
  /** Come at it along this heading (radians), from `out` px away; null: straight there. */
  from: number | null;
  out: number;
  /** Lift the thumb once lined up inside this many px (domes always need it). */
  strike: number;
  stage: number;
}

const place = (s: ObState, i: number, ahead = 0) => {
  const b = obHall(s).bots[i]!;
  return { x: obBotX(b, s.ht + ahead) / 256, y: b.y };
};

/** The heading asked for this tick to reach (tx, ty), going wide when it is inside the turning circle and round posts. */
function aim(s: ObState, tx: number, ty: number, skip: number, care: boolean): number {
  const x = s.x / 256;
  const y = s.y / 256;
  const a = rad(s.a);
  let want = Math.atan2(ty - y, tx - x);
  const d = Math.hypot(tx - x, ty - y);
  if (!care) return want;
  const v = obSpeed(s) / 256;
  const R = v / rad(s.lv.turn);
  const side = Math.sign(wrap(want - a)) || 1;
  if (Math.hypot(tx - (x + Math.cos(a + side * 1.5708) * R), ty - (y + Math.sin(a + side * 1.5708) * R)) < R - 12) want = a - side * 0.25;
  const hall = obHall(s);
  const round = hall.posts.map((p) => ({ x: p.x, y: p.y, r: OB_POST_R + OB_BOLT_R + 5 }));
  hall.bots.forEach((b, i) => {
    if (b.dome && i !== skip && !s.wired.includes(i)) round.push({ x: b.x, y: b.y, r: OB_DOME_R + OB_BOLT_R + 5 });
  });
  for (const p of round) {
    const pd = Math.hypot(p.x - x, p.y - y);
    if (pd > d + 12 || pd > 30 + v * 24) continue;
    const pa = wrap(Math.atan2(p.y - y, p.x - x) - want);
    if (Math.cos(pa) <= 0 || Math.abs(Math.sin(pa)) * pd >= p.r) continue;
    want = want + pa - (Math.sign(pa) || 1) * Math.asin(Math.min(1, (p.r + 2) / Math.max(pd, p.r + 2)));
  }
  // Turn along a wall in good time.
  const look = R * 1.05;
  const fx = x + Math.cos(want) * look;
  const fy = y + Math.sin(want) * look;
  if (d > look * 0.8) {
    if ((fx < OB_LEFT + 8 && Math.cos(want) < 0) || (fx > OB_RIGHT - 8 && Math.cos(want) > 0)) want = Math.atan2(Math.sin(want) || 0.1, Math.cos(want) * 0.15);
    if ((fy < OB_TOP + 8 && Math.sin(want) < 0) || (fy > OB_BOTTOM - 8 && Math.sin(want) > 0)) want = Math.atan2(Math.sin(want) * 0.15, Math.cos(want) || 0.1);
  }
  return want;
}

/** One tick of going for a robot; the thumb up is a strike. */
function handFor(s: ObState, go: Go, care = true): Hand {
  const x = s.x / 256;
  const y = s.y / 256;
  const dome = obHall(s).bots[go.bot]!.dome;
  const lead = Math.min(40, Math.trunc((Math.hypot(place(s, go.bot).x - x, place(s, go.bot).y - y) * 256) / obSpeed(s)));
  const t = place(s, go.bot, lead);
  const d = Math.hypot(t.x - x, t.y - y);
  if (go.from !== null && go.stage === 0) {
    const wx = Math.max(24, Math.min(366, t.x - Math.cos(go.from) * go.out));
    const wy = Math.max(52, Math.min(696, t.y - Math.sin(go.from) * go.out));
    if (Math.hypot(wx - x, wy - y) < 16 + obSpeed(s) / 40) go.stage = 1;
    else return held(aim(s, wx, wy, -1, care));
  }
  const off = Math.abs(wrap(Math.atan2(t.y - y, t.x - x) - rad(s.a)));
  if (s.go && (dome || go.strike) && d < (dome ? Math.max(go.strike, 120) : go.strike) && Math.sin(Math.min(1.5, off)) * d < 13 && off < 1) return UP;
  return held(aim(s, t.x, t.y, go.bot, care));
}

/** What the thumb last did; `t`: when it last went up or down. */
interface Last { a: number; b: number; t?: number }
const input = (s: ObState, h: Hand, last: Last): ArcadeInputEvent | null => {
  if (h.b === last.b && (h.b === 0 || h.a === last.a)) return null;
  if (h.b !== last.b) last.t = s.tick;
  last.a = h.a;
  last.b = h.b;
  return { t: s.tick + 1, k: OB_INPUT, a: h.a, b: h.b, c: 0, d: 0 };
};

/* ================================ The prover ================================ */

export interface Line { s: ObState; ev: ArcadeInputEvent[]; last: Last; cost: number }

/** Goes for one robot until it is wired; null when it takes too long, bounces, or the bolt is lost. */
function reach(from: Line, go: Go): Line | null {
  const s = oneboltCopy(from.s);
  const last = { ...from.last };
  const ev = from.ev.slice();
  const n = s.wired.length;
  const bounces = s.bounces;
  let h: Hand = UP;
  for (let t = 0; t < 150; t++) {
    if (t % STEER_EVERY === 0 || h.b === 0) {
      const next = handFor(s, go);
      const fresh = s.go === 1 && last.t !== undefined && s.tick - last.t < REGRIP;
      h = !fresh || next.b === last.b ? next : last.b ? { a: last.a, b: 1 } : UP;
    }
    const e = input(s, h, last);
    if (e) ev.push(e);
    oneboltAdvance(s, e);
    if (s.wait || s.ended || s.bounces > bounces) return null;
    if (s.wired.length > n) {
      if (!s.wired.includes(go.bot)) return null;
      return { s, ev, last, cost: 0 };
    }
  }
  return null;
}

/** What the robots still standing will cost, about: the shortest tree through them, in ticks. */
function toGo(s: ObState): number {
  const left = obHall(s).bots.map((_, i) => i).filter((i) => !s.wired.includes(i));
  if (!left.length) return 0;
  const pts = left.map((i) => place(s, i));
  const at = { x: s.x / 256 + Math.cos(rad(s.a)) * 30, y: s.y / 256 + Math.sin(rad(s.a)) * 30 };
  const dist = pts.map((p) => Math.hypot(p.x - at.x, p.y - at.y));
  let sum = 0;
  const done = pts.map(() => false);
  for (let k = 0; k < pts.length; k++) {
    let m = -1;
    dist.forEach((d, i) => { if (!done[i] && (m < 0 || d < dist[m]!)) m = i; });
    sum += dist[m]!;
    done[m] = true;
    pts.forEach((p, i) => { dist[i] = Math.min(dist[i]!, Math.hypot(p.x - pts[m]!.x, p.y - pts[m]!.y)); });
  }
  return (sum * 256 * 1.15) / obSpeed(s);
}

/** The ways to go for one robot: straight in, or round to the glass side, each with and without a strike. */
function waysAt(s: ObState, i: number, b: { x: number; y: number; dome: boolean; steel: number; turn: number }): Go[] {
  if (!b.dome) return [{ bot: i, from: null, out: 0, strike: 0, stage: 0 }, { bot: i, from: null, out: 0, strike: 260, stage: 0 }];
  const steel = obSteelAt(b as Parameters<typeof obSteelAt>[0], s.ht + 30);
  if (steel < 0) return [{ bot: i, from: null, out: 0, strike: 200, stage: 0 }, { bot: i, from: null, out: 0, strike: 90, stage: 0 }];
  return [{ bot: i, from: null, out: 0, strike: 200, stage: 0 }, ...[-0.9, -0.3, 0.3, 0.9].map((spread) => ({ bot: i, from: rad(steel) + spread, out: 84, strike: 200, stage: 0 }))];
}

/** The quickest line the search finds through what is left of a hall: the inputs and the state as the hall blows. */
export function clearHall(start: Line, width: number): Line | null {
  let beam: Line[] = [start];
  const n = obHall(start.s).bots.length - start.s.wired.length;
  for (let k = 0; k < n; k++) {
    const next: Line[] = [];
    for (const q of beam) {
      const x = q.s.x / 256;
      const y = q.s.y / 256;
      const left = obHall(q.s).bots.map((b, i) => ({ i, b, d: Math.hypot(place(q.s, i).x - x, place(q.s, i).y - y) })).filter((e) => !q.s.wired.includes(e.i)).sort((a, b) => a.d - b.d);
      for (const { i, b } of left.slice(0, 5)) {
        const goes = waysAt(q.s, i, b);
        for (const g of goes) {
          const r = reach(q, g);
          if (!r) continue;
          r.cost = r.s.ht + toGo(r.s) + (r.s.charge < 24000 ? (24000 - r.s.charge) / 600 : 0);
          next.push(r);
        }
      }
    }
    next.sort((a, b) => a.cost - b.cost);
    const seen = new Map<string, number>();
    beam = [];
    for (const q of next) {
      const key = `${q.s.wired[q.s.wired.length - 1]}|${q.s.wired.slice().sort((a, b) => a - b).join(".")}`;
      const c = seen.get(key) ?? 0;
      if (c >= 2) continue;
      seen.set(key, c + 1);
      beam.push(q);
      if (beam.length >= width) break;
    }
    if (!beam.length) return null;
  }
  return beam[0]!;
}

export interface OneboltRun { raw: string; events: ArcadeInputEvent[]; state: ObState; result: OneboltResult }

/** A run's inputs encoded as the phone does and replayed as the server does. */
export function oneboltRunOf(seed: number, level: Level, events: readonly ArcadeInputEvent[]): OneboltRun {
  let s = oneboltInit(seed, level);
  const checkpoints: ReturnType<typeof oneboltCheckpoint>[] = [];
  let at = 0;
  while (!s.ended) {
    const e = events[at] && events[at]!.t === s.tick + 1 ? events[at++]! : null;
    s = oneboltStep(s, e);
    if (s.tick % OB_CHECKPOINT_INTERVAL === 0) checkpoints.push(oneboltCheckpoint(s));
  }
  const raw = encodeOneboltRun({ seed, claimedScore: oneboltScore(s), events: [...events], endTick: s.tick, checkpoints });
  return { raw, events: [...events], state: s, result: replayOneboltRun(seed, raw, level, undefined, BOLT_REV) };
}

/** The prover's inputs for a whole round (null: a hall it could not clear with one bolt). */
export function proveEvents(seed: number, level: Level, width = 14): { events: ArcadeInputEvent[]; ticks: number } | null {
  let at: Line = { s: oneboltInit(seed, level), ev: [], last: { a: -1, b: -1 }, cost: 0 };
  while (!at.s.ended) {
    const s = oneboltCopy(at.s);
    // The thumb is off the glass while a hall blows; the first touch of the next one launches.
    const from: Line = { s, ev: at.ev.slice(), last: { a: -1, b: -1 }, cost: 0 };
    for (let k = 0; k < READ; k++) oneboltAdvance(s, null);
    const line = clearHall(from, width) ?? clearHall(from, width * 5);
    if (!line) return null;
    const hall = line.s.hall;
    const up = input(line.s, UP, line.last);
    if (up) line.ev.push(up);
    oneboltAdvance(line.s, up);
    while (line.s.hall === hall && !line.s.ended) oneboltAdvance(line.s, null);
    if (line.s.ended > 1) return null;
    at = line;
  }
  return { events: at.ev, ticks: at.s.endTick };
}

/** The proving run on a seed: the quick search, then a wider one if it falls short. */
export function proveRun(seed: number, level: Level): OneboltRun | null {
  let best: OneboltRun | null = null;
  for (const width of [10, 40]) {
    const p = proveEvents(seed, level, width);
    if (!p) continue;
    const r = oneboltRunOf(seed, level, p.events);
    if (!best || r.result.score > best.result.score) best = r;
    if (best.result.score === 200) break;
  }
  return best;
}

/* ================================ The people ================================ */

export type Hands = "masher" | "beginner" | "good" | "great";
/** Small seeded noise of their own (never the sim's). */
export function noise(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const SKILL = {
  beginner: { read: 40, lag: 22, wob: 0.55, every: 14, line: 60 },
  good: { read: 34, lag: 11, wob: 0.24, every: 9, line: 100 },
  great: { read: 28, lag: 5, wob: 0.09, every: 6, line: 150 },
} as const;

export function playAs(hands: Hands, seed: number, level: Level, salt = 1, log?: ArcadeInputEvent[], off = 0): ObState {
  const s = oneboltInit(seed, level);
  const r = noise(seed * 31 + salt * 977 + hands.length);
  const last = { a: -1, b: -1 };
  let go: Go | null = null;
  let key = "";
  let lag = 0;
  let wob = 0;
  let h: Hand = UP;
  let mash = 0;
  while (!s.ended) {
    if (hands === "masher") {
      if (mash-- <= 0) {
        mash = 6 + Math.floor(r() * 22);
        h = r() < 0.8 ? held(r() * TAU) : UP;
      }
    } else if (s.blast || s.wait || s.tick < off) {
      // `off`: hands off the screen until this tick, so the first bolts are wasted (the shots tool's clock loss).
      h = UP;
      key = "";
    } else {
      const K = SKILL[hands];
      const now = `${s.hall}:${s.tries}:${s.wired.length}:${s.bounces}`;
      if (now !== key) {
        key = now;
        lag = K.lag;
        const x = s.x / 256;
        const y = s.y / 256;
        const left = obHall(s).bots.map((b, i) => ({ i, b, p: place(s, i) })).filter((e) => !s.wired.includes(e.i));
        // A beginner goes for the nearest; a good hand weighs the turn; a great one reads two robots on.
        const cost = (px: number, py: number, pa: number, e: { p: { x: number; y: number }; b: { dome: boolean } }) => {
          const d = Math.hypot(e.p.x - px, e.p.y - py);
          if (hands === "beginner") return d;
          const turn = Math.abs(wrap(Math.atan2(e.p.y - py, e.p.x - px) - pa));
          return d + turn * (obSpeed(s) / 256 / rad(s.lv.turn)) * 1.2 + (e.b.dome ? 40 : 0);
        };
        const a = rad(s.a);
        const rank = left.map((e) => {
          const one = cost(x, y, a, e);
          if (hands !== "great" || left.length < 2) return { e, c: one };
          const go1 = Math.atan2(e.p.y - y, e.p.x - x);
          let two = 1e9;
          for (const f of left) {
            if (f === e) continue;
            const c2 = cost(e.p.x, e.p.y, go1, f);
            let three = left.length > 2 ? 1e9 : 0;
            const go2 = Math.atan2(f.p.y - e.p.y, f.p.x - e.p.x);
            for (const g of left) if (g !== e && g !== f) three = Math.min(three, cost(f.p.x, f.p.y, go2, g));
            two = Math.min(two, c2 + three);
          }
          return { e, c: one + two };
        }).sort((p, q) => p.c - q.c);
        const pick = rank[0]!.e;
        const steel = obSteelAt(pick.b, s.ht + (hands === "great" ? 40 : 0));
        go = { bot: pick.i, from: steel >= 0 ? rad(steel) + (r() - 0.5) * (hands === "beginner" ? 1.6 : 0.6) : null, out: 84, strike: hands === "great" ? (pick.b.dome ? K.line : 220) : pick.b.dome ? K.line : 0, stage: 0 };
        // A good and a great hand picture the next move before they make it, and take the quickest one that works.
        if (hands !== "beginner") {
          let bestCost = 1e9;
          for (const { e } of rank.slice(0, hands === "great" ? 4 : 2)) {
            for (const way of waysAt(s, e.i, e.b)) {
              const got = reach({ s, ev: [], last: { a: -1, b: -1 }, cost: 0 }, { ...way });
              if (!got) continue;
              const c = got.s.ht + (hands === "great" ? toGo(got.s) : 0);
              if (c < bestCost) {
                bestCost = c;
                go = { ...way };
              }
            }
          }
        }
      }
      if (!s.go && s.ht < K.read) h = UP;
      else if (lag > 0 && s.go) lag--;
      else {
        if (s.tick % 14 === 0) wob = (r() + r() + r() - 1.5) * K.wob * 1.4;
        // On the wrong side of the steel: round again.
        const b = obHall(s).bots[go!.bot]!;
        if (go!.from !== null && go!.stage === 1 && s.tick % 10 === 0) {
          const side = wrap(Math.atan2(s.y / 256 - b.y, s.x / 256 - b.x) - rad(obSteelAt(b, s.ht)));
          if (Math.abs(side) < 1.7 && Math.hypot(s.y / 256 - b.y, s.x / 256 - b.x) > 50) {
            go!.stage = 0;
            go!.from = rad(obSteelAt(b, s.ht + 30));
          }
        }
        const want = handFor(s, go!, hands !== "beginner");
        if (want.b === 0) h = want;
        else if (h.b === 0 || s.tick % K.every === 0) h = held((want.a * TAU) / 1024 + wob);
      }
      if (!s.go && h.b === 0) {
        oneboltAdvance(s, null);
        continue;
      }
    }
    const e = input(s, h, last);
    if (e && log) log.push(e);
    oneboltAdvance(s, e);
  }
  return s;
}

/* ================================ Lazy play ================================ */

/** Codex's review (docs/design/new-games-dec26/codex-review.md): launch every bolt straight up, let go, and watch it bounce. */
export function launchOnly(seed: number, level: Level): ObState {
  const s = oneboltInit(seed, level);
  while (!s.ended) {
    const ready = !s.go && !s.blast && !s.wait;
    const t = s.tick + 1;
    oneboltAdvance(s, ready ? { t, k: OB_INPUT, a: OB_UP / 64, b: 1, c: 0, d: 0 } : s.go && s.held ? { t, k: OB_INPUT, a: 0, b: 0, c: 0, d: 0 } : null);
  }
  return s;
}

if (import.meta.main) {
  const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const N = Number(arg("n") ?? 8);
  const mid = (l: number[]) => l.sort((a, b) => a - b)[l.length >> 1]!;
  for (const level of (arg("level")?.split(",") ?? ["easy", "normal", "hard", "expert"]) as Level[]) {
    const t0 = Date.now();
    const rows = (["masher", "beginner", "good", "great"] as const).map((h) => {
      const runs = Array.from({ length: N * 3 }, (_, i) => playAs(h, 1000 + (i % N) * 77, level, i));
      return `${h} ${mid(runs.map(oneboltScore))} (${Math.min(...runs.map(oneboltScore))}-${Math.max(...runs.map(oneboltScore))}) w${Math.round((100 * runs.filter((s) => s.ended === 1).length) / runs.length)} ${mid(runs.map((s) => Math.round(s.endTick / 60)))}s [${[0, 1, 2].map((k) => mid(runs.map((s) => oneboltStdParts(s)![k]!.points)))}]`;
    });
    console.log(level.padEnd(7), rows.join("\n        "));
    if (!process.argv.includes("--people")) {
      const t1 = Date.now();
      const p = Array.from({ length: N }, (_, i) => proveRun(1000 + i * 77, level));
      console.log(`        prover ${p.map((q) => (q ? `${q.result.score}${q.result.flagged ? "!" : ""}@${(q.state.endTick / 60).toFixed(1)}` : "none")).join(" ")}  ${((Date.now() - t1) / N).toFixed(0)} ms each; people ${t1 - t0} ms`);
    }
  }
}
