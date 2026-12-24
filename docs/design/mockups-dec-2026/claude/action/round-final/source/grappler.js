// Grappler, flat: today's side-on jungle in clean layers of colour, the light falling through it. The levels and the Captain's places are the ones Joe approved (swing/source/scene.js); he and the pterodactyl are drawn.
import { TAU, clamp, mix, ease, rng, rgba, glow, lin, rad, path, spline, at, soft, hero, trail } from "/source/kit.js";
import { SHOTS as LEVEL } from "/swing/source/scene.js";
import { shape, rr, disc, clip, tint, leaf } from "/round-final/source/flat.js";
import { cel, poly, curve } from "/captain-joulz/source/captain2d.js";
export const SPRITES = { ready: 1.7, swing: 1.7, dangle: 1.7, danglelow: 1.7, soar: 1.15, victor: 1.15 };
export const SHOTS = Object.fromEntries(["start", "mid", "win-1", "win-2", "win-3", "loss-1", "loss-2", "loss-3"].map((n) => [n, LEVEL[n]]));
const WOOD = ["#1C120C", "#3B2718", "#5A3B24", "#8B6038"], LEAF = [["#0B3324", "#12492F", "#1C6A3C"], ["#1C6A3A", "#2F9446", "#7CCB56"], ["#2F8E42", "#5BBB4C", "#C8F57E"]];
const roof = (x) => 40 + 13 * Math.sin(x * 0.021 + 5) + 8 * Math.sin(x * 0.053 + 10); // the branch, where the level has it

function trunk(g, x, w, y1, c, bands, hang) { // a tall straight trunk, four flat tones across, ringed as today, flaring at its foot
  const [edge, dark, mid, lit] = c, f = (u, t) => x + u * w * 0.5 * (1 + 1.0 * Math.pow(ease(y1 - 120, y1, t), 2.2));
  const strip = (u0, u1, col) => { g.beginPath(); g.moveTo(f(u0, 0), -4); for (let y = 0; y <= y1; y += 8) g.lineTo(f(u0, y), y); g.lineTo(f(u0, y1), y1); g.lineTo(f(u1, y1), y1); for (let y = y1; y >= 0; y -= 8) g.lineTo(f(u1, y), y); g.lineTo(f(u1, 0), -4); g.closePath(); g.fillStyle = lin(g, 0, 0, 0, y1, [[0, tint(col, "#06231B", 0.45)], [0.35, col], [0.80, col], [1, tint(col, "#0A3A2E", 0.35)]]); g.fill(); };
  strip(-1, 1, edge); strip(-0.86, 0.94, dark); strip(-0.40, 0.94, mid); strip(0.52, 0.86, lit);
  if (bands) for (let y = 74, i = 0; y < y1 - 40; y += 62 + ((i * 37) % 29), i++) { const a = f(-1, y), b = f(1, y); g.beginPath(); g.moveTo(a, y); g.quadraticCurveTo(x, y + 6, b, y); g.strokeStyle = rgba(edge, 0.85); g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(f(-0.3, y), y + 6); g.quadraticCurveTo(x + w * 0.2, y + 6.6, f(0.86, y), y + 3.4); g.strokeStyle = rgba(hang, 0.55); g.lineWidth = 1.3; g.stroke(); }
}
function crowns(g, y, r, sd, fill, edge, H) { // round bushes, one flat colour, the light along their tops
  const q = rng(sd), L = []; for (let x = -20; x < 420; x += r * (0.9 + q() * 0.6)) L.push([x, y + (q() - 0.5) * r * 0.7, r * (0.75 + q() * 0.6)]);
  for (const [x, Y, R] of L) disc(g, x, Y, R, edge); g.fillStyle = fill; for (const [x, Y, R] of L) disc(g, x - 1.2, Y + 2.2, R, fill); g.fillRect(-4, y + 1, 400, H - y);
}
function back(g, H) {
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, "#0B3428"], [0.28, "#18604A"], [0.56, "#2F8C6C"], [0.80, "#206A55"], [1, "#0D3A30"]]); g.fillRect(0, 0, 390, H);
  glow(g, 322, H * 0.14, H * 0.66, "#D2FFB4", 0.60); glow(g, 190, H * 0.52, H * 0.42, "#8FF0C0", 0.42, 1.2, 0.8);
  const q = rng(8);
  for (let i = 0; i < 13; i++) { const x = i * 32 + q() * 20 - 6, w = 6 + q() * 9; g.fillStyle = "rgba(38,122,96,0.28)"; g.fillRect(x, 0, w, H * 0.87); }
  crowns(g, H * 0.70, 30, 5, "#2E8768", "#4CAA83", H);
  for (const [x, w] of [[80, 16], [140, 22], [174, 13], [268, 20], [304, 14], [382, 20], [-2, 14]]) { g.fillStyle = "#28795F"; g.fillRect(x - w / 2, 0, w, H * 0.87); g.fillStyle = "#30856A"; g.fillRect(x + w * 0.10, 0, w * 0.28, H * 0.87); }
  g.save(); g.globalCompositeOperation = "lighter"; for (const [x, w, a] of [[388, 46, 0.17], [326, 20, 0.12], [282, 34, 0.14], [222, 14, 0.10]]) shape(g, [[x, -4], [x + w, -4], [x + w - H * 0.44 + w * 0.7, H * 0.88], [x - H * 0.44 - w * 0.4, H * 0.88]], lin(g, x, 0, x - H * 0.38, H * 0.84, [[0, `rgba(224,255,176,${a * 1.5})`], [1, "rgba(200,255,190,0)"]])); g.restore(); // the sun, in clean shafts
  crowns(g, H * 0.775, 25, 11, "#1C6350", "#37907A", H); g.fillStyle = lin(g, 0, H * 0.60, 0, H * 0.88, [[0, "rgba(140,236,196,0)"], [1, "rgba(140,236,196,0.30)"]]); g.fillRect(0, H * 0.60, 390, H * 0.28);
}
function river(g, y, H) { // flat bands of water, crisp lines of light on it
  const wave = (Y, a, f, ph) => { g.beginPath(); g.moveTo(-4, H + 4); for (let x = -4; x <= 394; x += 4) g.lineTo(x, Y + a * Math.sin(x * f + ph)); g.lineTo(394, H + 4); g.closePath(); };
  [["#D8FFF0", 0, 1.2, 0.05, 0], ["#3FB3A8", 2, 1.2, 0.05, 0], ["#2C9A98", 20, 2, 0.032, 1.4], ["#1C7C82", 44, 2.6, 0.026, 3], ["#125C68", 72, 3, 0.021, 0.6], ["#0C4350", 98, 3, 0.018, 2.2]].forEach(([c, d, a, f, ph]) => { wave(y + d, a, f, ph); g.fillStyle = c; g.fill(); });
  const q = rng(14); for (let i = 0; i < 26; i++) { const v = Math.pow(q(), 1.3), Y = y + 8 + v * (H - y - 14), x = q() * 390, w = 8 + v * 26; rr(g, x - w, Y, w * 2, 1.3 + v * 1.1, 1, `rgba(206,255,240,${0.62 - 0.36 * v})`); }
  glow(g, 280, y + 10, 120, "#E6FFC0", 0.42, 1, 0.22);
}
function reeds(g, x, y, n, L, c, sd) { const q = rng(sd); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.3; leaf(g, x + (i - n / 2) * L * 0.07, y, a, L * (0.72 + 0.4 * q()), L * 0.13, c); } }
function canopy(g) {
  const q = rng(66); g.beginPath(); g.moveTo(-4, -4); for (let x = -4; x <= 394; x += 6) g.lineTo(x, roof(x) - 3); g.lineTo(394, -4); g.closePath(); g.fillStyle = "#06231A"; g.fill();
  const row = (n, k0, k1, L, c, dy) => { for (let i = 0; i < n; i++) { const x = -14 + (420 * (i + 0.5 * q())) / n, a = Math.PI * (0.20 + 0.60 * q()), l = L * (0.8 + 0.5 * q()); leaf(g, x, roof(x) * mix(k0, k1, q()) + dy, a, l, l * 0.30, c.map((h) => tint(h, "#D6FF8A", 0.10 * (x / 390)))); } };
  row(34, 0.55, 0.95, 32, ["#092C20", "#0F3E2B", "#17543A"], 0);
  g.lineCap = "round"; const b = []; for (let x = -10; x <= 400; x += 14) b.push([x, roof(x)]); for (const [w, c, d] of [[15, "#1C120C", 0], [11.5, "#5A3B24", 0], [4, "#8B6038", -2.6]]) { spline(g, b.map(([x, y]) => [x, y + d])); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
  row(30, 0.10, 0.62, 30, ["#12492F", "#1C6A3C", "#2F8A48"], -2); row(30, 0.0, 0.5, 27, ["#1C6A3A", "#2F9446", "#7CCB56"], -4); row(17, 0.0, 0.30, 25, ["#2F8E42", "#5BBB4C", "#C8F57E"], -6);
  for (const [x, a] of [[60, 1.9], [104, 1.3], [178, 1.75], [232, 1.35], [300, 1.8], [342, 1.3]]) leaf(g, x, roof(x) + 3, a, 27, 8, ["#1C6A3A", "#3BA04A", "#B4EC70"]);
}
export function vine(g, pts, sd, w = 4.6, lf = 1) { // one clean rope in three tones, a pair of leaves at a time
  for (const [k, c, d] of [[w + 3.4, "#0A2A18", 0], [w, "#4B9A38", 0], [w * 0.36, "#C6F57C", -w * 0.16]]) { spline(g, pts.map(([x, y]) => [x + d, y])); g.strokeStyle = c; g.lineWidth = k; g.lineCap = "round"; g.stroke(); }
  const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), q = rng(sd * 31 + 7);
  for (let d = 16 * lf, i = 0; d < len - 8; d += 21 * lf, i++) { const t = d / len, p = at(pts, t), a = at(pts, t + 0.01), dir = Math.atan2(a[1] - p[1], a[0] - p[0]), e = i % 2 ? 1 : -1; leaf(g, p[0], p[1], dir + e * (0.95 + 0.25 * q()), (16 + q() * 3) * lf, 5.6 * lf, ["#1F6E34", "#48A840", "#C4F27C"]); }
}
function ring(g, x, y) {
  glow(g, x, y, 66, "#FFC23C", 0.80, 1, 1, "source-over"); disc(g, x, y, 14.5, null, "#2A1603", 9.4); disc(g, x, y, 14.5, null, "#F0A01E", 6.6); g.lineCap = "round";
  g.beginPath(); g.arc(x, y, 15.6, Math.PI * 0.92, Math.PI * 1.86); g.strokeStyle = "#FFE57E"; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(x, y, 16.4, Math.PI * 1.12, Math.PI * 1.48); g.strokeStyle = "#FFFDE8"; g.lineWidth = 1.8; g.stroke(); g.beginPath(); g.arc(x, y, 12.8, Math.PI * 0.1, Math.PI * 0.8); g.strokeStyle = "#C26E10"; g.lineWidth = 2; g.stroke();
  for (const a of [-0.36, 0, 0.36]) { g.save(); g.translate(x + Math.sin(a) * 14.5, y - Math.cos(a) * 14.5); g.rotate(a); rr(g, -2.9, -5.6, 5.8, 11.2, 2, "#5DB443", "#0A2A18", 1.3); g.fillStyle = "#CBF785"; g.fillRect(-1.5, -4, 1.3, 8); g.restore(); }
}

function moss(g, x, w, y0, y1, sd) { const q = rng(sd); for (let i = 0; i < 26; i++) { const y = mix(y0, y1, q()), u = x + (q() - 0.5) * w * 0.86, r = 2.4 + q() * 4.5; disc(g, u, y, r, "#1F5A2C", null, 1, 1.5); disc(g, u - 0.8, y - 1.4, r * 0.66, "#4C9A3C", null, 1, 1.5); } }
function deck(g, x0, x1, y, struts) { // rough planks on struts, lashed to the trunk
  g.lineCap = "round"; for (const [a, b] of struts) for (const [W, c] of [[11, "#1C120C"], [7.6, "#5A3B24"], [2, "#9A6C40"]]) { g.beginPath(); g.moveTo(a, y + 8); g.lineTo(b, y + 62); g.strokeStyle = c; g.lineWidth = W; g.stroke(); }
  rr(g, x0, y, x1 - x0, 17, 3, "#5A3B24", "#1C120C", 2.4); g.fillStyle = "#A87646"; g.fillRect(x0 + 2, y + 1, x1 - x0 - 4, 5.4); g.fillStyle = "#E0B274"; g.fillRect(x0 + 2, y + 0.8, x1 - x0 - 4, 1.6);
  for (let x = x0 + 13; x < x1 - 4; x += 17) { g.fillStyle = "#2B1A0F"; g.fillRect(x, y + 1, 1.7, 15); if (x < x1 - 16) { disc(g, x + 5, y + 10.5, 1.3, "#E9C188"); disc(g, x + 12, y + 10.5, 1.3, "#E9C188"); } }
}
function flag(g, x, y, lit) { // the finish, as today: a chequered flag on a pole
  rr(g, x - 2.6, y - 112, 5.2, 114, 2, "#A87646", "#1C120C", 1.8); g.fillStyle = "#E8C08A"; g.fillRect(x - 1.4, y - 110, 1.5, 110); disc(g, x, y - 113, 4.2, "#FFCB45", "#1C120C", 1.6);
  const F = (u, v) => [x + 3 + u * 60, y - 108 + v * 42 + 5 * Math.sin(u * 5.2 + 0.6) * u + u * 3], cell = (i, j) => { const p = []; for (const [a, b] of [[0, 0], [0.5, 0], [1, 0], [1, 1], [0.5, 1], [0, 1]]) p.push(F((i + a) / 6, (j + b) / 4)); return p; };
  const edge = []; for (let i = 0; i <= 12; i++) edge.push(F(i / 12, 0)); for (let i = 12; i >= 0; i--) edge.push(F(i / 12, 1)); path(g, edge); g.strokeStyle = "#0A1210"; g.lineWidth = 3.4; g.lineJoin = "round"; g.stroke();
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) shape(g, cell(i, j), (i + j) & 1 ? "#141A22" : tint("#8FA39C", "#FFFFFF", lit));
}
/** The open country beyond the leaves: sky, sun, mountains. yh: the foot of the mountains. */
function sky(g, x0, x1, y0, yh, sun, k = 1, dim = 0) {
  const D = (c) => tint(c, "#2C4B58", dim), W = x1 - x0;
  g.fillStyle = lin(g, 0, y0, 0, yh, [[0, D("#3C9AE6")], [0.42, D("#86CBF2")], [0.74, D("#FFE9B8")], [1, D("#FFD08A")]]); g.fillRect(x0, y0, W, yh - y0 + 2);
  const [sx, sy, r] = sun; for (const [q, a] of [[3.3, 0.16], [2.3, 0.22], [1.6, 0.34]]) disc(g, sx, sy, r * q, `rgba(255,244,190,${a * (1 - dim)})`); disc(g, sx, sy, r, D("#FFFBE2")); disc(g, sx, sy, r * 0.82, D("#FFFFFF"));
  const puff = (x, y, w) => { const c = [[-0.5, 0, 0.15], [-0.30, -0.10, 0.20], [-0.05, -0.17, 0.24], [0.20, -0.10, 0.20], [0.42, -0.02, 0.14]]; for (const [col, d] of [[D("#C9DDF0"), 0], [D("#FFFFFF"), -0.035]]) { g.fillStyle = col; g.beginPath(); for (const [a, b, q] of c) { g.moveTo(x + a * w + q * w, y + (b + d) * w); g.arc(x + a * w, y + (b + d) * w, q * w * (d ? 0.94 : 1), 0, TAU); } g.fill(); } };
  g.save(); g.beginPath(); g.rect(x0, y0, W, yh - y0); g.clip(); for (const [u, v, w] of [[0.20, 0.17, 92], [0.92, 0.30, 118], [0.62, 0.09, 78], [0.30, 0.52, 74], [0.98, 0.62, 80]]) { const y = y0 + v * (yh - y0); g.save(); g.beginPath(); g.rect(x0, y0, W, y - y0 + w * k * 0.07); g.clip(); puff(x0 + u * W, y, w * k); g.restore(); }
  const range = (base, amp, sd, n, c, l, snow) => { const q = rng(sd), P = []; for (let i = -1; i <= n + 1; i++) P.push([x0 + (i / n) * W, base - amp * (0.52 + 0.48 * q())]); for (let i = 0; i < P.length - 1; i++) { const [x, y] = P[i], a = (P[i - 1]?.[0] ?? x - W / n) * 0.5 + x * 0.5, b = (x + P[i + 1][0]) / 2, L = Math.max(x - a, b - x) * 1.9; shape(g, [[x, y], [x + L, base + 2], [x - L, base + 2]], D(c)); shape(g, [[x, y], [x + L, base + 2], [x + L * 0.30, base + 2], [x + L * 0.10, y + (base - y) * 0.55], [x + L * 0.16, y + (base - y) * 0.30]], D(l)); if (snow) { const s1 = 0.30, h = base - y; shape(g, [[x, y], [x + L * s1, y + h * s1], [x + L * 0.17, y + h * 0.25], [x + L * 0.06, y + h * 0.40], [x - L * 0.07, y + h * 0.24], [x - L * 0.17, y + h * 0.36], [x - L * s1, y + h * s1]], D("#D9E8F6")); shape(g, [[x, y], [x + L * s1, y + h * s1], [x + L * 0.17, y + h * 0.25], [x + L * 0.10, y + h * 0.33], [x + L * 0.03, y + h * 0.16]], D("#FFFFFF")); } } };
  range(yh, (yh - y0) * 0.34, 7, 4, "#7FA6C6", "#A9C8DC", true); g.fillStyle = lin(g, 0, yh - 90, 0, yh, [[0, "rgba(255,232,190,0)"], [1, `rgba(255,232,190,${0.55 * (1 - dim)})`]]); g.fillRect(x0, yh - 90, W, 90); range(yh, (yh - y0) * 0.17, 21, 6, "#3F7F78", "#5FA58A", false); g.restore();
}
/** The way out: a gap in the leaves with the day behind it. open 1 to 0: vines drop and the leaves close over it. */
function way(g, H, [ex, open, light], ry) {
  const y0 = H * 0.03, y1 = H * 0.885, W = 78, edge = (t, k = 1) => [ex + 26 - (W + 34) * Math.pow(Math.sin(Math.PI * mix(0.17, 0.93, t)), 0.62) * k, mix(y0, y1, t)], P = Array.from({ length: 41 }, (_, i) => edge(i / 40));
  if (open > 0.02) { g.save(); path(g, [...P, [394, y1], [394, y0]]); g.clip(); sky(g, ex - W - 44, 392, y0, H * 0.70, [ex + 4, H * 0.27, 19], 0.62, 0.62 * (1 - light)); crowns(g, H * 0.715, 16, 31, tint("#2F9A5C", "#1B4A44", 1 - light), tint("#8FE07C", "#2C6A58", 1 - light), H); crowns(g, H * 0.78, 22, 37, tint("#1F7F4E", "#143C38", 1 - light), tint("#6CCB66", "#235A4C", 1 - light), H); g.restore(); glow(g, ex + 14, H * 0.36, H * 0.50, "#FFF2B4", 0.34 * light); }
  else { g.save(); path(g, [...P, [394, y1], [394, y0]]); g.fillStyle = "#0A2A22"; g.fill(); g.restore(); }
  const q = rng(77); // the leaves round it, dark at the back and sunlit at the rim
  for (const [n, d0, d1, L, c] of [[96, -56, -14, 38, LEAF[0]], [84, -30, 8, 33, LEAF[1]], [62, -8, 20, 27, LEAF[2]]]) for (let i = 0; i < n; i++) { const t = (i + q()) / n, [x, y] = edge(t), d = mix(d0, d1, q()), a = Math.PI + (t - 0.5) * 1.9 + (q() - 0.5) * 1.5, l = L * (0.75 + 0.5 * q()); leaf(g, x + d, y, a, l, l * 0.30, c.map((h) => tint(h, "#0B3A30", (1 - light) * 0.45))); }
  if (open < 0.95) { const fall = 1 - open; for (let i = 0; i < 11; i++) { const x = ex - 58 + i * 12.6 + (q() - 0.5) * 5, y = mix(y0 + 20, mix(H * 0.52, H * 0.86, fall), Math.min(1, fall * 1.35) * (0.72 + 0.28 * q())); const a = y0 - 4 - 19 * q(); vine(g, [[x, a], [x + 3 * Math.sin(i), mix(y0, y, 0.4)], [x - 3 * Math.sin(i * 2), mix(y0, y, 0.75)], [x, y]], i + 40, 4); } for (let i = 0; i < 90 * fall; i++) { const x = ex - 66 + q() * 136, y = mix(y0 + 10, mix(H * 0.40, H * 0.86, fall), q()), l = 22 + q() * 12; leaf(g, x, y, Math.PI * (0.25 + 0.5 * q()), l, l * 0.3, LEAF[Math.floor(q() * 2.3)].map((h) => tint(h, "#0B3A30", 0.35))); } }
}
/** The pterodactyl, drawn: broad wings on long fingers, an open beak. x, y its chest, w its span. */
function ptero(g, x, y, w, rot = 0, flip = false) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale((flip ? -1 : 1) * (w / 330), w / 330); const G1 = { base: "#2F8F4A", shade: "#1C6236", light: "#7FD66E" }, WING = { base: "#227A46", shade: "#155430", light: "#58BE62" }, FAR = { base: "#1A6540", shade: "#10472D", light: "#3E9C5C" }, k = clamp(1.1 + 60 / w, 1, 2);
  const wing = (S, wr, tips, hip, c) => { // a skin stretched over four fingers, scalloped between them
    const P = new Path2D(); P.moveTo(...S); P.quadraticCurveTo((S[0] + wr[0]) / 2, (S[1] + wr[1]) / 2 - 9, ...wr); P.quadraticCurveTo((wr[0] + tips[0][0]) / 2, (wr[1] + tips[0][1]) / 2 - 8, ...tips[0]); const all = [...tips, hip]; for (let i = 0; i < all.length - 1; i++) { const a = all[i], b = all[i + 1]; P.quadraticCurveTo((a[0] + b[0]) / 2 + (wr[0] - (a[0] + b[0]) / 2) * 0.34, (a[1] + b[1]) / 2 + (wr[1] - (a[1] + b[1]) / 2) * 0.34, ...b); } P.closePath(); cel(g, P, c, { ink: 2.6 * k, ds: 9, dl: 3 });
    g.lineCap = "round"; for (const t of tips) for (const [W, col] of [[5.4, "#0A2014"], [2.8, c.light]]) { g.beginPath(); g.moveTo(...wr); g.quadraticCurveTo((wr[0] + t[0]) / 2, (wr[1] + t[1]) / 2 - 6, ...t); g.strokeStyle = col; g.lineWidth = W; g.stroke(); }
    for (const [W, col] of [[15, "#0A2014"], [9.6, G1.base], [3, G1.light]]) { g.beginPath(); g.moveTo(S[0], S[1] - (W < 5 ? 3 : 0)); g.quadraticCurveTo((S[0] + wr[0]) / 2, (S[1] + wr[1]) / 2 - 9, wr[0], wr[1] - (W < 5 ? 2 : 0)); g.strokeStyle = col; g.lineWidth = W; g.stroke(); } for (const a of [-2.3, -1.7, -1.1]) shape(g, [[wr[0] - 2, wr[1]], [wr[0] + Math.cos(a) * 13, wr[1] + Math.sin(a) * 13], [wr[0] + 3, wr[1] + 1]], "#F3E6B8", "#0A2014", 1.2); };
  wing([14, -10], [72, -66], [[168, -88], [146, -34], [104, 2], [66, 20]], [30, 16], FAR);
  for (const [a, b] of [[34, 14], [44, 6]]) { for (const [W, c] of [[11, "#0A2014"], [6.4, G1.shade]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + 28, b + 14, a + 52, b + 10); g.strokeStyle = c; g.lineWidth = W; g.stroke(); } for (const d of [-5, 0, 5]) { g.beginPath(); g.moveTo(a + 52, b + 10); g.lineTo(a + 64, b + 11 + d); g.strokeStyle = "#0A2014"; g.lineWidth = 3.4; g.stroke(); } }
  cel(g, curve([[-34, -12], [-10, -22], [26, -12], [56, 6], [72, 12, 1], [48, 20], [10, 22], [-24, 12]]), G1, { ink: 2.6 * k, ds: 9, dl: 3 }); g.fillStyle = "#A8DC86"; g.fill(curve([[-26, 6], [0, 13], [34, 14], [8, 19], [-18, 13]]));
  wing([-14, 0], [-84, -14], [[-168, 54], [-122, 56], [-78, 60], [-36, 48]], [8, 20], WING);
  cel(g, curve([[-20, -18], [-42, -38], [-62, -46], [-72, -36], [-52, -20], [-34, 2]]), G1, { ink: 2.6 * k, ds: 6, dl: 2.6 }); // the neck
  cel(g, poly([[-60, -54], [-20, -76], [-34, -52], [-52, -38]]), { base: "#E2703A", shade: "#A9431F", light: "#FFB070" }, { ink: 2.4 * k, ds: 5, dl: 2.4 }); // the crest
  cel(g, poly([[-70, -32], [-86, -22], [-128, -4], [-92, -12], [-62, -18]]), { base: "#D89A44", shade: "#A2662A", light: "#F4CE84" }, { ink: 2.4 * k, ds: 4, dl: 1.6 }); shape(g, [[-72, -33], [-122, -38], [-90, -20], [-66, -20]], "#7A1420"); // the open beak
  cel(g, poly([[-58, -56], [-78, -56], [-142, -42], [-92, -36], [-70, -30], [-54, -36]]), G1, { ink: 2.4 * k, ds: 5, dl: 2.6 }); shape(g, [[-86, -53], [-142, -42], [-94, -38], [-84, -44]], "#E8B45C");
  for (const [a, b] of [[-124, -40.5], [-113, -39], [-102, -37.4], [-91, -35.6]]) shape(g, [[a, b], [a + 7, b + 0.8], [a + 2.4, b + 9]], "#FFFBE8", "#0A2014", 0.9); for (const [a, b] of [[-112, -8.5], [-101, -13], [-90, -17]]) shape(g, [[a, b], [a + 7, b - 3], [a + 1.4, b - 9.6]], "#FFFBE8", "#0A2014", 0.9);
  shape(g, [[-79, -51], [-66, -49], [-70, -44], [-77, -46]], "#FFE03C", "#0A2014", 1.6); disc(g, -72.4, -47.4, 1.5, "#0A2014"); g.beginPath(); g.moveTo(-83, -54); g.lineTo(-64, -50.6); g.strokeStyle = "#0A2014"; g.lineWidth = 3; g.stroke(); g.restore();
}
/** Out of the canopy: the whole valley in the sun. */
function open(g, S, s, H) {
  const yh = H * 0.70, k = clamp(H / 792, 0.8, 1), [hx, hy, rot = 0] = s.him.slice(1), Y = (v) => v * H, tall = 90 * s.big * k;
  sky(g, 0, 390, 0, yh, [s.sun[0], Y(s.sun[1]), 34 * k]);
  const q = rng(4), mid = (y) => { const v = clamp((y - yh - 12) / (H - yh)); return 232 - 58 * Math.sin(v * 5.2) * (0.35 + v) + 12 * v; }, half = (y) => 5 + 52 * Math.pow(clamp((y - yh - 12) / (H - yh)), 1.25);
  crowns(g, yh + 5, 8, 51, "#7CC878", "#D6F2A4", H); crowns(g, yh + 14, 10, 52, "#57B266", "#B6E88A", H);
  { const L = [], R = []; for (let y = yh + 12; y <= H + 8; y += 6) { L.push([mid(y) - half(y), y]); R.unshift([mid(y) + half(y), y]); } path(g, [...L, ...R]); g.fillStyle = "#4FC3DC"; g.fill(); g.save(); g.clip(); path(g, [...L.map(([x, y]) => [x - 9, y]), ...R.map(([x, y]) => [x - half(y) * 1.3, y])]); g.fillStyle = "#37A6C8"; g.fill(); for (let i = 0; i < 22; i++) { const y = yh + 18 + Math.pow(q(), 0.8) * (H - yh - 22), h = half(y), w = h * (0.3 + 0.5 * q()); rr(g, mid(y) + (q() - 0.5) * h - w / 2, y, w, 1.2 + h * 0.02, 1, "rgba(240,255,255,0.85)"); } g.restore(); }
  for (let y = yh + 22, row = 0; y < H + 44; row++) { // the roof of the jungle, tree by tree, down to our feet
    const v = clamp((y - yh) / (H - yh)), r = mix(8, 34, v), c = [["#3FA257", "#5CC067", "#A9E67C"], ["#2F9350", "#4DB35E", "#98DE74"], ["#37994F", "#55B95C", "#B8EE80"]];
    for (let x = -20 + (row % 2) * r * 0.75; x < 412; x += r * 1.5) { const X = x + (q() - 0.5) * r * 0.5, Y0 = y + (q() - 0.5) * r * 0.4, t = c[Math.floor(q() * 3)].map((h) => tint(h, "#0E5A3C", 0.10 + v * 0.34)); if (Math.abs(X - mid(Y0 + r * 0.2)) < half(Y0 + r * 0.2) + r * 0.72) continue; disc(g, X, Y0 + 3, r * 1.06, tint(t[0], "#06321F", 0.62)); disc(g, X, Y0, r, t[0]); for (const [a, b, k2] of [[-0.42, -0.10, 0.44], [0.36, -0.22, 0.46], [-0.06, -0.46, 0.50], [0.02, 0.10, 0.36]]) { disc(g, X + a * r, Y0 + b * r, k2 * r, t[2]); disc(g, X + a * r - 0.4, Y0 + b * r + r * 0.09, k2 * r, t[1]); } }
    y += r * 0.86;
  }
  if (s.away) ptero(g, s.away[0], Y(s.away[1]), s.away[2], -0.12);
  if (s.burst) { // the canopy he has just torn through
    const e = (t) => [mix(168, 30, Math.pow(t, 0.7)) + 14 * Math.sin(t * 9), t * H * 1.02], p = rng(31); path(g, [[-6, -6], ...Array.from({ length: 30 }, (_, i) => { const a = e(i / 29); return [a[0] - 22, a[1]]; }), [-6, H + 6]]); g.fillStyle = "#0E3F2A"; g.fill();
    for (const [n, d0, d1, L, c] of [[60, -74, -14, 56, LEAF[0]], [54, -50, -4, 52, LEAF[1]], [40, -26, 4, 46, LEAF[2]]]) for (let i = 0; i < n; i++) { const t = (i + p()) / n, [x, y] = e(t), l = L * (0.75 + 0.5 * p()); leaf(g, x + mix(d0, d1, p()), y, (p() - 0.5) * 1.9 + 0.25, l, l * 0.28, c); }
    vine(g, [[92, -6], [74, H * 0.12], [58, H * 0.24], [70, H * 0.36], [54, H * 0.42]], 12, 5.4);
  }
  if (s.streak) trail(g, s.streak.map(([x, y]) => [x, Y(y)]), 26 * k, "#FF9A12", 1, "source-over");
  if (s.cliff) { // the last limb, out over the valley
    const y = Y(s.cliff), limb = (d, c, w) => { g.beginPath(); g.moveTo(-10, y + 34 + d); g.bezierCurveTo(70, y + 26 + d, 150, y + 14 + d, 286, y + 8 + d); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(); };
    g.beginPath(); const T = (d) => { g.beginPath(); g.moveTo(-10, y - 2 - d); g.bezierCurveTo(90, y + 2 - d, 190, y - 1 - d, 292, y - 8 - d); g.quadraticCurveTo(300, y - 4, 290, y + 2 + d); g.bezierCurveTo(200, y + 22 + d, 100, y + 46 + d, -10, y + 58 + d); g.closePath(); }; T(3); g.fillStyle = "#1C120C"; g.fill(); T(0); g.fillStyle = "#4A2F1C"; g.fill(); g.save(); T(0); g.clip(); limb(-18, "#7A5230", 22); limb(-30, "#A87646", 9); for (const [a, b] of [[10, 34], [80, 26], [150, 14]]) { g.beginPath(); g.moveTo(a, y + b); g.quadraticCurveTo(a + 40, y + b - 8, a + 78, y + b - 12); g.strokeStyle = "#2B1A0F"; g.lineWidth = 2; g.stroke(); } g.restore();
    const p = rng(8); for (const x of [16, 74, 246, 282]) for (let i = 0; i < 5; i++) leaf(g, x + i * 3, y + 4, -Math.PI / 2 + (i - 2) * 0.55 + (p() - 0.5) * 0.3, 30 + p() * 12, 9, LEAF[1 + (i & 1)]);
  }
  const t = { tall, rot, rim: { dir: [s.sun[0] - hx, Y(s.sun[1]) - Y(hy)], col: "#FFF6C8", a: 1, d: 2.6 }, warm: { dir: [-0.5, 0.8], col: "#8FE07C", a: 0.35, d: 2.2 } };
  if (s.him[0] === "victor") hero(g, S, "victor", hx, Y(hy) + 2, { ...t, on: "ground" }); else hero(g, S, s.him[0], hx, Y(hy), { ...t, on: "chest" });
}

export function draw(g, S, s, w, H) {
  g.save(); g.translate(-(390 - w) / 2, 0); g.w = w; const Y = (v) => v * H, ry = H * 0.865, k = clamp(H / 792, 0.8, 1), top = (x) => roof(x) * k, NEAR = ["#0E4234", "#175441", "#20684F", "#3B9070"];
  if (s.sun) { open(g, S, s, H); g.restore(); return; }
  back(g, H);
  for (const [x, W] of s.exit ? [[34, 40]] : s.deck ? [[262, 34]] : [[26, 42], [206, 34], [338, 50]]) trunk(g, x, W, ry + 2, NEAR, true, "#7FD0A4");
  g.fillStyle = lin(g, 0, H * 0.62, 0, ry, [[0, "rgba(120,220,180,0)"], [1, "rgba(120,220,180,0.34)"]]); g.fillRect(0, H * 0.62, 390, ry - H * 0.62);
  if (s.exit) way(g, H, s.exit, ry);
  for (const [x, n, L, sd] of [[14, 8, 46, 2], [150, 6, 30, 5], [262, 6, 30, 9], [378, 8, 48, 4]]) reeds(g, x, ry + 3, n, L, ["#0D4432", "#1C6A4A", "#46A070"], sd);
  if (s.flag) { trunk(g, 378, 58, ry + 2, WOOD, true, "#B98A54"); moss(g, 378, 58, H * 0.1, H * 0.8, 6); }
  if (s.deck) { trunk(g, 14, 62, ry + 2, WOOD, true, "#B98A54"); moss(g, 14, 62, H * 0.1, H * 0.8, 9); }
  river(g, ry, H); if (s.exit) glow(g, s.exit[0], ry + 18, 130, "#FFF0B0", 0.6 * s.exit[2], 1, 0.3);
  const q = rng(19); for (let i = 0; i < 15; i++) { const x = 14 + q() * 362, y = H * (0.20 + 0.62 * q()), r = 1.2 + q() * 1.1; if (s.exit && x > s.exit[0] - 100) continue; glow(g, x, y, r * 8, "#D8FF7A", 0.70); disc(g, x, y, r, "#F4FFC8"); } // fireflies, as today
  if (s.flag) { deck(g, s.flag[0] - 34, 420, Y(s.flag[1]), [[s.flag[0] + 2, s.flag[0] + 52]]); flag(g, s.flag[0] - 4, Y(s.flag[1]), s.exit[2]); }
  if (s.deck) deck(g, s.deck[0], s.deck[1], Y(s.deck[2]), [[s.deck[1] - 26, s.deck[1] - 78]]);
  for (const [bx, x, y] of s.vines) { const y0 = top(bx), y1 = Y(y) - 19; vine(g, [[bx, y0], [mix(bx, x, 0.35) + 3, mix(y0, y1, 0.4)], [x - 2, mix(y0, y1, 0.75)], [x, y1]], bx); }
  for (const [, x, y] of s.vines) ring(g, x, Y(y));
  if (s.streak) trail(g, s.streak.map(([x, y]) => [x, Y(y)]), 13, "#FFA41C", 1, "source-over");
  const [name, hx, hy] = s.him, y1 = Y(hy), rim = { rim: { dir: [0.8, -0.7], col: "#EEFFC4", a: 0.95, d: 1.7 }, warm: { dir: [-0.8, 0.4], col: "#57D9B4", a: 0.45 } };
  if (s.rope) { const [bx, lag] = s.rope, y0 = top(bx), dx = hx - bx; vine(g, [[bx, y0], ...[0.28, 0.58, 0.84].map((t) => [bx + dx * t + lag * Math.sin(Math.PI * Math.pow(t, 0.9)), mix(y0, y1, t)]), [hx, y1], [hx - 12, y1 + 16], [hx - (lag < 0 ? 34 : 14), y1 + 40]], 76, 4.4); }
  g.save(); g.scale(1, k); canopy(g); g.restore();
  hero(g, S, name, hx, s.rope ? y1 : y1 + 0.5, { tall: 90, on: s.rope ? "handL" : "bootR", ...rim });
  if (s.ptero) { const [, x, y, W, rot] = s.ptero; ptero(g, x, Y(y), W * mix(0.9, 1, (k - 0.8) / 0.2), rot); }
  soft(g, 1.6, (c) => { const D = ["#03130F", "#05201A", "#0B3529"]; reeds(c, 6 + (390 - w) / 2, H + 8, 7, 92, D, 3); reeds(c, w - 2, H + 8, 7, 96, D, 6); });
  if (s.day < 0.5) { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = lin(g, 120, 0, 390, 0, [[0, "rgba(40,70,90,0)"], [1, `rgba(40,66,92,${(0.5 - s.day) * 4.4})`]]); g.fillRect(0, 0, 390, H); g.restore(); }
  g.restore();
}
