// What the 2D game screens are painted with: plain Canvas 2D, the same tools today's renderers use, at two pixels to the point.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const rgba = (h, a) => `rgba(${rgb(h).join()},${a})`;
const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export { hash };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
export const fbm = (x, y, n = 5) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * noise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s; };

export const sheet = (w, h, dpr = 2) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr)); const g = c.getContext("2d"); g.scale(dpr, dpr); g.w = w; g.h = h; return g; };
export const put = (g, src, x, y) => g.drawImage(src.canvas, x, y, src.w, src.h);
export const lin = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [t, c] of stops) q.addColorStop(t, c); return q; };
export const rad = (g, x, y, r0, r1, stops) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); for (const [t, c] of stops) q.addColorStop(t, c); return q; };
/** Light in the air: soft, additive, no edge. */
export const glow = (g, x, y, r, col, a = 1, sx = 1, sy = 1, op = "lighter") => {
  g.save(); g.globalCompositeOperation = op; g.translate(x, y); g.scale(sx, sy);
  g.fillStyle = rad(g, 0, 0, 0, r, [0, 0.12, 0.25, 0.4, 0.6, 0.8, 1].map((t) => [t, rgba(col, a * Math.pow(1 - t, 2.4))]));
  g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
};
export const path = (g, pts, close = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
/** A smooth line through points. */
export const spline = (g, p, start = true) => {
  if (start) { g.beginPath(); g.moveTo(...p[0]); }
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
};
export const at = (p, t) => { const s = clamp(t, 0, 0.99999) * (p.length - 1), i = Math.floor(s), u = s - i, a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };

/**
 * A surface with relief, lit pixel by pixel. sample(x, y, o) fills o.h (height, px), o.r/g/b (0 to 1), o.a, o.s (shine), o.e (own light), o.lr/lg/lb (coloured light that falls on it).
 * lights: {x, y, z, col, k, r} (a lamp reaching r px) or {dir: [x, y, z], col, k}.
 */
export function relief(x0, y0, w, h, sample, lights, amb, dpr = 2) {
  const W = Math.round(w * dpr), H = Math.round(h * dpr), g = sheet(w, h, dpr), im = g.createImageData(W, H), D = im.data;
  const hs = new Float32Array((W + 1) * (H + 1)), px = new Float32Array(W * H * 6), own = new Float32Array(W * H * 3), o = { h: 0, r: 0, g: 0, b: 0, a: 1, s: 0, e: 0, lr: 0, lg: 0, lb: 0 };
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    o.a = 1; o.s = 0; o.e = 0; o.h = 0; o.lr = o.lg = o.lb = 0;
    sample(x0 + (i + 0.5) / dpr, y0 + (j + 0.5) / dpr, o);
    hs[j * (W + 1) + i] = o.h;
    if (i < W && j < H) { px.set([o.r, o.g, o.b, o.a, o.s, o.e], (j * W + i) * 6); own.set([o.lr, o.lg, o.lb], (j * W + i) * 3); }
  }
  const L = lights.map((l) => ({ ...l, c: rgb(l.col).map((v) => (v / 255) * l.k) })), A = rgb(amb[0]).map((v) => (v / 255) * amb[1]);
  for (const l of L) if (l.dir) { const n = Math.hypot(...l.dir); l.d = l.dir.map((v) => v / n); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const q = (j * W + i) * 6;
    if (!px[q + 3]) continue;
    const k = j * (W + 1) + i, nx = (hs[k] - hs[k + 1]) * dpr, ny = (hs[k] - hs[k + W + 1]) * dpr, m = 1 / Math.sqrt(nx * nx + ny * ny + 1), X = x0 + i / dpr, Y = y0 + j / dpr;
    const w = (j * W + i) * 3;
    let r = A[0] + own[w], G = A[1] + own[w + 1], b = A[2] + own[w + 2], sr = 0, sg = 0, sb = 0;
    for (const l of L) {
      let dx, dy, dz, f = 1;
      if (l.d) [dx, dy, dz] = l.d;
      else { dx = l.x - X; dy = l.y - Y; dz = l.z; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > l.r) continue; dx /= d; dy /= d; dz /= d; f = Math.pow(1 - d / l.r, 2); }
      const n = (nx * dx + ny * dy + dz) * m;
      if (n <= 0) continue;
      r += l.c[0] * n * f; G += l.c[1] * n * f; b += l.c[2] * n * f;
      if (px[q + 4]) { const hz = dz + 1, hl = Math.sqrt(dx * dx + dy * dy + hz * hz), sp = Math.pow(Math.max(0, ((nx * dx + ny * dy + hz) * m) / hl), 38) * px[q + 4] * f; sr += l.c[0] * sp; sg += l.c[1] * sp; sb += l.c[2] * sp; }
    }
    const e = px[q + 5], t = (v) => 255 * (v < 0.7 ? v : 0.7 + 0.3 * (1 - Math.exp(-(v - 0.7) / 0.3))); // highlights roll off, never clip
    D[(j * W + i) * 4] = t(px[q] * (r + e) + sr); D[(j * W + i) * 4 + 1] = t(px[q + 1] * (G + e) + sg); D[(j * W + i) * 4 + 2] = t(px[q + 2] * (b + e) + sb); D[(j * W + i) * 4 + 3] = 255 * px[q + 3];
  }
  g.putImageData(im, 0, 0);
  return g;
}
export const relief_ = (g, x, y, ...a) => put(g, relief(x, y, ...a), x, y);

/** The Captain (or a guard) from his own pictures. tall: his standing height in px. on: which anchor sits at x, y. rim: {dir, col, a} the light on his edge. */
export function hero(g, S, name, x, y, { tall = 110, on = "ground", flip = false, rot = 0, rim, warm, alpha = 1, unit = 2.0 } = {}) {
  const im = S.img[name], A = S.anchors[name], k = tall / (unit * 200), p = A[on] ?? on, w = im.width, h = im.height;
  const c = sheet(w * k, h * k, 2), at_ = [p[0] * k, p[1] * k];
  c.imageSmoothingQuality = "high";
  c.drawImage(im, 0, 0, w * k, h * k);
  const edge = (dir, col, a, d) => { // the side of him that faces the light
    const e = sheet(w * k, h * k, 2), q = Math.hypot(...dir), dx = (dir[0] / q) * d * (flip ? -1 : 1), dy = (dir[1] / q) * d;
    e.drawImage(im, 0, 0, w * k, h * k);
    e.globalCompositeOperation = "destination-out"; e.drawImage(im, -dx, -dy, w * k, h * k); e.drawImage(im, -dx * 0.5, -dy * 0.5, w * k, h * k);
    e.globalCompositeOperation = "source-in"; e.fillStyle = col; e.fillRect(0, 0, w * k, h * k);
    c.globalCompositeOperation = "source-atop"; c.globalAlpha = a; c.drawImage(e.canvas, 0, 0, w * k, h * k); c.globalAlpha = 1;
  };
  if (warm) edge(warm.dir, warm.col, warm.a, warm.d ?? 1.6);
  if (rim) edge(rim.dir, rim.col, rim.a, rim.d ?? 1.8);
  g.save(); g.translate(x, y); g.rotate(rot); if (flip) g.scale(-1, 1); g.globalAlpha = alpha; g.imageSmoothingQuality = "high";
  g.drawImage(c.canvas, -at_[0], -at_[1], w * k, h * k); g.restore();
  const where = (n) => { const q = A[n], dx = (q[0] - p[0]) * k * (flip ? -1 : 1), dy = (q[1] - p[1]) * k; return [x + dx * Math.cos(rot) - dy * Math.sin(rot), y + dx * Math.sin(rot) + dy * Math.cos(rot)]; };
  return where;
}
/** Paint, blurred: for mist, shadows, light on water. */
export const soft = (g, px, f) => { const c = sheet(g.w, g.h, 2); f(c); g.save(); g.filter = `blur(${px * 2}px)`; g.drawImage(c.canvas, 0, 0, g.w, g.h); g.restore(); };
/** The streak: light he leaves behind him, thin at the tail and full at his heels. */
export const trail = (g, pts, w, col, a = 1, op = "lighter", core = "source-over") => {
  const n = 90, P = [], L = [], R = [];
  for (let i = 0; i <= n; i++) P.push(at(pts, i / n));
  for (let i = 0; i <= n; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(n, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.pow(i / n, 1.3); L.push([P[i][0] - ((q[1] - p[1]) / d) * k, P[i][1] + ((q[0] - p[0]) / d) * k]); R.push([P[i][0] + ((q[1] - p[1]) / d) * k, P[i][1] - ((q[0] - p[0]) / d) * k]); }
  const band = (s, blur, c, o) => { const l = L.map((v, i) => [P[i][0] + (v[0] - P[i][0]) * s, P[i][1] + (v[1] - P[i][1]) * s]), r = R.map((v, i) => [P[i][0] + (v[0] - P[i][0]) * s, P[i][1] + (v[1] - P[i][1]) * s]).reverse(); g.save(); g.globalCompositeOperation = c === "#FFFFFF" ? core : op; if (blur) g.filter = `blur(${blur * 2}px)`; path(g, [...l, ...r]); const e = P[n], b = P[0]; g.fillStyle = lin(g, b[0], b[1], e[0], e[1], [[0, rgba(c, 0)], [0.45, rgba(c, o * 0.55)], [1, rgba(c, o)]]); g.fill(); g.restore(); };
  band(w * 1.5, 7, col, 0.55 * a); band(w * 0.62, 1.6, col, 0.75 * a); band(w * 0.2, 0.3, "#FFFFFF", 0.95 * a);
};
