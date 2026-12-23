// High Rise: one Blender frame of the built scene (art/skyline.py) per moment, over a night sky painted here, with the crane's light, the wind and the dust on top.
import { W, H, TAU, PH, frame, header, world, crop, canvas, mount, imgs, img, rng, lerp, clamp, smooth, rgba, glow, sprite, bloom, noise2, field, done } from "./kit.js";
const A = "./assets/skyline/", F = frame.replace(/^fix-/, "").replace(/@\d$/, ""), FIX = frame.startsWith("fix-"), LIVES = +(frame.match(/@(\d)$/)?.[1] ?? (/^loss/.test(F) ? 0 : 3)), own = PH !== 844 && ["start", "win-2", "win-3", "loss-3"].includes(F), key = (FIX ? frame : F) + (own ? "-375" : "");
const I = await imgs({ scene: `${A}${key}.webp`, c0: `${A}city0.webp`, c1: `${A}city1.webp`, c2: `${A}city2.webp`, d0: "./assets/fx/dust0.webp", d1: "./assets/fx/dust1.webp" });
const V = await (await fetch(`${A}${key}.json`)).json(), sy = (z) => (V.top - z) * V.scale, sx = (x) => W / 2 + x * V.scale;
const S = { start: [0, 1], mid: [80, 0.573], trim: [65, 0.652], "win-1": [200, 0.104], "win-2": [200, 0.104], "win-3": [200, 0.104], "loss-1": [130, 0.24], "loss-2": [130, 0.24], "loss-3": [130, 0.24] }[F];
await header({ id: "skyline", name: "High Rise", score: S[0], left: S[1], secs: Math.round(S[1] * 60) });

/* ---- the night: deep blue above, violet, a warm band along the rooftops ---- */
const g = canvas(), high = clamp((V.top - 60) / 120), low = F.startsWith("win-2") || F.startsWith("win-3") || F === "loss-3", hor = low ? sy(18) : lerp(620, 860, high);
const { fbm } = noise2(8), stops = [[0, 9, 14, 44], [0.34, 27, 26, 84], [0.60, 70, 42, 120], [0.80, 148, 66, 132], [0.93, 222, 104, 118], [1, 246, 142, 112]];
const sky = (t) => { t = clamp(t); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((j) => lerp(a[j], b[j], k)); } return stops.at(-1).slice(1); };
field(g, (x, y) => { const t = clamp(y / hor), c = sky(t), n = fbm(x / 230 + 2, y / 74 + 5, 5), m = smooth(0.50, 0.80, n) * smooth(0.10, 0.75, t) * 0.34, k = [255, 150, 150]; return c.map((v, i) => lerp(v, lerp(k[i], c[i] * 1.6, 1 - t), m)); }, 0.6);
const r = rng(4); for (let i = 0; i < 120; i++) { const x = r() * W, y = Math.pow(r(), 1.5) * hor * 0.62, a = (0.2 + r() * 0.6) * (1 - y / (hor * 0.7)); g.fillStyle = `rgba(232,232,255,${clamp(a)})`; g.beginPath(); g.arc(x, y, 0.35 + Math.pow(r(), 5) * 0.9, 0, TAU); g.fill(); }
// the moon
const M = { start: [318, 196, 30], mid: [326, 232, 34], trim: [70, 262, 32], "win-1": [92, 300, 40], "win-2": PH === 844 ? [344, 142, 24] : [342, 116, 23], "win-3": PH === 844 ? [344, 142, 24] : [342, 116, 23], "loss-1": [92, 250, 32], "loss-2": [70, 210, 32], "loss-3": [60, 170, 32] }[F];
{ const [x, y, R] = M; glow(g, x, y, R * 5.2, "#ffd9c4", 0.30, 1.7); const c = canvas(R * 2 + 4, R * 2 + 4), n = noise2(3).fbm; field(c, (u, v) => { const dx = (u - R - 2) / R, dy = (v - R - 2) / R, k = clamp(1.06 - 0.30 * smooth(0.1, 1, Math.hypot(dx + 0.25, dy + 0.3))), s = smooth(0.46, 0.68, n(u / R * 1.5 + 4, v / R * 1.5 + 1, 5)) * 0.17; return [255 * k - 255 * s, 238 * k - 238 * s, 214 * k - 200 * s]; }); g.save(); g.beginPath(); g.arc(x, y, R, 0, TAU); g.clip(); g.drawImage(c.canvas, x - R - 2, y - R - 2, R * 2 + 4, R * 2 + 4); g.restore(); }
/* ---- the city, three sheets deep, each in the air between ---- */
const K = low ? V.scale / 4.05 : 1, base = low ? sy(0) + 4 : lerp(760, 960, high);
const sheet = (im, w, y, col, a, dx, warm) => { const c = canvas(), h = (w * im.height) / im.width; c.drawImage(im, (W - w) / 2 + dx, y - h, w, h); c.globalCompositeOperation = "source-atop"; c.fillStyle = rgba(col, a); c.fillRect(0, 0, W, H); const gr = c.createLinearGradient(0, y - 320 * K, 0, y); gr.addColorStop(0, rgba(warm, 0)); gr.addColorStop(1, rgba(warm, 0.62)); c.fillStyle = gr; c.fillRect(0, 0, W, H); g.drawImage(c.canvas, 0, 0, W, H); };
sheet(I.c2, 640 * K, base - 40 * K, "#6a4390", 0.50, 40, "#d9708e"); glow(g, 200, base - 60, 420, "#ff9a86", 0.18, 1.6);
sheet(I.c1, 760 * K, base, "#45307c", 0.30, -60, "#b05a8c"); sheet(I.c0, 900 * K, base + 50 * K, "#231d58", 0.16, 30, "#6e3f80");
if (low) { const gr = g.createLinearGradient(0, sy(0) - 90, 0, sy(0)); gr.addColorStop(0, rgba("#ff9a7a", 0)); gr.addColorStop(1, rgba("#ff9a7a", 0.20)); g.fillStyle = gr; g.fillRect(0, sy(0) - 90, W, 90); }
/* ---- the crane's work light ---- */
const lampY = sy(V.jib - 2.3), lampX = sx(V.tx), on = !low && F !== "loss-2";
if (on) { const c = canvas(), len = sy(V.roof) - lampY + 40, gr = c.createLinearGradient(0, lampY, 0, lampY + len); gr.addColorStop(0, "rgba(255,240,208,.42)"); gr.addColorStop(0.35, "rgba(255,226,186,.17)"); gr.addColorStop(1, "rgba(255,210,170,0)"); c.filter = "blur(7px)"; c.fillStyle = gr; c.beginPath(); c.moveTo(lampX - 6, lampY); c.lineTo(lampX + 6, lampY); c.lineTo(lampX + len * 0.42, lampY + len); c.lineTo(lampX - len * 0.42, lampY + len); c.fill(); g.save(); g.globalCompositeOperation = "lighter"; g.drawImage(c.canvas, 0, 0, W, H); g.restore(); }
/* ---- the beacon's beams, behind the tower ---- */
const top = { x: sx(V.tx) }; if (F.startsWith("win")) { const run = await (await fetch("./art/skyline-runs.json")).json(), b = run.win.blocks.at(-1); top.x = sx((b[0] + b[1] / 2 - 195) / 10); } const bcn = { x: top.x, y: sy(V.roof + 15.5) };
const beam = (a, half, L, k) => { const c = canvas(), dx = Math.cos(a), dy = Math.sin(a), gr = c.createRadialGradient(bcn.x, bcn.y, 2, bcn.x, bcn.y, L); gr.addColorStop(0, `rgba(255,244,214,${k})`); gr.addColorStop(0.4, `rgba(255,224,176,${k * 0.42})`); gr.addColorStop(1, "rgba(255,200,150,0)"); c.filter = "blur(2.4px)"; c.fillStyle = gr; c.beginPath(); c.moveTo(bcn.x, bcn.y); c.lineTo(bcn.x + (dx - dy * half) * L, bcn.y + (dy + dx * half) * L); c.lineTo(bcn.x + (dx + dy * half) * L, bcn.y + (dy - dx * half) * L); c.fill(); g.save(); g.globalCompositeOperation = "lighter"; g.drawImage(c.canvas, 0, 0, W, H); g.restore(); };
if (F === "win-3") { beam(Math.PI * 1.04, 0.13, 420, 0.85); beam(Math.PI * 0.04, 0.13, 420, 0.85); glow(g, bcn.x, bcn.y, 210, "#ffcf94", 0.6, 1.6); }
/* ---- the scene ---- */
g.drawImage(I.scene, 0, 0, W, H);
const f = canvas(); f.globalCompositeOperation = "lighter";
if (on) { glow(f, lampX, lampY + 1, 46, "#fff0cf", 0.9, 2.4); glow(f, lampX, lampY + 1, 12, "#ffffff", 0.95, 1.6); }
const puff = (x, y, s, a, k = 0, col = null) => { g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(k * 1.3); const im = k % 2 ? I.d1 : I.d0, c = canvas(s, s); c.drawImage(im, 0, 0, s, s); if (col) { c.globalCompositeOperation = "source-atop"; c.fillStyle = col; c.fillRect(0, 0, s, s); } g.drawImage(c.canvas, -s / 2, -s / 2, s, s); g.restore(); };
if (F === "win-3") { glow(f, bcn.x, bcn.y, 74, "#ffe3ad", 1, 2.0); glow(f, bcn.x, bcn.y, 22, "#ffffff", 1, 1.3); f.fillStyle = "rgba(255,240,210,.8)"; f.fillRect(bcn.x - 92, bcn.y - 0.7, 184, 1.4); glow(f, top.x, sy(80), 190, "#ffd98a", 0.16, 1.4); }
if (F === "win-2") { const y = sy(25 * 3.6 + 1.8); glow(f, top.x, y, 96, "#ffe08a", 0.55, 1.7); glow(f, top.x, sy(45), 130, "#ffd98a", 0.15, 1.4); }
if (F === "loss-2") { const e = sx(3.9), y = sy(V.roof - 25); [[e + 10, y + 26, 84, 0.55, 0], [e + 34, y + 74, 104, 0.42, 1], [e + 6, y + 120, 92, 0.40, 3], [e + 66, y + 34, 70, 0.32, 2]].forEach(([x, yy, s, a, k]) => puff(x, yy, s, a, k, "rgba(216,164,150,.62)")); }
if (F === "loss-3") { const x = sx(12), y = sy(0); [[x - 34, y - 2, 74, 0.5, 0], [x + 34, y - 8, 96, 0.5, 1], [x + 74, y + 2, 70, 0.42, 2], [x + 4, y - 34, 84, 0.34, 3]].forEach(([a, b, s, k, i]) => puff(a, b, s * V.scale / 6.6, k, i, "rgba(222,164,140,.6)")); }
if (FIX && !low) for (let i = 0; i < LIVES; i++) { const x = sx(14.4 + (i - 1) * 2.02), y = sy(V.jib); glow(f, x, y, 17, "#ff1c10", 0.55, 1.8); glow(f, x, y, 4, "#ff8a70", 0.5, 1.5); } // the lit lamps, on the night air
g.save(); g.globalCompositeOperation = "lighter"; g.drawImage(f.canvas, 0, 0, W, H); g.restore();
bloom(g, g.canvas, { blur: 9, a: 0.20, bright: 1.05 });
// the scene sits in the evening: a soft violet weight at the very foot of the picture where the tower goes down out of sight
if (!low && F !== "start") { const gr = g.createLinearGradient(0, H - 210, 0, H); gr.addColorStop(0, rgba("#1a1440", 0)); gr.addColorStop(1, rgba("#1a1440", 0.46)); g.fillStyle = gr; g.fillRect(0, H - 210, W, 210); }
mount(g); crop(own ? 0 : { "loss-2": 60 }[F] ?? 18);
await done();
