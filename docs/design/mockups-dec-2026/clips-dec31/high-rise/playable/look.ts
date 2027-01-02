// High Rise, playable prototype, in its signed look: the game's own pictures and painters (skyline15Look.renderer.ts), read and not changed.
// look.js beside this file is this one bundled with them: bun bundle.ts.
import { sk15Frame, sk15Cam, sk15Backdrop, sk15Floor, sk15Deck, sk15Steel, sk15Jib, sk15Sock, sk15Cone, sk15Trolley, sk15Street, sk15Dust, sk15Sparks, sk15Haze, SK15_FLOOR as FH, SK15_SOCK_X } from "@/lib/arcade/skyline15Look.renderer";
import { actionGlow, actionImage, preloadActionArt } from "@/lib/arcade/actionArt";
import { hanging, swayOf, windAt } from "./sim.js";
type C = CanvasRenderingContext2D; type Any = any;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a: number, b: number, t: number) => a + (b - a) * t, ease = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, TAU = Math.PI * 2;
const hash = (n: number, k = 0) => { let x = (Math.imul((n | 0) + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b)) >>> 0; x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
export const W = 390;

/* ---- a floor by its weight. Light is a glass box on thin slabs; standard is the signed floor; heavy is stone, with a slab you can see is thick. */
export function body(g: C, i: number, x: number, y: number, w: number, k: number, on = 1) {
  if (w <= 0.5) return;
  if (k === 0) {
    sk15Floor(g, i, x, y, w, on); g.save(); g.globalCompositeOperation = "source-atop"; g.restore(); const q = g.createLinearGradient(x, y, x, y + FH); q.addColorStop(0, "rgba(150,236,255,.62)"); q.addColorStop(0.45, "rgba(96,190,236,.34)"); q.addColorStop(1, "rgba(120,220,255,.56)"); g.fillStyle = q; g.fillRect(x, y + 2.5, w, FH - 5);
    g.save(); g.beginPath(); g.rect(x, y, w, FH); g.clip(); g.fillStyle = "rgba(235,252,255,.34)"; for (let a = -10; a < w + 20; a += 50) { const b = x + a + hash(i, a | 0) * 14; g.beginPath(); g.moveTo(b + 16, y); g.lineTo(b + 27, y); g.lineTo(b + 9, y + FH); g.lineTo(b - 2, y + FH); g.fill(); } g.restore();
    g.fillStyle = "#e9fbff"; g.fillRect(x, y, w, 2); g.fillRect(x, y + FH - 2.4, w, 2.4); g.fillRect(x, y, 1.6, FH); g.fillRect(x + w - 1.6, y, 1.6, FH);
  } else if (k === 1) sk15Floor(g, i, x, y, w, on);
  else {
    sk15Floor(g, i, x, y, w, on); const n = Math.max(1, Math.round(w / 25)), b = w / n, st = (sx: number, sy: number, sw: number, sh: number, c = "#8d7f83") => { g.fillStyle = c; g.fillRect(sx, sy, sw, sh); };
    for (let j = 0; j <= n; j++) { const c = clamp(x + j * b - 4, x, x + w - 8); st(c, y + 6, 8, FH - 15, "#877a80"); st(c, y + 6, 1.6, FH - 15, "#b9aeb0"); st(c + 6.4, y + 6, 1.6, FH - 15, "#574c5c"); }
    st(x, y, w, 8, "#a99da0"); st(x, y, w, 2, "#d8cfcd"); st(x, y + 7, w, 1.4, "#4d4254"); st(x, y + FH - 11, w, 11, "#93868a"); st(x, y + FH - 11, w, 1.8, "#cfc4c3"); st(x, y + FH - 2, w, 2, "#51465a");
    g.fillStyle = "rgba(60,48,66,.55)"; for (let j = 0.5; j < n; j++) g.fillRect(x + j * b + (hash(i, j | 0) - 0.5) * 6, y + FH - 9, 1.2, 7);
  }
}
/** Orange steel under what a narrower floor left open, as the game draws it. */
const steel = (g: C, x: number, y: number, w: number, eye: number) => { if (w < 1.5) return; sk15Deck(g, x, y, w, eye, "#2e1248", "#c0561c"); sk15Steel(g, x, y, w); };
/** A setback: the building steps in. A planted terrace on the old roof round a white stone base for the new one. */
function setback(g: C, f: Any, y: number, eye: number, a: number) {
  const [L, R] = f.set, x = f.x, w = f.w, q = (x0: number, x1: number, s: number) => { if (x1 - x0 < 4) return; g.fillStyle = "#cfd6ea"; g.fillRect(x0, y + FH - 6 * a, x1 - x0, 6 * a); for (let p = x0 + 5; p < x1 - 4; p += 9) { const r = (4 + hash(p | 0, 3) * 3.5) * a; g.fillStyle = hash(p | 0) < 0.5 ? "#2f7a4a" : "#3f9a58"; g.beginPath(); g.arc(p, y + FH - 6 - r * 0.7, r, 0, TAU); g.fill(); g.fillStyle = "rgba(255,232,150,.5)"; g.beginPath(); g.arc(p - r * 0.3, y + FH - 6 - r, r * 0.35, 0, TAU); g.fill(); } void s; };
  g.save(); g.beginPath(); g.rect(-400, y + FH - FH * a - 12, 1200, FH * a + 13); g.clip(); const top = y + FH * (1 - a); sk15Deck(g, x, top, w, eye, "#4b4f82", "#ffffff"); const gr = g.createLinearGradient(0, top, 0, top + FH); gr.addColorStop(0, "#f3f5ff"); gr.addColorStop(1, "#a9b2d2"); g.fillStyle = gr; g.fillRect(x, top, w, FH); g.fillStyle = "#6b7398"; for (let r = 0; r < 4; r++) g.fillRect(x + 5, top + 8 + r * 6, w - 10, 2.6); g.fillStyle = "#fff"; g.fillRect(x, top, w, 2.4); g.restore(); q(L, x, -1); q(x + w, R, 1);
}

/* ---- memory: how the picture leans, climbs and what is in the air. Follow it once a tick. */
export function memory() { return { lean: 0, vel: 0, read: 0, up: 0, tro: 195, sock: 0.22, thud: 0, thudV: 0, dip: 0, puffs: [] as Any[], line: [] as Any[], taps: [] as Any[], last: null as Any, free: null as Any, lampAt: -9, seen: new Set<Any>(), slot: 1, slotAt: -9 }; }
export type Mem = ReturnType<typeof memory>;
export function follow(m: Mem, f: Any) {
  const p = m.last, dt = 1 / 60, top = f.stack.length - 1; if (!p) { m.up = top; m.tro = f.hang?.x ?? 195; } let want = 0, stiff = 60, soft = 9;
  if (f.lean) { const age = (f.t - f.lean.t0) / f.lean.hold; want = f.lean.side * mix(0.011, 0.030, age * age) * clamp(0.75 + Math.abs(f.lean.pull) / 160, 0.75, 1.35); if (age > 0.72) want += Math.sin(f.t * 47) * 0.0014; stiff = 34; soft = 7; } else { stiff = 95; soft = 4.6; }
  m.vel += ((want - m.lean) * stiff - m.vel * soft) * dt; m.lean += m.vel * dt; m.thudV += (-m.thud * 420 - m.thudV * 22) * dt; m.thud += m.thudV * dt; m.up += (top - m.up) * (1 - Math.pow(0.9, 1)); const k = f.hang?.k ?? 1; m.dip += ((f.hang ? [0.6, 2, 4.6][k]! : 0) - m.dip) * 0.12;
  const x = f.hang ? f.hang.x : f.mid + f.dir * 140; m.tro += (x - m.tro) * (f.hang ? 0.45 : f.fly?.t > 0.08 ? 0.2 : 0); // while a floor falls the trolley is already off to fetch the next
  const blow = f.soon ? clamp(f.soon / 210, -0.98, 0.98) : 0.2 * Math.sign(m.sock || 1); m.sock += (blow - m.sock) * 0.1;
  if (f.tap) { m.taps.push({ t: f.t }); if (p?.hang) m.free = { t: f.t, x: p.hang.x, v: p.hang.v }; }
  if (p && f.i !== p.i) m.slotAt = f.t;
  if (f.fly?.land && !p?.fly?.land) { m.thudV += [22, 46, 86][f.fly.k]!; m.puffs.push({ t: f.t, x: f.fly.x - f.fly.w / 2, up: top + 1, s: -1, k: f.fly.k }, { t: f.t, x: f.fly.x + f.fly.w / 2, up: top + 1, s: 1, k: f.fly.k }); }
  if (f.fly?.land && Math.abs(f.fly.v) > 40) m.puffs.push({ t: f.t, x: f.fly.x - (Math.sign(f.fly.v) * f.fly.w) / 2, up: top + 1, s: -Math.sign(f.fly.v), k: -1 });
  if (p && f.stack.length > p.stack.length) { const own = [...f.stack].reverse().find((q: Any) => !q.set), at = f.stack.indexOf(own); if (!f.lean && !(f.level && f.level.t === f.t)) m.line.push({ t: f.t, x: own.x, w: own.w, up: at, big: false }); }
  if (f.level && f.level !== p?.level && f.level.t !== p?.level?.t) { const own = [...f.stack].reverse().find((q: Any) => !q.set); m.line.push({ t: f.t, x: own.x, w: own.w, up: f.stack.indexOf(own), big: true, all: own.roof }); const low = f.stack[f.level.at]; if (low) m.line.push({ t: f.t + 0.06, x: low.x, w: low.w, up: f.level.at, big: true, all: low.roof }); }
  if (p && f.lamps < p.lamps) m.lampAt = f.t; m.last = f; if (m.puffs.length > 60) m.puffs.splice(0, 20);
}
/** The lean seen at floor `n`: the tower bows from the ground, and its roof stays where the crane has it. */
const bow = (m: Mem, n: number, top: number) => { const span = Math.min(9, top), lo = top - span; return m.lean * ease(lo, top, n); };
function place(m: Mem, top: number) { // each floor's own slide and turn, from the roof down
  const out: { dx: number; a: number }[] = []; let dx = 0; for (let n = top; n >= Math.max(0, top - 26); n--) { const a = bow(m, n, top); out[n] = { dx, a }; dx -= a * FH; } return out;
}

export async function ready() { preloadActionArt("skyline"); await document.fonts.load("800 20px Archivo"); for (let i = 0; i < 200; i++) { await new Promise((ok) => setTimeout(ok, 25)); if (actionImage("skyline/rooms") && actionImage("skyline/jib") && actionImage("skyline/lamps3") && actionImage("skyline/trolley") && actionImage("skyline/street") && actionImage("skyline/streetfront") && actionImage("skyline/moon") && actionImage("skyline/city0") && actionImage("skyline/city1") && actionImage("skyline/city2") && actionImage("skyline/brace") && actionImage("skyline/lobby200")) break; } }
export function stage(H: number, ss: number) { const cv = document.createElement("canvas"); cv.width = Math.round(W * ss); cv.height = Math.round(H * ss); return { cv, g: cv.getContext("2d")!, ss, H }; }
/** The run as the picture needs it, `q` of a tick on from the last step. */
export function view(s: Any, q = 0) {
  const dt = q / 60, h = s.fly && s.fly.land === null ? null : hanging(s), fly = s.fly && { ...s.fly, t: s.fly.t + dt, x: s.fly.x + s.fly.v * dt };
  return { t: s.t + dt, i: s.i, ups: s.ups, mid: s.mid, dir: s.dir, roof: s.roof, hang: h && { ...h, x: h.x + h.v * dt, t: s.hangT + dt }, fly, stack: s.stack, lean: s.lean, level: s.level, lamps: s.lamps, pieces: s.pieces.slice(-8), tap: false, wind: windAt(s), soon: windAt(s, s.t + 0.3), sway: swayOf(s, s.t + dt) };
}

export function draw(S: ReturnType<typeof stage>, f: Any, m: Mem, c: Any) {
  const H = S.H, g = S.g, t = f.t, F = sk15Frame({ width: W, height: H } as Any), cam = sk15Cam(F, m.up), top = f.stack.length - 1; g.setTransform(S.ss * F.k, 0, 0, S.ss * F.k, -F.left * F.k * S.ss, 0); g.globalAlpha = 1;
  sk15Backdrop(g, F, { ground: cam.ground, back: 0, z: 1, up: m.up }); const yOf = (n: number) => cam.ground - (n + 1) * FH, eye = cam.eye, roofMid = (f.roof[0] + f.roof[1]) / 2;
  if (f.wind) { g.save(); g.lineCap = "round"; const d = Math.sign(f.wind), a = Math.min(1.5, Math.abs(f.wind) / 130); for (let i = 0; i < 26; i++) { const ph = (hash(i) + t * (0.5 + hash(i, 1) * 0.5) * a) % 1, x = d > 0 ? mix(-90, 470, ph) : mix(470, -90, ph), y = cam.jib + 40 + hash(i, 2) * (cam.roof - cam.jib + 120) + Math.sin(ph * 9 + i) * 5, l = 26 + hash(i, 3) * 60; g.strokeStyle = "#dfe6ff"; g.globalAlpha = Math.min(0.8, 0.42 * a) * Math.sin(Math.PI * ph); g.lineWidth = 1 + hash(i, 4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - (d * l) / 2, y - 3, x - d * l, y); g.stroke(); } g.restore(); }
  sk15Cone(g, m.tro, cam.jib + 22, cam.roof - cam.jib + 22, 1); sk15Street(g, F, cam, 0);
  const P = place(m, top), low = Math.max(0, Math.floor((cam.ground - F.H) / FH) - 1);
  const sw = (n: number) => f.sway * Math.pow(clamp(n / Math.max(1, top)), 1.5); // the whole tower sways from its foot: its roof is where the rules have it
  const at = (n: number, fn: () => void) => { const q = P[n] ?? { dx: 0, a: 0 }; g.save(); g.translate(roofMid + q.dx + sw(n), yOf(n) + FH / 2 + (top - n < 12 ? m.thud * (1 - (top - n) / 12) : 0)); g.rotate(q.a); g.translate(-roofMid, -yOf(n) - FH / 2); fn(); g.restore(); };
  for (let n = low; n <= top; n++) { const b = f.stack[n], y = yOf(n); at(n, () => {
    if (n === 0) { const img = actionImage("skyline/lobby200"); sk15Deck(g, b.x, y, b.w, eye, "#3c3a63", "#aeb4d6"); if (img) g.drawImage(img, b.x - 10, y - 4, b.w + 20, 42); return; }
    if (b.set) return setback(g, b, y, eye, ease(0, 0.4, t - (b.born ?? -9))); const [L, R] = b.roof, open = b.born ? ease(0, 0.2, t - b.born) : 1, wl = (b.x - L) * open, wr = (R - b.x - b.w) * open;
    g.fillStyle = "rgba(20,8,48,.22)"; g.fillRect(b.x, y + FH, b.w, 2.4); sk15Deck(g, b.x, y, b.w, eye, n === top ? ["#2f6c8c", "#34386a", "#5b5162"][b.k]! : "#2b2a56", ["#e9fbff", "#c9cfe8", "#d8cfcd"][b.k]!); g.save(); if (b.off) { g.beginPath(); g.rect(b.x, y - 14, b.w, FH + 14); g.clip(); } body(g, b.i, b.x - (b.off ?? 0), y, b.off ? b.w + b.off : b.w, b.k); g.restore(); const done = ease(1.4, 2.6, m.up - n); // two floors on, the open steel has been walled in and its rooms are lit
    for (const [fx, fw, id] of [[b.x - wl, wl, 300], [b.x + b.w, wr, 600]] as const) { if (done < 1) steel(g, fx, y, fw, eye); if (done > 0 && fw > 1.5) { g.save(); g.globalAlpha = done; sk15Deck(g, fx, y, fw, eye, "#2b2a56", "#c9cfe8"); sk15Floor(g, id + n, fx, y, fw, done); g.restore(); } }
    if (b.torn) { const e = b.torn > 0 ? R : L; g.fillStyle = "#1a1030"; for (let j = 0; j < 6; j++) { const d = 2 + hash(b.i, j) * 7; g.beginPath(); g.moveTo(e, y + j * 6); g.lineTo(e - b.torn * d, y + j * 6 + 3); g.lineTo(e, y + j * 6 + 6); g.fill(); } }
  }); }
  if (f.lean) { // the strain where it hangs over: the join opens, sparks and dust run out of it. No meter.
    const age = (t - f.lean.t0) / f.lean.hold, n = f.lean.at, b = f.stack[n]; if (b) at(n, () => { const x = f.lean.side > 0 ? f.lean.base[1] : f.lean.base[0], y = yOf(n) + FH, len = f.lean.over.at(-1); g.save(); g.lineCap = "round"; g.lineJoin = "round"; const grow = ease(0.1, 1, age); for (let j = 0; j < 3; j++) { g.strokeStyle = j ? "rgba(20,8,34,.85)" : "rgba(20,8,34,.95)"; g.lineWidth = 2.6 - j * 0.6; g.beginPath(); let px = x + (j - 1) * 7, py = y; g.moveTo(px, py); for (let q = 0; q < 5 * grow * (j ? 0.7 : 1.15); q++) { px += (hash(b.i, q + j * 9) - 0.5) * 11; py -= 7; g.lineTo(px, py); } g.stroke(); } g.restore(); actionGlow(g, x, y, 16 + 26 * age, "#ff7a2a", 0.35 + 0.6 * age); for (let q = 0; q < 3; q++) { const per = mix(0.6, 0.22, age), ph = t + q * per * 0.37, k = Math.floor(ph / per); if (hash(k, q) < 0.35 + age * 0.6) sk15Sparks(g, x, y, ph % per, k * 7 + q, 3 + ((age * 6) | 0), 60 + 80 * age, "#ffb060", 0.1); } void len; }); }
  const fly = f.fly; if (fly) { const T = fly.land === null ? clamp(fly.t / 0.28) : 1, y = yOf(top + 1) - (1 - T * T) * cam.hang, x = fly.x - fly.w / 2, tilt = fly.land === null ? clamp(fly.v / 300, -1, 1) * -0.05 * Math.sin(Math.PI * T) : m.lean;
    g.save(); if (fly.land !== null) g.translate(f.sway, 0); if (fly.land !== null) { g.fillStyle = "rgba(255,220,150,.9)"; for (let j = 0; j < 1; j++) actionGlow(g, fly.x + (Math.sign(fly.v) * fly.w) / 2, y + FH, 20, "#ffc070", clamp(Math.abs(fly.v) / 160) * 0.8); if (Math.abs(fly.v) > 45) sk15Sparks(g, fly.x - (Math.sign(fly.v) * fly.w) / 2, y + FH, (t * 4) % 0.3, (t * 20) | 0, 6, 100, "#ffd98a", 0.2); }
    g.save(); g.translate(fly.land === null ? fly.x : roofMid, y + FH / 2 + (fly.land === null ? 0 : m.thud)); g.rotate(tilt); g.translate(-(fly.land === null ? fly.x : roofMid), -y - FH / 2); sk15Deck(g, x, y, fly.w, eye, ["#7fc6e0", "#82849a", "#9a8f92"][fly.k]!, "#eef4ff"); body(g, fly.i, x, y, fly.w, fly.k); g.restore(); g.restore(); }
  g.save(); g.translate(f.sway, 0);
  for (const p of f.pieces) { const a = t - p.at; if (a < 0 || a > 1.7) continue; const y0 = yOf(p.up), y = y0 + FH / 2 + 40 * a + 640 * a * a, x = p.x + p.w / 2 + p.dir * (p.lost ? 60 : 34) * a, turn = p.dir * (a * 1.5 + a * a * 1.3); g.save(); g.translate(x, y); g.rotate(turn); sk15Deck(g, -p.w / 2, -FH / 2, p.w, -FH / 2 - 130, "#4b5282", "#c9d1ea"); body(g, p.i, -p.w / 2, -FH / 2, p.w, p.k, clamp(1 - a * 2)); g.restore(); if (!p.lost) { const ex = p.dir > 0 ? p.x : p.x + p.w; sk15Sparks(g, ex, y0 + FH / 2, a, p.i, 12, 150, "#ffcf9a", 0.3); sk15Dust(g, ex + p.dir * a * 30, y0 + FH * 0.7 + a * 60, 26 + a * 60, 0.55 * (1 - a / 0.8), p.i); } }
  g.restore(); sk15Street(g, F, cam, 0, true); g.save(); g.translate(f.sway, 0);
  for (const q of m.puffs) { const a = t - q.t; if (a < 0 || a > 0.6) continue; const y = yOf(q.up) + FH, big = q.k < 0 ? 0.45 : [0.6, 1, 1.7][q.k]!; sk15Dust(g, q.x + q.s * (3 + a * 30 * big), y - 2, (13 + a * 34) * big, 0.42 * (1 - a / 0.6), (q.x * 7) | 0); }
  for (const q of m.line) { const a = (t - q.t) / (q.big ? 0.8 : 0.45); if (a < 0 || a > 1) continue; const y = yOf(q.up) + FH, [l, r] = q.big ? q.all : [q.x, q.x + q.w]; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - a; g.fillStyle = "#ffe39a"; const h = q.big ? 4 : 2.4; g.fillRect(l, y - h / 2, r - l, h); if (q.big) { g.globalAlpha = 0.35 * (1 - a); g.fillRect(l, y - FH, r - l, FH); } g.restore(); for (const e of [l, r]) { actionGlow(g, e, y, q.big ? 52 : 26, "#ffd070", (q.big ? 0.95 : 0.6) * (1 - a)); sk15Sparks(g, e, y, t - q.t, (e * 3) | 0, q.big ? 14 : 5, q.big ? 170 : 110); } }
  g.restore();
  // the crane
  const jib = cam.jib + m.dip, h = f.hang, lower = h ? ease(0, 0.24, h.t) : 1;
  const rig = (k: number, x: number, foot: number, w: number, tilt: number) => { const mid = x, hook = foot - FH - 37, n = [1, 2, 4][k]!, bar = Math.min(w * 0.62, 110); g.strokeStyle = k === 2 ? "rgba(214,208,232,.95)" : "rgba(196,190,222,.8)"; g.lineWidth = [1, 1.3, 2.2][k]!; g.beginPath(); for (let j = 0; j < n; j++) { const s = (j - (n - 1) / 2) * (k === 2 ? 5.5 : 7); g.moveTo(m.tro + s, jib + 22); g.lineTo(mid + s, hook - 11); } g.stroke(); g.save(); g.translate(mid, hook); g.rotate(tilt); const big = k === 2 ? 1.45 : k === 0 ? 0.8 : 1; g.fillStyle = "#ffb545"; g.beginPath(); g.roundRect(-7.5 * big, -12 * big, 15 * big, 9 * big, 2); g.fill(); g.fillStyle = "#f0a02c"; g.fillRect(-bar / 2, -2 * big, bar, 4 * big); g.fillStyle = "#ffc765"; g.fillRect(-bar / 2, -2 * big, bar, 1.5 * big); g.strokeStyle = "rgba(222,218,240,.9)"; g.lineWidth = [0.9, 1.1, 2][k]!; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * (bar / 2 - 2), 2); g.lineTo(d * Math.max(1, w / 2 - 4), foot - FH - hook); if (k === 2) { g.moveTo(d * (bar / 2 - 2), 2); g.lineTo(d * w * 0.22, foot - FH - hook); } } g.stroke(); g.restore(); };
  if (h) { const foot = mix(Math.min(jib + 158, cam.roof - cam.hang), cam.roof - cam.hang, lower), tilt = clamp(h.v / 300, -1, 1) * -0.045; rig(h.k, h.x, foot, h.w, tilt); g.save(); g.translate(h.x, foot - FH - 37); g.rotate(tilt); g.translate(-h.x, -(foot - FH - 37)); sk15Deck(g, h.x - h.w / 2, foot - FH, h.w, eye, ["#7fc6e0", "#82849a", "#9a8f92"][h.k]!, "#eef4ff"); body(g, f.i, h.x - h.w / 2, foot - FH, h.w, h.k); g.restore(); }
  else if (m.free) { const a = t - m.free.t, x = m.free.x + m.free.v * 0.35 * Math.sin(Math.min(a, 1) * 3) , y = cam.roof - cam.hang - FH - 37 - 60 * ease(0, 0.4, a); g.strokeStyle = "rgba(196,190,222,.8)"; g.lineWidth = 1.2; g.beginPath(); for (const s of [-3.5, 3.5]) { g.moveTo(m.tro + s, jib + 22); g.lineTo(x + s, y - 11); } g.stroke(); g.save(); g.translate(x, y); g.rotate(Math.sin(a * 7) * 0.12); g.fillStyle = "#ffb545"; g.fillRect(-7.5, -12, 15, 8); g.fillStyle = "#f0a02c"; g.fillRect(-46, -2, 92, 4); g.restore(); }
  // the next two, small, on their own cables: how wide, and how heavy
  { const s = 1 - ease(0, 0.3, t - m.slotAt); let x = 14; for (let n = 1; n <= 2; n++) { const q = c.floors[f.i + n], w = q.w * 0.34, xx = x + (n === 1 ? s * (w + 10) : 0), foot = jib + 9 + 57 * (n === 2 ? 1 - s * 0.7 : 1); g.save(); g.globalAlpha = n === 2 ? 1 - s : 1; g.strokeStyle = "rgba(200,194,224,.75)"; g.lineWidth = [0.7, 1, 2][q.k]!; g.beginPath(); for (const d of q.k === 2 ? [-0.4, -0.14, 0.14, 0.4] : [-0.4, 0.4]) { g.moveTo(xx + w * (0.5 + d), jib + 9); g.lineTo(xx + w * (0.5 + d), foot - 12); } g.stroke(); g.translate(xx, foot - FH * 0.34); g.scale(0.34, 0.34); body(g, f.i + n, 0, 0, q.w, q.k); g.restore(); x += w + 12; } }
  sk15Trolley(g, m.tro, jib, 1); sk15Sock(g, SK15_SOCK_X, cam.jib - 8, m.sock, t); const age = (t - m.lampAt) * 60; sk15Jib(g, F, cam.jib, f.lamps + (age < 34 ? [1, 0.2, 1, 0.9, 0.1, 0.7, 0.3, 0.05][Math.floor(age / 4.3)] ?? 0 : 0)); sk15Haze(g, F, cam);
  for (const q of m.taps) { const a = t - q.t; if (a < 0 || a > 0.3 || q.x === undefined) continue; g.save(); g.globalAlpha = 0.6 * (1 - a / 0.3); g.lineWidth = 2; g.strokeStyle = "#fff"; g.beginPath(); g.arc(q.x / F.k + F.left, q.y / F.k, 22 + a * 90, 0, TAU); g.stroke(); g.restore(); }
}
