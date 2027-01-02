/** Pinball pinRev 13: flips by timing with a human's error; the better ones choose which flip by playing it forward (worth and the plunger's thumb: scripts/pinball11-player.ts). Written for this review. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { PIN_INPUT_FLIPPERS, PIN_PULL_MAX } from "../../../src/lib/arcade/pinball";
import { P4_MID_X, p4PlungeLane, p4TableOf, pinball13For } from "../../../src/lib/arcade/pinball4";
import { pullOf, worth } from "../../pinball11-player";
import { arcade, dealFor, eventsOf, fromEvents, makeRng, type Level, type Players, type Rng, type Who } from "../lib";

interface Skill { react: number; /** Timing error, ticks (one sd). */ slip: number; /** Flips it weighs up by playing them on; 0 just swats. */ sees: number; /** How blurred its judgement is (points). */ blur: number; pull: number; /** Share of plunges aimed at the flashing lane. */ aims: number; both: number }
const gauss = (r: Rng) => Math.sqrt(-2 * Math.log(1 - r.next())) * Math.cos(6.2832 * r.next());
const balls = (s: any): any[] => (s.live ? [s, ...s.extras] : s.extras);
const floor = (s: any) => p4TableOf(s).pivots[0]![1];
const key = (t: number, a: number) => ({ t, k: PIN_INPUT_FLIPPERS, a, b: 0, c: 0, d: 0 });
/** The next ball to come down to the bats within `far` ticks. */
function coming(g: any, s: any, far: number): { t: number; side: number } | null {
  for (let i = 0; i < far && !g.isOver(s); i++) {
    for (const b of balls(s)) if (!b.ride && b.y >= (floor(s) - 54) * 256 && b.y < (floor(s) + 30) * 256 && b.vy > -64) return { t: s.tick, side: b.x < P4_MID_X * 256 ? 0 : 1 };
    s = g.step(s, null);
  }
  return null;
}
const play = (k: Skill): Who => async (p, rng, level: Level) => {
  const g: any = pinball13For(level);
  let last: any = null;
  const run = await arcade(() => {
    let todo: any[] = [], busy = 0, seen = -1;
    return (t, s: any) => {
      last = s;
      if (todo.length) { if (todo[0].t < t) todo = todo.filter((e) => e.t >= t); if (todo[0]?.t === t) return todo.shift(); if (todo.length) return null; }
      if (s.held) { if (t >= busy) return key(t, 0); return null; }
      if (!s.live && !s.extras.length) {
        if (s.charge < 0 || !s.plunge) return null;
        const at = t + Math.max(2, Math.round(k.react + 8 * rng.next()));
        let pull = 1 + rng.below(PIN_PULL_MAX);
        if (rng.next() < k.aims) { const ok = Array.from({ length: PIN_PULL_MAX }, (_, i) => i + 1).filter((q) => p4PlungeLane(q - 1) === s.skillLane); if (ok.length) pull = Math.round(ok[ok.length >> 1]! + gauss(rng) * k.pull); }
        todo = pullOf(at, rng.below(2), Math.max(1, Math.min(PIN_PULL_MAX, pull)));
        return null;
      }
      if (t < busy || t % 2) return null;
      const c = coming(g, s, 26);
      if (!c) { seen = -1; return null; }
      if (seen < 0) seen = t;
      const from = Math.max(t + 1, seen + Math.round(k.react * 0.6));
      let press = c.t + 5, mask = 1 << c.side;
      if (k.sees) {
        let top = -Infinity;
        const step = Math.max(1, Math.round(26 / k.sees));
        for (let q = Math.max(from, c.t - 4); q <= Math.max(from, c.t) + 24; q += step) for (const m of [1 << c.side]) {
          let r = s;
          while (r.tick < q + 210 && !g.isOver(r)) { const n = r.tick + 1; r = g.step(r, n === q ? key(n, m) : n === q + 12 ? key(n, 0) : null); if (r.lost > s.lost) break; }
          const v = worth(r) + gauss(rng) * k.blur;
          if (v > top) { top = v; press = q; mask = m; }
        }
      } else if (rng.next() < k.both) mask = 3;
      const at = Math.max(t + 1, Math.round(Math.max(from, press) + gauss(rng) * k.slip));
      todo = [key(at, mask), key(at + 12, 0)];
      busy = at + 13;
      return todo[0].t === t ? todo.shift() : null;
    };
  })(p, rng, level);
  return { ...run, facts: { ends: last.tick / 60, lost: last.lost, skill: last.skills ?? last.skillHits ?? 0, multiball: last.multiballs ?? 0, jackpots: last.jackpots ?? 0 } };
};
const auto = (flip: (t: number, s: any) => number): Who => arcade(() => {
  let todo: any[] = [];
  return (t, s: any) => {
    while (todo.length && todo[0].t < t) todo.shift();
    if (todo.length) return todo[0].t === t ? todo.shift() : null;
    if (!s.live && !s.extras.length) { if (s.held) return key(t, 0); if (s.charge >= 0 && s.plunge) todo = pullOf(t + 10, 1, PIN_PULL_MAX); return null; }
    const want = flip(t, s);
    return want === s.held ? null : key(t, want);
  };
});
/** Both flippers as a ball comes near, each press a person's few ticks out. */
const drum = (out: number): Who => (p, rng, level) => { let up = 0, due = -1; return auto((t, s) => { const near = balls(s).some((b) => !b.ride && b.y > (floor(s) - 30) * 256 && b.vy > 0); if (near && due < 0) due = t + Math.max(0, Math.round(out + gauss(rng) * out)); if (due >= 0 && t >= due) { up = t + 12; due = -1; } return t < up ? 3 : 0; })(p, rng, level); };
/** One master run on some other deal, learned and repeated here, each press up to `out` ticks out (one sd). */
const learned = new Map<string, any[]>();
const byHeart = (out: number): Who => async (p, rng, level) => {
  if (!learned.has(level)) { const other = dealFor("pinball", level, 777); learned.set(level, eventsOf((await master(other, makeRng(5), level)).answer).events as any[]); }
  let was = 0;
  const log = learned.get(level)!.map((e) => { const t = Math.max(was + 1, Math.round(e.t + (out ? gauss(rng) * out : 0))); was = t; return { ...e, t }; });
  return fromEvents(p, log);
};
const master = play({ react: 10, slip: 0.7, sees: 13, blur: 1, pull: 1, aims: 1, both: 0 });
export default {
  about: "Beginner: swats with no idea of where the ball will go, 4 ticks (0.07 s) out, both flippers two times in five, any pull of the plunger. Good: 1.6 ticks out, weighs up six moments to flip with a blurred eye, aims half its launches. Master: 0.7 of a tick out, weighs up thirteen, aims every launch.",
  beginner: play({ react: 23, slip: 4, sees: 0, blur: 0, pull: 9, aims: 0.2, both: 0.4 }),
  good: play({ react: 14, slip: 1.6, sees: 6, blur: 8, pull: 4, aims: 0.6, both: 0 }),
  master,
  rules: {
    "one learned run, exact": byHeart(0),
    "one learned run, hands 1 tick out": byHeart(1),
    "both flippers, drumming all the time": auto((t) => (t % 24 < 10 ? 3 : 0)),
    "hold both flippers up": auto(() => 3),
    "flip both as a ball comes near, 3 ticks out": drum(3),
    "flip both the instant a ball is near": auto((_t, s) => (balls(s).some((b) => !b.ride && b.y > (floor(s) - 30) * 256 && b.vy > 0) ? 3 : 0)),
  },
} satisfies Players;
