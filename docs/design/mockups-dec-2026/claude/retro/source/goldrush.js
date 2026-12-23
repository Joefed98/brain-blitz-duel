// Gold Rush: today's pixel mine at a finer grain, lit pixel by pixel. Swipe only: no arrow pad.
import { FONT, Pix, TAU, banked, bloom, clamp, css, cv, edgeLight, fbm, glass, glow, hash, lerp, mix, neon, noise, ramp, rgb, rng, shock, smooth, sprite, trail, word } from "./kit.js";
const N = 22, COLS = 9, AW = N * COLS, SKY = 22, GD = "#FFD23A", RD = "#FF3B5C";
// Today's own strata (src/lib/arcade/goldrush.renderer.ts): base, light, dark, accent.
const STRATA = [["#9A5230", "#CE7E48", "#5C2F1C", "#E9A866"], ["#8A4636", "#B9684E", "#4A2420", "#D88A66"], ["#663F62", "#8E5E8A", "#33223A", "#B58CB4"], ["#474078", "#6C64A4", "#24203A", "#9A94D8"]];
const GEM = { 1: "#3DFF8A", 2: "#35C8FF", 3: "#FF4FC0", 4: "#FFC21E" };
/** Round 3 scrolls a deeper mine: `band` is a layer's thickness and `fade` how far daylight's dimming runs, both in art px; `blend` is where one layer starts turning into the next, `seam` half the line between them, `rock` a layer's own texture. */
const DEEP = { band: 86, fade: 330, blend: 0.8, seam: 0.018, step: null, rock: null };
const f1 = fbm(3, 4), f2 = noise(8), f3 = fbm(21, 3), f4 = noise(33);

/* ── sprites ── */
const poly = (x, P, f) => { x.fillStyle = f; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
const cut = (n, draw) => sprite(n, n, (x) => { x.lineJoin = "round"; draw(x); });
/** A faceted stone: an outline ring, a crown of facets lit from the upper left, a bright table. */
function facets(x, P, k, tone, dark) {
  const cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length, T = P.map(([a, b]) => [lerp(cx, a, k), lerp(cy, b, k) - 0.4]);
  x.strokeStyle = dark; x.lineWidth = 2.4; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke();
  P.forEach((p, i) => { const n = P[(i + 1) % P.length], mx = (p[0] + n[0]) / 2 - cx, my = (p[1] + n[1]) / 2 - cy, d = Math.hypot(mx, my), l = clamp(0.5 - 0.5 * ((mx / d) * 0.6 + (my / d) * 0.8)); poly(x, [p, n, T[(i + 1) % P.length], T[i]], css(ramp(tone, l))); });
  poly(x, T, css(ramp(tone, 0.62))); const A = T.slice(0, Math.ceil(T.length / 2) + 1); poly(x, [...A, [cx, cy]], css(ramp(tone, 0.8)));
}
const SPR = {
  1: cut(20, (x) => { facets(x, [[5, 2.5], [15, 2.5], [18, 6], [18, 14], [15, 17.5], [5, 17.5], [2, 14], [2, 6]], 0.56, ["#04502A", "#0B9A4E", "#2CE07E", "#A6FFC8", "#F2FFF6"], "#02210F"); x.fillStyle = "#FFFFFF"; x.fillRect(5, 5, 4, 1.2); x.fillRect(5, 5, 1.2, 3); }),
  2: cut(22, (x) => { facets(x, [[11, 0.8], [17.4, 7], [20, 13], [17, 19], [11, 21.2], [5, 19], [2, 13], [4.6, 7]], 0.5, ["#04306E", "#0A6CC8", "#2FB6FF", "#A8E8FF", "#F2FCFF"], "#021530"); x.fillStyle = "#FFFFFF"; x.fillRect(8, 7, 1.3, 4); x.fillRect(8, 7, 3, 1.3); }),
  3: cut(22, (x) => { const P = [[5, 3], [17, 3], [21.4, 8.6], [11, 20.8], [0.6, 8.6]]; x.strokeStyle = "#33021E"; x.lineWidth = 2.2; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke(); poly(x, [[5, 3], [8, 8.6], [0.6, 8.6]], "#FFC4EC"); poly(x, [[5, 3], [11, 3], [8, 8.6]], "#FFF2FB"); poly(x, [[11, 3], [14, 8.6], [8, 8.6]], "#FF9ADB"); poly(x, [[11, 3], [17, 3], [14, 8.6]], "#FF6CCB"); poly(x, [[17, 3], [21.4, 8.6], [14, 8.6]], "#D21E98"); poly(x, [[0.6, 8.6], [8, 8.6], [11, 20.8]], "#FF7CD2"); poly(x, [[8, 8.6], [14, 8.6], [11, 20.8]], "#F03CB0"); poly(x, [[14, 8.6], [21.4, 8.6], [11, 20.8]], "#980A66"); x.fillStyle = "#FFFFFF"; x.fillRect(6, 4.4, 4, 1.2); }),
  // the most valuable: a crown of gold crystals, larger than its own cell
  4: cut(28, (x) => { const cr = (P, t) => facets(x, P, 0.4, t, "#3E1C02"), T = ["#7A3A02", "#D98408", "#FFC21E", "#FFF08A", "#FFFFFF"]; cr([[2, 17], [4.4, 8], [9, 14], [11, 25], [5, 25]], T); cr([[26, 17], [23.6, 8], [19, 14], [17, 25], [23, 25]], T); cr([[14, 0.8], [20, 9], [19, 26], [9, 26], [8, 9]], T); x.fillStyle = "#FFFFFF"; x.fillRect(11, 7, 1.6, 7); x.fillRect(5, 13, 1.2, 4); }),
  o: cut(22, (x) => { const P = [[6, 2], [14, 1], [20, 5], [21.4, 12], [18, 19], [11, 21.4], [4, 19], [0.6, 12], [2, 6]]; facets(x, P, 0.62, ["#2C2836", "#5A5468", "#8A849A", "#BCB6C6", "#E4E0EA"], "#120E1C"); x.fillStyle = "rgba(40,34,52,.7)"; poly(x, [[12, 11], [15, 10], [16.4, 13], [13, 14.6]], "rgba(40,34,52,.75)"); poly(x, [[6, 8], [8, 7.4], [8.6, 9.4], [6.6, 10]], "rgba(40,34,52,.6)"); }),
  "#": cut(22, (x) => { x.fillStyle = "#070A1C"; x.fillRect(0, 0, 22, 22); for (const [a, b, w, h] of [[1, 1, 12, 9], [14, 1, 7, 9], [1, 11, 7, 10], [9, 11, 12, 10]]) { const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, "#566494"); g.addColorStop(0.2, "#333E68"); g.addColorStop(1, "#1B2242"); x.fillStyle = g; x.fillRect(a, b, w, h); x.fillStyle = "#93A4DC"; x.fillRect(a, b, w, 1); x.fillRect(a, b, 1, h); x.fillStyle = "#10152E"; x.fillRect(a, b + h - 1, w, 1); x.fillRect(a + w - 1, b, 1, h); } x.fillStyle = "#6F80BA"; x.fillRect(4, 4, 2, 1); x.fillRect(12, 15, 3, 1); x.fillRect(16, 5, 2, 1); }),
  r: cut(22, (x) => { facets(x, [[2, 3], [9, 1], [20, 2], [21, 12], [20, 20], [11, 21], [2, 20], [1, 11]], 0.7, ["#4A3428", "#7E5C44", "#AE8462", "#D8B08A", "#F2D8B8"], "#1E120C"); x.strokeStyle = "#2A1910"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(8, 2); x.lineTo(10, 8); x.lineTo(6, 12); x.lineTo(9, 20); x.moveTo(10, 8); x.lineTo(16, 10); x.lineTo(20, 8); x.moveTo(16, 10); x.lineTo(15, 17); x.stroke(); }),
  c: cut(22, (x) => { x.fillStyle = "#2A1406"; x.fillRect(1, 2, 20, 19); const g = x.createLinearGradient(0, 3, 0, 20); g.addColorStop(0, "#E8A45A"); g.addColorStop(1, "#8E5020"); x.fillStyle = g; x.fillRect(2, 3, 18, 17); x.fillStyle = "#5A2E10"; x.fillRect(2, 8, 18, 1); x.fillRect(2, 14, 18, 1); x.fillStyle = "#FFD08A"; x.fillRect(2, 3, 18, 1.2); x.fillStyle = "#F03A3A"; for (const k of [6, 10, 14]) { x.fillRect(k, 6, 3, 11); x.fillStyle = "#FFB0A0"; x.fillRect(k, 6, 1, 11); x.fillStyle = "#F03A3A"; } x.fillStyle = "#FFE9B0"; x.fillRect(5, 10.4, 13, 1.8); }),
};
const cone = (x, tip, a, b, n = 5) => { // the drill bit: a steel cone wound with a bright spiral
  const [tx, ty] = tip, L = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; poly(x, [[a[0] + (a[0] - b[0]) * 0.07, a[1] + (a[1] - b[1]) * 0.07], tip, [b[0] + (b[0] - a[0]) * 0.07, b[1] + (b[1] - a[1]) * 0.07]], "#1A1E38"); poly(x, [a, tip, b], "#8C98C8");
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.55) / n; poly(x, [L(a, tip, t0), L(a, tip, t1), L(b, tip, Math.min(1, t1 + 0.14)), L(b, tip, Math.min(1, t0 + 0.14))], i % 2 ? "#F6F8FF" : "#DCE4FF"); poly(x, [L(b, tip, Math.min(1, t0 + 0.14)), L(b, tip, Math.min(1, t1 + 0.14)), L([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tip, t1), L([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tip, t0)], "rgba(60,70,120,.5)"); }
  x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc(tx, ty, 1, 0, TAU); x.fill();
};
const lgy = (x, y0, y1, ...s) => { const g = x.createLinearGradient(0, y0, 0, y1); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; }, lgx = (x, a, b, ...s) => { const g = x.createLinearGradient(a, 0, b, 0); s.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
const nugs = (x, P) => P.forEach(([a, b, r]) => { x.fillStyle = "#8A4A04"; x.beginPath(); x.arc(a, b, r + 0.6, 0, TAU); x.fill(); x.fillStyle = "#FFC21E"; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); x.fillStyle = "#FFF6B8"; x.fillRect(a - r * 0.5, b - r * 0.6, r * 0.8, r * 0.6); });
const RIGHT = (load) => sprite(48, 30, (x) => {
  cone(x, [47, 16], [31, 5.5], [31, 25.5]);
  x.fillStyle = "#14182E"; x.beginPath(); x.roundRect(2, 19.5, 28, 9.5, 4.5); x.fill(); x.strokeStyle = "#7A86B4"; x.lineWidth = 1.2; x.beginPath(); x.roundRect(2.8, 20.3, 26.4, 7.9, 3.8); x.stroke(); for (const k of [7, 13, 19, 25]) { x.fillStyle = "#A6B2DC"; x.beginPath(); x.arc(k, 24.4, 2.3, 0, TAU); x.fill(); x.fillStyle = "#2A3154"; x.fillRect(k - 0.7, 23.7, 1.4, 1.4); }
  if (load) nugs(x, [[4, 9.4, 2.3], [8.4, 8.4, 2.6], [6.2, 6, 2.2]]); x.fillStyle = "#4A2804"; x.beginPath(); x.roundRect(0.8, 9, 30.4, 12, 3); x.fill(); x.fillStyle = lgy(x, 10, 20, [0, "#FFF08A"], [0.25, "#FFCB1E"], [0.7, "#F0970E"], [1, "#A85A06"]); x.beginPath(); x.roundRect(1.6, 9.8, 28.8, 10.4, 2.4); x.fill(); x.fillStyle = "#2A2030"; for (const k of [3, 7, 11]) poly(x, [[k, 16.6], [k + 2, 16.6], [k + 0.4, 19.8], [k - 1.6, 19.8]], "#2A2030");
  x.fillStyle = "#0C2A48"; x.beginPath(); x.arc(20, 10.6, 8.6, Math.PI, 0); x.fill(); const d = x.createRadialGradient(17, 5, 0.5, 20, 9, 9); d.addColorStop(0, "#F4FFFF"); d.addColorStop(0.35, "#8CE8FF"); d.addColorStop(1, "#1C78C0"); x.fillStyle = d; x.beginPath(); x.arc(20, 10.4, 7.5, Math.PI, 0); x.fill(); x.fillStyle = "#123A5E"; x.beginPath(); x.arc(21, 10.4, 3, Math.PI, 0); x.fill(); x.fillStyle = "#FFFFFF"; x.fillRect(14.6, 5.2, 2.6, 1.1); x.fillStyle = "#FFE58A"; x.fillRect(12, 10.6, 17, 1);
  x.fillStyle = lgy(x, 4, 27, [0, "#E4EAFF"], [0.3, "#8A96C4"], [1, "#2C3458"]); x.beginPath(); x.roundRect(28.6, 4, 4, 23, 1.6); x.fill(); x.fillStyle = "#FFFBE0"; x.fillRect(27, 12, 2.4, 3.4);
});
const TALL = (load) => sprite(30, 50, (x) => { // drill at the foot, cab in the middle, the gold hopper on top
  cone(x, [15, 49], [4.6, 32], [25.4, 32]);
  for (const s of [0, 1]) { const a = s ? 23.6 : 0.6; x.fillStyle = "#14182E"; x.beginPath(); x.roundRect(a, 9, 5.8, 22, 2.6); x.fill(); x.fillStyle = "#8A96C4"; for (let k = 11; k < 29; k += 3.4) x.fillRect(a + 1, k, 3.8, 1.5); }
  if (load) nugs(x, [[9, 6.4, 2.8], [15, 5, 3.2], [21, 6.4, 2.8], [12, 3, 2.4], [18.4, 3, 2.3]]); x.fillStyle = "#4A2804"; x.beginPath(); x.roundRect(4.4, 6.6, 21.2, 25, 3); x.fill(); x.fillStyle = lgx(x, 5, 25, [0, "#FFF08A"], [0.25, "#FFCB1E"], [0.7, "#F0970E"], [1, "#A85A06"]); x.beginPath(); x.roundRect(5.2, 7.4, 19.6, 23.4, 2.4); x.fill(); x.fillStyle = "#7A4204"; x.fillRect(6, 10.4, 18, 1);
  x.fillStyle = "#0C2A48"; x.beginPath(); x.roundRect(7.4, 13, 15.2, 13, 2.6); x.fill(); x.fillStyle = lgy(x, 14, 25, [0, "#E6FCFF"], [0.3, "#7CE2FF"], [0.7, "#2E9CE0"], [1, "#135A98"]); x.beginPath(); x.roundRect(8.6, 14.2, 12.8, 10.6, 1.8); x.fill(); x.fillStyle = "#0C2A48"; x.fillRect(14.4, 14, 1.2, 11); x.fillStyle = "#FFFFFF"; x.fillRect(9.6, 15.2, 3.4, 1.2); x.fillRect(9.6, 15.2, 1.1, 4); x.fillStyle = "#E23A2E"; x.fillRect(6.4, 27, 17.2, 1.4);
  x.fillStyle = lgx(x, 3, 27, [0, "#E4EAFF"], [0.3, "#8A96C4"], [1, "#2C3458"]); x.beginPath(); x.roundRect(3, 29.6, 24, 4, 1.6); x.fill(); x.fillStyle = "#FFFBE0"; x.fillRect(7, 28, 3, 2); x.fillRect(20, 28, 3, 2);
});
const DIG = { right: RIGHT(true), down0: TALL(false), down: TALL(true) }; const vflip = (s) => { const d = new Float32Array(s.d.length); for (let j = 0; j < s.h; j++) d.set(s.d.subarray(j * s.w * 4, (j + 1) * s.w * 4), (s.h - 1 - j) * s.w * 4); return { w: s.w, h: s.h, d }; }; DIG.up = vflip(DIG.down); DIG.up0 = vflip(DIG.down0);
const ROOF = sprite(92, 22, (x) => { // the depot's roof, lit, over the hatch
  poly(x, [[0, 19], [13, 5.6], [79, 5.6], [92, 19]], "#1A0E2C"); poly(x, [[2, 18], [14, 6.8], [78, 6.8], [90, 18]], lgy(x, 6, 18, [0, "#FF8A5A"], [0.4, "#D0463E"], [1, "#6A1A38"])); for (let k = 0; k < 9; k++) poly(x, [[14 + k * 7.1, 6.8], [15 + k * 7.1, 6.8], [4 + k * 9.6, 18], [2.6 + k * 9.6, 18]], "rgba(60,8,40,.55)");
  x.fillStyle = "#FFE9A0"; x.fillRect(13, 5.4, 66, 1.4); x.fillStyle = "#2A1838"; x.fillRect(36, 0.6, 20, 9); x.fillStyle = "#FFD23A"; x.fillRect(37, 1.4, 18, 7.4); x.fillStyle = "#8A4A04"; x.fillRect(39, 3, 14, 4.2); x.fillStyle = "#FFF6B8"; poly(x, [[42, 6.6], [43.4, 3.6], [48.6, 3.6], [50, 6.6]], "#FFF6B8"); x.fillStyle = "#2A1838"; x.fillRect(0, 18, 92, 4); x.fillStyle = "#8C98C8"; x.fillRect(1, 18.4, 90, 1.2);
});

/* ── the mine ── */
const MAP = ["....T....", "1...T.o.2", ".#..T.1..", ".TTTT..r.", ".T.o.#..1", ".T1.3.r..", ".TTT..o.2", "o..T.#...", ".#2TT.4..", "1....r..#", ".r.3..1o.", "c.#..2...", "..1.o3#..", "..r.4....", "#....r2.1", ".3.#.1...", "..o4..r..", "1.#.2...#", "..3...1.."];
const OPEN = MAP.map((r, j) => (j ? r.replaceAll("T", (_, i) => (i === 4 && j < 2 ? "T" : ".")) : r));
const LOSS = ["....T....", "1.TTT.o.2", ".#..T.1..", ".r..TTTT.", ".1.oT#.T1", "..3.T..T.", ".TTTT.oT2", "oT..T#...", ".#2.T.3..", "1...T...#", ".r.3T.1o.", "c.#.T2...", "..13T.#..", "..r.T....", "#...T.2.1", ".3.#T1...", "..o4TTr..", "1.#.2...#", "..3...1.."];
const GILT = {};
function gild(k) { if (GILT[k]) return GILT[k]; const s = SPR[k], d = new Float32Array(s.d); for (let i = 0; i < d.length; i += 4) { const l = clamp((0.4 * d[i] + 0.4 * d[i + 1] + 0.3 * d[i + 2]) / 255), v = ramp(["#5A2A02", "#B86208", "#F0A01A", "#FFD84A", "#FFF6C0", "#FFFFFF"], l * 0.95 + 0.08); d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; } return (GILT[k] = { w: s.w, h: s.h, d }); }
/** mood: null, "gold" (0..1 how far the gold light has run) or "red". */
function mine(c, W, H, { map = MAP, dig = null, mood = null, run = 0, lamp = 1, hide = [], skyless = false, cam = 0 } = {}) {
  const K = W / AW, AH = Math.ceil(H / K), p = new Pix(AW, AH), rows = Math.ceil((AH + cam - SKY) / N), at = (i, j) => (j < 0 ? (i === 4 ? "T" : "~") : map[j]?.[i] ?? ".");
  const ctr = (i, j) => [i * N + N / 2, SKY + j * N + N / 2], segs = []; for (let j = -1; j < rows; j++) for (let i = 0; i < COLS; i++) if (at(i, j) === "T") { const a = ctr(i, j); segs.push([a[0], a[1], a[0], a[1]]); if (at(i + 1, j) === "T") segs.push([a[0], a[1], a[0] + N, a[1]]); if (at(i, j + 1) === "T") segs.push([a[0], a[1], a[0], a[1] + N]); }
  const grid = Array.from({ length: (rows + 3) * (COLS + 2) }, () => []), key = (i, j) => (j + 2) * (COLS + 2) + i + 1; for (const s of segs) for (let j = Math.floor((s[1] - SKY) / N) - 1; j <= Math.floor((s[3] - SKY) / N) + 1; j++) for (let i = Math.floor(s[0] / N) - 1; i <= Math.floor(s[2] / N) + 1; i++) if (j >= -2 && j <= rows) grid[key(i, j)]?.push(s);
  const objs = []; for (let j = 0; j < rows; j++) for (let i = 0; i < COLS; i++) { const k = at(i, j); if (k !== "T" && k !== "." && !hide.includes(`${i},${j}`)) objs.push([k, ...ctr(i, j)]); }
  const gems = objs.filter((o) => GEM[o[0]]).map((o) => [...o, rgb(GEM[o[0]])]), hold = new Set(objs.map((o) => `${o[1]},${o[2]}`));
  const D = dig ? { x: dig.x * N + N / 2, y: SKY + dig.y * N + N / 2, a: { right: 0, down: Math.PI / 2, up: -Math.PI / 2 }[dig.face] } : null, warm = rgb(mood === "red" ? "#FF7A6A" : "#FFE0A0"), gold = rgb("#FFB51E");
  const light = (x, y) => { // the light falling on one art pixel
    const d = clamp((y - SKY) / DEEP.fade), day = Math.exp(-Math.max(0, y - SKY) / 34) * 0.75, a = lerp(0.62, 0.42, d); let r = a * 1.02 + day * 1.0, g = a * 0.94 + day * 0.86, b = a * 1.12 + day * 0.86;
    if (D && lamp) { const dx = x - D.x, dy = y - D.y, q = Math.hypot(dx, dy) + 1, beam = Math.cos(Math.atan2(dy, dx) - D.a), l = lamp * (0.95 * Math.exp(-((q / 34) ** 2)) + (beam > 0.55 ? 1.05 * ((beam - 0.55) / 0.45) * Math.exp(-q / 58) : 0)); r += (l * warm[0]) / 255; g += (l * warm[1]) / 255; b += (l * warm[2]) / 255; }
    for (const [k, gx, gy, q] of gems) { const dx = x - gx, dy = y - gy; if (dx > 34 || dx < -34 || dy > 34 || dy < -34) continue; const l = (k === "4" ? 1.25 : 0.85) * Math.exp(-(dx * dx + dy * dy) / (k === "4" ? 330 : 190)); r += (l * q[0]) / 255; g += (l * q[1]) / 255; b += (l * q[2]) / 255; }
    if (mood === "red") { r *= 1.08; g *= 0.6; b *= 0.72; } return [r, g, b];
  };
  const goldAt = (y) => (mood === "gold" ? clamp((run * (AH + 60) - (y - SKY)) / 60) : 0);
  const put = (x, y, v) => p.set(x, y - cam, DEEP.step && v[0] >= 0 ? DEEP.step(v, x, y) : v);
  for (let y = cam; y < AH + cam; y++) for (let x = 0; x < AW; x++) {
    if (y < SKY - 1) { // dusk behind the roof
      if (skyless) { put(x, y, [-1, 0, 0]); continue; }
      const t = y / SKY; let v = ramp(mood === "gold" ? ["#3A1150", "#B0406A", "#FFB04A"] : mood === "red" ? ["#1C0630", "#5A1038", "#D8344E"] : ["#1A0B4A", "#7A2A8E", "#FF7A6A"], t); if (y < 12 && hash(x, y, 4) > 0.985) v = [255, 240, 230]; put(x, y, v); continue;
    }
    const i = Math.floor(x / N), j = Math.floor((y - SKY) / N); let m = 99; for (const [x0, y0, x1, y1] of grid[key(i, j)] ?? []) { const px = clamp(x, x0, x1), py = clamp(y, y0, y1), dx = Math.abs(x - px), dy = Math.abs(y - py), d = (dx ** 3.2 + dy ** 3.2) ** (1 / 3.2); if (d < m) m = d; }
    const R = 9.9 + (f2(x / 5, y / 5) - 0.5) * 3.2, e = m - R, w = y - SKY + (f1(x / 40, 3) - 0.5) * 26, st = w / DEEP.band, last = STRATA.length - 1, s0 = clamp(Math.floor(st), 0, last), s1 = Math.min(last, s0 + 1), mixs = smooth(DEEP.blend, 1, st - Math.floor(st)), S = (k) => mix(STRATA[s0][k], STRATA[s1][k], st > 0 && st < last ? mixs : 0), l = light(x, y), G = goldAt(y);
    if (e < 0) { // the open tunnel: its back wall in deep shade, brighter where light reaches
      const n = f3(x / 7 + 40, y / 7), edge = clamp(-e / 5), v = mix(S(2), "#0A0618", 0.52), q = (0.5 + 0.75 * n) * lerp(0.5, 1, edge); put(x, y, [v[0] * l[0] * q, v[1] * l[1] * q, v[2] * l[2] * q]); if (G) { const k = G * (0.34 + 0.62 * edge * (0.6 + 0.6 * n)); p.add(x, y - cam, gold, k); } continue;
    }
    const h = (u, v) => f1(u / 11, v / 11) * 1.5 + f3(u / 4, v / 4) * 0.55, gx = h(x + 1, y) - h(x - 1, y), gy = h(x, y + 1) - h(x, y - 1), slope = clamp(0.5 - (gx * 0.7 + gy) * 1.15, 0, 1.2), t = f1(x / 15 + 9, y / 9);
    let v = mix(S(2), S(0), 0.35 + 0.65 * clamp(slope * 1.35)); v = mix(v, S(1), clamp((slope - 0.55) * 1.5)); if (t > 0.6) v = mix(v, S(3), (t - 0.6) * 1.2);
    const bi = Math.floor(x / 17), bj = Math.floor(y / 15), bh = hash(bi, bj, 12); if (bh > 0.72) { const ox = x - bi * 17 - 5 - 7 * hash(bi, bj, 13), oy = y - bj * 15 - 5 - 5 * hash(bi, bj, 14), rr = 2 + 2.2 * hash(bi, bj, 15), dd = Math.hypot(ox / 1.25, oy) - rr; if (dd < 0) v = mix(S(1), S(oy < -rr * 0.2 ? 3 : 0), 0.6); else if (dd < 1 && oy > 0) v = mix(v, S(2), 0.7); } // an odd stone
    if (DEEP.rock) v = DEEP.rock(v, x, y, s0, S);
    if (Math.abs((st % 1) - 0.98) < DEEP.seam) v = mix(v, S(3), 0.45);
    let q = 1; if (e < 1.3) q = 1.62; else if (e < 3.4) q = 0.72; // the tunnel's lip: a lit edge, then a dark seam
    const c0 = ctr(i, j); if (hold.has(`${c0[0]},${c0[1]}`)) { const o = Math.hypot(x - c0[0], y - c0[1]); if (o < 13) q *= lerp(0.4, 1, smooth(8, 13, o)); }
    if (y < SKY + 3) { v = mix(v, y < SKY + 1 ? "#7CF5C8" : "#1E9A86", 0.85); q = y < SKY + 1 ? 1.1 : 0.9; }
    put(x, y, [v[0] * l[0] * q, v[1] * l[1] * q, v[2] * l[2] * q]); if (G && e < 13) p.add(x, y - cam, gold, G * 0.62 * Math.exp(-e / 4.5));
  }
  const soft = (k) => (x, y0) => { const y = y0 + cam, l = light(x, y), g = goldAt(y) * 0.3; return [lerp(l[0], 1, k) + g, lerp(l[1], 1, k) + g * 0.7, lerp(l[2], 1, k)]; };
  const gilt = (y, k) => mood === "gold" && k !== "c" && goldAt(y) > 0.6; // the light reaches a gem and it turns to gold
  for (const [k, x, y] of objs) { const s = GEM[k] && gilt(y, k) ? gild(k) : SPR[k]; p.blit(s, x - s.w / 2, y - cam - s.h / 2, { light: GEM[k] ? soft(0.9) : soft(0.3) }); }
  if (cam < 40) p.blit(ROOF, AW / 2 - 46, -cam, { light: () => (mood === "red" ? [0.95, 0.6, 0.7] : [1.05, 1, 1]) });
  if (dig) { const s = DIG[dig.spr ?? dig.face]; p.blit(s, D.x - (dig.face === "right" ? 17 : s.w / 2), D.y - cam - (dig.face === "right" ? 17 : dig.face === "down" ? 19 : 31), { light: () => (mood === "red" ? [0.92, 0.72, 0.76] : [1.06, 1.03, 1.02]) }); }
  c.imageSmoothingEnabled = false; c.drawImage(p.canvas(), 0, 0, AW * K, p.h * K); c.imageSmoothingEnabled = true;
  for (const [k, x, y] of gems) { const on = gilt(y, k); glow(c, x * K, (y - cam) * K, k === "4" ? 62 : on ? 50 : 36, on ? "#FFB52E" : GEM[k], k === "4" ? 0.62 : on ? 0.8 : 0.42); }
  if (cam < 40) { neon(c, (q) => { q.moveTo(AW * K / 2 - 88, SKY * K - 6); q.lineTo(AW * K / 2 + 88, SKY * K - 6); }, mood === "red" ? RD : GD, 2, { bloom: 1.3 }); glow(c, W / 2, SKY * K + 8, 80, mood === "red" ? RD : "#FFC24A", 0.6, 0.6); }
  return { K, X: D ? D.x * K : 0, Y: D ? (D.y - cam) * K : 0, at: (i, j) => [(i * N + N / 2) * K, (SKY + j * N + N / 2 - cam) * K] };
}
function beam(c, m, face, col = "#FFE9B0", a = 0.42) { const q = { right: 0, down: Math.PI / 2, up: -Math.PI / 2 }[face], s = face === "right" ? 62 : 60; c.save(); c.translate(m.X, m.Y); c.rotate(q); c.globalCompositeOperation = "lighter"; for (const k of [1, 0.7, 0.4]) { const g = c.createLinearGradient(s - 14, 0, s + 120, 0); g.addColorStop(0, css(col, 0)); g.addColorStop(0.14, css(col, a * 0.42)); g.addColorStop(1, css(col, 0)); c.fillStyle = g; c.beginPath(); c.moveTo(s - 14, -9 * k); c.lineTo(s + 120, -46 * k); c.lineTo(s + 120, 46 * k); c.lineTo(s - 14, 9 * k); c.fill(); } c.restore(); }
function carried(c, x, y, n, lost = false) { c.save(); c.font = `900 21px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; glow(c, x, y, 30, lost ? "#FF2E4E" : "#FFB01E", 0.5); c.strokeStyle = "#2A1002"; c.lineWidth = 5; c.strokeText(n, x, y); const g = c.createLinearGradient(0, y - 9, 0, y + 9); (lost ? ["#FFE0DC", "#FF6A6A", "#E8203E"] : ["#FFFBD8", "#FFDE4A", "#FFA81E"]).forEach((q, i) => g.addColorStop(i / 2, q)); c.fillStyle = g; c.fillText(n, x, y); c.restore(); }
/** TNT, bottom right, with a dot for each charge; Recover, small, bottom left. */
function controls(c, W, H, n = 3, a = 1) {
  const x = W - 43, y = H - 55, r = 30; c.save(); c.globalAlpha = a; glass(c, x, y, r, { tint: "#FF7A6A" }); for (const [dx, k] of [[-9, 0], [0, 1], [9, 2]]) { const g = c.createLinearGradient(x + dx - 4.5, 0, x + dx + 4.5, 0); g.addColorStop(0, "#FF9A8A"); g.addColorStop(0.35, "#F0382E"); g.addColorStop(1, "#8E0E1C"); c.fillStyle = g; c.beginPath(); c.roundRect(x + dx - 4.4, y - 11 - (k === 1 ? 2 : 0), 8.8, 26, 2.4); c.fill(); c.fillStyle = "#FFD8B0"; c.fillRect(x + dx - 3, y - 11 - (k === 1 ? 2 : 0), 6, 2); } c.fillStyle = "#2A1420"; c.fillRect(x - 14.5, y - 1, 29, 5); c.strokeStyle = "#F4D8B0"; c.lineWidth = 1.8; c.beginPath(); c.moveTo(x, y - 13); c.quadraticCurveTo(x + 2, y - 21, x + 10, y - 19); c.stroke(); glow(c, x + 11, y - 19, 15, "#FFD24A", 1); c.fillStyle = "#FFFDE8"; c.beginPath(); c.arc(x + 11, y - 19, 2.4, 0, TAU); c.fill();
  for (let i = 0; i < 3; i++) { const q = Math.PI / 2 + (1 - i) * 0.42, X = x + Math.cos(q) * (r + 8), Y = y + Math.sin(q) * (r + 8); if (i < n) glow(c, X, Y, 12, "#FFB02E", 0.9); c.fillStyle = i < n ? "#FFE58A" : "rgba(20,10,40,.8)"; c.beginPath(); c.arc(X, Y, 4, 0, TAU); c.fill(); c.strokeStyle = i < n ? "#FFFDE8" : "rgba(220,200,255,.55)"; c.lineWidth = 1.1; c.stroke(); }
  const u = 35, v = H - 45; glass(c, u, v, 22, { tint: "#8CE8FF" }); c.strokeStyle = "#0A2038"; c.lineCap = "round"; for (const [w, col] of [[5.5, "rgba(6,16,40,.8)"], [3, "#D8F8FF"]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.lineJoin = "round"; c.moveTo(u - 11, v - 3); c.lineTo(u, v - 12); c.lineTo(u + 11, v - 3); c.moveTo(u, v + 12); c.lineTo(u, v - 1); c.moveTo(u - 5, v + 3.6); c.lineTo(u, v - 1.4); c.lineTo(u + 5, v + 3.6); c.stroke(); } c.restore();
}
/** One large gold coin or nugget, turning. */
function coin(c, x, y, r, turn = 1, rot = 0, a = 1) { c.save(); c.globalAlpha = a; glow(c, x, y, r * 2.6, "#FFB01E", 0.55 * a); c.translate(x, y); c.rotate(rot); c.scale(Math.max(0.24, Math.abs(turn)), 1); c.fillStyle = "#7A3E02"; c.beginPath(); c.arc(r * 0.16, r * 0.14, r, 0, TAU); c.fill(); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, "#FFFBD0"); g.addColorStop(0.35, "#FFD83A"); g.addColorStop(0.7, "#F09A12"); g.addColorStop(1, "#A85A06"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = "#B86A08"; c.lineWidth = r * 0.12; c.beginPath(); c.arc(0, 0, r * 0.7, 0, TAU); c.stroke(); c.fillStyle = "#FFF6B8"; c.beginPath(); c.moveTo(-r * 0.42, r * 0.26); c.lineTo(-r * 0.22, -r * 0.24); c.lineTo(r * 0.24, -r * 0.24); c.lineTo(r * 0.44, r * 0.26); c.fill(); c.restore(); }
/** Jets of liquid gold thrown up from the roof, each one a run of molten blobs, white-hot at the source. */
function fountain(c, x, y, J, seed = 5) {
  const G = 900, q = rng(seed), B = [];
  J.forEach(([vx, vy, T, r0, r1]) => { const n = 170; for (let i = 0; i <= n; i++) { const t = (i / n) * T, k = i / n, px = x + vx * t + (q() - 0.5) * 5 * k, py = y + vy * t + (G * t * t) / 2 + (q() - 0.5) * 5 * k; B.push([px, py, lerp(r0, r1, k) * (0.88 + 0.22 * q()) * (k > 0.9 ? 1 - (k - 0.9) * 6 : 1), k]); } });
  for (const [px, py, r, k] of B) glow(c, px, py, r * 3.4, "#FF8A1E", 0.045);
  for (const [px, py, r] of B) { c.fillStyle = "#C86E08"; c.beginPath(); c.arc(px, py + r * 0.16, r, 0, TAU); c.fill(); }
  for (const [px, py, r, k] of B) { c.fillStyle = css(ramp(["#FFF6B0", "#FFD83A", "#FFB81E", "#F79A12"], k)); c.beginPath(); c.arc(px, py, r * 0.86, 0, TAU); c.fill(); }
  for (const [px, py, r, k] of B) { c.fillStyle = css("#FFFCE0", 0.9 - k * 0.45); c.beginPath(); c.arc(px - r * 0.2, py - r * 0.24, r * 0.4, 0, TAU); c.fill(); }
}
/** The finish looks up: the same mine lowered by `dy`, the dusk opened out above the roof. */
function panned(c, W, H, dy, o) {
  const K = W / AW, n = Math.ceil(dy / K) + SKY, p = new Pix(AW, n); for (let y = 0; y < n; y++) for (let x = 0; x < AW; x++) { let v = ramp(["#120638", "#3A1160", "#8A2E74", "#E0605A", "#FFB04A"], y / (dy / K + SKY)); if (hash(x, y, 4) > 0.9965 && y < n * 0.7) v = [255, 240, 230]; p.set(x, y, v); }
  c.imageSmoothingEnabled = false; c.drawImage(p.canvas(), 0, 0, AW * K, n * K); c.imageSmoothingEnabled = true; const m = cv(W * 2, H * 2), x = m.getContext("2d"); x.scale(2, 2); mine(x, W, H, { mood: "gold", skyless: true, ...o }); c.drawImage(m, 0, dy, W, H);
  return [W / 2, dy + 10];
}
const HATCH = (W) => [W / 2, (SKY * W) / AW + 4];

export const scenes = {
  start(c, W, H) { const m = mine(c, W, H, { map: OPEN, dig: { x: 4, y: 0.62, face: "down", spr: "down0" } }); beam(c, m, "down"); controls(c, W, H, 3); bloom(c, 7, 0.42); },
  mid(c, W, H) {
    const m = mine(c, W, H, { dig: { x: 4, y: 8, face: "right" } }); beam(c, m, "right"); const tx = m.X + 60; glow(c, tx + 2, m.Y + 2, 24, "#FFB04A", 0.9);
    // the bit biting: a few chunks of this layer's own rock
    for (const [dx, dy, r, q] of [[-4, -30, 6.4, 0.4], [10, -21, 4.8, 1.2], [-14, 25, 5.8, 2], [8, 27, 6.8, 0.9]]) { trail(c, tx, m.Y + 2, tx + dx, m.Y + dy, 7, "#FFB06A", 0.6); c.save(); c.translate(tx + dx, m.Y + dy); c.rotate(q); c.fillStyle = "#33222E"; c.fillRect(-r + 1, -r * 0.7 + 1.6, r * 2, r * 1.5); c.fillStyle = "#C08A8E"; c.fillRect(-r, -r * 0.7, r * 2, r * 1.4); c.fillStyle = "#F0C8B8"; c.fillRect(-r, -r * 0.7, r * 2, r * 0.45); c.restore(); }
    carried(c, m.X - 4, m.Y - 42, "38"); controls(c, W, H, 2); bloom(c, 7, 0.44);
  },
  // Home with the load that fills the vault: the view lifts, the roof glows and the first gold breaks out.
  win1(c, W, H) {
    const [x, y] = panned(c, W, H, H * 0.17, { dig: { x: 4, y: 0.75, face: "up", spr: "up0" }, run: 0.42 }); glow(c, x, y + 6, 230, "#FFB01E", 0.9);
    fountain(c, x, y + 6, [[-150, -300, 0.62, 9, 8], [150, -300, 0.62, 9, 8], [-58, -420, 0.72, 11, 9], [62, -410, 0.72, 11, 9]]); glow(c, x, y + 6, 74, "#FFFFFF", 1); for (const [px, py, r, t, q] of [[-98, -66, 13, 0.9, 0.3], [104, -58, 14, 0.6, -0.4], [-30, -112, 13, 0.45, 0.8]]) coin(c, x + px, y + py, r, t, q); bloom(c, 9, 0.46);
  },
  win2(c, W, H) {
    const big1 = H > 700, dy = H * 0.37, [x, y] = panned(c, W, H, dy, { run: 1.2 }), k = Math.sqrt(H / 792); glow(c, x, y, 360, "#FFB01E", 0.95);
    fountain(c, x, y + 8, [[-235, -520, 1.3], [235, -520, 1.3], [-165, -640, 1.42], [165, -640, 1.42], [-82, -700, 1.5], [84, -700, 1.5], [0, -716, 0.84]].map(([a, b, T]) => [a, b * k, T * k, 13, 12])); glow(c, x, y, 120, "#FFFFFF", 1);
    for (const [px, py, r, t, q] of [[0.1, 0.17, 18, 0.9, 0.3], [0.9, 0.15, 19, 0.6, -0.4], [0.3, 0.045, 16, 0.5, 0.8], [0.72, 0.05, 17, 1, 0.2]]) coin(c, W * px, H * py, r, t, q);
    const b = big1 ? 0.6 : 0.615; word(c, W, H * b, "VAULT", W * 0.93); word(c, W, H * b + W * 0.315, "FULL", W * 0.93); bloom(c, 10, 0.4);
  },
  // The words stay while the marquee runs, the fountain still playing above them.
  win3(c, W, H) {
    const tall = H > 700, [x, y] = panned(c, W, H, H * (tall ? 0.22 : 0.19), { run: 1.2 }), k = tall ? 1 : 0.86; glow(c, x, y, 300, "#FFB01E", 0.85); fountain(c, x, y + 6, [[-170, -390, 0.95, 11, 10], [170, -390, 0.95, 11, 10], [-60, -480, 1.05, 12, 10], [64, -470, 1.05, 12, 10]].map(([a, b, T, p, q]) => [a, b * k, T * k, p, q])); glow(c, x, y, 80, "#FFFFFF", 0.95);
    const w = W * (tall ? 0.74 : 0.68), b = H * (tall ? 0.425 : 0.43); word(c, W, b, "VAULT", w); word(c, W, b + w * 0.335, "FULL", w); edgeLight(c, W, H, "#FFA81E", 0.2); bloom(c, 9, 0.42); banked(c, W, H, [], true, H * (tall ? 0.66 : 0.735));
  },
  // The buzzer: nearly home, the hopper drops open and the load goes back down the shaft.
  loss1(c, W, H) {
    const m = mine(c, W, H, { map: LOSS, dig: { x: 4, y: 2.3, face: "up", spr: "up" }, lamp: 0.75, mood: "red" }); spill(c, m, [[0, 0.95, 12, 0.9, 0.2], [-0.2, 1.45, 11, 0.5, 0.7], [0.18, 1.72, 12, 0.8, -0.4]]); carried(c, m.X, m.Y - 74, "31", true); glow(c, m.X, m.Y + 24, 60, "#FFB01E", 0.8); controls(c, W, H, 1, 0.5); bloom(c, 8, 0.45);
  },
  loss2(c, W, H) {
    const m = mine(c, W, H, { map: LOSS, dig: { x: 4, y: 2.3, face: "up", spr: "up0" }, lamp: 0.4, mood: "red" }), n = Math.floor((H - m.Y) / (N * m.K)), L = []; for (let i = 0; i < n * 1.9; i++) L.push([((i * 37) % 11) / 11 * 0.52 - 0.26, 1.5 + i * 0.5 + (i * i) * 0.008, 10.5 + ((i * 13) % 5), 0.35 + ((i * 29) % 7) / 10, i * 0.9]); spill(c, m, L); carried(c, m.X, m.Y - 74, "9", true); controls(c, W, H, 1, 0.3); bloom(c, 8, 0.45);
  },
  loss3(c, W, H) { const m = mine(c, W, H, { map: LOSS, dig: { x: 4, y: 2.3, face: "up", spr: "up0" }, lamp: 0.12, mood: "red" }); const [x, fy] = m.at(4, 16), by = Math.min(fy + 12, H - 12); for (const [dx, dy, r, t, q] of [[-9, 0, 12, 0.9, 0.4], [12, 1, 12, 0.7, 1], [32, 1, 12, 0.95, 0.1], [2, -17, 12, 0.85, 0.7], [23, -16, 11, 0.6, 0.3], [11, -33, 12, 0.9, 0.2]]) coin(c, x + dx, by + dy, r, t, q); glow(c, x, by, 120, "#FF9A1E", 0.6); carried(c, m.X, m.Y - 74, "0", true); edgeLight(c, W, H, RD, 0.26); bloom(c, 8, 0.42); banked(c, W, H, [], false, H * 0.5); },
};
function spill(c, m, L) { const u = N * m.K; L.forEach(([dx, dy, r, t, q]) => { const x = m.X + dx * u, y = m.Y + dy * u; trail(c, x, y - 26 - dy * 5, x, y, r * 1.3, "#FFB01E", 0.55); coin(c, x, y, r, t, q); }); }
// Shared with rounds 2 and 3.
export { AW, DEEP, N, ROOF, SKY, STRATA, coin, fountain, panned, spill, SPR, DIG, GEM, facets, poly, mine, beam, carried, controls, vflip };
