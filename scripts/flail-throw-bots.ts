/**
 * Flail's four computer players on the thrown ball (flailRev 3): the prototype's, playing the real rules. They play with a
 * person's limits: a late or early thumb, a pause before it goes back down, and only so many places looked at. Not people.
 */
import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import { FLAIL_H, FLAIL_R, FLAIL_W } from "../src/lib/arcade/flail";
import { BALL_CHAIN, BALL_OUT, flailAim, flailLookHome, flailLookOut, flailThrowGameFor, type FlailThrowState } from "../src/lib/arcade/flailThrow";
import type { Level } from "../src/lib/levels/levels";

export interface ThrowPilot {
  circler?: boolean;
  /** How many ticks early or late the thumb lifts, and how long before it goes back down. */
  off: number;
  wait: [number, number];
  /** How much of the best cut from here it waits for, and the swing (px a tick) it waits for. */
  want: number;
  speed: number;
  /** Places it looks at for the way home, and to fly to for the next throw. */
  looks: number;
  spots: number;
}
export const THROW_PLAYERS: Record<"circles" | "careless" | "good" | "sharp", ThrowPilot> = {
  /** Never lifts the thumb: a clean, steady circle walked onto the nearest ship. */
  circles: { circler: true, off: 0, wait: [0, 0], want: 0, speed: 0, looks: 0, spots: 0 },
  /** Throws at whatever is there, late or early, and stays put while it comes home. */
  careless: { off: 7, wait: [16, 28], want: 0.4, speed: 8, looks: 0, spots: 0 },
  /** Winds up, waits for a fair line, and moves a little for the way home. */
  good: { off: 3.5, wait: [11, 18], want: 0.75, speed: 11.5, looks: 5, spots: 0 },
  /** Flies to where the cut is, waits for the best line, and picks the spot for the way home. */
  sharp: { off: 1.5, wait: [8, 12], want: 0.95, speed: 13, looks: 14, spots: 12 },
};
export type ThrowPlayer = keyof typeof THROW_PLAYERS;

export function rndOf(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
interface Thumb {
  down: boolean;
  x: number;
  y: number;
}
const UP: Thumb = { down: false, x: 0, y: 0 };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** One player over one run: call it once a tick with the state, and it answers with the thumb. */
export function pilot(p: ThrowPilot, rand: () => number): (s: FlailThrowState) => Thumb {
  const gauss = () => (rand() + rand() + rand() + rand() - 2) * 1.7;
  const between = (a: number, b: number) => a + rand() * (b - a);
  let [cx, cy, a, way] = [195, 520, 0, 1];
  let state: "wind" | "gone" | "fly" = "wind";
  let t = 0;
  let letAt = -1;
  let until = 0;
  let goal: { x: number; y: number } | null = null;
  let bestHere = 1;
  let foes: { x: number; y: number; r: number; mine: boolean }[] = [];
  const clear = (x: number, y: number) => foes.reduce((m, e) => Math.min(m, Math.hypot(e.x - x, e.y - y) - e.r), 1e9);
  const away = (gap: number) => {
    for (const e of foes) {
      const d = Math.hypot(e.x - cx, e.y - cy);
      const g = gap + e.r;
      if (d < g && d > 0) {
        cx -= ((e.x - cx) / d) * Math.min(5, g - d);
        cy -= ((e.y - cy) / d) * Math.min(5, g - d);
      }
    }
  };
  const walk = (x: number, y: number, v: number) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d > 1) {
      cx += ((x - cx) / d) * Math.min(v, d);
      cy += ((y - cy) / d) * Math.min(v, d);
    }
  };
  const box = () => {
    cx = clamp(cx, 62, FLAIL_W - 62);
    cy = clamp(cy, 80, FLAIL_H - 62);
  };
  const circle = (): Thumb => {
    a += 0.135 * way;
    return { down: true, x: cx + Math.cos(a) * 42, y: cy + Math.sin(a) * 42 };
  };
  /** The best a throw from (x, y) could do, any way round. */
  const bestFrom = (s: FlailThrowState, x: number, y: number, v: number) => {
    const at = { ...s, bx: Math.round(x * 256), by: Math.round(y * 256) };
    let b = 0;
    for (let i = 0; i < 24; i++) b = Math.max(b, flailLookOut(at, Math.round(Math.cos((i / 24) * Math.PI * 2) * v * 256), Math.round(Math.sin((i / 24) * Math.PI * 2) * v * 256)).worth);
    return b;
  };
  return (s) => {
    t++;
    foes = s.enemies.map((e) => ({ x: e.x / 256, y: e.y / 256, r: FLAIL_R[e.kind], mine: e.kind === 4 }));
    const [sx, sy, bx, by, v] = [s.sx / 256, s.sy / 256, s.bx / 256, s.by / 256, s.speed / 256];
    if (p.circler) {
      let near: (typeof foes)[number] | null = null;
      let nd = 1e9;
      for (const e of foes) {
        const d = Math.hypot(e.x - sx, e.y - sy) - e.r;
        if (!e.mine && d < nd) [near, nd] = [e, d];
      }
      if (near && Math.hypot(near.x - cx, near.y - cy) - near.r > 100 && v > 9) walk(near.x, near.y, 3);
      away(v < 7 ? 130 : 84);
      box();
      return circle();
    }
    if (s.mode === BALL_CHAIN) {
      if (state !== "wind") {
        state = "wind";
        t = 0;
        letAt = -1;
        [cx, cy] = [sx, sy];
        a = Math.atan2(by - sy, bx - sx);
        way = s.spin;
        goal = null;
      }
      if (p.spots && t % 20 === 1) {
        let bs = -1;
        for (let i = 0; i <= p.spots; i++) {
          const x = i ? between(62, FLAIL_W - 62) : cx;
          const y = i ? between(80, FLAIL_H - 62) : cy;
          if (clear(x, y) < 70) continue;
          const w = bestFrom(s, x, y, 15) - Math.hypot(x - cx, y - cy) / 160;
          if (w > bs) [bs, goal] = [w, { x, y }];
        }
      }
      if (goal) walk(goal.x, goal.y, 4.5);
      away(v < 7 ? 110 : 84);
      box();
      if (letAt > 0 && --letAt === 0) {
        state = "gone";
        t = 0;
        until = Math.round(between(...p.wait));
        return UP;
      }
      if (letAt < 0 && foes.length && v >= p.speed * Math.max(0.6, 1 - Math.max(0, t - 70) / 200)) {
        if (t % 10 === 0 || bestHere < 1) bestHere = Math.max(1, bestFrom(s, bx, by, v));
        const ease = Math.max(0.3, 1 - Math.max(0, t - 60) / 160);
        if (flailAim(s).worth >= bestHere * p.want * ease) letAt = Math.max(1, Math.round(1 + gauss() * p.off + p.off * 0.4));
      }
      return circle();
    }
    // The ball is away. Does the straight way there run into anybody?
    const blocked = (x: number, y: number) => {
      const [dx, dy] = [x - sx, y - sy];
      const l2 = Math.max(1, dx * dx + dy * dy);
      return foes.some((e) => {
        const k = clamp(((e.x - sx) * dx + (e.y - sy) * dy) / l2, 0, 1);
        return Math.hypot(sx + dx * k - e.x, sy + dy * k - e.y) < e.r + 18;
      });
    };
    const home = (x: number, y: number) => flailLookHome(s, Math.round(x * 256), Math.round(y * 256)).worth;
    const pickSpot = () => {
      let b = { x: sx, y: sy };
      let bv = home(sx, sy) + (clear(sx, sy) < 45 ? -3 : 0);
      for (let i = 0; i < p.looks * 2; i++) {
        const [x, y] = [between(30, FLAIL_W - 30), between(50, FLAIL_H - 30)];
        const w = home(x, y) - Math.hypot(x - sx, y - sy) / 260 + (clear(x, y) < 40 ? -3 : 0) - (blocked(x, y) ? 3 : 0);
        if (w > bv + 0.2) [bv, b] = [w, { x, y }];
      }
      return b;
    };
    const fly = (): Thumb => {
      cx = goal!.x;
      cy = goal!.y;
      if (clear(cx, cy) < 40) {
        away(45);
        goal = { x: cx, y: cy };
      }
      return { down: true, x: goal!.x, y: goal!.y };
    };
    if (state === "gone") {
      if (t < until) return UP;
      const ahead = s.mode === BALL_OUT && v > 6 && flailLookOut(s, Math.round(s.bvx / 1.2), Math.round(s.bvy / 1.2)).worth > 0;
      if (ahead && t < 60 && clear(sx, sy) > 40) return UP;
      state = "fly";
      t = 0;
      goal = pickSpot();
      return fly();
    }
    if (t % 12 === 0 && s.age < 30) goal = pickSpot();
    return fly();
  };
}

/** Plays a run and returns its last state, its input log and every throw's cut as [out, home] and each cleared wave's [ticks, throws]. */
export function playThrow(seed: number, level: Level, p: ThrowPilot, salt: number): { s: FlailThrowState; log: ArcadeInputEvent[]; cuts: [number, number][]; waves: [number, number][] } {
  const g = flailThrowGameFor(level);
  const play = pilot(p, rndOf(salt));
  let s = g.init(seed);
  const log: ArcadeInputEvent[] = [];
  const cuts: [number, number][] = [];
  const waves: [number, number][] = [];
  let last: [number, number, number] = [0, 0, 0];
  while (!s.ended) {
    const h = play(s);
    const now: [number, number, number] = h.down ? [clamp(Math.round(h.x), 0, FLAIL_W), clamp(Math.round(h.y), 0, FLAIL_H), 1] : [last[0], last[1], 0];
    let input: ArcadeInputEvent | null = null;
    if (now.some((v, i) => v !== last[i])) {
      input = { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: now[0], b: now[1], c: now[2], d: 0 };
      log.push(input);
      last = now;
    }
    const was = s;
    s = g.step(s, input);
    if (s.events.some((e) => e.t === s.tick && e.k === "clear")) waves.push([was.waveTick, was.goes]);
    if ((was.mode !== BALL_CHAIN && s.mode === BALL_CHAIN) || (s.ended && s.mode !== BALL_CHAIN)) cuts.push([s.mode === BALL_OUT ? s.cut : s.outCut, s.mode === BALL_OUT ? 0 : s.cut - s.outCut]);
  }
  return { s, log, cuts, waves };
}
