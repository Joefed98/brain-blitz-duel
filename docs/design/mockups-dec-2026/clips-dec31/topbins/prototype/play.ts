/**
 * The hands. A made-up player sees, decides, draws a line at a real drawing speed and lifts; the ball does the rest. The best line is
 * found by playing the next two seconds out; a player's own errors in aim, weight, bow and leading the runner are then added.
 */
import { DT, R, strike, type Kick, type Pt } from "./ball";
import { Spring, inRange, poseOf, seatFor, type Seat, type Way } from "./camera";
import { cameraMatrices, project } from "@/lib/three/projection";
import { rng } from "./plays";
import { after, clone, deal, doKick, eta, offsideLine, step, type Level, type Snap, type Spec, type World } from "./sim";

export interface Player { name: string; early: boolean; see: number; think: number; aim: number; weight: number; bow: number; lead: number; corner: number; brisk?: number }
export const MASTER: Player = { name: "master", early: true, see: 0.5, think: 0.26, aim: 0.006, weight: 0.02, bow: 0.05, lead: 1, corner: 1 };
export const GOOD: Player = { name: "good", early: true, see: 0.72, think: 0.42, aim: 0.02, weight: 0.06, bow: 0.15, lead: 1, corner: 0.6 };
export const BEGINNER: Player = { name: "beginner", early: false, see: 1, think: 0.62, aim: 0.04, weight: 0.13, bow: 0.4, lead: 0.6, corner: 0.2 };

export interface Stroke { t0: number; t1: number; struck: number; kick: Kick; path: Pt[]; end: number; ok: boolean; from: { x: number; y: number; z: number }; early: boolean }
export interface Tell { to?: string; want?: string; early?: boolean; see?: number; think?: number; alter?: (k: Kick, w: World) => Kick; only?: (k: Kick) => boolean; lob?: boolean; exact?: Kick }
export interface Run { spec: Spec; snaps: Snap[]; seats: Seat[]; push: number[]; strokes: Stroke[]; worlds: number; over: string; overT: number; touches: number; corner: boolean; first: boolean; kicks: { t: number; meetT: number }[]; hits: { t: number; x: number; y: number; z: number; col: string; big: number }[] }
const hyp = Math.hypot, clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Plays it on, with this line waiting to be struck, until the next man has it or the play is dead. */
function ahead(w0: World, k: Kick, max = 260): World {
  const w = clone(w0), got = w.got + (w.holder >= 0 ? 0 : 1), touch = w.touch + 1;
  w.queued = k;
  for (let i = 0; i < max && !w.over; i++) { step(w); if (w.touch >= touch && w.got > got - (w.holder >= 0 ? 1 : 0) && w.got >= got + 1) break; if (k.type === "shot" && w.shot && w.t - w.pathT > w.shot.cross + 1) break; }
  return w;
}
const CORNERS = [[-2.96, 1.8], [2.96, 1.8], [-3.1, 0.35], [3.1, 0.35], [-2.6, 1.1], [2.6, 1.1]] as const;
function shots(w: World, tell?: Tell, bows = [0, 0.45, -0.45, 0.9, -0.9]): { k: Kick; s: number }[] {
  const out: { k: Kick; s: number }[] = [];
  for (const [x, y] of CORNERS) for (const bow of bows) for (const power of [0.55, 0.85]) {
    const k: Kick = { type: "shot", x, y, z: 0, bow, power };
    if (tell?.only && !tell.only(k)) continue;
    const r = ahead(w, k, 130);
    if (r.over === "goal") out.push({ k, s: 10 + (r.shot!.corner ? 4 : 0) - Math.abs(bow) * 0.6 + power + Math.min(1.5, hyp(r.shot!.keepX - r.men.find((m) => m.team === 2)!.x, 0) * 0.3) });
  }
  return out;
}
/** The chance he would have if he shot first time from here. */
function chance(w: World): number {
  let best = 0;
  for (const [x, y] of CORNERS) for (const bow of [0, 0.5, -0.5]) {
    const v = clone(w); v.holder = v.holder < 0 ? v.recv : v.holder; v.over = ""; v.queued = null;
    if (v.holder < 0) return 0;
    doKick(v, { type: "shot", x, y, z: 0, bow, power: 0.8, head: w.how === "head" });
    for (let i = 0; i < 110 && !v.over; i++) step(v);
    if (v.over === "goal") best = Math.max(best, v.shot!.corner ? 1.4 : 1);
  }
  return best;
}
const reachesHim = (r: World, to: string): boolean => r.got > 0 && !r.over && r.holder >= 0 && r.men[r.holder]!.num === to;

export function choose(w: World, to: string, final: boolean, lob: boolean, tell?: Tell, out = false, fits?: (k: Kick) => boolean): Kick | null {
  if (to === "shot") {
    const c = shots(w, tell).sort((a, b) => b.s - a.s);
    for (const o of c.slice(0, 14)) {
      // Prefer one that still goes in a little off.
      const near = [[0.14, 0, 0], [-0.14, 0, 0], [0, 0.1, 0], [0, -0.1, 0], [0, 0, -0.1]].filter(([a, b, p]) => ahead(w, { ...o.k, x: o.k.x + a!, y: o.k.y + b!, power: o.k.power + p! }, 130).over === "goal").length;
      o.s += near * 0.9;
    }
    return c.sort((a, b) => b.s - a.s)[0]?.k ?? null;
  }
  const m = w.men.find((q) => q.team === 0 && q.num === to);
  if (!m) return null;
  // Where he would be if left to his run.
  const v = clone(w), ways: { x: number; z: number }[] = [], j = w.men.indexOf(m);
  if (w.holder < 0) while (v.t < w.meetT && !v.over) step(v);
  const hold = v.holder;
  for (let i = 0; i < 190; i++) { if (i % 12 === 0) ways.push({ x: v.men[j]!.x, z: v.men[j]!.z }); if (v.over || (v.holder < 0 && hold >= 0)) break; step(v); if (v.over === "tackled") break; }
  const o: { k: Kick; s: number; r: World }[] = [];
  for (let i = 1; i < ways.length; i += 1) {
    const p = ways[i]!, q = ways[Math.min(ways.length - 1, i + 1)]!, back = ways[i - 1]!, run = hyp(q.x - back.x, q.z - back.z);
    const l = run || 1, fx = (q.x - back.x) / l, fz = (q.z - back.z) / l;
    for (const add of run > 0.5 ? [0, 1.6] : [0]) for (const power of lob ? [0.15, 0.45, 0.75] : [0.08, 0.2, 0.32, 0.46, 0.62, 0.8]) for (const bow of lob ? [0, 0.8, -0.8] : [0, 0.55, -0.55, 1.1, -1.1]) {
      const k: Kick = { type: lob ? "lob" : "pass", x: p.x + fx * add, z: p.z + fz * add, y: lob ? 1.85 : R, bow, power };
      if ((tell?.only && !tell.only(k)) || (fits && !fits(k))) continue;
      const r = ahead(w, k);
      if (!reachesHim(r, to)) continue;
      const h = r.men[r.holder]!, near = Math.min(...r.men.filter((n) => n.team === 1).map((n) => eta(n, h.x, h.z)));
      const t = (r.t - w.t) * DT, spd = hyp(h.vx, h.vz);
      let s = Math.min(1.4, near) * 4 - t * 1.6 - Math.abs(bow) * 0.35 + spd * 0.12 + (final ? (inRange(h.x, h.z) ? 3 : -4) : 0) + (lob && r.how === "head" ? 3 : 0) - (lob && r.how !== "head" ? 1 : 0) - r.stun * 1.5;
      if (final) s -= Math.abs(h.x) * 0.12 + Math.abs(h.z - (lob ? 6 : 10)) * (lob ? 0.5 : 0.08);
      if (final && w.spec.kind === "through") s -= Math.max(0, h.z - 12.5) * 0.7;
      if (out) s -= Math.abs(h.z - 11.5) * 0.7;
      o.push({ k, s, r });
    }
  }
  o.sort((a, b) => b.s - a.s);
  const top = o.slice(0, 16);
  for (const c of top) {
    if (final) c.s += c.r.how === "head" && c.r.men[c.r.holder]!.z > 10 ? 0 : chance(c.r) * 4;
    const near = [[1, 0.05], [1, -0.05], [0, 0.03], [0, -0.03]].filter(([p, e]) => reachesHim(ahead(w, p ? { ...c.k, power: c.k.power + e! } : { ...c.k, x: c.k.x + e! * 22 }), to)).length;
    c.s += near * 0.8;
  }
  return top.sort((a, b) => b.s - a.s)[0]?.k ?? null;
}

/** A beginner's pass: at the man where he is now, with a guess of a lead. */
function naive(w: World, to: string, p: Player, lob: boolean): Kick {
  const m = w.men.find((q) => q.team === 0 && q.num === to)!, b = w.ball, d = hyp(m.x - b.x, m.z - b.z), t = d / 11;
  return { type: lob ? "lob" : "pass", x: m.x + m.vx * t * p.lead, z: m.z + m.vz * t * p.lead, y: lob ? 1.85 : R, bow: 0, power: clamp(d / 24, 0.2, 0.85) };
}

/** The finger's path for a line: where it lies on the grass or in the air, up to its end. */
export function lineOf(k: Kick, from: { x: number; y: number; z: number }): { path: Pt[]; end: number } {
  const path = strike(from.x, from.y, from.z, k), d = hyp(k.x - from.x, k.z - from.z);
  let end = path.findIndex((p) => hyp(p.x - from.x, p.z - from.z) >= d - 0.05);
  if (k.type === "lob") { const n = path.findIndex((p, i) => i > 4 && p.y <= k.y && p.y < path[i - 1]!.y); if (n > 0) end = n; }
  if (end < 1) end = path.length - 1;
  return { path, end };
}
export function pxLong(s: Seat, path: Pt[], end: number): number {
  const c = cameraMatrices({ ...poseOf(s), near: 0.5, far: 1200, up: [0, 1, 0] }, 390, 792);
  let l = 0, a = project(c, [path[0]!.x, path[0]!.y, path[0]!.z]);
  for (let i = 2; i <= end; i += 2) { const p = path[i]!, b = project(c, [p.x, p.y, p.z]); l += hyp(b.x - a.x, b.y - a.y); a = b; }
  return l;
}

/** Where a spot on the pitch is on the phone, below the header. */
export function onGlass(s: Seat, p: { x: number; y: number; z: number }): { x: number; y: number } { return project(cameraMatrices({ ...poseOf(s), near: 0.5, far: 1200, up: [0, 1, 0] }, 390, 792), [p.x, p.y, p.z]); }
/** A finger can only draw to where there is glass: the line has to end inside the picture. */
export function drawable(s: Seat, k: Kick, from: { x: number; y: number; z: number }): boolean {
  const L = lineOf(k, from), e = onGlass(s, L.path[L.end]!), f = onGlass(s, { x: k.x, y: k.type === "lob" ? 0 : k.y, z: k.z });
  return [e, f].every((p) => p.x > 34 && p.x < 356 && p.y > 70 && p.y < 770);
}

/** Who the next touch is for, and where they will be when it is struck: the picture has to hold them. */
function frameFor(w0: World): { x: number; z: number }[] {
  if (w0.shot || w0.over) return [];
  const w = clone(w0); w.queued = null;
  for (let i = 0; i < 200 && !w.over && w.holder < 0; i++) step(w);
  const n = Math.min(w.touch, w.spec.plan.length - 1), want = w.spec.plan[n]!, two = w.spec.plan[Math.min(n + 1, w.spec.plan.length - 1)]!;
  for (let i = 0; i < 26 && !w.over; i++) step(w);
  const at = (names: string[]) => names.map((m) => w.men.findIndex((q) => q.team === 0 && q.num === m)).filter((i) => i >= 0 && i !== w.holder);
  // Him, and the space he is running into.
  return [...new Set([...at(want), ...at(two)])].flatMap((i) => [0, 1].map((u) => ({ x: clamp(w.men[i]!.x + w.men[i]!.vx * u, -21, 21), z: Math.max(3, w.men[i]!.z + w.men[i]!.vz * u) })));
}
export interface Ask { spec: Spec; level: Level; player: Player; seed?: number; tells?: (Tell | undefined)[]; way?: Way; pxWay?: Way; tail?: Record<string, number>; aids?: number; start?: Seat }
export function playOut(a: Ask): Run {
  const { spec, level, player: P } = a, way = a.way ?? "A", w = deal(spec, level), q = rng((a.seed ?? 1) * 977 + 5);
  const gauss = (): number => { const u = Math.max(1e-6, q()), v = q(); return clamp(Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v), -2.4, 2.4); };
  const spring = new Spring(a.start ?? seatFor(way, w.ball, !!spec.free, frameFor(w)));
  const out: Run = { spec, snaps: [], seats: [], push: [], strokes: [], worlds: 0, over: "", overT: 0, touches: 0, corner: false, first: false, kicks: [], hits: [] };
  const aids = a.aids ?? 1;
  let holds = 0, live: Stroke | null = null, decideAt = spec.free ? 40 : Math.round((0.35 + P.think) * 60), seenTouch = 0, tailN = 60, firstShot = false, struckAt = -99;
  let trail: [number, number, number][] = [], offA = 0, meetA = 0, cheer = 0, hush = 0, lastHolder = w.holder;
  // Two cameras on one play: the player looks through one of them, and the other only films it.
  const eyes = a.pxWay && a.pxWay !== way ? new Spring(seatFor(a.pxWay, w.ball, !!spec.free, frameFor(w))) : null;
  let mates = frameFor(w), sat = { x: 1e9, z: 0 }, seatNow = seatFor(way, w.ball, !!spec.free, mates), acts = new Map<number, { k: string; t: number; act: NonNullable<Snap["men"][0]["act"]> }>();
  let judged: Seat | null = null;
  const judge = (): Seat => (judged = held && judged ? judged : seatFor(a.pxWay!, w.holder >= 0 ? w.ball : w.meet ? { ...sat, y: 0 } : w.ball, !!spec.free && w.touch === 0, mates));
  const steer = (seat: Seat, hold: { x: number; y: number; z: number } | null, t: { a: number; b: number; x: number }): boolean => {
    const hx = hold ? onGlass(seat, hold).x : 195, lim = clamp(hx, 84, 306);
    t.a += (Math.atan((hx - 195) / seat.f) - Math.atan((lim - 195) / seat.f) - t.a) * 0.24; t.b += (t.a - t.b) * 0.24; seat.yaw += t.b;
    const x = hold ? onGlass(seat, hold).x : 195, ok = x > 40 && x < 350 && Math.abs(x - t.x) < 2.6; t.x = x; return ok;
  };
  const turn = { a: 0, b: 0, x: 195 }, turnE = { a: 0, b: 0, x: 195 }; let settled = true, held = false, lost = false;
  const MAX = 60 * 22;
  for (; w.t < MAX; ) {
    if (!w.over) {
      /* The player. */
      const can = w.holder >= 0 || (w.recv >= 0 && w.meet !== null && w.path !== null && !w.shot);
      const tell = a.tells?.[w.touch - (w.holder < 0 ? 0 : 0)];
      const n = w.touch, last = n >= spec.plan.length - 1;
      // The picture is still on its way to the next man: he lets it settle, as anyone would, if there is time.
      if (!live && can && w.t >= decideAt && w.holder < 0 && (!settled || held) && w.meetT - w.t > 26) decideAt = w.t + 1;
      if (!live && can && w.t >= decideAt) {
        const early = w.holder < 0, wants = tell?.to ? [tell.to] : spec.plan[Math.min(n, spec.plan.length - 1)]!;
        const at = early ? w.meet! : w.ball;
        const fits = (q: Kick): boolean => drawable(eyes ? judge() : seatNow, q, at);
        let k: Kick | null = tell?.exact ?? null;
        const shootNow = last || (inRange(at.x, at.z) && wants[0] === "shot");
        if (!k) for (const to of shootNow && !tell?.to ? ["shot"] : wants) {
          const lob = tell?.lob ?? (spec.kind === "cross" && to !== "shot" && n === spec.plan.length - 2);
          const c = P.lead < 0.9 && to !== "shot" && !tell ? naive(w, to, P, lob) : choose(w, to, n === spec.plan.length - 2, lob, tell, (spec.kind === "cross" || spec.kind === "cutback") && n === spec.plan.length - 3, fits);
          if (c) { k = c; break; }
        }
        // Nothing on: he waits a moment if he is let, tries any man, and only then plays what is in front of him.
        if (!k && P.lead >= 0.9 && !tell) {
          const mate = w.near >= 0 ? w.men[w.near]! : null, room = !mate || hyp(mate.x - at.x, mate.z - at.z) > 2.2;
          if ((early && w.meetT - w.t > 3) || (!early && room && holds < 5)) { holds++; decideAt = w.t + (early ? 6 : 14); }
          else for (const m of w.men.filter((q, i) => q.team === 0 && i !== w.holder && i !== w.recv && !wants.includes(q.num))) { const c = choose(w, m.num, false, false, tell, false, fits); if (c) { k = c; break; } }
        }
        const waits = !k && decideAt > w.t;
        if (!waits) {
        holds = 0;
        if (!k) k = shootNow ? { type: "shot", x: at.x > 0 ? -2.7 : 2.7, y: 1.1, z: 0, bow: 0, power: 0.6 } : naive(w, wants[0]!, P, false);
        // A line that would leave the glass is drawn the same way, only as far as the glass goes.
        if (k.type !== "shot" && !tell?.exact) for (let u = 0.94; u > 0.2 && !fits(k); u -= 0.06) k = { ...k, x: at.x + (k.x - at.x) * 0.94, z: at.z + (k.z - at.z) * 0.94 };
        if (tell?.alter) k = tell.alter(k, w);
        if (k.type === "shot" && P.corner < 1 && q() > P.corner && !tell) k = { ...k, x: k.x * 0.8, y: Math.min(k.y, 1.2) };
        const d = hyp(k.x - at.x, k.z - at.z), e = gauss() * P.aim * d, ux = (k.x - at.x) / d, uz = (k.z - at.z) / d;
        k = { ...k, x: k.x - uz * e, z: k.type === "shot" ? 0 : k.z + ux * e, y: k.type === "shot" ? clamp(k.y + gauss() * P.aim * d * 0.6, R, 3) : k.y, bow: k.bow + gauss() * P.bow * (Math.abs(k.bow) > 0.1 ? 1 : 0.3), power: clamp(k.power + gauss() * P.weight, 0, 1) };
        if (at.y > 1.25) k.head = true;
        const from = { x: at.x, y: at.y, z: at.z }, L = lineOf(k, from), px = pxLong(a.pxWay ? seatFor(a.pxWay, { ...at, y: 0 }, !!spec.free && w.touch === 0, mates) : seatNow, L.path, L.end) + (k.type === "lob" ? 70 : 0);
        const dur = Math.max(9, Math.round((px / ((0.7 + 2.7 * k.power) * 390)) * 60));
        live = { t0: w.t, t1: w.t + dur, struck: 0, kick: k, ...L, ok: true, from, early };
        out.strokes.push(live);
        }
      }
      if (live && !w.queued && w.t >= live.t1 && !live.struck && can) w.queued = live.kick;
    }
    const was = w.over, tn = w.touch;
    step(w);
    if (w.over) after(w);
    if (w.touch !== tn) {
      if (live) { live.struck = w.t; live = null; }
      trail = []; struckAt = w.t; mates = frameFor(w); sat = { x: 1e9, z: 0 };
      if (w.kick!.type === "shot") firstShot = w.first;
      out.kicks.push({ t: w.t, meetT: w.meetT });
      decideAt = 1e9;
      if (!w.shot) { const tl = a.tells?.[w.touch]; if (tl?.early ?? P.early) decideAt = w.t + Math.round((tl?.see ?? P.see) * 60); }
    }
    if (w.holder >= 0 && lastHolder < 0 && !live) { const tl = a.tells?.[w.touch]; decideAt = Math.min(decideAt < 1e8 ? Math.max(decideAt, w.t) : 1e9, w.t + Math.round((tl?.think ?? P.think) * 60)); }
    lastHolder = w.holder;
    if (w.over && !was) {
      out.over = w.over; out.overT = w.t; out.touches = w.touch; out.corner = !!w.shot?.corner && w.over === "goal"; out.first = firstShot && w.over === "goal";
      tailN = Math.round((a.tail?.[w.over] ?? (w.over === "goal" ? 2.3 : 1.4)) * 60);
      const b = w.ball, col = w.over === "goal" ? (w.shot?.corner ? "#FFD34A" : "#FFFFFF") : w.over === "saved" || w.over === "frame" ? "#8FE3FF" : "#FF5A4F";
      out.hits.push({ t: w.t, x: b.x, y: Math.max(b.y, 0.15), z: b.z, col, big: w.over === "goal" ? 1.1 : 0.8 });
      if (live) { live.ok = false; live.struck = w.t; live = null; }
    }
    if (w.over && w.t - w.overT > tailN) break;

    /* The camera. */
    const b = w.ball;
    if (!w.over) {
      if (w.shot) { /* it stays behind the shot */ }
      else if (w.path && w.meet && w.recv >= 0) { if (hyp(w.meet.x - sat.x, w.meet.z - sat.z) > 1.4) sat = { x: w.meet.x, z: w.meet.z };
        // Dropping down to shoot would leave the ball behind the camera: it first watches the pass get past the men in the way.
        const next = seatFor(way, { ...sat, y: 0 }, false, mates); held = next.mode === "shot" && seatNow.mode !== "shot" && w.t - w.pathT < Math.min(28, (w.meetT - w.pathT) * 0.36);
        if (!held) seatNow = next; }
      else if (w.holder >= 0) { const s = seatFor(way, b, !!spec.free && w.touch === 0, mates); seatNow = s; }
      else if (w.path) { const e = w.path[Math.min(w.path.length - 1, w.t - w.pathT + 30)]!; seatNow = seatFor(way, { x: clamp(e.x, -20, 20), y: 0, z: Math.max(6, e.z) }, false, mates); }
    }
    // While it swings round, it keeps the place the next line starts from in the picture.
    const quick = w.holder >= 0 ? 5.2 : seatNow.mode === "shot" ? 8 : 6.4, seat = spring.to(seatNow, quick, DT), hold = w.over || w.shot ? null : w.holder >= 0 ? { x: b.x, y: 0, z: b.z } : w.meet && w.recv >= 0 ? w.meet : null;
    if (w.holder >= 0 || w.over) held = false;
    if (w.over && !lost && !w.shot) { lost = true; seatNow = { ...spring.at }; } // a lost play: it stops and looks
    settled = steer(seat, hold, turn); out.seats.push(seat);
    if (eyes) settled = steer(eyes.to(judge(), quick, DT), hold, turnE);
    const sh = w.shot ? clamp((w.t - (w.over ? Math.min(w.pathT, w.overT) : w.pathT)) / 34, 0, 1) : 0;
    out.push.push(1 + 0.2 * sh * sh * (3 - 2 * sh));

    /* The picture. */
    if (w.path && !w.over) { trail.unshift([b.x, b.y, b.z]); if (trail.length > 18) trail.pop(); } else if (trail.length) trail.pop();
    const aiming = !w.over && !w.shot && (w.holder >= 0 || w.meet !== null), willShoot = seatNow.mode === "shot";
    offA += ((aiming && !willShoot && !spec.free && seatNow.mode !== "cross" ? 0.34 : 0) * aids - offA) * 0.1;
    meetA += ((w.path && w.meet && !w.over && !w.shot ? 1 : 0) - meetA) * 0.25;
    cheer += ((w.over === "goal" ? 1 : 0) - cheer) * 0.12; hush += ((w.over && w.over !== "goal" ? 0.5 : 0) - hush) * 0.05;
    const L = offsideLine(w);
    let red = false;
    for (const m of w.men) if (m.act) { const g = acts.get(w.men.indexOf(m)); if (!g || g.act.t0 !== m.act.t0) acts.set(w.men.indexOf(m), { k: m.act.k, t: m.act.t0, act: { ...m.act, t: 0 } }); }
    const men = w.men.map((m, i) => {
      const sp = hyp(m.vx, m.vz), mine = m.team === 0 && i !== w.holder && !spec.free, fwd = m.vz < -2.5 && sp > 3.4, show = mine && aiming && i !== w.from;
      const off = show && !willShoot && m.z < L - 0.12 && w.holder >= 0;
      if (off) red = true;
      const g = acts.get(i), act = m.act ? { ...m.act, t: w.t - m.act.t0 } : g && w.t - g.t < 50 ? { ...g.act, t: w.t - g.t } : null;
      const marks = show && !willShoot && fwd && !(w.path && i === w.recv) ? [0.35, 0.65, 0.95].map((u, n) => ({ x: m.x + m.vx * u, z: m.z + m.vz * u, yaw: Math.atan2(m.vx, m.vz) + Math.PI, a: [0.8, 0.56, 0.36][n]! * aids })) : [];
      // He shows for it a beat before he goes: the same arrows, laid the way he is about to run.
      const nx = m.runs[m.stage], going = nx && nx.top > 5.5 && (nx.on === "start" || (nx.on === "kick" ? w.touch : w.got) >= nx.n) && m.since * DT < nx.wait;
      if (show && going && !willShoot && !(w.path && i === w.recv)) { const [tx, tz] = nx.to[0]!, d = hyp(tx - m.x, tz - m.z) || 1, u = clamp((m.since * DT) / Math.min(0.35, nx.wait), 0, 1); marks.length = 0; for (const [n, l] of [1.9, 3.5, 5.1].entries()) marks.push({ x: m.x + ((tx - m.x) / d) * l, z: m.z + ((tz - m.z) / d) * l, yaw: Math.atan2(tx - m.x, tz - m.z) + Math.PI, a: u * [0.85, 0.6, 0.38][n]! * aids }); }
      const mood = w.over === "goal" ? (m.team === 0 ? 1 : m.team === 1 ? 2 : 0) : w.over === "offside" ? (m.team === 1 ? 3 : 0) : w.over && m.team === 0 && (i === w.from || w.over === "saved" || w.over === "wide" || w.over === "frame" || w.over === "blocked") && hyp(m.x - b.x, m.z - b.z) < 26 ? 2 : 0;
      return { team: m.team, num: m.num, look: m.look, x: m.x, z: m.z, speed: sp, phase: m.phase, yaw: m.yaw, act, ring: show && !willShoot ? 0.8 * aids : 0, off, ahead: marks, low: m.team === 1 ? 0.75 : 0, wall: m.wall, mood, moodT: w.over ? (w.t - w.overT) * DT : 0, i };
    });
    const g = w.shot && w.over === "goal" ? { x: w.shot.x, y: w.shot.y, age: w.t - w.overT } : null;
    out.snaps.push({
      men, ball: { ...b }, trail: trail.slice(), trailA: w.over ? 0.6 : 1,
      meet: w.meet && meetA > 0.02 ? { x: w.meet.x, z: w.meet.z, y: w.meet.y, close: clamp((w.meetT - w.t) / 70, 0, 1), a: meetA } : null,
      offside: offA > 0.02 ? { z: L, a: red ? Math.min(0.9, offA * 2.4) : offA, red } : w.over === "offside" ? { z: w.offZ, a: 0.9, red: true } : null,
      net: g ? { x: g.x, y: g.y, age: g.age, d: 0.95 * Math.min(1, g.age / 5) * (g.age < 5 ? 1 : 0.42 + 0.58 * Math.exp(-(g.age - 5) / 16) * Math.cos((g.age - 5) / 5)) } : null,
      corner: w.over === "goal" && w.shot ? w.shot.corner : 0, shot: willShoot ? 1 : 0.2, cheer, hush, sun: 0,
    });
  }
  // The lead-in of a strike is known once it has happened: the leg goes back before the ball is hit.
  out.snaps.forEach((s, t) => s.men.forEach((m, i) => { if (m.act && m.act.k !== "take") return; for (let n = 1; n <= 18; n++) { const f = out.snaps[t + n]?.men[i]?.act; if (f && f.t === 0 && f.k !== "take" && f.k !== "stop" && f.k !== "dive" && f.k !== "cut") { m.act = { ...f, t: -n }; break; } } }));
  void struckAt;
  return out;
}
