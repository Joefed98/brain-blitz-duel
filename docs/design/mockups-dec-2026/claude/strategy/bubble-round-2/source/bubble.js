/* Coral Pop round 2: the trial's screen (water, far reef, sand, corals, launcher and power bars, red rope: its own code, unchanged)
   with twisted coral roots after Codex's, and two bubble styles for Joe's pick: A hangs on the left, B on the right. */
import { W, H, TAU, SS, frame, canvas, mount, imgs, header, rng, lerp, clamp, smooth, rgba, glow, bloom, noise2, field, done } from "./kit.js";
const KIND = { C: "crab", T: "starfish", F: "fish", J: "jellyfish", S: "shell", X: "chest" };
const N = ["chest", "launcher", "rock", "coral-pink", "coral-orange", "coral-violet", "coral-teal", "tubes", "fan", "roots", ...["a", "b"].flatMap((s) => Object.values(KIND).map((k) => `${s}-${k}`))];
const I = await imgs(Object.fromEntries(N.map((k) => [k, `./assets/${k}.webp`])));
const RIM = { C: "#ff9a92", T: "#fff0a0", F: "#a4ffd0", J: "#aadcff", S: "#e8c4ff", X: "#ffe6b0" }, D = 38.9, R = 19.2;
const g = canvas(), { fbm } = noise2(5); mount(g);
const at = (r, c, y0 = 104) => [20 + (c + (r % 2 ? 0.5 : 0)) * D, y0 + r * 33.7];
/** The water: bright at the surface, deep blue below, broken by slow shafts. */
function water({ sun = 1, sy = 0 } = {}) {
  field(g, (x, y) => { const t = clamp(y / H), q = Math.hypot((x - 120) / 260, (y + 60) / 420), s = Math.exp(-q * q * 1.6) * sun; const a = [4, 34, 84], b = [8, 92, 150], c = [70, 200, 232], k = smooth(0, 0.75, t), n = (fbm(x / 130, y / 190, 3) - 0.5) * 0.12; return [0, 1, 2].map((i) => lerp(lerp(b[i], a[i], k), c[i], clamp(s * 0.75 + n * (1 - k)))); }, 2);
  g.save(); g.globalCompositeOperation = "screen"; g.filter = `blur(${7 * SS}px)`; for (const [x, w, d, a] of [[30, 26, 150, 0.30], [92, 14, 190, 0.20], [150, 40, 250, 0.26], [236, 18, 250, 0.16], [300, 34, 320, 0.17], [372, 16, 340, 0.12]]) { const gr = g.createLinearGradient(0, -20, 0, 640); gr.addColorStop(0, rgba("#d8fbff", a * sun)); gr.addColorStop(0.5, rgba("#8fe6ff", a * 0.45 * sun)); gr.addColorStop(1, rgba("#5fd0ff", 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w, -20); g.lineTo(x + w, -20); g.lineTo(x + d + w * 2.6, 640); g.lineTo(x + d - w * 1.6, 640); g.fill(); } g.restore(); void sy;
}
const HZ = 604, tint = (k, x, y, w, o) => { const im = I[k], h = (w * im.height) / im.width; const c = canvas(w, h, SS); c.drawImage(im, 0, 0, w, h); c.globalCompositeOperation = "source-atop"; c.fillStyle = o.tint; c.globalAlpha = o.k; c.fillRect(0, 0, w, h); g.save(); g.globalAlpha = o.a ?? 1; if (o.blur) g.filter = `blur(${o.blur * SS}px)`; g.translate(x, y); if (o.flip) g.scale(-1, 1); g.drawImage(c.canvas, -w / 2, -h, w, h); g.restore(); };
/** Far reef: soft shapes in the haze, so it never fights the play. */
function far(dy = 0) { for (const [k, x, y, w, f] of [["fan", 40, 640, 150, 0], ["coral-teal", 342, 650, 170, 1], ["rock", 96, 672, 230, 0], ["rock", 318, 672, 250, 1], ["coral-violet", 196, 652, 120, 0], ["tubes", 262, 652, 80, 0]]) tint(k, x, y + dy, w, { tint: "#0d5f98", k: 0.86, blur: 2.2, a: 0.75, flip: f }); }
/** The sand, rippled and lit from the surface. */
function sand(y0 = 700) {
  const c = canvas(W, H - y0 + 30, SS), hh = H - y0 + 30; field(c, (x, y) => { const e = 12 + (fbm(x / 90, 3, 3) - 0.5) * 26; if (y < e) return [0, 0, 0, 0]; const p = (y + 26) / 60, w = fbm((x - 195) / p / 46 + 7, y / 26, 3), rp = Math.sin((y / p) * 0.9 + w * 9 + (x / p) * 0.045), l = clamp(0.44 + rp * 0.11 + (fbm(x / 5, y / 4, 2) - 0.5) * 0.12 + Math.exp(-(((x - 195) / 170) ** 2)) * 0.18 - (y / hh) * 0.20), a = [18, 58, 92], b = [236, 206, 150]; return [0, 1, 2].map((i) => lerp(a[i], b[i], l)).concat(255 * smooth(e, e + 1.2, y)); }, 1); g.drawImage(c.canvas, 0, y0 - 30 + 30 - 12, W, hh);
}
const shade = (x, y, w, h, a = 0.45) => { g.save(); g.translate(x, y); g.scale(1, h / w); const r = g.createRadialGradient(0, 0, 0, 0, 0, w); r.addColorStop(0, `rgba(2,20,44,${a})`); r.addColorStop(1, "rgba(2,20,44,0)"); g.fillStyle = r; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill(); g.restore(); };
const put = (k, x, y, w, o = {}) => { const im = I[k], h = (w * im.height) / im.width; shade(x, y - 3, w * 0.5, 9, 0.5); g.save(); g.translate(x, y); if (o.flip) g.scale(-1, 1); if (o.rot) g.rotate(o.rot); if (o.f) g.filter = o.f; g.drawImage(im, -w / 2, -h, w, h); g.restore(); };
/** Near corals framing the launcher, below the danger line. */
function near(l = 1) { const f = `brightness(${0.94 * l}) saturate(1.05)`; put("rock", 40, 752, 170, { f }); put("rock", 356, 752, 170, { f, flip: 1 }); put("fan", 24, 716, 104, { f }); put("coral-violet", 366, 726, 116, { f, flip: 1 }); put("tubes", 78, 738, 62, { f }); put("coral-orange", 332, 760, 96, { f, flip: 1 }); put("coral-pink", 32, 774, 104, { f }); put("coral-teal", 372, 790, 78, { f }); }
const air = (x, y, r, a = 1) => { g.save(); g.globalAlpha = a; const q = g.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.3, x, y, r); q.addColorStop(0, "rgba(180,240,255,0.05)"); q.addColorStop(0.8, "rgba(180,240,255,0.18)"); q.addColorStop(1, "rgba(230,252,255,0.75)"); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.9)"; g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.15, -0.6, 0, TAU); g.fill(); g.restore(); };
function bubbles(n, seed, y0 = 60, y1 = 640) { const r = rng(seed); for (let i = 0; i < n; i++) air(r() * W, lerp(y0, y1, r()), 1 + r() * r() * 4.5, 0.6); }
/** The rope: the line the reef must not reach. */
function rope(y = 566, hot = 0) { g.save(); const Y = (x) => y + Math.sin((x / W) * Math.PI) * 5; for (const [c, w, d] of [["rgba(2,20,40,0.45)", 5, 2], ["#a3543a", 4, 0], ["#ffb08a", 1.5, -0.9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = -4; x <= W + 4; x += 6) g.lineTo(x, Y(x) + d); g.stroke(); } g.strokeStyle = "rgba(90,24,20,0.8)"; g.lineWidth = 1; for (let x = 0; x < W; x += 6) { g.beginPath(); g.moveTo(x, Y(x) - 1.8); g.lineTo(x + 3, Y(x) + 1.8); g.stroke(); } for (let x = 24; x < W; x += 57) { const q = g.createRadialGradient(x - 2.5, Y(x) - 3, 0.5, x, Y(x), 7.5); q.addColorStop(0, "#ffd9c8"); q.addColorStop(0.4, hot ? "#ff5a3c" : "#ff5244"); q.addColorStop(1, "#8a1420"); if (hot) glow(g, x, Y(x), 26, "#ff4a30", 0.8); g.fillStyle = q; g.beginPath(); g.ellipse(x, Y(x), 7.5, 6.6, 0, 0, TAU); g.fill(); } g.restore(); }
const LX = 195, LY = 690;
/** One bubble. `s` is its style: "a" clear glass with the creature inside, "b" solid colour with the creature raised on it.
    The light on the glass is drawn here, so it stays crisp at any size. */
function ball(k, x, y, { r = R, s = "a", lit = 0, a = 1 } = {}) {
  if (lit) glow(g, x, y, r * 1.9, "#fff2c0", 0.55 * lit);
  g.save(); g.globalAlpha = a; g.translate(x, y); g.drawImage(I[`${s}-${KIND[k]}`], -r * 1.06, -r * 1.06, r * 2.12, r * 2.12);
  g.globalCompositeOperation = "screen"; g.lineCap = "round";
  const spot = (cx, cy, rx, ry, rot, o) => { g.save(); g.translate(cx * r, cy * r); g.rotate(rot); g.scale(rx * r, ry * r); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,255,255,${o})`); q.addColorStop(0.62, `rgba(255,255,255,${o * 0.86})`); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
  // The light leaving the glass low on the far side: a crescent, fine at both ends.
  const low = (rr, w, mid, half, o) => { g.save(); g.rotate(mid); const n = 24, e = [...Array(n + 1)].map((_, i) => (i / n) * 2 - 1); g.beginPath(); for (const t of e) g.lineTo(Math.cos(t * half) * r * rr, Math.sin(t * half) * r * rr); for (const t of e.reverse()) { const q = r * (rr - w * (1 - t * t)); g.lineTo(Math.cos(t * half) * q, Math.sin(t * half) * q); } g.closePath(); g.fillStyle = rgba(RIM[k], o); g.fill(); g.restore(); };
  if (s === "a") {
    // The sky's window across the top of the glass, its bright spot, and the light coming out low on the far side.
    g.save(); g.beginPath(); g.arc(0, 0, r * 0.93, 0, TAU); g.clip(); const q = g.createLinearGradient(0, -r * 0.93, 0, -r * 0.12); q.addColorStop(0, "rgba(255,255,255,0.62)"); q.addColorStop(0.55, "rgba(255,255,255,0.20)"); q.addColorStop(1, "rgba(255,255,255,0.02)"); g.fillStyle = q; g.beginPath(); g.ellipse(0, -r * 0.52, r * 0.78, r * 0.42, 0, 0, TAU); g.fill(); g.restore();
    spot(-0.44, -0.62, 0.27, 0.13, -0.62, 1); spot(-0.73, -0.33, 0.085, 0.07, 0, 0.95); low(0.90, 0.13, 1.08, 0.95, 0.95); spot(0.66, -0.02, 0.05, 0.09, 0, 0.7);
    g.strokeStyle = rgba(RIM[k], 0.42); g.lineWidth = r * 0.035; g.beginPath(); g.arc(0, 0, r * 0.97, 0, TAU); g.stroke();
  } else {
    // The trial's gloss: one soft sweep over the shoulder and a lit lower edge.
    g.save(); g.beginPath(); g.arc(0, 0, r * 0.95, 0, TAU); g.clip(); spot(-0.34, -0.66, 0.52, 0.26, -0.5, 0.92); g.restore(); low(0.93, 0.12, 1.45, 1.15, 0.95);
  }
  if (lit) { g.globalCompositeOperation = "source-over"; g.strokeStyle = rgba("#fffbe0", 0.95 * lit); g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0, r - 0.4, 0, TAU); g.stroke(); }
  g.restore();
}
/** The launcher: brass, the speed ring sweeping round it, the loaded bubble in it and the next two on its arm. */
function launcher({ load = "C", next = ["J", "T"], speed = 0.62, y = LY, s = ["a", "b"] } = {}) { shade(LX, y + 8, 74, 60, 0.6); g.drawImage(I.launcher, LX - 175 * 0.5 * 1 - 0, y - 80, 260, 160); g.save(); g.lineCap = "round"; const cx = LX, r = 47.8, a0 = -Math.PI * 1.25, a1 = Math.PI * 0.25; const n = 18; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = lerp(a0, a1, t), on = t <= speed, c = t < 0.4 ? "#5ff0ff" : t < 0.75 ? "#ffd95a" : "#ff7a4a"; g.strokeStyle = on ? c : "rgba(150,210,235,0.22)"; g.lineWidth = 4.6; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3)); g.lineTo(cx + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3)); g.stroke(); if (on) glow(g, cx + Math.cos(a) * r, y + Math.sin(a) * r, 9, c, 0.5); } g.restore(); if (load) ball(load, LX, y, { r: 26, s: s[0] }); if (next[0]) ball(next[0], LX + 98, y + 20, { r: 18.5, s: s[1] }); if (next[1]) ball(next[1], LX + 145, y + 30.5, { r: 14.5, s: s[1] }); }
function finish(a = 0.14, v = 0.4) { const c = canvas(); c.drawImage(g.canvas, 0, 0, W, H); bloom(g, c.canvas, { blur: 9, a }); const q = g.createRadialGradient(W / 2, H * 0.42, 250, W / 2, H * 0.45, 580); q.addColorStop(0, "rgba(0,14,40,0)"); q.addColorStop(1, `rgba(0,14,40,${v})`); g.fillStyle = q; g.fillRect(0, 0, W, H); }
const roots = (dy = 0) => { g.save(); g.shadowColor = "rgba(0,20,50,0.55)"; g.shadowBlur = 7 * SS; g.shadowOffsetY = 5 * SS; g.drawImage(I.roots, 0, -500 + dy, 390, 960); g.restore(); };
/** [row, column, creature]. The top four rows of the two sections mirror each other, so the styles are seen like for like. */
const TOP = ["JSFT", "CFTJ", "TXSC", "JTF"], LEFT = [...TOP.flatMap((s, r) => [...s].map((k, c) => [r, c, k])), [4, 1, "C"], [4, 2, "C"], [5, 0, "F"], [5, 1, "X"], [6, 0, "J"], [6, 1, "S"], [6, 2, "X"], [7, 0, "T"], [7, 1, "F"], [8, 1, "S"]];
const RIGHT = [...TOP.flatMap((s, r) => [...s].map((k, c) => [r, (r % 2 ? 8 : 9) - c, k])), [4, 7, "S"], [4, 8, "J"], [5, 6, "F"], [5, 7, "T"], [6, 7, "C"]];
const FR = {
  async mid() {
    await header({ id: "bubble", name: "Coral Pop", score: 74, left: 0.55 }); water(); far(); bubbles(26, 4); sand(); near();
    for (const [x, f] of [[128, 0], [166, 1]]) { glow(g, x, 756, 34, "#ffb84a", 0.35); put("chest", x, 778, 36, { flip: f }); }
    roots(); const ALL = [...LEFT.map((c) => [...c, "a"]), ...RIGHT.map((c) => [...c, "b"])];
    for (const [r, c] of ALL) { const [x, y] = at(r, c); shade(x + 2, y + 5, 22, 22, 0.32); }
    // The two crabs that hold the lower part, and what drops when the third joins them.
    for (const [r, c, k, s] of ALL) { const [x, y] = at(r, c), hold = s === "a" && r === 4, falls = s === "a" && r > 4; if (falls) glow(g, x, y, 34, "#9ff4ff", 0.32); ball(k, x, y, { s, lit: hold ? 1 : 0 }); if (falls) { g.save(); g.strokeStyle = "rgba(214,252,255,0.85)"; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, R - 0.4, 0, TAU); g.stroke(); g.restore(); } }
    const [ex, ey] = at(4, 3), L = Math.hypot(ex - LX, ey - LY); ball("C", ex, ey, { s: "a", a: 0.5 });
    for (let d = 74; d < L - 22; d += 15) { const t = d / L; g.fillStyle = `rgba(255,255,255,${0.96 - t * 0.3})`; g.beginPath(); g.arc(lerp(LX, ex, t), lerp(LY, ey, t), 3.3 - t * 1.1, 0, TAU); g.fill(); }
    rope(); launcher(); finish();
  },
  /** The close-up: each creature in each style, on the same water. */
  async close() {
    await header({ id: "bubble", name: "Coral Pop", score: 74, left: 0.55 }); water({ sun: 0.8 }); g.fillStyle = "rgba(6,50,100,0.35)"; g.fillRect(0, 0, W, H);
    [..."CTFJSX"].forEach((k, i) => ["a", "b"].forEach((s, j) => { const x = 100 + j * 190, y = 53 + i * 98; shade(x + 3, y + 9, 52, 52, 0.4); ball(k, x, y, { r: 45, s }); })); finish(0.08, 0.1);
  },
};
await FR[frame]();
await done();
