/* Orbit, look A: from above. Painted worlds, each lit by the one sun; the charge is the light the rocket has laid round its ring. */
import { W, H, TAU, SS, frame, canvas, mount, imgs, header, rng, lerp, clamp, smooth, rgba, glow, sprite, bloom, noise2, field, done } from "./kit.js";
import { planetSprite, sunSprite } from "./planets.js";
if (frame[0] === "b") await import("./orbit3.js"); else {
const A = "./assets/orbit/", I = await imgs(Object.fromEntries(["rocket", "rocket-25", "rocket-win", "rocket-loss", "rock0", "rock1", "rock2"].map((k) => [k, A + k + ".webp"])));
const g = canvas(); mount(g);
const RINGC = { violet: "#a472ff", rose: "#ff6fb0", ice: "#74cfff", terran: "#4fe08a", amber: "#ffb454", lava: "#ff7a3c", moon: "#b9c2e6" };
function space(sun, warm = 1) {
  const { fbm } = noise2(8);
  field(g, (x, y) => {
    const u = x / 240, v = y / 240, w = fbm(u * 1.2 + 4, v * 1.2, 4), n = fbm(u * 1.1 + w * 1.6, v * 1.1 + w * 1.2 + 7, 6), m = fbm(u * 2.6 + 11, v * 2.6 + w, 5), d = Math.hypot(x - sun.x, y - sun.y) / 640, k = Math.pow(1 - smooth(0, 1.15, d), 1.7) * warm;
    const c = smooth(0.46, 0.80, n), f = smooth(0.5, 0.8, m) * c;
    return [7 + c * 20 + f * 14 + k * (96 + c * 70), 9 + c * 20 + f * 14 + k * (38 + c * 30), 24 + c * 46 + f * 18 + k * (26 + c * 6)];
  }, 0.75);
  const r = rng(31); g.save(); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, z = Math.pow(r(), 7), t = r(); g.fillStyle = rgba(t < 0.2 ? "#ffd9b0" : t < 0.5 ? "#bcd2ff" : "#ffffff", 0.18 + r() * 0.6); g.beginPath(); g.arc(x, y, 0.28 + z * 1.0, 0, TAU); g.fill(); }
  g.restore(); for (let i = 0; i < 7; i++) glow(g, r() * W, r() * H, 4 + r() * 6, "#cfe0ff", 0.6, 3);
}
/** A capture ring: a well of light that deepens towards the world, and the line that catches. */
function ring(p, a = 1, on = false) {
  const col = RINGC[p.w]; g.save(); g.globalCompositeOperation = "lighter";
  const gr = g.createRadialGradient(p.x, p.y, p.r * 0.9, p.x, p.y, p.R); gr.addColorStop(0, rgba(col, 0.20 * a)); gr.addColorStop(0.75, rgba(col, 0.045 * a)); gr.addColorStop(0.97, rgba(col, 0.13 * a)); gr.addColorStop(1, rgba(col, 0.20 * a)); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.R, 0, TAU); g.fill();
  for (const [w, k] of [[11, 0.10], [5, 0.22], [1.8, 0.95]]) { g.strokeStyle = rgba(w < 2 ? tint(col, 0.35) : col, k * a * (on ? 1 : 0.85)); g.lineWidth = w; g.beginPath(); g.arc(p.x, p.y, p.R, 0, TAU); g.stroke(); }
  g.restore();
}
const tint = (h, t) => { const n = parseInt(h.slice(1), 16), f = (c) => Math.round(lerp(c, 255, t)); return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, "0")).join(""); };
/** The planet's shadow falling away from the sun through the dust. */
function shade(p, sun, a = 0.4) {
  const d = Math.atan2(p.y - sun.y, p.x - sun.x), L = p.r * 5.2; g.save(); g.translate(p.x, p.y); g.rotate(d); g.filter = `blur(${5 * SS}px)`; const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, `rgba(2,3,10,${a})`); gr.addColorStop(1, "rgba(2,3,10,0)"); g.fillStyle = gr; g.beginPath(); g.moveTo(0, -p.r * 0.97); g.lineTo(L, -p.r * 0.72); g.lineTo(L, p.r * 0.72); g.lineTo(0, p.r * 0.97); g.fill(); g.restore();
}
async function globe(p, sun, o = {}) {
  const half = p.w === "violet" ? 2.35 : 1.42, L = [sun.x - p.x, -(sun.y - p.y)], n = Math.hypot(...L), z = 0.62;
  const s = await planetSprite(p.w, { px: p.r * 2 * half, half, ss: SS * 1.5, sun: [(L[0] / n) * 100, (L[1] / n) * 100, z * 100], turn: p.turn ?? 1.2, axis: p.axis ?? [0.3, 0.9, 0.35], lit: o.lit ?? [1.05, 0.98, 0.88], amb: o.amb ?? "#101a3c", air: o.air });
  g.drawImage(s, p.x - p.r * half, p.y - p.r * half, p.r * 2 * half, p.r * 2 * half);
}
/** The charge: light laid round the ring behind the rocket, from a0 to a1 (clockwise is positive). */
function trail(p, a0, a1, power = 1, cols = ["#ff8a2a", "#ffc861", "#fffbe8"]) {
  const sp = Math.abs(a1 - a0), cw = a1 > a0, st = Math.min(a0, a1); g.save(); g.lineCap = "round";
  for (const [w, c, k, op] of [[22, cols[0], 0.20, "lighter"], [9, cols[0], 0.75, "source-over"], [5.5, cols[1], 0.95, "source-over"], [2.4, cols[2], 1, "source-over"]]) {
    const gr = g.createConicGradient(st, p.x, p.y); for (let i = 0; i <= 24; i++) { const t = i / 24, u = cw ? t : 1 - t; gr.addColorStop((t * sp) / TAU, rgba(c, k * Math.pow(u, 1.3) * power)); }
    g.globalCompositeOperation = op; g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.arc(p.x, p.y, p.R, st, st + sp); g.stroke();
  }
  g.restore();
}
function flame(x, y, ang, len, w, k = 1) {
  g.save(); g.translate(x, y); g.rotate(ang); g.globalCompositeOperation = "lighter";
  for (const [m, l, c, a] of [[1.7, 1.15, "#ff5a1a", 0.45], [1.1, 1, "#ff9a33", 0.8], [0.62, 0.72, "#ffe19a", 1], [0.3, 0.46, "#ffffff", 1]]) { const L = len * l, q = w * m, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, rgba(c, a * k)); gr.addColorStop(0.45, rgba(c, a * k * 0.6)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.filter = `blur(${m * 1.1 * SS}px)`; g.beginPath(); g.moveTo(-q * 0.55, 0); g.bezierCurveTo(-q * 1.05, L * 0.28, -q * 0.32, L * 0.62, 0, L); g.bezierCurveTo(q * 0.32, L * 0.62, q * 1.05, L * 0.28, q * 0.55, 0); g.fill(); }
  g.restore(); glow(g, x, y, w * 3.4, "#ffb050", 0.75 * k);
}
const DEG = Math.PI / 180;
/** The rocket, nose along `deg` (clockwise from up). */
function rocket(im, x, y, deg, size = 92, { fl = 40, k = 1 } = {}) { const a = deg * DEG, b = size * 0.385; if (fl) flame(x - Math.sin(a) * b, y + Math.cos(a) * b, a, fl, size * 0.085, k); sprite(g, I[im], x, y, size, { filter: "brightness(1.12) saturate(1.12) contrast(1.05)" }); }
function rocks(list) { for (const [k, x, y, w, ro, a] of list) { sprite(g, I["rock" + k], x, y, w, { rot: ro, a: a ?? 1, filter: "brightness(1.25) saturate(1.1)" }); } }
function sunAt(s, half = 3.2, o = {}) { const c = sunSprite({ px: s.r * 2 * half, half, ss: Math.min(SS, 2), ...o }); g.save(); g.globalCompositeOperation = o.disc === 0 ? "lighter" : "source-over"; g.drawImage(c, s.x - s.r * half, s.y - s.r * half, s.r * 2 * half, s.r * 2 * half); g.restore(); }
function vig(a = 0.4) { const v = g.createRadialGradient(W / 2, H * 0.46, 250, W / 2, H * 0.5, 540); v.addColorStop(0, "rgba(2,3,12,0)"); v.addColorStop(1, `rgba(2,3,12,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H); }
const at = (p, a) => ({ x: p.x + Math.cos(a) * p.R, y: p.y + Math.sin(a) * p.R });
const FR = {
  async mid() {
    await header({ id: "orbit", name: "Orbit", score: 112, left: 0.44 });
    const sun = { x: 372, y: -44, r: 104 }; space(sun);
    const V = { w: "violet", x: 150, y: 566, r: 53, R: 118, axis: [0.42, 0.86, 0.40], turn: 1.2 }, RO = { w: "rose", x: 284, y: 306, r: 50, R: 88, turn: 0.4 }, IC = { w: "ice", x: 98, y: 140, r: 41, R: 74, turn: 2.0 }, MO = { w: "moon", x: 352, y: 462, r: 15, R: 31, turn: 0.7 };
    sunAt(sun);
    for (const p of [IC, RO, V]) shade(p, sun, 0.55);
    ring(IC, 0.8); ring(RO, 1); ring(MO, 0.8); ring(V, 1, true);
    // The direct way to the ice world runs through the rocks.
    rocks([[0, 70, 352, 34, 0.4], [1, 116, 320, 25, 2], [2, 30, 318, 27, 1], [1, 42, 388, 21, 3], [2, 152, 356, 19, 0.3], [0, 100, 386, 15, 2.2], [1, 12, 362, 17, 0.9], [2, 84, 300, 13, 4], [0, 178, 330, 11, 1]]);
    for (const p of [IC, RO, MO, V]) await globe(p, sun);
    const a1 = 24 * DEG; trail(V, a1 + 5.1, a1, 1); const p = at(V, a1); rocket("rocket-25", p.x, p.y, 25, 98, { fl: 58 });
    vig(0.45);
  },
};
await FR[frame]();
const c = canvas(); c.drawImage(g.canvas, 0, 0, W, H); bloom(g, c.canvas, { blur: 9, a: 0.20, bright: 0.9 });
await done();
}
