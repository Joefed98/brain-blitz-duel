// Shared drawing kit for the Retro mockups, part A. Pictures only: nothing here is imported by the app.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const FONT = "Archivo, sans-serif";

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function hash(x, y, s = 0) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2246822519 | 0)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function noise(seed) {
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(i, j, seed), b = hash(i + 1, j, seed), c = hash(i, j + 1, seed), d = hash(i + 1, j + 1, seed);
    return a + (b - a) * sx + (c - a + (d - c - b + a) * sx) * sy;
  };
}
export function fbm(seed, oct = 4) {
  const n = noise(seed);
  return (x, y) => { let v = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < oct; i++) { v += a * n(x * f + i * 17, y * f + i * 31); t += a; a *= 0.5; f *= 2.03; } return v / t; };
}
const cache = new Map();
export function rgb(c) {
  if (typeof c !== "string") return c;
  let v = cache.get(c);
  if (!v) { v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); cache.set(c, v); }
  return v;
}
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; };
export const css = (c, a = 1) => { const v = rgb(c); return `rgba(${v[0] | 0},${v[1] | 0},${v[2] | 0},${a})`; };
export const ramp = (stops, t) => { t = clamp(t) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(t)); return mix(stops[i], stops[i + 1], t - i); };

export function cv(w, h) { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

/** Soft additive light. */
export function glow(c, x, y, r, col, a = 1, sq = 1) {
  c.save();
  c.globalCompositeOperation = "lighter";
  c.translate(x, y); c.scale(1, sq);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [s, k] of [[0, 1], [0.12, 0.72], [0.28, 0.4], [0.5, 0.16], [0.75, 0.04], [1, 0]]) g.addColorStop(s, css(col, a * k));
  c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r);
  c.restore();
}
/** A neon stroke: wide bloom, colour, white-hot core. */
export function neon(c, path, col, w = 3, { core = "#FFFFFF", a = 1, bloom = 1, cap = "round" } = {}) {
  c.save(); c.lineCap = cap; c.lineJoin = "round";
  c.globalCompositeOperation = "lighter";
  for (const [k, al] of [[6, 0.07], [3.6, 0.13], [2.1, 0.26]]) { c.strokeStyle = css(col, al * a * bloom); c.lineWidth = w * k; c.beginPath(); path(c); c.stroke(); }
  c.globalCompositeOperation = "source-over";
  c.strokeStyle = css(col, a); c.lineWidth = w; c.beginPath(); path(c); c.stroke();
  if (core) { c.strokeStyle = css(core, 0.9 * a); c.lineWidth = w * 0.38; c.beginPath(); path(c); c.stroke(); }
  c.restore();
}
/** Bloom over the whole picture: the bright parts blurred and added back. */
export function bloom(c, r = 10, a = 0.5, cut = 1.6) {
  const s = c.canvas, q = 4, w = Math.ceil(s.width / q), h = Math.ceil(s.height / q);
  const t = cv(w, h), x = t.getContext("2d");
  x.filter = `brightness(0.62) contrast(${cut * 1.5})`; x.drawImage(s, 0, 0, w, h);
  const u = cv(w, h), y = u.getContext("2d"); y.filter = `blur(${(r * 2) / q}px)`; y.drawImage(t, 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "lighter"; c.globalAlpha = a; c.imageSmoothingQuality = "high";
  c.drawImage(u, 0, 0, s.width, s.height); c.restore();
}
export function vignette(c, W, H, a = 0.4, col = "#000000") {
  const g = c.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.45, W / 2, H * 0.48, Math.hypot(W, H) * 0.56);
  g.addColorStop(0, css(col, 0)); g.addColorStop(1, css(col, a)); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
export function stars(c, W, H, n, seed, tones = ["#FFFFFF", "#BFD0FF", "#FFE1C4"], a = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * H, m = r(), s = m > 0.93 ? 1.5 : m > 0.6 ? 1 : 0.6;
    c.globalAlpha = a * (0.25 + 0.7 * r()); c.fillStyle = tones[Math.floor(r() * tones.length)]; c.fillRect(x, y, s, s);
    if (m > 0.965) { c.globalAlpha *= 0.5; c.fillRect(x - 3, y + s / 2 - 0.25, 6 + s, 0.5); c.fillRect(x + s / 2 - 0.25, y - 3, 0.5, 6 + s); glow(c, x + s / 2, y + s / 2, 7, "#9FB8FF", 0.5 * a); }
  }
  c.globalAlpha = 1;
}
/** One LARGE lit piece of a broken thing: a slab with a face, a lit edge and a shaded side. */
export function piece(c, x, y, rot, pts, col, { lit = null, dark = null, depth = 5, rim = 0.8 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot);
  const poly = (dx, dy) => { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a + dx, b + dy) : c.moveTo(a + dx, b + dy))); c.closePath(); };
  const ox = Math.sin(rot) * depth, oy = Math.cos(rot) * depth;
  c.fillStyle = css(dark ?? mix(col, "#05030c", 0.68));
  for (let i = depth; i > 0; i--) { poly((ox * i) / depth, (oy * i) / depth); c.fill(); }
  const ys = pts.map((p) => p[1]), g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
  g.addColorStop(0, css(lit ?? mix(col, "#ffffff", 0.5))); g.addColorStop(0.35, css(col)); g.addColorStop(1, css(mix(col, "#05030c", 0.35)));
  poly(0, 0); c.fillStyle = g; c.fill(); c.strokeStyle = css(mix(col, "#ffffff", 0.75), rim); c.lineWidth = 1.2; c.stroke();
  c.restore();
}
/** A motion trail behind a flying piece. */
export function trail(c, x0, y0, x1, y1, w, col, a = 0.6) {
  c.save(); c.globalCompositeOperation = "lighter";
  const ang = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
  c.translate(x0, y0); c.rotate(ang);
  const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, css(col, 0)); g.addColorStop(1, css(col, a));
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, -w / 2); c.lineTo(L, w / 2); c.closePath(); c.fill(); c.restore();
}
export function shock(c, x, y, r, col, w = 3, a = 1, sq = 1) {
  c.save(); c.translate(x, y); c.scale(1, sq);
  neon(c, (k) => k.arc(0, 0, r, 0, TAU), col, w, { a });
  c.restore();
}

/* ── the pixel buffer (Gold Rush, Touchdown): art pixels lit one by one, then scaled up crisp ── */
export class Pix {
  constructor(w, h) { this.w = Math.ceil(w); this.h = Math.ceil(h); this.d = new Float32Array(this.w * this.h * 3); }
  set(x, y, v, a = 1) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3, d = this.d;
    d[i] += (v[0] - d[i]) * a; d[i + 1] += (v[1] - d[i + 1]) * a; d[i + 2] += (v[2] - d[i + 2]) * a;
  }
  add(x, y, v, k) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = (y * this.w + x) * 3, d = this.d; d[i] += v[0] * k; d[i + 1] += v[1] * k; d[i + 2] += v[2] * k; }
  get(x, y) { const i = ((y | 0) * this.w + (x | 0)) * 3; return [this.d[i], this.d[i + 1], this.d[i + 2]]; }
  /** Draws a sprite (from `sprite`) with an optional light function. */
  blit(s, x, y, { light = null, flip = false, a = 1 } = {}) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const k = (j * s.w + (flip ? s.w - 1 - i : i)) * 4, al = s.d[k + 3]; if (al < 0.5) continue;
      const v = [s.d[k], s.d[k + 1], s.d[k + 2]], l = light ? light(x + i, y + j) : null;
      this.set(x + i, y + j, l ? [v[0] * l[0], v[1] * l[1], v[2] * l[2]] : v, a);
    }
  }
  canvas() {
    const c = cv(this.w, this.h), x = c.getContext("2d"), im = x.createImageData(this.w, this.h), o = im.data, d = this.d;
    for (let i = 0, k = 0; i < d.length; i += 3, k += 4) {
      // A soft shoulder, so hot light rolls to white instead of clipping one channel at a time.
      let r = d[i], g = d[i + 1], b = d[i + 2]; const m = Math.max(r, g, b);
      if (m > 255) { const e = Math.min(1, (m - 255) / 420); r = 255 * (r / m) * (1 - e) + 255 * e; g = 255 * (g / m) * (1 - e) + 255 * e; b = 255 * (b / m) * (1 - e) + 255 * e; }
      o[k] = r; o[k + 1] = g; o[k + 2] = b; o[k + 3] = r < 0 ? 0 : 255;
    }
    x.putImageData(im, 0, 0); return c;
  }
}
/** Vector art drawn large and averaged down to w × h art pixels: a hard outline, shaded inside. */
export function sprite(w, h, draw, ss = 8) {
  const c = cv(w * ss, h * ss), x = c.getContext("2d"); x.scale(ss, ss); draw(x, w, h);
  const im = x.getImageData(0, 0, w * ss, h * ss).data, d = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let q = 0; q < ss; q++) for (let p = 0; p < ss; p++) { const k = ((j * ss + q) * w * ss + i * ss + p) * 4, al = im[k + 3] / 255; r += im[k] * al; g += im[k + 1] * al; b += im[k + 2] * al; a += al; }
    const k = (j * w + i) * 4; if (a > 0) { d[k] = r / a; d[k + 1] = g / a; d[k + 2] = b / a; } d[k + 3] = a / (ss * ss);
  }
  return { w, h, d };
}

/** Today's own RUN BANKED marquee (src/lib/arcade/retroFx.renderer.ts), with the world left lit behind it. */
export function banked(c, W, H, stats, win, y = H * 0.5) {
  window.JOULZ.retroMarquee(c, W, H, "RUN BANKED", stats, 6000, { accent: win ? "#FFD84A" : "#FF3B5C", dim: 0, y });
}
/** The field's own light on a finish: gold or red, rising from the edges, the middle left clear. */
export function edgeLight(c, W, H, col, a = 0.5) {
  c.save(); c.globalCompositeOperation = "lighter";
  for (const [x, y, r] of [[0, H, W * 0.9], [W, H, W * 0.9], [0, 0, W * 0.6], [W, 0, W * 0.6]]) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, css(col, a)); g.addColorStop(0.5, css(col, a * 0.25)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  c.restore();
}
/** Clear glass for a floating control. */
export function glass(c, x, y, r, { tint = "#9FC4FF", a = 1 } = {}) {
  c.save(); c.globalAlpha = a;
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.45, r * 0.1, x, y, r);
  g.addColorStop(0, css(tint, 0.34)); g.addColorStop(0.6, css(tint, 0.14)); g.addColorStop(1, css(tint, 0.26));
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = "rgba(6,6,28,0.42)"; c.fill(); c.fillStyle = g; c.fill();
  c.lineWidth = 1.4; const s = c.createLinearGradient(0, y - r, 0, y + r); s.addColorStop(0, css("#FFFFFF", 0.95)); s.addColorStop(0.5, css(tint, 0.45)); s.addColorStop(1, css(tint, 0.75)); c.strokeStyle = s; c.stroke();
  c.beginPath(); c.ellipse(x, y - r * 0.52, r * 0.62, r * 0.3, 0, 0, TAU); const h = c.createLinearGradient(0, y - r * 0.85, 0, y - r * 0.2); h.addColorStop(0, "rgba(255,255,255,0.36)"); h.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = h; c.fill();
  c.restore();
}
/** A finish word standing in the world: solid cast letters, `w` px wide, foot at `y`. */
export function word(c, W, y, text, w, tone = "gold") {
  const T = tone === "gold" ? { halo: "#FF9A1E", side: ["#B86208", "#4A1E02"], base: "#2A0E02", line: "#FFF6C0", face: ["#FFFCE0", "#FFE25A", "#FFBE1E", "#C8720A", "#F0A01A", "#FFEC8A"] } : { halo: "#FF2E4E", side: ["#8E1030", "#300412"], base: "#1A0208", line: "#FFD0D6", face: ["#FFF0EE", "#FF9AA0", "#FF5A6A", "#B01A38", "#E83A54", "#FFA8AE"] };
  c.save(); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round"; c.font = `900 100px ${FONT}`; const s = (100 * w) / c.measureText(text).width; c.font = `900 ${s}px ${FONT}`; const h = s * 0.7, d = Math.max(3, Math.round(s * 0.11));
  c.save(); c.shadowColor = css(T.base, 0.85); c.shadowBlur = s * 0.45; c.fillStyle = T.base; c.fillText(text, W / 2, y + d); c.restore(); c.save(); c.shadowColor = T.halo; c.shadowBlur = s * 0.6; c.fillStyle = T.halo; c.fillText(text, W / 2, y); c.restore();
  for (let i = d; i > 0; i--) { c.fillStyle = css(mix(T.side[0], T.side[1], i / d)); c.strokeStyle = c.fillStyle; c.lineWidth = s * 0.05; c.strokeText(text, W / 2, y + i); c.fillText(text, W / 2, y + i); }
  c.strokeStyle = T.line; c.lineWidth = s * 0.05; c.strokeText(text, W / 2, y); const g = c.createLinearGradient(0, y - h, 0, y); [0, 0.3, 0.5, 0.53, 0.72, 1].forEach((p, i) => g.addColorStop(p, T.face[i])); c.fillStyle = g; c.fillText(text, W / 2, y); c.restore(); return h;
}
/** A point of light with four long rays: the head of a light that is travelling. */
export function flare(c, x, y, r, col, a = 1) { glow(c, x, y, r * 1.5, col, a); glow(c, x, y, r * 0.5, "#FFFFFF", a); glow(c, x, y, r * 1.9, "#FFFFFF", 0.75 * a, 0.045); c.save(); c.translate(x, y); c.rotate(Math.PI / 2); glow(c, 0, 0, r * 1.6, "#FFFFFF", 0.75 * a, 0.045); c.restore(); }
