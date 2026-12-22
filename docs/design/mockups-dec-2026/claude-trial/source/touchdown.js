/* Touchdown: today's moon, repainted as layered pixel art (one art pixel = 1.5 css px) with neon light over it. */
import { W, H, TAU, SS, frame, canvas, mount, world, imgs, header, rng, lerp, clamp, smooth, rgba, glow, bloom, noise2, done } from "./kit.js";
const LW = 260, LH = 528, PX = 1.5, A = "./assets/touchdown/";
const I = await imgs(Object.fromEntries(["lander-fly", "lander-level", "lander-down", "lander-tip", "lander-fall"].map((k) => [k, A + k + ".webp"])));
const lo = canvas(LW, LH, 1), id = lo.createImageData(LW, LH), D = id.data; lo.imageSmoothingEnabled = false;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], R = (...c) => c.map(hex);
const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21].map((v) => (v + 0.5) / 64);
const set = (x, y, c, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= LW || y >= LH) return; const o = (y * LW + x) * 4; for (let i = 0; i < 3; i++) D[o + i] = lerp(D[o + i], c[i], a); D[o + 3] = 255; };
/** A colour from a ramp; the steps meet in a short dither so skies stay clean. */
const ramp = (r, t, x, y, w = 0.5) => { const v = clamp(t, 0, 0.9999) * (r.length - 1), i = Math.floor(v), f = v - i, k = clamp((f - 0.5) / w + 0.5); return r[i + (k > B8[(y & 7) * 8 + (x & 7)] ? 1 : 0)]; };
const { fbm } = noise2(14);
const SKY = R("#0a0824", "#120c38", "#1d1250", "#2f1a6c", "#4a2286", "#6d2a98", "#972f9c", "#c43c94", "#ea5a86", "#ff8a78", "#ffb87c");
const HZ = 372;
function skyPaint({ planet = { x: 196, y: 118, r: 38 }, glowX = 150, dawn = 0 } = {}) {
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {
    let t = Math.pow(clamp(y / HZ), 1.55) * 0.93 + dawn * 0.05; t += 0.10 * Math.exp(-(((x - glowX) / 90) ** 2) - ((y - HZ) / 90) ** 2); const u = x / 74, v = y / 40, w = fbm(u * 0.8 + 2, v * 0.8, 4), n = fbm(u + w * 1.4, v + w, 5); t += (smooth(0.52, 0.74, n) * 0.085 - smooth(0.46, 0.28, n) * 0.03) * smooth(HZ, HZ * 0.4, y);
    set(x, y, ramp(SKY, t, x, y, 0.26));
  }
  const r = rng(9); for (let i = 0; i < 190; i++) { const x = (r() * LW) | 0, y = (Math.pow(r(), 1.35) * HZ * 0.86) | 0, k = r(), c = k < 0.25 ? hex("#9fd8ff") : k < 0.4 ? hex("#ffb3e6") : hex("#ffffff"); set(x, y, c, 0.25 + r() * 0.75 * (1 - y / HZ)); }
  for (const [x, y, s] of [[30, 60, 3], [92, 30, 2], [70, 150, 2], [236, 226, 2], [120, 96, 3], [18, 214, 2], [150, 190, 1], [222, 34, 2]]) { set(x, y, [255, 255, 255]); for (let i = 1; i <= s; i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + a * i, y + b * i, [214, 226, 255], 1 - i / (s + 1)); }
  // The ringed world: banded, lit from the low sun, its own shadow across the ring.
  const P = planet, PR = R("#1c1046", "#38206e", "#5f349c", "#8d4cc0", "#c06ad2", "#f093d6", "#ffc4dc"), RR = R("#5a2a86", "#a044a8", "#f06ab4", "#ffb0c8"), tl = -0.36, c = Math.cos(tl), s = Math.sin(tl), L = [0.55, 0.62, 0.56];
  const ringAt = (x, y) => { const dx = x - P.x, dy = y - P.y, a = dx * c + dy * s, b = -dx * s + dy * c, q = Math.hypot(a, b / 0.20) / P.r; if (q < 1.38 || q > 2.12) return null; if (q > 1.74 && q < 1.80) return null; return { q, front: b > 0, a }; };
  const ring = (front) => { for (let y = P.y - 60; y < P.y + 60; y++) for (let x = P.x - 90; x < P.x + 90; x++) { const h = ringAt(x + 0.5, y + 0.5); if (!h || h.front !== front) continue; const sh = !front && h.a < 4 && Math.abs(h.a + 10) < P.r * 0.9 ? 0.35 : 1; set(x, y, ramp(RR, (0.35 + 0.55 * Math.sin(h.q * 21) * 0.5 + 0.25) * sh, x, y, 0.6), 0.94); } };
  ring(false); for (let y = -P.r; y <= P.r; y++) for (let x = -P.r; x <= P.r; x++) { const q = (x * x + y * y) / (P.r * P.r); if (q >= 1) continue; const z = Math.sqrt(1 - q), nx = x / P.r, ny = y / P.r, l = Math.max(0, nx * L[0] + ny * L[1] + z * L[2]), b = -nx * s + ny * c + Math.sin(nx * 5) * 0.02, bd = Math.sin(b * 15) * 0.07 + Math.sin(b * 34 + 1) * 0.045; set(P.x + x, P.y + y, ramp(PR, Math.pow(l, 0.85) * 0.95 + bd * (0.4 + l) + 0.04, x + 64, y + 64, 0.6)); }
  ring(true);
}
const FAR = [R("#28145a", "#43207a", "#6d2f96", "#a8449c", "#e0708e"), R("#4a2388", "#6c2f98", "#9a3fa0", "#d05e9c", "#ff9a90"), R("#7c3a9e", "#9a449e", "#c2549c", "#ea7a98", "#ffb094")];
/** The land out to the horizon: a real heightfield, drawn front to back a column at a time (the old voxel way), each step lit by the low sun. */
function ridges(sun = 1, mid = null) {
  const rf = (x, y) => { let s = 0, a = 1, f = 1, t = 0, w = 1; for (let i = 0; i < 5; i++) { let n = 1 - Math.abs(fbm(x * f + i * 7.1, y * f + i * 3.7, 1) * 2 - 1) * 2.1; n = Math.max(0, n); n *= n; s += n * a * w; w = clamp(n * 1.8); t += a; a *= 0.40; f *= 2.07; } return s / t; };
  const hgt = (x, z) => rf(x * 0.0062 + 4.3, z * 0.0062 + 2.1) * (54 * smooth(150, 320, z) + 16 * smooth(70, 120, z) * (1 - smooth(130, 190, z)) + 84 * smooth(330, 640, z)) + fbm(x * 0.03, z * 0.03, 3) * 4;
  const S = 330, cam = 30; for (let x = 0; x < LW; x++) { let yb = LH; const kx = (x - LW / 2) / S; for (let z = 40; z < 760; z *= 1.0085) { const wx = kx * z, h = hgt(wx, z), y = Math.max(0, Math.round(HZ + 6 - ((h - cam) * S) / z)); if (y >= yb) continue; const e = 1.6 + z * 0.004, dx = (hgt(wx + e, z) - h) / e, dz = (hgt(wx, z + e) - h) / e, n = 1 / Math.hypot(dx, dz, 1), l = clamp((-dx * 0.80 * -1 * -1 + dz * -0.30 * -1 + 0.42) * n * 0.95 + 0.06); const d = clamp((z - 70) / 520) * 1.999, i = Math.floor(d), f = d - i; for (let yy = y; yy < yb; yy++) { const q = f > 0.25 + 0.5 * B8[(yy & 7) * 8 + (x & 7)] ? Math.min(2, i + 1) : i; set(x, yy, ramp(FAR[q], l * sun + (yy === y && l > 0.5 ? 0.08 : 0), x, yy, 0.3)); } yb = y; } }
  mid?.();
}
/** The ground: `prof` is [[x, y]…] in art px; flat between pads, broken elsewhere. */
function ground(prof, lights = []) {
  const C = R("#0d0722", "#180c36", "#26124e", "#3a1a68", "#582684", "#8a3aa0"), hy = (x) => { for (let i = 0; i < prof.length - 1; i++) if (x <= prof[i + 1][0]) { const t = clamp((x - prof[i][0]) / (prof[i + 1][0] - prof[i][0] || 1)), flat = prof[i][1] === prof[i + 1][1]; return lerp(prof[i][1], prof[i + 1][1], flat ? 0 : t * t * (3 - 2 * t)) + (flat ? 0 : (fbm(x * 0.16, 4, 4) - 0.5) * 16 * Math.sin(t * Math.PI)); } return prof.at(-1)[1]; };
  const top = []; for (let x = 0; x < LW; x++) top[x] = Math.round(hy(x));
  const cr = [[24, 26, 12], [70, 58, 16], [118, 34, 10], [168, 66, 19], [214, 38, 12], [246, 70, 12], [140, 92, 14], [40, 96, 18], [206, 104, 20], [96, 112, 15]];
  for (let x = 0; x < LW; x++) for (let y = top[x]; y < LH; y++) {
    const d = y - top[x], p = (d + 34) / 80, wx = (x - 130) / p / 62, wz = 3 / p, T = (a, b) => fbm(a * 1.1 + 5, b * 1.4, 4) * 1.0 + fbm(a * 5 + 9, b * 6, 2) * 0.16, e = T(wx, wz) - T(wx + 0.07, wz + 0.05); let l = 0.40 + e * 5.0 - d / 260 + (d < 1 ? 0.6 : d < 2 ? 0.2 : 0);
    for (const [cx, dy, r] of cr) { const yy = top[cx] + dy, p = Math.hypot(x - cx, (y - yy) * 2.3) / r; if (p < 1) l += (y - yy > 0 ? 0.20 : -0.24) * smooth(0.2, 1, p) - 0.06; else if (p < 1.16) l += y < yy ? 0.10 : 0.26; }
    let c = ramp(C, l, x, y, 0.4).slice(); for (const [lx, ly, r, col, k] of lights) { const q = Math.exp(-Math.hypot(x - lx, (y - ly) * 1.2) / r) * k * (0.35 + Math.max(0, l)); for (let i = 0; i < 3; i++) c[i] = Math.min(255, c[i] + col[i] * q); } set(x, y, c);
  }
  return top;
}
const rect = (x, y, w, h, c, a) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, c, a); };
const LT = []; // Lights to bloom later: [x, y, r, colour, alpha] in css px.
/** A landing pad, `w` across, deck at y. Its three zones are light alone. `st`: 1 the pad to land on, 2 landed (gold), 0 waiting. `of` lamps lit of five. */
function pad(cx, y, w, st, n = 0, { tower = 0, power = 1 } = {}) {
  const x0 = Math.round(cx - w / 2), S = R("#15102e", "#2a2350", "#4a4180", "#7d74b4", "#b9b3e0"), col = st === 2 ? hex("#ffc84a") : hex("#4df2ff"), core = st === 2 ? hex("#fff4c8") : hex("#eaffff");
  const bot = tower || 10; for (const s of [-1, 1]) for (const k of [0.40, 0.13]) { const bx = Math.round(cx + s * w * k); rect(bx - 1, y + 6, 3, bot, S[1]); rect(bx - 1, y + 6, 1, bot, S[3]); } for (let j = 0; j < bot; j++) { const z = (j % 14) / 14; set(cx - w * 0.40 + z * w * 0.27, y + 6 + j, S[2]); set(cx + w * 0.40 - z * w * 0.27, y + 6 + j, S[2]); }
  rect(x0, y, w, 7, S[1]); rect(x0, y + 1, w, 1, S[3]); rect(x0, y + 6, w, 1, S[0]); rect(x0 - 2, y + 2, 2, 3, S[2]); rect(x0 + w, y + 2, 2, 3, S[2]); for (let i = 4; i < w; i += 7) set(x0 + i, y + 4, S[3]);
  const p = st === 0 ? 0.42 * power : power;
  for (let i = 0; i < w; i++) { const q = Math.abs((i + 0.5) / w - 0.5) * 2; const z = q < 0.20 ? 1 : q < 0.66 ? 0.58 : 0.0; if (z) { const on = z === 1 ? core : col; set(x0 + i, y - 1, on, z * p); set(x0 + i, y, z === 1 ? col : on, (z === 1 ? 1 : 0.55) * p); if (z === 1) set(x0 + i, y - 2, core, p); } else set(x0 + i, y, S[2]); }
  for (let i = 0; i < 5; i++) { const lx = Math.round(cx - 8 + i * 4); rect(lx, y + 3, 2, 2, i < n ? hex("#ffd75a") : i === n && st === 1 ? hex("#4df2ff") : hex("#0c0820")); }
  const X = cx * PX, Y = y * PX; LT.push(["beam", X, Y, w * PX, st === 2 ? "#ffc84a" : "#4df2ff", p]);
  for (const s of [-1, 1]) { rect(cx + s * (w / 2 + 5), y - 9, 1, 12, S[3]); set(cx + s * (w / 2 + 5), y - 10, st === 2 ? hex("#ffd75a") : hex("#ff4f86")); LT.push(["dot", (cx + s * (w / 2 + 5) + 0.5) * PX, (y - 9.5) * PX, 9, st === 2 ? "#ffc84a" : "#ff4f86", 0.9 * p]); }
}
/** The moon base on the skyline: domes, a dish, a mast. `on` lights its windows. */
function base(x, y, on = 0, k = 1) {
  const C = R("#0e0a30", "#1c1a56", "#33347e", "#5c66b4", "#a9c2f0"), win = on ? hex("#ffe08a") : hex("#5a3a90"), dome = (cx, r) => { for (let j = 0; j <= r; j++) for (let i = -r; i <= r; i++) { const q = (i * i + j * j) / (r * r); if (q > 1) continue; const l = 0.45 + 0.4 * (i / r) + 0.35 * (j / r); set(cx + i, y - j, ramp(C, clamp(l), cx + i, y - j, 0.6)); } for (let i = -r + 3; i < r - 2; i += 4) rect(cx + i, y - 4, 2, 2, win); if (on) LT.push(["dot", cx * PX, (y - 5) * PX, r * 2.4 * PX * on, "#ffb84a", 0.45 * on]); };
  dome(x, Math.round(13 * k)); dome(x + Math.round(25 * k), Math.round(9 * k)); dome(x - Math.round(23 * k), Math.round(8 * k)); rect(x - 16, y - 4, 36, 4, C[1]); rect(x - 16, y - 4, 36, 1, C[3]);
  const mx = x + Math.round(39 * k); for (let j = 0; j < 40; j++) { set(mx - 2 + (j / 40) * 2, y - j, C[2]); set(mx + 2 - (j / 40) * 2, y - j, C[1]); if (j % 5 === 0) set(mx, y - j, C[3]); } set(mx, y - 41, on ? hex("#ff7aa0") : hex("#8a3a70")); if (on) LT.push(["dot", mx * PX, (y - 41) * PX, 12, "#ff5a8a", 0.9]);
  const dx = x - Math.round(38 * k); rect(dx, y - 12, 2, 12, C[1]); for (let i = -7; i <= 7; i++) { const c = Math.round((i * i) / 9); rect(dx + i + 3, y - 20 + ((7 + i) >> 1) + 0 * c, 1, 3, C[i > 0 ? 3 : 2]); } set(dx + 6, y - 23, C[4]);
}
function flush() { lo.putImageData(id, 0, 0); }
const FONT = { 0: "0110100110011001100110010110", 1: "0010011000100010001000100111", 2: "0110100100010010010010001111", 3: "1110000100010110000100011110", 4: "0001001101011001111100010001", 5: "1111100011100001000110010110", 6: "0110100010001110100110010110", 7: "1111000100010010001001000100", 8: "0110100110010110100110010110", 9: "0110100110010111000100010110", ".": "0000000000000000000000000110" };
function digits(s, x, y, col) { for (const ch of s) { const b = FONT[ch], w = ch === "." ? 2 : 4; for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) if (b[j * 4 + i] === "1") set(x + i - (ch === "." ? 1 : 0), y + j, col); x += w + 1; } }
const g = canvas(); mount(g);
const put = (k, x, y) => { const im = I[k]; lo.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height)); };
/** Exhaust in hard pixels, `len` long, leaning with the craft. */
function jet(x, y, len, tilt = 0, k = 1) { const r = rng(5), F = ["#ffffff", "#fff3a8", "#ffc83a", "#ff7a2e", "#e23a7a"]; for (let j = 0; j < len; j++) { const t = j / len, w = Math.max(1, Math.round(lerp(5, 1, t) + (j % 3 === 0 ? 1 : 0))), c = F[Math.min(4, Math.floor(t * 5 + r() * 0.8))]; lo.fillStyle = c; lo.fillRect(Math.round(x - Math.sin(tilt) * -j - w / 2), Math.round(y + j), w, 1); } LT.push(["dot", x * PX, (y + len * 0.3) * PX, 46 * k, "#ff9a3a", 0.75 * k]); }
function up(light = 1) { // The pixels at 1.5, then the light, smooth.
  g.imageSmoothingEnabled = false; g.drawImage(lo.canvas, 0, 0, W, H); g.imageSmoothingEnabled = true; const c = canvas(); c.drawImage(g.canvas, 0, 0, W, H); bloom(g, c.canvas, { blur: 10, a: 0.16 * light });
  for (const [k, x, y, r, col, a] of LT) if (k === "dot") glow(g, x, y, r, col, a); else {
    g.save(); g.globalCompositeOperation = "lighter"; for (const [w, h, al] of [[0.22, 86, 0.50], [0.66, 40, 0.34]]) { const gr = g.createLinearGradient(0, y - h, 0, y); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(1, rgba(col, al * a)); g.fillStyle = gr; g.filter = `blur(${2.5 * SS}px)`; g.beginPath(); g.moveTo(x - (r * w) / 2, y); g.lineTo(x - (r * w) * 0.62, y - h); g.lineTo(x + (r * w) * 0.62, y - h); g.lineTo(x + (r * w) / 2, y); g.fill(); } g.restore();
    glow(g, x, y, r * 0.30, col, 0.75 * a); g.save(); g.translate(x, y); g.scale(1, 0.22); glow(g, 0, 0, r * 0.62, col, 0.55 * a); g.restore();
  }
}
/** The three controls: small glass, afloat over the ground. */
function controls() {
  const I0 = { l: '<path d="M32.5 27.5a10 10 0 1 1-1.2-9.4" /><path d="M32.6 10.8v7.6h-7.6"/>', r: '<path d="M13.5 27.5a10 10 0 1 0 1.2-9.4" /><path d="M13.4 10.8v7.6h7.6"/>' };
  for (const [x, y, s, col] of [[78, 716, `<g fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" transform="scale(-1 1) translate(-46 0)">${I0.r}</g>`, "#8fdcff"], [22, 716, `<g fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${I0.r}</g>`, "#8fdcff"], [322, 716, '<path d="M23 9c1 5 7 8 7 15a7 7 0 0 1-14 0c0-3 1.4-5 3-6.6.3 2 1.2 3 2.4 3.4C20.600 17 21 12.500 23 9z" fill="#fff"/><path d="M23 24c.6 2 2.600 2.800 2.600 5a2.700 2.700 0 0 1-5.400 0c0-2 1.700-3 2.800-5z" fill="#ff9a3a"/>', "#ffb45a"]]) { const e = document.createElement("div"); e.className = "glass"; e.style.cssText = `left:${x}px;top:${y}px;background:radial-gradient(circle at 34% 24%, rgba(255,255,255,.34), rgba(255,255,255,.07) 42%, rgba(10,6,36,.42) 100%);backdrop-filter:blur(7px) saturate(1.3);box-shadow:inset 0 1px 1px rgba(255,255,255,.55), inset 0 -7px 12px rgba(0,0,20,.35), 0 5px 14px rgba(4,0,24,.5), 0 0 0 1.6px ${col}, 0 0 10px ${col}88`; e.innerHTML = `<svg viewBox="0 0 46 46" width="44" height="44" style="display:block">${s}</svg>`; world().append(e); }
}
const HD = (o) => header({ id: "touchdown", name: "Touchdown", ...o });
function gust(seed = 3, n = 16) { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * LW, y = 90 + r() * 280, l = 5 + r() * 13; for (let j = 0; j < l; j++) set(x + j, y, hex("#ffc4e6"), 0.10 + 0.40 * (j / l)); } }
const PROF = [[0, 418], [40, 418], [62, 450], [84, 462], [186, 462], [200, 454], [212, 470], [LW, 474]];
const FR = {
  async mid() {
    await HD({ score: 68, left: 0.58 }); skyPaint(); ridges(1, () => base(116, 424, 0.55, 1.15)); gust();
    ground(PROF, [[134, 452, 34, [30, 150, 180], 0.9], [18, 408, 22, [170, 110, 20], 0.8]]);
    pad(14, 408, 56, 2, 2); pad(134, 450, 92, 1, 2); pad(238, 398, 44, 0, 2, { tower: 66 });
    // The craft, its two speeds beside it.
    const X = 152, Y = 296; const v = hex("#6dff9a"), a = hex("#ffd75a"); for (const [x, y, c, s, d] of [[X + 27, Y - 28, a, "1.8", "d"], [X + 27, Y - 16, v, "0.4", "l"]]) { digits(s, x + 10, y, c); for (let i = 0; i < 7; i++) d === "d" ? set(x + 3, y + i, c) : set(x + i, y + 3, c); for (let i = 1; i < 4; i++) if (d === "d") { set(x + 3 - i, y + 6 - i, c); set(x + 3 + i, y + 6 - i, c); } else { set(x + i, y + 3 - i, c); set(x + i, y + 3 + i, c); } }
    flush(); jet(X - 1, Y - 8, 34, 0.10); put("lander-fly", X, Y);
    // Fuel: a slim column at the edge.
    for (let i = 0; i < 16; i++) { lo.fillStyle = i < 10 ? (i < 3 ? "#ff7a3a" : "#5dff9a") : "#231648"; lo.fillRect(251, 250 - i * 6, 4, 4); } LT.push(["dot", 253 * PX, 222 * PX, 40, "#4dffa0", 0.28]);
    up(); controls();
  },
};
const GOLD = [170, 110, 20], CY = [30, 150, 180];
/** Dust thrown out low and wide, in hard-edged puffs with a lit top. */
function dust(x, y, w, h, n, seed = 2, tint = ["#3c1c66", "#6d3290", "#b357a4", "#ff9fb0"]) { const r = rng(seed), C = R(...tint), P = []; for (let i = 0; i < n; i++) { const u = r() * 2 - 1, k = 1 - Math.abs(u); P.push([x + u * w, y - r() * h * (0.35 + 0.65 * Math.abs(u)) * (0.6 + 0.4 * r()), 3 + r() * 6 * (0.6 + 0.5 * k)]); } P.sort((a, b) => a[1] - b[1]); for (const [px, py, q] of P) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const d = Math.hypot(i, j) / q; if (d > 1) continue; const l = 0.5 - (j / q) * 0.38 + (i / q) * 0.12; if (d > 0.82 && B8[((py + j) & 7) * 8 + ((px + i) & 7)] > 0.5) continue; set(px + i, py + j, ramp(C, l, (px + i) | 0, (py + j) | 0, 0.6)); } }
/** The pilot, fifteen pixels tall. */
function pilot(x, y, wave = 0, flip = 1) { const K = { w: hex("#ffffff"), s: hex("#b7aedd"), k: hex("#1f7fe0"), l: hex("#9fe8ff"), d: hex("#1a0f36"), o: hex("#ffb22e"), p: hex("#8a7cb8") }; const m = ["   dddd   ", "  dwwwwd  ", " dwdkkkdd ", " dwdklkkd ", " dwdkkkdd ", "  dwwwsd  ", " dpwwwwsd ", "dppwoowsd ", "dppwwwwsd ", "ddpwwwwsd ", "  dwwwsd  ", "  dwddsd  ", "  dwddsd  ", " dood ood ", " dddd dddd"]; m.forEach((r, j) => [...r].forEach((c, i) => c !== " " && set(x + (i - 5) * flip, y - 15 + j, K[c]))); if (wave) for (const [i, j] of [[4, 8], [5, 7], [5, 6], [6, 5], [6, 4], [7, 3]]) { set(x + i * flip, y - 15 + j, K.w); set(x + (i + 1) * flip, y - 15 + j, K.d); set(x + (i - 1) * flip, y - 15 + j - 1, K.d); } }
/** The colours: tall staff, cloth in a slow wave, the lander's own emblem. */
function flag(x, y, h = 40) { for (let j = 0; j < h; j++) { set(x, y - j, hex("#e8e6ff")); set(x + 1, y - j, hex("#7d74b4")); } rect(x - 1, y - h - 2, 4, 3, hex("#ffd75a")); const E = ["    ##    ", "   ####   ", " ######## ", "##########", " ######## ", "  #    #  ", " #      # "]; for (let i = 0; i < 32; i++) for (let j = 0; j < 19; j++) { const w = Math.sin(i * 0.30 - 0.5), oy = Math.round(w * 1.8 * (i / 22)), l = Math.cos(i * 0.30 - 0.5); let c = hex(l > 0.45 ? "#4df2ff" : l > -0.35 ? "#22b4e6" : "#1674bc"); const e = E[j - 6]?.[i - 11]; if (e === "#") c = hex(l > -0.35 ? "#ffffff" : "#cfe0ff"); set(x + 2 + i, y - h + 1 + j + oy, c); } }
/** The great base close by, for the finish: `p` how far its power has run (0..1). */
function city(p) {
  const C = R("#140d3c", "#262065", "#41409a", "#6f7cc8", "#b9d2ff"), D = R("#2a2a78", "#3f63b8", "#66b6ec", "#c4f6ff"), W0 = R("#5c2a4a", "#c2552e", "#ffb23c", "#fff0b0");
  const dome = (cx, y, r, on) => { for (let j = 0; j <= r; j++) for (let i = -r; i <= r; i++) { const q = (i * i + j * j) / (r * r); if (q > 1) continue; const rib = Math.abs(((Math.atan2(j, i) / Math.PI) * 9) % 1 - 0.5) > 0.44 || j % Math.max(5, Math.round(r / 4)) === 0; const l = 0.30 + 0.35 * (i / r) + 0.35 * (j / r) + (rib ? 0.18 : 0); const c = on ? ramp(W0, clamp(0.95 - 0.75 * Math.sqrt(q) * (0.6 + 0.4 * j / r) - (rib ? 0.22 : 0)), cx + i, y - j, 0.6) : ramp(D, clamp(l), cx + i, y - j, 0.6); set(cx + i, y - j, c); if (q > 0.93) set(cx + i, y - j, on ? hex("#ffe9a8") : hex("#a9c2f0"), 0.7); } rect(cx - r - 2, y, 2 * r + 5, 4, C[1]); rect(cx - r - 2, y, 2 * r + 5, 1, C[4]); for (let i = -r; i < r; i += 5) rect(cx + i, y + 2, 2, 1, on ? hex("#ffe08a") : C[2]); if (on) LT.push(["dot", cx * PX, (y - r * 0.4) * PX, r * 2.0 * PX, "#ff9a2e", 0.34]); };
  const tower = (x, y, w, h, on) => { rect(x, y - h, w, h, C[1]); rect(x + w - 2, y - h, 2, h, C[3]); rect(x, y - h, w, 1, C[4]); for (let j = 4; j < h - 3; j += 5) for (let i = 2; i < w - 3; i += 4) { const k = ((i * 7 + j * 13) % 11) / 11 < on; rect(x + i, y - h + j, 2, 2, k ? hex("#ffd97a") : C[0]); } set(x + (w >> 1), y - h - 1, C[3]); set(x + (w >> 1), y - h - 2, C[3]); set(x + (w >> 1), y - h - 3, on ? hex("#ff6a9a") : C[2]); if (on) { LT.push(["dot", (x + w / 2) * PX, (y - h / 2) * PX, h * 1.1, "#ffb84a", 0.35 * on]); LT.push(["dot", (x + (w >> 1)) * PX, (y - h - 3) * PX, 10, "#ff5a8a", 0.9]); } };
  tower(62, 392, 12, 62, p > 0.5 ? 0.85 : 0); tower(78, 392, 9, 40, p > 0.5 ? 0.8 : 0); tower(176, 390, 14, 78, p > 0.2 ? 0.9 : 0); tower(194, 390, 9, 50, p > 0.7 ? 0.8 : 0); dome(40, 396, 19, p > 0.7); dome(126, 396, 36, p > 0.35); dome(224, 392, 22, p > 0.85);
}
const beams = (a) => { g.save(); g.globalCompositeOperation = "lighter"; for (const [x, y, t, c, w] of [[62, 330, -0.42, "#ffd48a", 1], [126, 356, 0.05, "#fff0c8", 1.5], [183, 310, 0.38, "#8fe6ff", 1.1], [224, 368, 0.70, "#ff9ac0", 0.9]]) { g.save(); g.translate(x * PX, y * PX); g.rotate(t); const gr = g.createLinearGradient(0, 0, 0, -470); gr.addColorStop(0, rgba(c, 0.50 * a)); gr.addColorStop(0.5, rgba(c, 0.22 * a)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.filter = `blur(${2 * SS}px)`; g.beginPath(); g.moveTo(-4 * w, 0); g.lineTo(-34 * w, -470); g.lineTo(34 * w, -470); g.lineTo(4 * w, 0); g.fill(); g.restore(); glow(g, x * PX, y * PX, 26 * w, c, 0.6 * a); } g.restore(); };
/** The guide lights between pads, one gold bead at a time. */
const chain = (pts, to = 1) => { let L = 0; const seg = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push([a, b, L, l]); L += l; } for (const [a, b, s, l] of seg) for (let d = 0; d < l; d += 6) { if (s + d > L * to) return; const t = d / l, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t); rect(x, y, 2, 2, hex("#fff0b8")); LT.push(["dot", (x + 1) * PX, (y + 1) * PX, 13, "#ffb02e", 0.85]); } };
const WP = [[0, 426], [50, 426], [72, 446], [84, 470], [196, 470], [212, 452], [220, 438], [LW, 438]];
function winScene(p, n, link) {
  skyPaint({ planet: { x: 190, y: 116, r: 42 }, dawn: p * 1.2 }); ridges(1 + 0.1 * p, () => city(p));
  ground(WP, [[140, 456, 46, n > 4 ? GOLD : CY, 1.1], [22, 416, 26, GOLD, 0.9], [242, 428, 24, GOLD, 0.9], ...(p ? [[126, 430, 90, [120, 70, 20], 0.8 * p]] : [])]);
  const F = [[8, 412], [34, 420], [230, 436], [252, 424]]; void F; pad(18, 416, 50, 2, 5); pad(243, 428, 42, 2, 5); pad(140, 458, 100, n > 4 ? 2 : 1, n);
  if (link) chain([[42, 418], [58, 432], [76, 454], [90, 458]], link * 2), link > 0.5 && chain([[190, 458], [204, 446], [222, 430]], link * 2 - 1);
}
Object.assign(FR, {
  async "win-1"() {
    await HD({ score: 176, left: 0.21 }); winScene(0, 5, 0); flush(); jet(139, 443, 12, 0, 1.3); put("lander-down", 140, 457); const im = lo.getImageData(0, 0, LW, LH); D.set(im.data); dust(92, 466, 42, 18, 26, 4); dust(188, 466, 42, 18, 26, 8); flush();
    up(); for (const [a, r] of [[0.9, 60], [0.55, 104]]) { g.save(); g.globalCompositeOperation = "lighter"; g.translate(210, 687); g.scale(1, 0.24); g.strokeStyle = rgba("#ffd98a", a); g.lineWidth = 9; g.filter = `blur(${2.4 * SS}px)`; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.restore(); } glow(g, 210, 684, 150, "#ffb84a", 0.6);
  },
  async "win-2"() { await HD({ score: 194, left: 0.21 }); winScene(0.75, 5, 1); flush(); put("lander-down", 140, 457); up(1.3); beams(1); glow(g, 189, 540, 260, "#ff9a3a", 0.16); },
  async "win-3"() { await HD({ score: 194, left: 0.21 }); winScene(1, 5, 1); flag(78, 470, 58); pilot(98, 470, 1, 1); flush(); put("lander-down", 146, 457); LT.push(["dot", 96 * PX, 424 * PX, 44, "#4df2ff", 0.4]); up(1.2); beams(0.42); },
});
const LP = [[0, 420], [42, 420], [60, 436], [78, 476], [132, 492], [178, 484], [196, 446], [206, 430], [LW, 430]];
function lossScene() { skyPaint(); ridges(1, () => base(116, 424, 0.55, 1.15)); gust(6, 12); ground(LP, [[18, 408, 28, GOLD, 1.0], [120, 470, 40, [150, 50, 50], 0.5]]); pad(16, 410, 58, 2, 3); pad(238, 420, 46, 1, 3, { tower: 14 }); }
const empty = () => { for (let i = 0; i < 16; i++) { lo.fillStyle = "#231648"; lo.fillRect(251, 250 - i * 6, 4, 4); } lo.fillStyle = "#ff4a5a"; lo.fillRect(251, 250, 4, 4); LT.push(["dot", 253 * PX, 252 * PX, 22, "#ff3a4a", 0.8]); };
Object.assign(FR, {
  async "loss-1"() {
    await HD({ score: 68, left: 0.34 }); lossScene(); const r = rng(8); const C = R("#24133f", "#4a2a63", "#8a4f86", "#d98a9c"); for (let i = 0; i < 9; i++) { const q = 2.5 + i * 0.75, x = 132 - i * 5 - i * i * 0.35, y = 352 - i * 9; for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) if (a * a + b * b < q * q && B8[((y + b) & 7) * 8 + ((x + a) & 7)] < 1.05 - i * 0.085) set(x + a, y + b, ramp(C, 0.55 - b / q * 0.35 - i * 0.02, (x + a) | 0, (y + b) | 0, 0.6)); }
    flush(); put("lander-fall", 144, 374); for (const [x, y, w, c] of [[141, 372, 3, "#fff3a8"], [140, 375, 2, "#ff9a3a"], [142, 380, 2, "#ffc83a"], [139, 386, 1, "#ff7a2e"], [143, 391, 1, "#e23a7a"]]) { lo.fillStyle = c; lo.fillRect(x, y, w, w); LT.push(["dot", x * PX, y * PX, 16, "#ff9a3a", 0.7]); } empty(); up(); controls(); void r;
  },
  async "loss-2"() {
    await HD({ score: 68, left: 0.3 }); lossScene(); dust(112, 488, 64, 46, 70, 3); flush(); put("lander-tip", 122, 484); const im = lo.getImageData(0, 0, LW, LH); D.set(im.data); dust(84, 494, 34, 14, 18, 5); dust(160, 494, 34, 14, 18, 6); flush();
    // One leg and two hull plates knocked loose: big, few.
    const bits = [[172, 432, 0.7, ["#c9cbe8", "#8a88b8"], 16, 3], [76, 440, -0.5, ["#ffb22e", "#a8501f"], 11, 7], [150, 414, 1.9, ["#dd7f1c", "#6b2f3a"], 9, 6]]; for (const [x, y, a, [c, d], w, h] of bits) for (let j = -h; j <= h; j++) for (let i = -w; i <= w; i++) { const u = i * Math.cos(a) + j * Math.sin(a), v = -i * Math.sin(a) + j * Math.cos(a); if (Math.abs(u) <= w / 2 && Math.abs(v) <= h / 2) { lo.fillStyle = Math.abs(u) > w / 2 - 1 || Math.abs(v) > h / 2 - 1 ? "#120a24" : v < 0 ? c : d; lo.fillRect(Math.round(x + i), Math.round(y + j), 1, 1); } }
    LT.push(["dot", 122 * PX, 478 * PX, 90, "#ff7a3a", 0.7]); empty(); up(1.1);
  },
  async "loss-3"() {
    await HD({ score: 68, left: 0.3 }); lossScene(); dust(150, 490, 24, 8, 7, 5); for (const [x, y] of [[166, 486], [78, 484]]) { rect(x, y, 9, 3, hex("#a8501f")); rect(x, y, 9, 1, hex("#ffb22e")); } flush(); put("lander-tip", 122, 487); { const im = lo.getImageData(0, 0, LW, LH); D.set(im.data); } pilot(150, 490, 1, 1); flush();
    LT.push(["dot", 126 * PX, 455 * PX, 50, "#ff4f86", 1]); LT.push(["dot", 126 * PX, 455 * PX, 15, "#ffffff", 0.9]); up(); g.save(); g.globalCompositeOperation = "lighter"; for (const [r, a] of [[34, 0.6], [62, 0.34], [94, 0.18]]) { g.strokeStyle = rgba("#ff6a9a", a); g.lineWidth = 2; g.beginPath(); g.arc(189, 682, r, -2.5, -0.64); g.stroke(); } g.restore();
  },
});
await FR[frame]();
await done();
