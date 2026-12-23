// Grappler, flat: today's side-on jungle in clean layers of colour, the light falling through it. The level and the Captain's swing are the 3D-look screen's "mid".
import { TAU, clamp, mix, ease, rng, rgba, glow, lin, rad, path, spline, at, soft, hero, trail } from "/source/kit.js";
import { SHOTS as LEVEL } from "/swing/source/scene.js";
import { shape, rr, disc, clip, tint, leaf } from "/round-final/source/flat.js";
export const SPRITES = ["swing"];
export const SHOTS = { mid: LEVEL.mid };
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
function vine(g, pts, sd, w = 4.6) { // one clean rope in three tones, a pair of leaves at a time
  for (const [k, c, d] of [[w + 3.4, "#0A2A18", 0], [w, "#4B9A38", 0], [w * 0.36, "#C6F57C", -w * 0.16]]) { spline(g, pts.map(([x, y]) => [x + d, y])); g.strokeStyle = c; g.lineWidth = k; g.lineCap = "round"; g.stroke(); }
  const len = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0), q = rng(sd * 31 + 7);
  for (let d = 16, i = 0; d < len - 8; d += 21, i++) { const t = d / len, p = at(pts, t), a = at(pts, t + 0.01), dir = Math.atan2(a[1] - p[1], a[0] - p[0]), e = i % 2 ? 1 : -1; leaf(g, p[0], p[1], dir + e * (0.95 + 0.25 * q()), 16 + q() * 3, 5.6, ["#1F6E34", "#48A840", "#C4F27C"]); }
}
function ring(g, x, y) {
  glow(g, x, y, 66, "#FFC23C", 0.80, 1, 1, "source-over"); disc(g, x, y, 14.5, null, "#2A1603", 9.4); disc(g, x, y, 14.5, null, "#F0A01E", 6.6); g.lineCap = "round";
  g.beginPath(); g.arc(x, y, 15.6, Math.PI * 0.92, Math.PI * 1.86); g.strokeStyle = "#FFE57E"; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(x, y, 16.4, Math.PI * 1.12, Math.PI * 1.48); g.strokeStyle = "#FFFDE8"; g.lineWidth = 1.8; g.stroke(); g.beginPath(); g.arc(x, y, 12.8, Math.PI * 0.1, Math.PI * 0.8); g.strokeStyle = "#C26E10"; g.lineWidth = 2; g.stroke();
  for (const a of [-0.36, 0, 0.36]) { g.save(); g.translate(x + Math.sin(a) * 14.5, y - Math.cos(a) * 14.5); g.rotate(a); rr(g, -2.9, -5.6, 5.8, 11.2, 2, "#5DB443", "#0A2A18", 1.3); g.fillStyle = "#CBF785"; g.fillRect(-1.5, -4, 1.3, 8); g.restore(); }
}

export function draw(g, S, s, w, H) {
  const Y = (v) => v * H, ry = H * 0.865; back(g, H);
  for (const [x, W] of [[26, 42], [206, 34], [338, 50]]) trunk(g, x, W, ry + 2, ["#0E4234", "#175441", "#20684F", "#3B9070"], true, "#7FD0A4");
  g.fillStyle = lin(g, 0, H * 0.62, 0, ry, [[0, "rgba(120,220,180,0)"], [1, "rgba(120,220,180,0.34)"]]); g.fillRect(0, H * 0.62, 390, ry - H * 0.62);
  for (const [x, n, L, sd] of [[14, 8, 46, 2], [150, 6, 30, 5], [262, 6, 30, 9], [378, 8, 48, 4]]) reeds(g, x, ry + 3, n, L, ["#0D4432", "#1C6A4A", "#46A070"], sd);
  river(g, ry, H);
  const q = rng(19); for (let i = 0; i < 15; i++) { const x = 14 + q() * 362, y = H * (0.20 + 0.62 * q()), r = 1.2 + q() * 1.1; glow(g, x, y, r * 8, "#D8FF7A", 0.70); disc(g, x, y, r, "#F4FFC8"); } // fireflies, as today
  for (const [bx, x, y] of s.vines) { const y0 = roof(bx), y1 = Y(y) - 19; vine(g, [[bx, y0], [mix(bx, x, 0.35) + 3, mix(y0, y1, 0.4)], [x - 2, mix(y0, y1, 0.75)], [x, y1]], bx); }
  for (const [, x, y] of s.vines) ring(g, x, Y(y));
  trail(g, s.streak.map(([x, y]) => [x, Y(y)]), 13, "#FFA41C", 1, "source-over");
  const [name, hx, hy] = s.him, [bx, lag] = s.rope, y0 = roof(bx), y1 = Y(hy), dx = hx - bx;
  vine(g, [[bx, y0], ...[0.28, 0.58, 0.84].map((t) => [bx + dx * t + lag * Math.sin(Math.PI * Math.pow(t, 0.9)), mix(y0, y1, t)]), [hx, y1], [hx - 12, y1 + 16], [hx - 34, y1 + 40]], 76, 4.4);
  canopy(g);
  hero(g, S, name, hx, y1, { tall: 90, on: "handL", rim: { dir: [0.8, -0.7], col: "#EEFFC4", a: 0.95, d: 1.5 }, warm: { dir: [-0.8, 0.4], col: "#57D9B4", a: 0.45 } });
  for (const [k, c] of [[7, "#0A2A18"], [4.2, "#4B9A38"], [1.5, "#C6F57C"]]) { g.beginPath(); g.moveTo(hx - 0.5, y1 - 13); g.lineTo(hx, y1 - 4); g.strokeStyle = c; g.lineWidth = k; g.lineCap = "round"; g.stroke(); } // over his fist
  soft(g, 1.6, (c) => { const D = ["#03130F", "#05201A", "#0B3529"]; reeds(c, 6, H + 8, 7, 92, D, 3); reeds(c, 388, H + 8, 7, 96, D, 6); });
}
