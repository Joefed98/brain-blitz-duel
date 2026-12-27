/* The mockups' own fire (PR 1005 and PR 986, source/art.js), baked once instead of drawn on the phone. */
const K = {
  rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
  clamp: (v, a, b) => v < a ? a : v > b ? b : v, lerp: (a, b, t) => a + (b - a) * t,
};
const A = {};
A.cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
A.hx = (h, a) => { h = h.replace("#", ""); return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; };
A.add = (x, f) => { x.save(); x.globalCompositeOperation = "lighter"; f(); x.restore(); };
A.glow = (x, a, b, r, col, k = 1, mid = .25) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, A.hx(col, k)); g.addColorStop(mid, A.hx(col, k * .38)); g.addColorStop(1, A.hx(col, 0)); x.fillStyle = g; x.fillRect(a - r, b - r, r * 2, r * 2); };
A.path = (x, pts) => { x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); };
A.neon = (x, pts, w, col, k = 1, core = "#ffffff") => { x.lineCap = x.lineJoin = "round"; for (const [m, a] of [[9, .05], [5, .10], [2.6, .22], [1.5, .55]]) { A.path(x, pts); x.strokeStyle = A.hx(col, a * k); x.lineWidth = w * m; x.stroke(); } A.path(x, pts); x.strokeStyle = A.hx(core, .92 * k); x.lineWidth = w * .55; x.stroke(); };
A.noise = (seed) => { const r = K.rng(seed), T = Array.from({ length: 4096 }, () => r()), v = (a, b) => T[((a * 73 + b * 179) % 4096 + 4096) % 4096]; const n = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return K.lerp(K.lerp(v(i, j), v(i + 1, j), u), K.lerp(v(i, j + 1), v(i + 1, j + 1), u), w); }; return (a, b, o = 5) => { let s = 0, k = .5, q = 0; for (let e = 0; e < o; e++) { s += k * n(a, b); q += k; a = a * 2.03 + 17; b = b * 2.03 + 5; k *= .5; } return s / q; }; };
A._f = {};
A.fire = (seed, heat = 1, tint = null) => { const key = seed + "|" + heat + "|" + tint; if (A._f[key]) return A._f[key]; const N = 300, c = A.cv(N, N), x = c.getContext("2d"), d = x.createImageData(N, N), n = A.noise(seed), R = [[0, [20, 8, 6]], [.18, [70, 16, 8]], [.38, [210, 52, 10]], [.6, [255, 140, 26]], [.8, [255, 222, 110]], [1, [255, 255, 240]]]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i - N / 2) / (N / 2), v = (j - N / 2) / (N / 2), rr = Math.hypot(u, v), a = Math.atan2(v, u), w = n(u * 2.4 + 9 + Math.cos(a) * .7, v * 2.4 + 9 + Math.sin(a) * .7, 6), w2 = n(u * 6 + 30, v * 6 + 40, 4), e = 1 - rr * 1.22 + (w - .5) * 1.25; let t = K.clamp(e * 1.15 * heat + (w2 - .5) * .7, 0, 1); let k = 0; while (k < R.length - 2 && t > R[k + 1][0]) k++; const f = K.clamp((t - R[k][0]) / (R[k + 1][0] - R[k][0]), 0, 1), q = (j * N + i) * 4; for (let z = 0; z < 3; z++) d.data[q + z] = K.lerp(R[k][1][z], R[k + 1][1][z], f); d.data[q + 3] = 255 * K.clamp((e + .06) * 5, 0, 1) * K.clamp((1 - rr) * 6, 0, 1); } x.putImageData(d, 0, 0); A._f[key] = c; return c; };
globalThis.A = A;
