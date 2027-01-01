/**
 * The camera Joe picked (A: high to pass, low to shoot), and what the picture needs each tick. It knows where the ball will be met the
 * moment it is struck, goes there, and stops. While a finger is down it does not move at all.
 */
import { onGlassOf } from "./hand";
import { Spring, poseOf, type Seat } from "../prototype/camera";
import type { Snap } from "../prototype/sim";
import { DT } from "./strike";
import { WIND, clone, offsideLine, step, type World } from "./rules";
const W = 390, H = 792, hyp = Math.hypot, clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
interface P { x: number; z: number }
/** Close enough, and not too wide: the camera drops behind the ball and the goal fills the picture. */
export const inRange = (x: number, z: number): boolean => hyp(x, z) < 20.5 && Math.abs(x) < 11.5;
export const wide = (x: number, z: number): boolean => Math.abs(x) >= 11.5 && z < 27;

function look(mode: string, x: number, y: number, z: number, yaw: number, f: number, p: { x: number; y: number; z: number }, at: number): Seat {
  const d = Math.max(1, (p.x - x) * Math.sin(yaw) - (p.z - z) * Math.cos(yaw));
  return { x, y, z, yaw, pitch: Math.atan((y - p.y) / d) - Math.atan(((at - 0.5) * H) / f), f, mode };
}
export function seatFor(b: P, free: boolean, mates: P[]): Seat {
  const { x, z } = b;
  if (inRange(x, z) || free) {
    const d = hyp(x, z) || 1, back = free ? d * 0.4 : Math.max(12, 29 - d), ux = clamp(x / d, -0.42, 0.42), uz = Math.sqrt(1 - ux * ux), D = d + back, f = ((free ? 0.94 : 0.76) * W * D) / 7.32;
    const up = clamp(((0.55 * H) / f + 0.11 / back - 2.44 / D) / (1 / back - 1 / D), 2.4, free ? 3.4 : 6);
    return look("shot", x + ux * back - (free ? 0.42 : 0), up, z + uz * back, -Math.asin(ux), f, { x: 0, y: 2.44, z: 0 }, free ? 0.25 : 0.27);
  }
  const w = wide(x, z), s = Math.sign(x) || 1;
  return fit(w ? "cross" : "pass", b, mates, w ? -s * 0.8 : clamp(-x * 0.012, -0.2, 0.2), 0.72, 44, [620, 1160]);
}
/** The ball low in the picture, as many of the men who matter as fit, first ones first. */
function fit(mode: string, b: P, mates: P[], yaw: number, down: number, dist: number, f: [number, number]): Seat {
  const sx = Math.sin(yaw), sz = -Math.cos(yaw), rx = -sz, rz = sx, M = 46, AT = mates.slice(0, 2).some((m) => (m.x - b.x) * sx + (m.z - b.z) * sz < -0.5) ? 0.64 : 0.77;
  const pts = [{ u: 0, k: 1 }, ...mates.map((m) => { const on = (m.x - b.x) * sx + (m.z - b.z) * sz; return { u: (m.x - b.x) * rx + (m.z - b.z) * rz, k: dist / Math.max(4, dist + on * Math.cos(down)) }; })];
  let best = { f: f[0], c: 0, n: -1 };
  for (let F = f[1]; F >= f[0]; F -= 20) {
    let lo = (-(W / 2 - 64) * dist) / F, hi = -lo, n = 0;
    for (const p of pts.slice(1)) { const r = ((W / 2 - M) * dist) / F / p.k, l = p.u - r, q = p.u + r; if (Math.max(lo, l) <= Math.min(hi, q)) { lo = Math.max(lo, l); hi = Math.min(hi, q); n++; } else { lo = hi = clamp(p.u > 0 ? l : q, lo, hi); break; } }
    const us = pts.slice(0, n + 1).map((p) => p.u);
    if (n > best.n) best = { f: F, c: clamp(lo === hi ? lo : (Math.min(...us) + Math.max(...us)) / 2, lo, hi), n };
  }
  const a = down + 0.3 * ((f[1] - best.f) / (f[1] - f[0])), h = Math.sin(a) * dist, back = Math.cos(a) * dist;
  return { x: b.x - sx * back + rx * best.c, y: h, z: b.z - sz * back + rz * best.c, yaw, pitch: a - Math.atan(((AT - 0.5) * H) / best.f), f: best.f, mode };
}
/** The men the next pass could go to, best first, where they will be when it can be made, and the space they are running into. */
function matters(w0: World): P[] {
  if (w0.shot || w0.over) return [];
  const w = clone(w0); w.queued = null;
  for (let i = 0; i < 200 && !w.over && w.holder < 0; i++) step(w);
  for (let i = 0; i < 20 && !w.over; i++) step(w);
  const b = w.ball, out: { s: number; p: P[] }[] = [];
  w.men.forEach((m, i) => {
    if (m.team !== 0 || i === w.holder || m.z > b.z + 9) return;
    const d = hyp(m.x - b.x, m.z - b.z), sp = clamp(-m.vz, 0, 8); let near = 6; for (const q of w.men) if (q.team === 1) near = Math.min(near, hyp(q.x - m.x, q.z - m.z));
    const go = m.to.at(-1), into = (m.st === 1 || m.st === 2) && go ? { x: m.x + clamp(go[0] - m.x, -6, 6), z: Math.max(4, m.z - 7) } : { x: m.x + m.vx * 0.7, z: m.z + m.vz * 0.7 };
    out.push({ s: clamp(40 - hyp(m.x, m.z), 0, 40) * 0.1 + near * 0.25 + sp * 0.15 + (m.job === "behind" ? 1.4 : 0) + (m.st === 1 || m.st === 2 ? 1 : 0) - Math.max(0, d - 20) * 0.35 - (m.job === "support" ? 2.5 : 0), p: [{ x: clamp(m.x, -21, 21), z: m.z }, { x: clamp(into.x, -21, 21), z: into.z }] });
  });
  return out.sort((a, z) => z.s - a.s).slice(0, 3).flatMap((o) => o.p);
}

export class Eye {
  seat: Seat; want: Seat; mates: P[]; push = 1; still = true; drift = 0;
  private spring: Spring; private a = 0; private b = 0; private touch = 0; private at: P; private wasHeld = true; private lost = false; private goal = { x: 0, y: 0 }; private ring = { x: 0, y: 0 };
  constructor(w: World) { this.mates = matters(w); this.at = { x: w.ball.x, z: w.ball.z }; this.want = seatFor(w.ball, !!w.spec.free, this.mates); this.spring = new Spring(this.want); this.seat = { ...this.want }; }
  /** After each tick of the game. `down`: a finger is on the glass, or a line waits to be struck: nothing in the picture's frame moves. */
  tick(w: World, down: boolean): void {
    const b = w.ball, free = !!w.spec.free && w.touch === 0;
    if (w.touch !== this.touch) { this.touch = w.touch; this.mates = matters(w); this.at = { x: 1e9, z: 0 }; }
    const sh = w.shot ? clamp((w.t - w.pathT) / 34, 0, 1) : 0; if (w.shot && !w.over) this.push = 1 + 0.2 * sh * sh * (3 - 2 * sh);
    if (w.shot && !w.over) { /* it stays behind the shot */ }
    else if (w.over && !this.lost) { this.lost = true; if (!w.shot) this.want = { ...this.spring.at }; }
    else if (!w.over && !down) {
      if (w.path && w.meet && w.recv >= 0) {
        if (hyp(w.meet.x - this.at.x, w.meet.z - this.at.z) > 1.6) {
          const next = seatFor(w.meet, false, this.mates);
          // Dropping for a shot would leave the ball behind it: it first sees the pass off.
          if (!(next.mode === "shot" && this.want.mode !== "shot" && w.t - w.pathT < Math.min(12, (w.meetT - w.pathT) * 0.2))) { this.want = next; this.at = { x: w.meet.x, z: w.meet.z }; }
        }
      } else if (w.holder >= 0) {
        // At his feet the picture stays put, and moves on only when the ball has gone somewhere.
        if (hyp(b.x - this.at.x, b.z - this.at.z) > 2.6 || (this.want.mode === "shot" && b.z - this.at.z > 0.8) || (this.want.mode === "shot") !== (inRange(b.x, b.z) || free)) { if (!this.wasHeld || w.t - w.gotT > 20) this.mates = matters(w); this.want = seatFor(b, free, this.mates); this.at = { x: b.x, z: b.z }; }
      } else if (w.path) { const e = w.path[Math.min(w.path.length - 1, w.t - w.pathT + 30)]!; if (hyp(e.x - this.at.x, e.z - this.at.z) > 4) { this.want = seatFor({ x: clamp(e.x, -20, 20), z: Math.max(6, e.z) }, false, this.mates); this.at = { x: e.x, z: e.z }; } }
    }
    this.wasHeld = w.holder >= 0;
    if (down) { this.still = true; this.drift = 0; (this.spring as unknown as { v: Record<string, number> }).v = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, f: 0 }; this.b = 0; this.mark(w); return; }
    const seat = this.spring.to(this.want, w.holder >= 0 ? 7 : this.want.mode === "shot" ? 10 : 8, DT), hold = w.over || w.shot ? null : w.holder >= 0 ? { x: b.x, y: 0, z: b.z } : w.meet && w.recv >= 0 ? w.meet : null;
    // While it swings round, it keeps the place the next line starts from in the picture.
    const hx = hold ? onGlassOf(seat, hold).x : 195, lim = clamp(hx, 84, 306); this.a += (Math.atan((hx - 195) / seat.f) - Math.atan((lim - 195) / seat.f) - this.a) * 0.24; this.b += (this.a - this.b) * 0.24; seat.yaw += this.b;
    this.seat = seat; const o = { ...this.goal }, q = { ...this.ring }; this.mark(w);
    this.drift = Math.max(hyp(this.goal.x - o.x, this.goal.y - o.y), w.holder >= 0 || !w.meet ? 0 : hyp(this.ring.x - q.x, this.ring.y - q.y)); this.still = this.drift < 0.5;
  }
  private mark(w: World): void { this.goal = onGlassOf(this.seat, { x: 0, y: 1, z: 0 }); if (w.meet) this.ring = onGlassOf(this.seat, w.meet); }
}
export { poseOf };

/** What is drawn: the men, the ball, the runs they are showing, the gold ring, the offside line. */
export class Drawn {
  private trail: [number, number, number][] = []; private offA = 0; private meetA = 0; private cheer = 0; private hush = 0; private touch = 0; private gone = new Map<number, { t: number; act: NonNullable<Snap["men"][0]["act"]> }>();
  make(w: World, mode: string): Snap {
    const b = w.ball, spec = w.spec;
    if (w.touch !== this.touch) { this.trail = []; this.touch = w.touch; }
    if (w.path && !w.over) { this.trail.unshift([b.x, b.y, b.z]); if (this.trail.length > 18) this.trail.pop(); } else if (this.trail.length) this.trail.pop();
    const aiming = !w.over && !w.shot && (w.holder >= 0 || w.meet !== null), shoot = mode === "shot", L = offsideLine(w);
    this.offA += ((aiming && !shoot && !spec.free && mode !== "cross" ? 0.34 : 0) - this.offA) * 0.1;
    this.meetA += ((w.path && w.meet && !w.over && !w.shot ? 1 : 0) - this.meetA) * 0.25;
    this.cheer += ((w.over === "goal" ? 1 : 0) - this.cheer) * 0.12; this.hush += ((w.over && w.over !== "goal" ? 0.5 : 0) - this.hush) * 0.05;
    let red = false;
    const men = w.men.map((m, i): Snap["men"][0] => {
      const sp = hyp(m.vx, m.vz), show = m.team === 0 && i !== w.holder && !spec.free && aiming && i !== w.recv, off = show && !shoot && m.z < L - 0.2 && w.holder >= 0;
      if (off) red = true;
      let act: Snap["men"][0]["act"] = m.act ? { ...m.act, t: w.t - m.act.t0 } : null;
      if (act && act.k !== "dive") this.gone.set(i, { t: m.act!.t0, act }); else if (!act) { const g = this.gone.get(i); if (g && w.t - g.t < 50) act = { ...g.act, t: w.t - g.t }; }
      // The leg goes back for a line already drawn, so the boot meets the ball on time.
      const k = w.queued, due = k && i === w.recv && w.meet ? w.t - w.meetT : k && i === w.holder && w.wind ? w.wind - WIND : -99;
      if (k && due >= -18 && due <= 0) { const y = w.meet?.y ?? b.y; act = { k: y > 1.25 ? "head" : y > 0.45 ? "volley" : k.type === "shot" ? "shoot" : "pass", t0: 0, t: due, left: !((k.x - b.x) * Math.cos(m.yaw) - (k.z - b.z) * Math.sin(m.yaw) > 0), x: k.x, z: k.z, y }; }
      const ahead: NonNullable<Snap["men"][0]["ahead"]> = [], to = m.to[m.at];
      if (show && m.tell > 0.05 && to && !(shoot && m.job === "pocket")) { const d = hyp(to[0] - m.x, to[1] - m.z) || 1; for (const [n, l] of [1.9, 3.5, 5.1].entries()) { const u = clamp(m.tell * 3 - n, 0, 1); if (u > 0 && (l < d + 1 || m.st === 2)) ahead.push({ x: m.x + ((to[0] - m.x) / d) * l, z: m.z + ((to[1] - m.z) / d) * l, yaw: Math.atan2(to[0] - m.x, to[1] - m.z) + Math.PI, a: u * [0.9, 0.65, 0.42][n]! * (m.job === "pocket" ? 0.6 : 1) }); } }
      const mood = w.over === "goal" ? (m.team === 0 ? 1 : m.team === 1 ? 2 : 0) : w.over === "offside" ? (m.team === 1 ? 3 : 0) : w.over && m.team === 0 && i === w.from ? 2 : 0;
      return { team: m.team, num: m.num, look: m.look, x: m.x, z: m.z, speed: sp, phase: m.phase, yaw: m.yaw, act, ring: show && !shoot ? 0.8 : 0, off, ahead, low: m.team === 1 && !m.down ? 0.75 : 0, wall: m.wall, mood, moodT: w.over ? (w.t - w.overT) * DT : 0, i };
    });
    const g = w.shot && w.over === "goal" ? { x: w.shot.x, y: w.shot.y, age: w.t - w.overT } : null;
    return {
      men, ball: { ...b }, trail: this.trail.slice(), trailA: w.over ? 0.6 : 1,
      meet: w.meet && this.meetA > 0.02 ? { x: w.meet.x, z: w.meet.z, y: w.meet.y, close: clamp((w.meetT - w.t) / 70, 0, 1), a: this.meetA } : null,
      offside: this.offA > 0.02 ? { z: L, a: red ? Math.min(0.9, this.offA * 2.4) : this.offA, red } : w.over === "offside" ? { z: w.offZ, a: 0.9, red: true } : null,
      net: g ? { x: g.x, y: g.y, age: g.age, d: 0.95 * Math.min(1, g.age / 5) * (g.age < 5 ? 1 : 0.42 + 0.58 * Math.exp(-(g.age - 5) / 16) * Math.cos((g.age - 5) / 5)) } : null,
      corner: w.over === "goal" && w.shot ? w.shot.corner : 0, shot: shoot ? 1 : 0.2, cheer: this.cheer, hush: this.hush, sun: 0,
    };
  }
}
