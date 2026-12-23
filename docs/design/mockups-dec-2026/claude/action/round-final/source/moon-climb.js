// Moon Climb, flat: today's straight-on shaft with its brick walls, moon and pagodas, redrawn in clean shapes and lit by the moon. The levels and the Captain's places are the ones Joe approved (ricochet/source/scene.js); the Captain is the drawn one (captain2d.js).
import { TAU, clamp, mix, ease, rng, rgba, hash, glow, lin, rad, path, spline, at, hero, soft } from "/source/kit.js";
import { SHOTS as LEVEL, lantern } from "/ricochet/source/scene.js";
import { shape, rr, disc, clip, tint, leaf, spark, ribbon } from "/round-final/source/flat.js";
const pick = (...n) => Object.fromEntries(n.map((k) => [k, { blades: [], ice: [], moss: [], vines: [], sky: [], stars: [], niches: [], ledge: [], ...LEVEL[k] }]));
export const SPRITES = { ready: 1.5, coil: 1.5, crouch: 1.5, celebrate: 1.5, victor: 1.5, wall: 1.5, hang: 1.5, hanglow: 1.5 };
export const SHOTS = pick("start", "mid", "win-1", "win-2", "win-3", "loss-1", "loss-2", "loss-3");
const WL = 56, WR = 334, ROW = 29;

function moon(g, x, y, r) {
  for (const [k, a] of [[5.4, 0.42], [3.0, 0.40]]) glow(g, x, y, r * k, k > 4 ? "#5C7FE0" : "#F2D090", a);
  for (const [k, a] of [[1.52, 0.05], [1.28, 0.08], [1.12, 0.13]]) disc(g, x, y, r * k, `rgba(255,236,190,${a})`);
  disc(g, x, y, r, "#FFF3CF");
  clip(g, () => disc(g, x, y, r), () => {
    g.fillStyle = "#F0D79C"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x - r * 0.13, y - r * 0.11, r * 0.985, 0, TAU, true); g.fill(); // the turn away from the light
    for (const [a, b, w, h, t] of [[-0.34, -0.30, 0.34, 0.24, 0.3], [-0.02, -0.10, 0.36, 0.28, 0], [0.30, 0.34, 0.30, 0.22, -0.4], [-0.45, 0.28, 0.22, 0.16, 0.2]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, w * r, h * r, t, 0, TAU); g.fillStyle = "rgba(232,202,140,0.55)"; g.fill(); } // the seas
    for (const [a, b, q] of [[-0.42, -0.62, 0.11], [0.04, -0.66, 0.14], [0.40, -0.36, 0.09], [0.62, -0.10, 0.17], [-0.70, -0.06, 0.12], [-0.12, 0.14, 0.17], [0.22, -0.08, 0.07], [-0.30, 0.56, 0.13], [0.16, 0.60, 0.09], [0.52, 0.52, 0.12], [-0.60, 0.40, 0.07], [0.36, 0.14, 0.05], [-0.22, -0.30, 0.06]]) {
      const X = x + a * r, Y = y + b * r, R = q * r; disc(g, X + R * 0.10, Y + R * 0.12, R * 1.06, "#FFFBE6"); disc(g, X, Y, R, "#E3C486"); clip(g, () => disc(g, X, Y, R), () => disc(g, X + R * 0.26, Y + R * 0.30, R * 0.92, "#F3DDA6"));
    }
  });
  glow(g, x, y, r * 1.5, "#FFE9B8", 0.14);
}
function cloud(g, x, y, w, h, c, edge, sd) { // a long flat cloud, its top lit
  const q = rng(sd), n = 7, p = []; for (let i = 0; i <= n; i++) p.push([x + (w * i) / n, y - h * Math.sin((Math.PI * i) / n) * (0.55 + 0.7 * q())]);
  const top = (d) => { g.beginPath(); g.moveTo(x - 14, y + d); for (let i = 0; i < n; i++) { const [a, b] = p[i], [c_, e] = p[i + 1], m = (a + c_) / 2; g.bezierCurveTo(a + 2, b - h * 0.55 + d, m, b - h * 0.5 + d, c_, e + d); } g.lineTo(x + w + 14, y + d); g.quadraticCurveTo(x + w / 2, y + h * 0.30 + d, x - 14, y + d); g.closePath(); };
  top(0); g.fillStyle = edge; g.fill(); top(2.2); g.fillStyle = c; g.fill();
}
function ridge(g, y, amp, sd, fill, edge, H) {
  const f = (x) => y - amp * (0.55 * Math.sin(x * 0.0135 + sd) + 0.32 * Math.sin(x * 0.031 + sd * 2.3) + 0.12 * Math.sin(x * 0.074 + sd * 5));
  g.beginPath(); g.moveTo(-4, H); for (let x = -4; x <= 394; x += 3) g.lineTo(x, f(x)); g.lineTo(394, H); g.closePath(); g.fillStyle = fill; g.fill();
  g.beginPath(); for (let x = -4; x <= 394; x += 3) g.lineTo(x, f(x)); g.strokeStyle = edge; g.lineWidth = 1.2; g.stroke();
}
function pagoda(g, x, base, s, body, roof, edge, tiers, win) { // front on, as today: tiers, upturned eaves, lit windows, a moonlit edge
  let y = base, w = 46 * s;
  for (let i = 0; i < tiers; i++) {
    const h = 24 * s * (1 - i * 0.05), ww = w * (1 - i * 0.115), e = ww * 0.84, hh = 12 * s;
    g.fillStyle = body; g.fillRect(x - ww / 2, y - h, ww, h); g.fillStyle = "rgba(4,8,30,0.28)"; g.fillRect(x - ww / 2, y - h, ww, h * 0.26);
    for (const q of [-0.27, 0, 0.27]) { g.fillStyle = win; g.fillRect(x + q * ww - 1.9 * s, y - h * 0.60, 3.8 * s, 8 * s); g.fillStyle = body; g.fillRect(x + q * ww - 0.3 * s, y - h * 0.60, 0.6 * s, 8 * s); }
    g.fillStyle = edge; g.fillRect(x + ww / 2 - 1.1, y - h, 1.1, h);
    y -= h;
    const r = (d) => { g.beginPath(); g.moveTo(x - e - 2 * s, y - 4 * s + d); g.quadraticCurveTo(x - e * 0.84, y + 4 * s, x - e * 0.66, y + 3 * s); g.lineTo(x + e * 0.66, y + 3 * s); g.quadraticCurveTo(x + e * 0.84, y + 4 * s, x + e + 2 * s, y - 4 * s + d); g.quadraticCurveTo(x + ww * 0.52, y - 1.5 * s + d, x + ww * 0.38, y - hh + d); g.lineTo(x - ww * 0.38, y - hh + d); g.quadraticCurveTo(x - ww * 0.52, y - 1.5 * s + d, x - e - 2 * s, y - 4 * s + d); g.closePath(); };
    r(0); g.fillStyle = edge; g.fill(); r(1.1); g.fillStyle = roof; g.fill();
    y -= hh * 0.86;
  }
  g.fillStyle = roof; g.fillRect(x - 1.2 * s, y - 32 * s, 2.4 * s, 32 * s); for (const q of [8, 14, 20]) disc(g, x, y - q * s, (6.4 - q * 0.18) * s, roof, null, 1, 0.26);
}
const haze = (g, y0, y1, c, a) => { g.fillStyle = lin(g, 0, y0, 0, y1, [[0, rgba(c, 0)], [1, rgba(c, a)]]); g.fillRect(0, y0, 390, y1 - y0); };

function night(g, H, s, m) {
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, "#060919"], [0.26, "#0D1638"], [0.55, "#1A2C68"], [0.80, "#2A4488"], [1, "#35549C"]]); g.fillRect(0, 0, 390, H);
  const q = rng(23); for (let i = 0; i < 120; i++) { const x = 58 + q() * 274, y = q() * H * 0.62, r = 0.45 + q() * 0.55, d = Math.hypot(x - m[0], y - m[1]); if (d < 100) continue; disc(g, x, y, r, `rgba(226,234,255,${(0.35 + 0.6 * q()) * (1 - y / H)})`); }
  for (const [x, y, r, a] of [[112, 44, 7, 0.95], [286, 66, 5, 0.8], [152, 128, 5, 0.75], [92, 232, 6, 0.8], [312, 174, 4.5, 0.6], [212, 24, 4, 0.65], [84, 396, 4, 0.5]]) if (Math.hypot(x - m[0], y - m[1]) > m[2] * 1.55) spark(g, x, y, r, a);
  const z = s.blaze ?? 0; if (z) { glow(g, m[0], m[1], m[2] * 4.2, "#FFE2A0", 0.55 * z); glow(g, m[0], m[1], m[2] * 2.2, "#FFF3D0", 0.55 * z); }
  moon(g, ...m);
  cloud(g, 60, m[1] + 58, 150, 15, "#35477F", "#8FA0CC", 3); cloud(g, 196, m[1] + 84, 150, 17, "#3A4D88", "#D8CDB6", 8); cloud(g, 236, m[1] - 118, 112, 11, "#1F2E62", "#5F74B2", 5); cloud(g, 40, m[1] - 60, 96, 10, "#223268", "#6A7FBC", 12);
  const b = H * 0.86 + 40 + (s.summit === 0 ? 74 : s.out ? 26 : 0);
  ridge(g, b - 150, 26, 1.2, "#2B4286", "#5B78C0", H); haze(g, b - 170, H, "#5F80CC", 0.50);
  pagoda(g, 96, b - 34, 0.86, "#253A7C", "#1F3270", "#6C88CE", 6, "rgba(255,206,132,0.50)"); pagoda(g, 312, b - 42, 0.70, "#293F83", "#233776", "#6C88CE", 5, "rgba(255,206,132,0.44)");
  ridge(g, b - 58, 22, 3.6, "#233A7C", "#5673BC", H); haze(g, b - 100, H, "#587AC8", 0.42);
  pagoda(g, 206, b + 70, 1.55, "#1F3470", "#192B60", "#5875BE", 6, "rgba(255,202,120,0.42)"); 
  ridge(g, b + 30, 18, 5.1, "#182A60", "#4A66AE", H); haze(g, b - 40, H, "#3E5EAC", 0.40); haze(g, b - 330, H, "#3A59A8", 0.50);
}

function walls(g, H, sy, s, m, litAt) {
  const T = ["#3D4664", "#454F70", "#384160", "#49547A", "#414B6A"];
  for (const side of [0, 1]) {
    const x0 = side ? WR : 0, X = (u) => (side ? 390 - u : u), box = (u, y, w, h) => [side ? 390 - u - w : u, y, w, h];
    g.fillStyle = "#1B2138"; g.fillRect(x0, 0, 56, H);
    for (let r = -1; r * ROW < H + ROW; r++) {
      const y = r * ROW, cut = r % 2 ? 20 : 38;
      for (const [a, b, id] of [[-10, cut, 0], [cut, 57, 1]]) {
        const h = hash(r * 2 + id, 4 + side), c = T[Math.floor(h * 5)], cy = y + ROW / 2, near = Math.exp(-Math.pow((cy - m[1]) / 230, 2)), w = b - a - 2, lit = tint(c, "#8C98C4", 0.10 + 0.34 * near * (id ? 1 : 0.6));
        rr(g, ...box(a + 1, y + 1, w, ROW - 2), 2.5, tint(c, "#1B2138", 0.42)); rr(g, ...box(a + 1, y + 1, w, ROW - 5), 2.5, lit); // a flat face and its shaded foot
        g.fillStyle = `rgba(214,224,255,${0.16 + 0.34 * near})`; g.fillRect(...box(a + 3, y + 1, w - 4, 1.2));
        if (h > 0.70) { g.strokeStyle = "rgba(16,20,42,0.55)"; g.lineWidth = 1; g.beginPath(); const u = a + 8 + h * 9; g.moveTo(X(u), y + 2); g.lineTo(X(u + 4), y + 9); g.lineTo(X(u + 1), y + 14); g.stroke(); }
        if (h < 0.16) { g.fillStyle = "rgba(16,20,42,0.35)"; g.fillRect(...box(a + 7, y + 17, 7, 1.4)); }
      }
    }
    g.fillStyle = lin(g, X(0), 0, X(56), 0, [[0, "rgba(5,8,26,0.70)"], [0.55, "rgba(5,8,26,0.22)"], [1, "rgba(5,8,26,0)"]]); g.fillRect(x0, 0, 56, H);
    for (const [sd, Y] of s.niches) if (sd === side) { // a niche, and the lantern's light on the bricks round it
      const y = sy(Y), x = X(32), on = litAt(Y); if (on > 0.05) glow(g, x, y, 74, "#FF7A3A", 0.62 * on);
      g.beginPath(); g.moveTo(x - 17, y + 22); g.lineTo(x - 17, y - 14); g.arc(x, y - 14, 17, Math.PI, 0); g.lineTo(x + 17, y + 22); g.closePath(); g.fillStyle = tint("#454C6E", "#8A5A62", on); g.fill();
      g.beginPath(); g.moveTo(x - 13, y + 19); g.lineTo(x - 13, y - 14); g.arc(x, y - 14, 13, Math.PI, 0); g.lineTo(x + 13, y + 19); g.closePath(); g.fillStyle = "#2A1424"; g.fill(); if (on > 0.05) glow(g, x, y, 17, "#FF6A2C", 0.7 * on);
      rr(g, x - 18, y + 19, 36, 4.5, 1.5, tint("#6C769E", "#B97F72", on));
    }
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, "rgba(180,198,246,0.55)"], [clamp(m[1] / H), "#FFF6DC"], [1, "rgba(168,190,244,0.45)"]]); g.fillRect(side ? WR - 1 : WL - 1.2, 0, 2.2, H); // the corner in the moonlight
    g.fillStyle = lin(g, X(57), 0, X(84), 0, [[0, "rgba(4,8,30,0.34)"], [1, "rgba(4,8,30,0)"]]); g.fillRect(side ? WR - 28 : WL + 1, 0, 27, H);
  }
}

function ice(g, side, y0, y1) { // a thin sheet on the bricks, its edge bright
  const x = side ? WR : WL, d = side ? 1 : -1, p = [[x - d * 2, y0 + 5], [x + d * 13, y0], [x + d * 25, y0 + 12], [x + d * 29, y0 + 44], [x + d * 24, y0 + 78], [x + d * 31, y0 + 118], [x + d * 27, y1 - 24], [x + d * 25, y1 + 6], [x + d * 21, y1 - 4], [x + d * 17, y1 + 20], [x + d * 13, y1 - 1], [x + d * 8, y1 + 28], [x + d * 4, y1 + 2], [x - d * 0.5, y1 + 13], [x - d * 2, y1 - 4]];
  shape(g, p, "rgba(120,206,248,0.62)");
  clip(g, () => path(g, p), () => {
    g.fillStyle = "rgba(196,238,255,0.55)"; for (const [y, w] of [[y0 - 6, 16], [y0 + 34, 6], [y0 + 70, 24], [y0 + 122, 9], [y0 + 150, 16]]) shape(g, [[x - 40, y + 40], [x - 40, y + 40 + w], [x + 40, y - 40 + w], [x + 40, y - 40]], "rgba(222,247,255,0.46)");
    g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1; for (const [a, b] of [[8, 52], [14, 104], [7, 140]]) { g.beginPath(); g.moveTo(x + d * a, y0 + b); g.lineTo(x + d * (a + 7), y0 + b + 9); g.lineTo(x + d * (a + 3), y0 + b + 18); g.moveTo(x + d * (a + 7), y0 + b + 9); g.lineTo(x + d * (a + 13), y0 + b + 8); g.stroke(); }
  });
  g.strokeStyle = "rgba(214,244,255,0.95)"; g.lineWidth = 1.3; g.lineJoin = "round"; path(g, p); g.stroke();
  rr(g, side ? x - 3 : x - 1, y0 + 4, 4, y1 - y0 - 6, 2, "#F4FDFF"); glow(g, x, (y0 + y1) / 2, 110, "#8FDCFF", 0.42, 0.16, 1);
}
function moss(g, side, y0, y1) { // one flat pelt with a ragged edge, tufts picked out in two lighter greens, trailing at its foot
  const x = side ? WR : WL, d = side ? 1 : -1, L = y1 - y0, N = 15, wide = (t) => 9 + 25 * Math.pow(Math.sin(Math.PI * clamp(t * 0.92 + 0.04)), 0.6) + 5 * Math.sin(t * 19);
  const body = (k, dy) => { // scallops down the wall, tails along the foot, scallops back up the open side
    g.beginPath(); g.moveTo(x - d * 5, y0 + 9 + dy); g.quadraticCurveTo(x + d * 4, y0 - 7 + dy, x + d * wide(0) * k, y0 + 3 + dy);
    for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; g.quadraticCurveTo(x + d * (wide((a + b) / 2) * k + 7), y0 + ((a + b) / 2) * L + dy, x + d * wide(b) * k, y0 + b * L + dy); }
    const e = wide(1) * k, T = [30, 14, 40, 20, 9]; for (let i = 0; i < 5; i++) { const a = e - ((e + 5) * i) / 5, b = e - ((e + 5) * (i + 1)) / 5; g.bezierCurveTo(x + d * a, y1 + T[i] * 1.3 + dy, x + d * b, y1 + T[i] * 1.3 + dy, x + d * b, y1 + dy); }
    for (let i = N; i > 0; i--) { const a = i / N, b = (i - 1) / N; g.quadraticCurveTo(x - d * 10, y0 + 6 + ((a + b) / 2) * (L - 6) + dy, x - d * 5, y0 + 6 + b * (L - 6) + dy); }
    g.closePath(); };
  body(1.06, 2.6); g.fillStyle = "#0C3020"; g.fill(); body(1, 0); g.fillStyle = "#28783C"; g.fill();
  g.save(); body(1, 0); g.clip(); g.fillStyle = "#1D5F33"; g.fillRect(side ? x + 15 : x - 60, y0 - 10, 45, L + 60); g.lineCap = "round";
  for (let r = 0; r < 17; r++) for (let c = 0; c < 4; c++) { const h = hash(r, c + 40), X = x + d * (-2 + c * 10 + (r % 2) * 5), y = y0 + 6 + r * (L / 16) + h * 4, col = c < 2 ? (h > 0.45 ? "#8ED95F" : "#4FA648") : "#3A8F43"; for (const [a, b, q] of [[-2.6, 1.2, 2.5], [2.4, 1.4, 2.2], [0, -1.8, 2.7]]) disc(g, X + a, y + b, q, col); }
  g.restore();
}
function vines(g, side, y0, y1) {
  const x = side ? WR : WL, d = side ? -1 : 1, q = rng(12);
  for (let k = 0; k < 2; k++) {
    const p = []; for (let y = y0 - 6; y <= y1 + 16; y += 12) p.push([x + d * (5 + 7 * Math.sin(y * 0.05 + k * Math.PI)), y]);
    for (const [w, c] of [[6.4, "#0E2A1A"], [4, "#3F7D34"], [1.4, "#A6DB62"]]) { spline(g, p); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(); }
    for (let y = y0 + 4 + k * 8; y < y1; y += 17) { const t = clamp((y - y0 + 6) / (y1 - y0 + 22)), [a, b] = at(p, t), e = q() < 0.5 ? 0.5 : Math.PI - 0.5; leaf(g, a, b, e + (q() - 0.5) * 0.7, 15 + q() * 4, 7.5, ["#1F5E30", "#4FA341", "#C2F07E"]); }
  }
}
function blade(g, side, y) { // straight out of the wall, side on
  g.save(); g.translate(side ? WR : WL, y); if (side) g.scale(-1, 1);
  glow(g, 40, 0, 30, "#C8D8FF", 0.28, 1.6, 0.4);
  rr(g, -34, -5, 33, 10, 3, "#8E1626", "#0A0D20", 1.4); g.fillStyle = "#E0384A"; for (let i = 0; i < 4; i++) shape(g, [[-31 + i * 7.6, -4], [-26 + i * 7.6, -4], [-23 + i * 7.6, 0], [-26 + i * 7.6, 4], [-31 + i * 7.6, 4], [-28 + i * 7.6, 0]], "#E8485A");
  shape(g, [[1, -5], [56, -5], [69, 5], [1, 5]], "#F6FAFF", "#0A0D20", 1.6); shape(g, [[2, -4.2], [55.4, -4.2], [60.6, -0.4], [2, -0.4]], "#93A3C4"); g.fillStyle = "#FFFFFF"; g.fillRect(3, 2.8, 60, 1.2);
  rr(g, -4, -11, 7, 22, 2.4, "#F2C04A", "#0A0D20", 1.4); g.fillStyle = "#FFF0B4"; g.fillRect(-2.4, -9.4, 1.8, 18.8); g.restore();
}
function shuriken(g, x, y, dir) {
  g.save(); g.translate(x, y); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-dir * 12, -9 + i * 9); g.lineTo(-dir * (52 - Math.abs(i - 1) * 16), -9 + i * 9); g.strokeStyle = lin(g, -dir * 12, 0, -dir * 54, 0, [[0, "rgba(226,236,255,0.75)"], [1, "rgba(226,236,255,0)"]]); g.lineWidth = i === 1 ? 2.2 : 1.4; g.lineCap = "round"; g.stroke(); }
  disc(g, 0, 0, 18, "rgba(200,216,255,0.16)"); g.rotate(0.4);
  const star = (k) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, r = (i % 2 ? 6.4 : 18) * k; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); };
  star(1); g.fillStyle = "#E9F0FF"; g.fill(); g.strokeStyle = "#0A0D20"; g.lineWidth = 1.8; g.lineJoin = "round"; g.stroke();
  for (let i = 0; i < 4; i++) { const a = (i * TAU) / 4; shape(g, [[0, 0], [Math.cos(a) * 17, Math.sin(a) * 17], [Math.cos(a + TAU / 8) * 6, Math.sin(a + TAU / 8) * 6]], "#7F8FB2"); }
  disc(g, 0, 0, 5.6, "#D92B3C", "#0A0D20", 1.4); disc(g, 0, 0, 2, "#FFE9C8"); g.restore();
}
function ledge(g, x, y0, y1) { // the resting stone on its chain, between gold bands
  for (let y = y0 - 120, i = 0; y < y0 - 4; y += 8, i++) { g.globalAlpha = ease(y0 - 124, y0 - 60, y); g.beginPath(); i % 2 ? g.roundRect(x - 1.2, y - 4.5, 2.4, 9, 1.2) : g.ellipse(x, y, 3.4, 4.9, 0, 0, TAU); g.strokeStyle = "#0B1028"; g.lineWidth = 3; g.stroke(); g.strokeStyle = "#A9B8DC"; g.lineWidth = 1.5; g.stroke(); } g.globalAlpha = 1;
  const n = 4, h = (y1 - y0) / n; g.fillStyle = "#1B2138"; g.fillRect(x - 15, y0, 30, y1 - y0);
  for (let i = 0; i < n; i++) { rr(g, x - 14, y0 + i * h + 1, 28, h - 2, 2.5, "#333C5A"); rr(g, x - 14, y0 + i * h + 1, 28, h - 5, 2.5, i % 2 ? "#59658E" : "#525E86"); g.fillStyle = "rgba(226,234,255,0.55)"; g.fillRect(x - 12, y0 + i * h + 1, 25, 1.2); }
  g.fillStyle = "rgba(255,244,214,0.75)"; g.fillRect(x + 13, y0, 1.6, y1 - y0);
  for (const y of [y0 - 5, y1 - 5]) { rr(g, x - 19, y, 38, 10, 2.5, "#C98A22", "#0A0D20", 1.4); rr(g, x - 18, y + 1, 36, 4.6, 2, "#FFD766"); for (const q of [-12, 0, 12]) disc(g, x + q, y + 5, 1.5, "#7A4C0E"); }
}

const smoke = (g, x, y, a, sd) => { const p = []; for (let i = 0; i <= 7; i++) p.push([x + Math.sin(i * 1.0 + sd) * (1 + i * 1.0), y - i * 7]); g.save(); g.globalAlpha = a; ribbon(g, p, 5.5, 0.6, "#7C89B8"); ribbon(g, p.map(([u, v]) => [u - 0.8, v]), 2.2, 0.3, "#C3CCEC"); g.restore(); }; // a wick just gone out
function court(g, y, H) { // the temple court he starts from: dressed slabs over the old foundation
  g.fillStyle = "#1B2138"; g.fillRect(0, y, 390, H - y);
  for (let c = 0; c < 5; c++) { rr(g, c * 78 + 1, y, 76, 17, 2.5, "#4C5880"); rr(g, c * 78 + 1, y, 76, 13.5, 2.5, c % 2 ? "#8492C0" : "#7886B6"); g.fillStyle = "rgba(236,242,255,0.75)"; g.fillRect(c * 78 + 4, y, 70, 1.6); }
  for (let r = 0, Y = y + 18; Y < H; r++, Y += 31) for (let c = -1; c < 7; c++) { const x = c * 65 + (r % 2) * 32, t = ["#3D4664", "#454F70", "#384160", "#414B6A"][Math.floor(hash(c, r + 5) * 4)], k = tint(t, "#1B2138", clamp(r * 0.10)); rr(g, x + 1, Y + 1, 63, 29, 2.5, tint(k, "#1B2138", 0.42)); rr(g, x + 1, Y + 1, 63, 26, 2.5, k); g.fillStyle = "rgba(214,224,255,0.20)"; g.fillRect(x + 4, Y + 1, 57, 1.2); if (hash(c, r + 40) > 0.72) { g.strokeStyle = "rgba(16,20,42,0.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 22, Y + 2); g.lineTo(x + 27, Y + 10); g.lineTo(x + 23, Y + 17); g.stroke(); } }
  g.fillStyle = lin(g, 0, y + 14, 0, y + 30, [[0, "rgba(5,8,26,0.45)"], [1, "rgba(5,8,26,0)"]]); g.fillRect(0, y + 17, 390, 14);
}
const EAVES = [78, 117, 156, 195, 234, 273, 312], arch = (x) => -7 * (1 - ((x - 195) / 140) ** 2);
function summit(g, y, dark, m) { // the last bridge between two gatehouses: red lacquer, gold trim, blue tiled roofs that sweep up at the tip
  const D = (c) => tint(c, "#10163A", 0.62 * dark), moonSide = (sd) => (sd ? m[0] < 334 : m[0] > 56);
  for (const sd of [0, 1]) {
    g.save(); if (sd) { g.translate(390, 0); g.scale(-1, 1); }
    rr(g, -4, y + 9, 78, 15, 2.5, D("#46527A"), "#0A0D20", 1.6); rr(g, -4, y + 9, 78, 9, 2.5, D("#8C9BCB")); g.fillStyle = D("#DCE6FF"); g.fillRect(-4, y + 9.4, 76, 1.5); rr(g, -4, y + 24, 66, 10, 2, D("#39446A"), "#0A0D20", 1.4); g.fillStyle = D("#6574A2"); g.fillRect(-4, y + 25, 64, 1.4);
    g.fillStyle = D("#7C1420"); g.fillRect(-4, y - 40, 52, 49); for (const [x, w] of [[4, 13], [24, 13]]) { rr(g, x, y - 34, w, 36, 1.4, D("#3A0A18")); g.fillStyle = D("#C99334"); g.fillRect(x + w / 2 - 0.6, y - 34, 1.2, 36); g.fillRect(x, y - 18, w, 1.2); } for (const [x, w] of [[-4, 6], [18.5, 4], [41, 8]]) { g.fillStyle = D("#C0282E"); g.fillRect(x, y - 40, w, 49); g.fillStyle = D("#F0645A"); g.fillRect(x + w - 1.6, y - 40, 1.6, 49); } g.fillStyle = D("#E6AE3E"); g.fillRect(-4, y + 5, 54, 3); g.fillRect(-4, y - 41, 54, 4); g.strokeStyle = "#0A0D20"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(49.6, y - 40); g.lineTo(49.6, y + 9); g.stroke();
    const roof = () => { g.beginPath(); g.moveTo(-6, y - 112); g.lineTo(9, y - 112); g.bezierCurveTo(17, y - 74, 40, y - 54, 74, y - 50); g.quadraticCurveTo(82, y - 50, 84, y - 60); g.quadraticCurveTo(92, y - 42, 74, y - 38); g.lineTo(-6, y - 38); g.closePath(); };
    roof(); g.fillStyle = D("#2C4A94"); g.fill(); g.save(); roof(); g.clip();
    for (let i = 0; i < 11; i++) { const x = -4 + i * 8.4; g.beginPath(); g.moveTo(-4 + i * 1.35, y - 114); g.bezierCurveTo(-2 + i * 1.9, y - 74, x * 0.66, y - 56, x, y - 34); g.strokeStyle = D("#17285E"); g.lineWidth = 3.4; g.stroke(); g.beginPath(); g.moveTo(-3 + i * 1.35, y - 114); g.bezierCurveTo(0 + i * 1.9, y - 74, (x + 3) * 0.66, y - 56, x + 3.4, y - 34); g.strokeStyle = D("#7FA0E8"); g.lineWidth = 1.5; g.stroke(); }
    g.restore(); roof(); g.strokeStyle = "#0A0D20"; g.lineWidth = 1.7; g.stroke();
    g.beginPath(); g.moveTo(-6, y - 41.5); g.lineTo(73, y - 41.5); g.quadraticCurveTo(87, y - 43, 84.6, y - 57); g.lineCap = "round"; for (const [w, c] of [[6.6, "#0A0D20"], [4.2, D("#E6A832")], [1.4, D("#FFEBA0")]]) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    if (moonSide(sd)) { g.beginPath(); g.moveTo(9, y - 112); g.bezierCurveTo(17, y - 74, 40, y - 54, 74, y - 50); g.strokeStyle = `rgba(226,236,255,${0.85 * (1 - 0.7 * dark)})`; g.lineWidth = 1.8; g.stroke(); }
    g.restore();
  }
  const band = (d0, d1) => { g.beginPath(); for (let x = 52; x <= 338; x += 4) g.lineTo(x, y + arch(x) + d0); for (let x = 338; x >= 52; x -= 4) g.lineTo(x, y + arch(x) + d1); g.closePath(); };
  band(0, 22); g.fillStyle = D("#8C1822"); g.fill(); g.strokeStyle = "#0A0D20"; g.lineWidth = 1.8; g.stroke(); band(1, 12); g.fillStyle = D("#D2343A"); g.fill();
  for (let x = 62; x < 322; x += 19.4) { g.fillStyle = D("#7E1520"); g.fillRect(x, y + arch(x) + 2, 1.5, 11); g.fillStyle = D("#F07468"); g.fillRect(x + 1.5, y + arch(x) + 2, 1.1, 11); rr(g, x + 5.6, y + arch(x + 8) + 14.4, 8, 5.4, 1.4, D("#E6AE3E")); g.fillStyle = D("#FFE690"); g.fillRect(x + 6.6, y + arch(x + 8) + 14.8, 6, 1.4); }
  band(-1, 2.4); g.fillStyle = D("#F2BC48"); g.fill(); band(-1, 0.4); g.fillStyle = D("#FFF3C0"); g.fill(); band(11.6, 13.4); g.fillStyle = D("#E6AE3E"); g.fill();
}

export function draw(g, S, s, w, h) {
  const z = w / 390, H = h / z; g.save(); g.scale(z, z); g.w = 390; g.h = H;
  const cy = s.cy * H, sy = (Y) => cy - Y, m = [s.moon[0], s.moon[1] * H, s.moon[2]], out = s.out ?? 0, top = s.summit ?? 1e4, reached = 40, up = s.summit !== undefined;
  const litAt = (Y) => (Y <= reached || !out ? 1 : out >= 1 ? 0 : clamp(((1 - out) * (top - reached) + reached - Y) / 70 + 0.5)); // on a loss they go out from the summit down to the height he reached
  night(g, H, s, m); if (up) { g.save(); g.beginPath(); g.rect(0, sy(top) + 24, 390, H); g.clip(); } walls(g, H, sy, s, m, litAt); if (up) g.restore();
  for (const [sd, Y] of s.niches) { const q = litAt(Y), x = sd ? 358 : 32; lantern(g, x, sy(Y) + 1, 9.5, q, { string: 9, moon: m }); if (q < 0.5 && out) smoke(g, x, sy(Y) - 6, 0.75, Y); }
  for (const [sd, a, c] of s.ice) ice(g, sd, sy(c), sy(a)); for (const [sd, a, c] of s.moss) moss(g, sd, sy(c), sy(a)); for (const [sd, a, c] of s.vines) vines(g, sd, sy(c), sy(a));
  for (const [x, a, c] of s.ledge) ledge(g, x, sy(c), sy(a));
  if (s.floor !== undefined) court(g, sy(s.floor), H);
  if (up) {
    const eave = (x) => (out ? clamp(s.eaves * 7 - (Math.abs(x - 195) / 39) * 1.6) : s.eaves ?? 0); if (s.eaves) for (const x of [66, 324]) glow(g, x, sy(top) + 46, 150, "#FF6A2C", 0.34 * clamp(s.eaves));
    summit(g, sy(top), out ? clamp(1.2 - s.eaves * 1.35) : 0, m);
    if (!s.rise) for (const x of EAVES) { const q = eave(x), y = sy(top) + arch(x); lantern(g, x, y + 43, 11, q, { string: 9, moon: m, sway: (hash(x, 3) - 0.5) * 0.12 }); if (q < 0.4) smoke(g, x, y + 32, out < 1 ? 0.95 : 0.5, x); }
  }
  for (const [sd, Y] of s.blades) blade(g, sd, sy(Y));
  for (const [x, Y, r] of s.sky) lantern(g, x, sy(Y), r, 1, { moon: m, sway: 0.05 });
  for (const [x, Y, d] of s.stars) shuriken(g, x, sy(Y), d);
  if (s.rise) { // the temple's lanterns lift into the sky
    const q = rng(97), R = s.rise, n = Math.round(mix(17, 46, R)), all = [], y0 = sy(0) - (R < 0.6 ? 36 : 96), y1 = H * (R < 0.6 ? 0.10 : 0.03);
    for (let t = 0; t < 4000 && all.length < n; t++) { const d = Math.pow(q(), R < 0.6 ? 1.15 : 0.7), r = mix(20, 5, d) * (0.85 + 0.3 * q()), x = 6 + q() * 378, y = mix(y0, y1, clamp(d * 0.75 + q() * 0.4)); if (all.every((a) => Math.hypot(a[0] - x, (a[1] - y) * 0.8) > (a[2] + r) * 1.45 + 5)) all.push([x, y, r, q()]); }
    all.sort((a, c) => a[2] - c[2]);
    for (const [x, y, r, e] of all) if (Math.hypot((x - 200) / 66, (y - (sy(s.him[2]) - 66)) / 104) > 1 && !(r > 9 && Math.hypot(x - m[0], y - m[1]) < 40)) lantern(g, x, y, r, 1, { moon: m, sway: (e - 0.5) * 0.22 });
  }
  if (out) { const y = sy(reached + 40), t = sy(top) - 130; g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = lin(g, 0, t, 0, y, [[0, `rgba(20,24,58,${0.50 * out})`], [mix(0.35, 0.72, out), `rgba(30,36,80,${0.42 * out})`], [1, "rgba(30,36,80,0)"]]); g.fillRect(0, 0, 390, y); g.restore(); }

  // the Captain
  const [name, hx, hy, o] = s.him, Y = sy(hy), T = 128, rim = { dir: [m[0] - hx, m[1] - (Y - 50)], col: "#F4F0DC", a: 0.95, d: 1.9 };
  if (o.slide) { // he slides down the wall, wound up
    const q = rng(9); for (let i = 0; i < 9; i++) { const t = i / 9; disc(g, WL + 5 + q() * 11, Y - 46 - t * 92, 7.5 * (1 - t) + 1.5, `rgba(206,218,250,${0.40 * (1 - t)})`); }
    for (const [x, k] of [[WL - 3, 1], [WL - 8, 0.7], [WL + 2, 0.5]]) { g.fillStyle = lin(g, 0, Y - 150, 0, Y - 20, [[0, "rgba(230,238,255,0)"], [1, `rgba(230,238,255,${0.7 * k})`]]); g.fillRect(x, Y - 150, 1.6, 130); }
  }
  if (o.land) { // the bridge takes him: dust rolls off the boards both ways
    for (const d of [-1, 1]) for (const [u, v, r, a] of [[34, 5, 9, 0.75], [52, 7, 8, 0.62], [70, 6, 6.4, 0.5], [88, 8, 4.6, 0.36], [44, 14, 5, 0.42], [66, 15, 3.8, 0.3]]) disc(g, hx + d * u, Y - v, r, `rgba(255,232,200,${a})`);
  }
  if (o.air) for (const [x, a] of [[-26, 0.5], [-12, 0.85], [4, 1], [18, 0.6]]) shape(g, [[hx + x, Y + 4], [hx + x + 7, Y + 4], [hx + x + 3.5, Y + 46]], lin(g, 0, Y + 4, 0, Y + 46, [[0, `rgba(255,206,92,${0.8 * a})`], [1, "rgba(255,190,70,0)"]])); // the leap leaves its light on the boards
  const onWall = name === "coil" || name === "wall" || name.startsWith("hang"), left = !!o.left;
  if (onWall) hero(g, S, name, left ? WL + 3 : WR - 3, Y, { tall: T, on: "bootL", flip: left, rim, warm: { dir: [left ? -1 : 1, 0.4], col: "#FF8A4A", a: 0.3 } });
  else hero(g, S, name, name === "ready" ? 96 : hx + (name === "crouch" ? 10 : 0), Y - (up ? 6 : 0), { tall: T, on: ["ready", "crouch", "celebrate"].includes(name) ? "bootR" : "ground", rim, warm: s.rise ? { dir: [-0.6, 0.8], col: "#FF7A34", a: 0.55 } : undefined });
  g.restore();
}
