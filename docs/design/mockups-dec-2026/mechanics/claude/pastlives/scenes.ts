/** Past Lives' three ideas on its own deck: its Captain, ghosts, tails, bars and cells, with the runs set out here. Places are the deck's own px (390 × 780), time in its ticks. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Scene } from "../_rig/mech";
import { clamp, ease, mix, rgba, worldMap, type G } from "../_rig/kit";
import { __priv as R } from "../../../../../../src/lib/arcade/pastlives.renderer";
import { __priv as L } from "../../../../../../src/lib/arcade/actionLook.renderer";

type C = CanvasRenderingContext2D;
type Pt = [number, number];
interface Way { p: Pt; /** Stand here this many ticks. */ hold?: number }
const V = 4.9, U = 256, map = worldMap();
const w = (x: number, y: number, hold?: number): Way => ({ p: [x, y], hold });

/** A run through these places at a speed, corners rounded: one place a tick. */
function run(ways: Way[], speed: (px: number) => number = () => V): Pt[] {
  const out: Pt[] = [];
  let leg: Pt[] = [], far = 0;
  const flush = () => {
    if (leg.length < 2) return;
    let q = leg;
    for (let k = 0; k < 3; k++) q = q.flatMap((a, i) => { const b = q[i + 1]; return !b ? [a] : [...(i ? [] : [a]), [mix(a[0], b[0], 0.22), mix(a[1], b[1], 0.22)] as Pt, [mix(a[0], b[0], 0.78), mix(a[1], b[1], 0.78)] as Pt]; });
    let i = 0, at = 0;
    for (;;) {
      const v = speed(far); far += v; at += v;
      while (i < q.length - 1) { const d = Math.hypot(q[i + 1]![0] - q[i]![0], q[i + 1]![1] - q[i]![1]); if (at < d) break; at -= d; i++; }
      if (i >= q.length - 1) { out.push(q.at(-1)!); break; }
      const a = q[i]!, b = q[i + 1]!, k = at / Math.hypot(b[0] - a[0], b[1] - a[1]);
      out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]);
    }
  };
  for (const y of ways) { leg.push(y.p); if (y.hold) { flush(); for (let k = 0; k < y.hold; k++) out.push(y.p); leg = [y.p]; } }
  flush();
  return out;
}
const flat = (p: Pt[]) => p.flatMap(([x, y]) => [Math.round(x * U), Math.round(y * U)]);
interface Wall { x: number; y: number; w: number; h: number }
interface Life { path: Pt[]; cells: Pt[] }
const far = Array.from({ length: 5 }, (_, i) => ({ x: 60 + i * 60, y: 740 }));

/** Set the deck to this life, `lt` ticks in. */
function put(s: any, o: { walls: Wall[]; lives: Life[]; life: number; lt: number; count: number; shields: number; tick: number; cover?: number; burnt?: number[]; next?: Pt[]; still?: boolean }) {
  const me = o.lives[o.life]!, n = Math.max(1, Math.min(me.path.length, Math.round(o.lt))), at = me.path[n - 1]!;
  s.plan = { walls: o.walls, lives: Array.from({ length: 11 }, (_, i) => (o.lives[i]?.cells ?? (i === o.life + 1 ? o.next : null))?.map(([x, y]) => ({ x, y })) ?? far), total: 52 };
  s.tick = o.tick; s.life = o.life; s.lt = n; s.x = Math.round(at[0] * U); s.y = Math.round(at[1] * U); s.tx = Math.round(at[0]); s.ty = Math.round(at[1]);
  s.path = flat(me.path.slice(0, n)); s.ghosts = o.lives.slice(0, o.life).map((l, i) => ({ path: flat(l.path), burnt: o.burnt?.[i] ?? 0 }));
  s.cover = o.cover ?? Math.max(0, 24 - n); s.shields = o.shields; s.ended = 0; s.acted = 1; s.moments = [];
  // What he has picked up on the way, and when.
  s.got = 0; s.count = o.count;
  me.cells.forEach((c, i) => { const k = me.path.slice(0, n).findIndex((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 27); if (k >= 0) { s.got |= 1 << i; s.count++; s.moments.push({ t: o.tick - (n - 1 - k), k: "cell", x: c[0] * U, y: c[1] * U, n: 1 }); } });
  if (o.life && n < 40) s.moments.push({ t: o.tick - n, k: "life", x: me.path[0]![0] * U, y: me.path[0]![1] * U, n: o.life });
}
/** The thumb, low on the screen, dragging him about as the game has it: 1.35 of his way for each of its own. */
function thumb(g: G, from: Pt, base: Pt, path: Pt[], n: number, down = true) {
  const at = (k: number): Pt => { const p = path[clamp(Math.round(k), 0, path.length - 1)]!, a = map.to(p[0], p[1]), b = map.to(from[0], from[1]); return [base[0] + (a[0] - b[0]) / 1.35, base[1] + (a[1] - b[1]) / 1.35]; };
  const tail: Pt[] = [];
  for (let k = n - 16; k < n; k += 4) if (k > 0) tail.push(at(k + 3));
  const p = at(n + 3), moved = tail.length && Math.hypot(p[0] - tail[0]![0], p[1] - tail[0]![1]) > 8;
  g.thumb(p[0], p[1], { down, from: down && moved ? tail : undefined });
}
const quiet: Scene["hooks"] = { "arcadeFx.paint": () => undefined, "arcadeFx.paintMisses": () => undefined };
const withFloor = (floor: (c: C, s: any, t: number) => void): Scene["hooks"] => ({ ...quiet, "pastlives.paintRun": (orig, a, t) => { map.read(a[0]); a[0].save(); floor(a[0], a[1], t); a[0].restore(); return orig(...a); } });
const hex = (c: C, x: number, y: number, r: number) => { c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); };

/* ================ A: open the door for yourself ================ */
const MINT = "#46F6B4", ROSE = "#FF7AC8";
const GAP: Pt = [152, 238], D1 = 372, D2 = 206, BAR = 22;
const aWalls: Wall[] = [D1, D2].flatMap((y) => [{ x: 0, y, w: GAP[0], h: BAR }, { x: GAP[1], y, w: 390 - GAP[1], h: BAR }]);
const P1: Pt = [78, 612], P2: Pt = [312, 560];
const aLives: Life[] = [
  { path: run([w(195, 440), w(70, 480), w(70, 560), w(...P1, 46), w(130, 690), w(240, 700)]), cells: [[70, 480], [240, 700]] },
  { path: run([w(240, 700), w(276, 628), w(...P2, 84), w(290, 660), w(180, 712)]), cells: [[276, 628], [180, 712]] },
  { path: run([w(180, 712), w(192, 580), w(195, 460), w(195, 300), w(195, 170), w(196, 118), w(104, 112)]), cells: [[195, 300], [196, 118], [104, 112]] },
  { path: run([w(104, 112), w(150, 128), w(178, 132)]), cells: [[300, 110], [300, 300], [90, 300]] },
];
const A1 = aLives[1]!.path.length, A2 = aLives[2]!.path.length, A0 = 58, aEnd1 = (A1 - A0) / 60, aEnd2 = aEnd1 + A2 / 60;
/** Which life it is at t, and how far in. */
const aNow = (t: number): { life: number; lt: number } => (t < aEnd1 ? { life: 1, lt: A0 + t * 60 } : t < aEnd2 ? { life: 2, lt: (t - aEnd1) * 60 } : { life: 3, lt: 1 + (t - aEnd2) * 60 * 0.35 });
const on = (p: Pt, at: Pt | undefined) => Boolean(at && Math.hypot(at[0] - p[0], at[1] - p[1]) < 16);
/** How far a door is open: it slides while someone stands on its plate. */
function open(p: Pt, t: number) { let k = 0; for (let u = t - 0.6; u <= t + 0.001; u += 1 / 60) { const { life, lt } = aNow(Math.max(0, u)), n = Math.round(lt), held = aLives.slice(0, life + 1).some((l) => n >= 1 && n <= l.path.length && on(p, l.path[n - 1])); k = clamp(k + (held ? 1 : -1) / 9); } return k; }
function plate(c: C, p: Pt, colour: string, k: number) {
  c.save(); hex(c, p[0], p[1] + 3, 27); c.fillStyle = "rgba(0,2,16,.5)"; c.fill();
  hex(c, p[0], p[1], 27); const g = c.createLinearGradient(0, p[1] - 27, 0, p[1] + 27); g.addColorStop(0, "#4a5a86"); g.addColorStop(1, "#1a2348"); c.fillStyle = g; c.fill(); c.lineWidth = 1; c.strokeStyle = "rgba(170,200,255,.35)"; c.stroke();
  // The plate itself, sunk in its rim when someone is on it.
  hex(c, p[0], p[1] + k * 1.5, 21.5); const f = c.createLinearGradient(0, p[1] - 21, 0, p[1] + 21); f.addColorStop(0, k > 0.5 ? "#0a1230" : "#2c3966"); f.addColorStop(1, k > 0.5 ? "#1b2750" : "#141c3e"); c.fillStyle = f; c.fill();
  c.save(); hex(c, p[0], p[1] + k * 1.5, 21.5); c.clip(); c.globalCompositeOperation = "lighter"; const l = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], 24); l.addColorStop(0, rgba(colour, 0.12 + 0.55 * k)); l.addColorStop(1, rgba(colour, 0.05 + 0.25 * k)); c.fillStyle = l; c.fillRect(p[0] - 30, p[1] - 30, 60, 60); c.restore();
  hex(c, p[0], p[1] + k * 1.5, 21.5); c.lineWidth = 2; c.strokeStyle = rgba(colour, 0.6 + 0.4 * k); c.shadowColor = colour; c.shadowBlur = 4 + 14 * k; c.stroke(); c.restore();
}
/** The run of light let into the deck from a plate to its door. */
function cable(c: C, p: Pt[], colour: string, k: number) {
  const line = () => { c.beginPath(); p.forEach((q, i) => (i ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); };
  c.save(); c.lineJoin = c.lineCap = "round"; c.lineWidth = 6; c.strokeStyle = "rgba(2,6,24,.75)"; line(); c.lineWidth = 2; c.strokeStyle = rgba(colour, 0.28 + 0.72 * k); if (k > 0) { c.shadowColor = colour; c.shadowBlur = 10 * k; } line(); c.restore();
}
function door(c: C, y: number, colour: string, k: number) {
  const half = (GAP[1] - GAP[0]) / 2, move = half * 0.93 * k;
  // The sill it runs in.
  c.save(); c.fillStyle = "rgba(2,6,24,.62)"; c.fillRect(GAP[0], y + 7, half * 2, 8); c.fillStyle = rgba(colour, 0.12 + 0.3 * k); c.fillRect(GAP[0], y + 10, half * 2, 2);
  c.beginPath(); c.rect(GAP[0], y - 4, half * 2, BAR + 12); c.clip();
  for (const s of [-1, 1]) {
    const x = s < 0 ? GAP[0] - move : GAP[0] + half + move;
    c.fillStyle = "rgba(0,2,16,.45)"; c.fillRect(x, y + 4, half, BAR);
    const g = c.createLinearGradient(0, y, 0, y + BAR); g.addColorStop(0, "#8b9ccb"); g.addColorStop(0.14, "#4b5a8c"); g.addColorStop(0.6, "#26315c"); g.addColorStop(1, "#121a3a"); c.fillStyle = g; c.fillRect(x, y, half, BAR);
    c.strokeStyle = "rgba(6,10,30,.9)"; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, half - 1, BAR - 1);
    c.fillStyle = "rgba(6,10,30,.55)"; for (let i = 1; i < 4; i++) c.fillRect(x + (half * i) / 4 - 0.5, y + 3, 1, BAR - 6);
    c.fillStyle = rgba(colour, 0.95); c.shadowColor = colour; c.shadowBlur = 9; c.fillRect(s < 0 ? x + half - 4 : x + 1, y + 4, 3, BAR - 8); c.shadowBlur = 0;
  }
  c.restore();
  // The lamps either side.
  c.save(); for (const x of [GAP[0] - 8, GAP[1] + 8]) { c.beginPath(); c.arc(x, y + BAR / 2, 3.6, 0, 7); c.fillStyle = k > 0.5 ? colour : "#1a2248"; c.shadowColor = colour; c.shadowBlur = 12 * k; c.fill(); c.lineWidth = 1.2; c.strokeStyle = rgba(colour, 0.8); c.stroke(); } c.restore();
}
function aFloor(c: C, _s: any, t: number) {
  const k1 = open(P1, t), k2 = open(P2, t);
  cable(c, [P1, [P1[0] + 62, P1[1] - 108], [P1[0] + 62, D1 + BAR / 2 + 11]], MINT, k1);
  cable(c, [P2, [P2[0] + 50, P2[1] - 86], [P2[0] + 50, D1 + BAR + 1]], ROSE, k2); cable(c, [[P2[0] + 50, D1 - 1], [P2[0] + 50, 288], [GAP[1] + 12, 246], [GAP[1] + 12, D2 + BAR + 1]], ROSE, k2);
  plate(c, P1, MINT, k1); plate(c, P2, ROSE, k2);
  door(c, D1, MINT, k1); door(c, D2, ROSE, k2);
}

/* ================ B: run in your own footsteps ================ */
const bWalls: Wall[] = [{ x: 150, y: 330, w: 22, h: 130 }, { x: 228, y: 566, w: 92, h: 22 }];
const road = [w(70, 690), w(66, 520), w(70, 330), w(110, 180), w(220, 116), w(330, 180), w(338, 330), w(290, 460), w(200, 500)];
const bLives: Life[] = [
  { path: run([w(195, 420), w(195, 520), w(190, 700), w(70, 690)]), cells: [[195, 520]] },
  { path: run(road), cells: [[66, 520], [220, 116]] },
  { path: run([w(200, 500), w(300, 508), w(368, 570), w(320, 700)]), cells: [[300, 508]] },
];
/** In tow from here to here along his run, px: he gains on the ghost ahead until he has to come out. */
const TOW0 = 270, TOW1 = 640, HI = 6.7;
const bMe: Life = { path: run([w(320, 700), w(200, 664), w(92, 610), w(66, 500), w(70, 330), w(104, 214), w(222, 214), w(286, 330), w(270, 420)], (d) => (d < TOW0 ? V : d < TOW0 + 40 ? mix(V, HI, (d - TOW0) / 40) : d < TOW1 + 110 ? HI : mix(HI, V, clamp((d - TOW1 - 110) / 60)))), cells: [[222, 214], [270, 420]] };
bLives.push(bMe);
const bAt = (n: number) => bMe.path.slice(0, n).reduce((d, p, i, a) => d + (i ? Math.hypot(p[0] - a[i - 1]![0], p[1] - a[i - 1]![1]) : 0), 0);
const towed = (n: number) => { const d = bAt(n); return ease(d, TOW0 - 10, TOW0 + 60) * (1 - ease(d, TOW1, TOW1 + 60)); };
/** The slipstream: two lines of light down the ghost's own run, from it back to him, and the air between streaming past. */
function stream(c: C, s: any, t: number) {
  const n = s.lt, k = towed(n), gp = bLives[1]!.path, me = bMe.path[Math.min(n, bMe.path.length) - 1]!;
  if (k < 0.02 || n > gp.length) return;
  let back = n - 1; for (let i = n - 1, best = 1e9; i > 0; i--) { const d = Math.hypot(gp[i]![0] - me[0], gp[i]![1] - me[1]); if (d < best) { best = d; back = i; } }
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  const side = (i: number, q: number): Pt => { const a = gp[Math.max(0, i - 2)]!, b = gp[Math.min(gp.length - 1, i + 2)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [gp[i]![0] - ((b[1] - a[1]) / l) * q, gp[i]![1] + ((b[0] - a[0]) / l) * q]; };
  for (let i = back; i < n - 2; i++) {
    const f = (i - back) / Math.max(1, n - 1 - back), a = k * mix(0.75, 0.12, f), wide = mix(17, 9, f);
    for (const q of [-1, 1]) { const u = side(i, q * wide), v = side(i + 1, q * wide); c.beginPath(); c.moveTo(...u); c.lineTo(...v); c.lineWidth = mix(5, 1.5, f); c.strokeStyle = rgba("#46A0FF", a * 0.4); c.stroke(); c.lineWidth = mix(2, 0.8, f); c.strokeStyle = rgba("#DDF6FF", a); c.stroke(); }
  }
  for (let j = 0; j < 9; j++) { const f = 1 - ((t * 3.1 + j * 0.37) % 1), i = Math.round(mix(back, n - 6, f)), q = ((j * 5) % 9) * 2.6 - 10; if (i < 2 || i + 4 >= gp.length) continue; const u = side(i, q), v = side(i + 4, q); c.beginPath(); c.moveTo(...u); c.lineTo(...v); c.lineWidth = 1.5; c.strokeStyle = rgba("#BFEFFF", 0.55 * k * Math.sin(f * Math.PI)); c.stroke(); }
  // He leaves himself behind.
  for (let j = 4; j >= 1; j--) { const m = n - j * 3; if (m > 8) { const p = bMe.path[m]!, z = bMe.path[m - 6]!; c.globalAlpha = k * 0.3 * (1 - j / 5.5); R.paintRunner(c, p[0], p[1], Math.atan2(p[1] - z[1], p[0] - z[0]), Math.floor(m / 11) % 2 === 0, null); } }
  c.globalAlpha = 1; c.restore();
}

/* ================ C: let one go ================ */
const cWalls: Wall[] = [{ x: 96, y: 300, w: 22, h: 120 }, { x: 214, y: 470, w: 120, h: 22 }];
const TOKEN: Pt = [196, 640], HIT = 100;
const cLives: Life[] = [
  { path: run([w(195, 420), w(300, 380), w(330, 250), w(330, 120)]), cells: [[300, 380]] },
  { path: run([w(330, 120), w(200, 180), w(190, 330), w(60, 200), w(50, 420), w(150, 540)]), cells: [[60, 200]] },
  // The long, untidy one: it is everywhere.
  { path: run([w(150, 540), w(60, 600), w(90, 700), w(250, 700), w(350, 640), w(330, 560), w(170, 560), w(170, 400), w(250, 330), w(170, 230), w(60, 150), w(200, 90), w(350, 180), w(350, 400), w(200, 420), w(60, 480)]), cells: [[60, 600]] },
  { path: run([w(60, 480), w(50, 330), w(60, 120), w(180, 70)]), cells: [[50, 330]] },
];
const cMeet = cLives[2]!.path[HIT - 1]!;
const cIn = run([w(330, 740), w(270, 690), w(...TOKEN), w(150, 610)]);
const cMe: Life = { cells: [[330, 740], [250, 180], [330, 330]], path: [] };
{
  // Off for the pick-up, a wait for it to come round, then straight at it.
  const lead = [...run([w(180, 70), w(180, 70)]).slice(0, 1)], a = cIn, n = HIT - a.length, z = a.at(-1)!;
  const to = run([w(...z), w(cMeet[0] + 0, cMeet[1])]).slice(1), wait = Math.max(0, n - to.length);
  cMe.path = [...lead.slice(1), ...a, ...Array.from({ length: wait }, () => z), ...to, ...run([w(...cMeet), w(250, 566), w(176, 500), w(172, 410), w(195, 300), w(250, 180), w(330, 200), w(330, 330)]).slice(1)];
}
const CSTART = 6, cHit = (HIT - 1 - CSTART) / 60, cTook = cMe.path.findIndex((p) => Math.hypot(p[0] - TOKEN[0], p[1] - TOKEN[1]) < 28) + 1;
cLives.push(cMe);
const cN = (t: number) => { const n = CSTART + t * 60; return n < HIT ? n : n < HIT + 9 ? HIT + (n - HIT) * 0.25 : n - 6.75; };
function token(c: C, x: number, y: number, t: number) {
  c.save(); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(x, y, 0, x, y, 46); g.addColorStop(0, rgba("#FFC94A", 0.6)); g.addColorStop(1, rgba("#FFC94A", 0)); c.fillStyle = g; c.fillRect(x - 46, y - 46, 92, 92); c.restore();
  c.save(); c.fillStyle = "rgba(0,2,16,.45)"; c.beginPath(); c.ellipse(x, y + 14, 14, 5, 0, 0, 7); c.fill(); R.paintShield(c, x, y - 2 + Math.sin(t * 4) * 1.5, 36, true); c.restore();
}
/** The ghost he let go: every step of its run lit once, then eaten away from the place he met it. */
function erased(c: C, t: number) {
  const age = t - cHit; if (age < 0 || age > 1.5) return;
  const p = cLives[2]!.path, out = ease(age, 0, 0.18), eat = ease(age, 0.28, 1.35) * Math.max(HIT, p.length - HIT), far2 = out * p.length;
  c.save(); c.globalCompositeOperation = "lighter"; c.lineCap = "round";
  for (const [wd, col, a] of [[9, "#46F6D6", 0.22], [2.4, "#CFFFF4", 0.95]] as const) { c.lineWidth = wd; c.strokeStyle = rgba(col, a); for (const d of [-1, 1]) { c.beginPath(); let go = false; for (let i = HIT + d * Math.ceil(eat); i >= 0 && i < p.length && Math.abs(i - HIT) < far2; i += d) { if (go) c.lineTo(...p[i]!); else c.moveTo(...p[i]!); go = true; } c.stroke(); } }
  if (age > 0.28) for (const d of [-1, 1]) { const e = HIT + d * Math.ceil(eat); if (e >= 0 && e < p.length) { const q = p[e]!; L.sparks(c, q[0], q[1], 12, 26, 0.45, [160, 255, 236], 0.9, 3 + d, 1.6); } }
  c.restore();
}
/** The shield round him: a round of gold glass. */
function bubble(c: C, x: number, y: number, t: number, k: number) {
  if (k <= 0) return;
  c.save(); c.globalAlpha = k; const r = 25 + Math.sin(t * 9) * 0.6, g = c.createRadialGradient(x - 8, y - 10, 4, x, y, r); g.addColorStop(0, "rgba(255,244,205,.30)"); g.addColorStop(0.65, "rgba(255,201,74,.06)"); g.addColorStop(1, "rgba(255,201,74,.42)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.lineWidth = 2.4; c.strokeStyle = "#FFE7A6"; c.shadowColor = "#FFC94A"; c.shadowBlur = 12; c.stroke(); c.shadowBlur = 0; c.beginPath(); c.arc(x, y, r - 5, 3.6, 4.6); c.lineWidth = 3; c.lineCap = "round"; c.strokeStyle = "rgba(255,255,255,.75)"; c.stroke(); c.restore();
}

export default [
  {
    id: "a", secs: aEnd2 + 0.6, stills: [0.12, 0.95, aEnd1 + 0.62, aEnd1 + 1.28, aEnd1 + 1.95, aEnd2 + 0.16], settle: 60, tick: (t) => 900 + t * 60,
    edit(s, t) { const { life, lt } = aNow(t); put(s, { walls: aWalls, lives: aLives, life, lt, count: [0, 4, 6, 9][life]!, shields: 4, tick: 900 + Math.round(t * 60), next: aLives[life + 1]?.cells ?? [[70, 480], [300, 480]] }); if (life === 3 && lt < 40) s.moments = s.moments.map((m: any) => ({ ...m, t: s.tick - Math.round((t - aEnd2) * 60) })); },
    hooks: withFloor(aFloor),
    art(g, t) { const { life, lt } = aNow(t), p = life === 3 ? aLives[2]!.path : aLives[life]!.path; thumb(g, aLives[life === 1 ? 1 : 2]!.path[0]!, life === 1 ? [150, 720] : [262, 776], p, life === 3 ? p.length - 4 : Math.round(lt), life !== 3); },
  },
  {
    id: "b", secs: 3.1, stills: [0.12, 0.85, 1.25, 1.65, 2.1, 2.72], settle: 60, tick: (t) => 1300 + t * 60,
    edit(s, t) { put(s, { walls: bWalls, lives: bLives, life: 3, lt: 2 + t * 60, count: 12, shields: 4, tick: 1300 + Math.round(t * 60), next: [[120, 480], [180, 90], [340, 640], [40, 130]] }); },
    hooks: withFloor(stream),
    art(g, t) { thumb(g, bMe.path[0]!, [290, 740], bMe.path, Math.round(2 + t * 60)); },
  },
  {
    id: "c", secs: 4.2, stills: [0.15, cTook / 60 + 0.05, cHit - 0.16, cHit + 0.13, cHit + 0.75, 3.9], settle: 60, tick: (t) => 900 + t * 60,
    edit(s, t) {
      const n = cN(t), hit = t >= cHit, tick = 1900 + Math.round(t * 60);
      put(s, { walls: cWalls, lives: cLives, life: 4, lt: n, count: 16, shields: 3, tick, burnt: [0, 0, hit ? 1 : 0, 0], next: [[80, 560], [200, 250], [320, 600], [120, 120]], cover: Math.max(0, 14 - Math.round(n)) });
      if (hit && t < cHit + 0.8) s.moments.push({ t: tick - Math.round((t - cHit) * 60), k: "touch", x: cMeet[0] * U, y: cMeet[1] * U, n: 2 });
    },
    hooks: { ...withFloor((c, s, t) => { if (s.lt < cTook) token(c, ...TOKEN, t); erased(c, t); }),
      "pastlives.paintMoments": (orig, a, t) => { const [c, s] = a, x = s.x / U, y = s.y / U, age = t - cHit; orig(...a);
        if (age >= 0 && age < 0.55) { c.save(); c.globalAlpha = 1 - ease(age, 0.25, 0.55); R.paintShattered(c, cMeet[0], cMeet[1], -0.4, 2, clamp(age / 0.5) * 1.5, 3); c.restore(); }
        const have = ease(s.lt, cTook, cTook + 6); if (age < 0) bubble(c, x, y, t, have); else if (age < 0.4) { c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < 7; i++) { const q = i * 0.9 + 0.2, r = 25 + 34 * ease(age, 0, 0.4); c.beginPath(); c.arc(x, y, r, q, q + 0.5 * (1 - age / 0.4)); c.lineWidth = 3; c.strokeStyle = rgba("#FFE7A6", 1 - age / 0.4); c.stroke(); } c.restore(); }
      } },
    art(g, t) { thumb(g, cMe.path[0]!, [322, 786], cMe.path, Math.round(cN(t))); },
  },
] satisfies Scene[];
