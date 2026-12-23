/* Shared drawing kit for the trial mockups: the live header, canvases at 2x, seeded noise, light. Display only. */
export const W = 390, H = 792, HEAD = 52, TAU = Math.PI * 2;
export const q = new URLSearchParams(location.search);
export const frame = q.get("f") ?? "mid";
export const SS = Number(q.get("ss") ?? 2);

/** The phone: 390 x 844, or another size with ?w=&h=. Everything is drawn 390 wide; a smaller phone sees a shorter part of it, `top` px down. */
export const PW = Number(q.get("w") ?? 390), PH = Number(q.get("h") ?? 844), PK = PW / W, VH = PH - HEAD;
document.body.style.width = PW + "px"; document.body.style.height = PH + "px";
export const place = (x, y) => (PH === 844 ? { x, y } : { x: PW - (W - x), y: VH - (H - y) });
export function crop(top) { if (PH === 844) return; const t = Math.max(0, Math.min(H - VH / PK, top)); for (const c of document.querySelectorAll("#world canvas")) { c.style.transformOrigin = "0 0"; c.style.transform = `translateY(${-t * PK}px) scale(${PK})`; } }

const RING = ["#2FBF71", "#8BD86A", "#F2D04B", "#F28C38", "#E5484D"];
/** The live header. `left` is the share of the round left; `secs` replaces the motif in the last ten seconds. */
const CAT = { orbit: "#FF4D4D", swerve: "#FF4D4D", bastion: "#FF4D4D", touchdown: "#36E2F5", bubble: "#8E80FF", kakuro: "#3DDC84" };
export async function header({ id, name, score, left = 1, secs = null }) {
  const svg = await (await fetch(`/docs/design/game-motifs/svg/${id}.svg`)).text();
  const col = secs !== null ? RING[4] : RING[Math.min(3, Math.floor((1 - left) * 4))];
  const r = 20.5, c = TAU * r;
  const el = document.createElement("div");
  el.id = "hd"; el.style.setProperty("--cat", CAT[id]);
  el.innerHTML = `<div class="ring"><svg viewBox="0 0 46 46" fill="none"><circle cx="23" cy="23" r="${r}" stroke="#1E2640" stroke-width="3.4"/><circle cx="23" cy="23" r="${r}" stroke="${col}" stroke-width="3.4" stroke-linecap="${left > 0 ? "round" : "butt"}" stroke-dasharray="${c * left} ${c}" transform="rotate(-90 23 23)"/></svg>${secs !== null ? `<b>${secs}</b>` : `<span class="motif">${svg}</span>`}</div><div class="nm">${name}</div>${score === null ? "" : `<div class="sc">${score}</div>`}<div class="ln"></div><div class="mn"><i></i><i></i><i></i></div>`;
  document.body.append(el);
  const m = el.querySelector(".motif svg");
  if (m) { m.style.width = m.style.height = "28px"; m.style.display = "block"; }
}
export function world() {
  let w = document.getElementById("world");
  if (!w) { w = document.createElement("div"); w.id = "world"; document.body.append(w); }
  return w;
}
export function canvas(w = W, h = H, ss = SS) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * ss); c.height = Math.round(h * ss);
  const g = c.getContext("2d", { colorSpace: "srgb" });
  g.scale(ss, ss);
  g.imageSmoothingQuality = "high";
  g.W = w; g.H = h; g.ss = ss;
  return g;
}
export function mount(g) { world().append(g.canvas); return g; }
export const img = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("image " + src)); i.src = src; });
export async function imgs(map) { const o = {}; await Promise.all(Object.entries(map).map(async ([k, s]) => (o[k] = await img(s)))); return o; }
export function rng(s) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
/** A soft additive light. */
export function glow(g, x, y, r, col, a = 1, power = 2) {
  g.save(); g.globalCompositeOperation = "lighter";
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  for (let i = 0; i <= 10; i++) gr.addColorStop(i / 10, rgba(col, a * Math.pow(1 - i / 10, power)));
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
}
/** Draws a sprite centred at x,y, `w` px wide. */
export function sprite(g, im, x, y, w, { rot = 0, a = 1, h = null, op = null, flip = false, filter = null } = {}) {
  const hh = h ?? (w * im.height) / im.width;
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1); g.globalAlpha *= a; if (op) g.globalCompositeOperation = op; if (filter) g.filter = filter;
  g.drawImage(im, -w / 2, -hh / 2, w, hh); g.restore();
}
/** Bloom: the bright parts of `src` drawn back over `g`, blurred. */
export function bloom(g, src, { blur = 10, a = 0.8, bright = 1 } = {}) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.filter = `blur(${blur * SS}px) brightness(${bright})`;
  g.drawImage(src, 0, 0); g.restore();
}
/* Gradient noise, 0..1 about a half. */
export function noise2(seed) {
  const r = rng(seed), P = new Uint16Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
  for (let i = 0; i < 256; i++) { P[i] = i; const a = r() * TAU; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; }
  for (let i = 0; i < 256; i++) P[i + 256] = P[i];
  const n = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10); const d = (i, j) => { const h = P[(P[(X + i) & 255] + ((Y + j) & 255)) & 511]; return GX[h] * (fx - i) + GY[h] * (fy - j); }; return 0.5 + 0.95 * lerp(lerp(d(0, 0), d(1, 0), u), lerp(d(0, 1), d(1, 1), u), v); };
  const fbm = (x, y, o = 5, l = 2.03, k = 0.5) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); t += a; x = x * l + 17.3; y = y * l + 9.1; a *= k; } return s / t; };
  return { n, fbm };
}
/** Paints a per-pixel field: fn(x, y) → [r,g,b,a] in 0..255 for CSS-pixel x,y, at `scale` samples a px. */
export function field(g, fn, scale = 1) {
  const w = Math.round(g.W * scale), h = Math.round(g.H * scale), c = new OffscreenCanvas(w, h), x = c.getContext("2d"), d = x.createImageData(w, h), r = rng(77);
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const p = fn((i + 0.5) / scale, (j + 0.5) / scale), e = r() - 0.5; d.data[k] = p[0] + e; d.data[k + 1] = p[1] + e; d.data[k + 2] = p[2] + e; d.data[k + 3] = p[3] ?? 255; }
  x.putImageData(d, 0, 0); g.drawImage(c, 0, 0, g.W, g.H);
}
export const done = async () => { await document.fonts.ready; document.body.dataset.ready = "1"; };
