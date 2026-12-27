/* Flail's sky and fireballs, baked once from the mockup's own noise (PR 986, source/art.js A.nebula and A.fire).
     node docs/design/new-games-dec27/flail_sky.cjs OUT_DIR */
const { chromium } = require("playwright");
const fs = require("fs");
const draw = () => {
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const noise = (seed) => { const r = rng(seed), T = Array.from({ length: 4096 }, () => r()), v = (a, b) => T[((a * 73 + b * 179) % 4096 + 4096) % 4096]; const n = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, g = b - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return lerp(lerp(v(i, j), v(i + 1, j), u), lerp(v(i, j + 1), v(i + 1, j + 1), u), w); }; return (a, b, o = 5) => { let s = 0, k = 0.5, q = 0; for (let e = 0; e < o; e++) { s += k * n(a, b); q += k; a = a * 2.03 + 17; b = b * 2.03 + 5; k *= 0.5; } return s / q; }; };
  const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const hex = (s) => [1, 3, 5].map((q) => parseInt(s.slice(q, q + 2), 16));
  const out = {};
  { const w = 390, h = 844, stops = [[0, "#04061a"], [0.4, "#0c1a55"], [0.66, "#3a1a8c"], [0.85, "#c0289a"], [1, "#ff8a5a"]].map((s) => [s[0], hex(s[1])]), c = cv(w, h), y = c.getContext("2d"), d = y.createImageData(w, h), n = noise(87);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (i / w) * 2.6, v = (j / w) * 2.6, q = n(u + 3, v + 7, 4), t = clamp((n(u + q * 1.4, v + q * 1.82, 6) - 0.22) * 1.75, 0, 1); let k = 0; while (k < stops.length - 2 && t > stops[k + 1][0]) k++; const f = clamp((t - stops[k][0]) / (stops[k + 1][0] - stops[k][0]), 0, 1), z = (j * w + i) * 4; for (let e = 0; e < 3; e++) d.data[z + e] = lerp(stops[k][1][e], stops[k + 1][1][e], f); d.data[z + 3] = 255; }
    y.putImageData(d, 0, 0); out.sky = c.toDataURL("image/png"); }
  const R = [[0, [20, 8, 6]], [0.18, [70, 16, 8]], [0.38, [210, 52, 10]], [0.6, [255, 140, 26]], [0.8, [255, 222, 110]], [1, [255, 255, 240]]];
  [4, 9, 12].forEach((seed, at) => { const N = 300, c = cv(N, N), x = c.getContext("2d"), d = x.createImageData(N, N), n = noise(seed); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i - N / 2) / (N / 2), v = (j - N / 2) / (N / 2), rr = Math.hypot(u, v), a = Math.atan2(v, u), w = n(u * 2.4 + 9 + Math.cos(a) * 0.7, v * 2.4 + 9 + Math.sin(a) * 0.7, 6), w2 = n(u * 6 + 30, v * 6 + 40, 4), e = 1 - rr * 1.22 + (w - 0.5) * 1.25; const t = clamp(e * 1.15 + (w2 - 0.5) * 0.7, 0, 1); let k = 0; while (k < R.length - 2 && t > R[k + 1][0]) k++; const f = clamp((t - R[k][0]) / (R[k + 1][0] - R[k][0]), 0, 1), q = (j * N + i) * 4; for (let z = 0; z < 3; z++) d.data[q + z] = lerp(R[k][1][z], R[k + 1][1][z], f); d.data[q + 3] = 255 * clamp((e + 0.06) * 5, 0, 1) * clamp((1 - rr) * 6, 0, 1); } x.putImageData(d, 0, 0); out[`fire-${at}`] = c.toDataURL("image/png"); });
  return out;
};
(async () => {
  const dir = process.argv[2];
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || "/opt/pw-browsers/chromium" });
  const page = await b.newPage();
  for (const [k, v] of Object.entries(await page.evaluate(draw))) fs.writeFileSync(`${dir}/${k}.png`, Buffer.from(v.split(",")[1], "base64"));
  await b.close();
})();
