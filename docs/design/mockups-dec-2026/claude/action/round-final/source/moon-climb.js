// Moon Climb, flat: today's straight-on shaft with its brick walls, moon and pagodas, redrawn in clean shapes and lit by the moon. The level and the Captain's place are the 3D-look screen's "mid".
import { TAU, clamp, mix, ease, rng, rgba, hash, glow, lin, rad, path, spline, at, hero, soft } from "/source/kit.js";
import { SHOTS as LEVEL, lantern } from "/ricochet/source/scene.js";
import { shape, rr, disc, clip, tint, leaf, spark } from "/round-final/source/flat.js";
export const SPRITES = ["coil"];
export const SHOTS = { mid: LEVEL.mid };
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
  for (const [x, y, r, a] of [[112, 44, 7, 0.95], [286, 66, 5, 0.8], [152, 128, 5, 0.75], [92, 232, 6, 0.8], [312, 174, 4.5, 0.6], [212, 24, 4, 0.65], [84, 396, 4, 0.5]]) spark(g, x, y, r, a);
  moon(g, ...m);
  cloud(g, 60, m[1] + 58, 150, 15, "#35477F", "#8FA0CC", 3); cloud(g, 196, m[1] + 84, 150, 17, "#3A4D88", "#D8CDB6", 8); cloud(g, 236, m[1] - 118, 112, 11, "#1F2E62", "#5F74B2", 5); cloud(g, 40, m[1] - 60, 96, 10, "#223268", "#6A7FBC", 12);
  const b = H * 0.86 + 40;
  ridge(g, b - 150, 26, 1.2, "#2B4286", "#5B78C0", H); haze(g, b - 170, H, "#5F80CC", 0.50);
  pagoda(g, 96, b - 34, 0.86, "#253A7C", "#1F3270", "#6C88CE", 6, "rgba(255,206,132,0.50)"); pagoda(g, 312, b - 42, 0.70, "#293F83", "#233776", "#6C88CE", 5, "rgba(255,206,132,0.44)");
  ridge(g, b - 58, 22, 3.6, "#233A7C", "#5673BC", H); haze(g, b - 100, H, "#587AC8", 0.42);
  pagoda(g, 206, b + 70, 1.55, "#1F3470", "#192B60", "#5875BE", 6, "rgba(255,202,120,0.42)"); 
  ridge(g, b + 30, 18, 5.1, "#182A60", "#4A66AE", H); haze(g, b - 40, H, "#3E5EAC", 0.40); haze(g, b - 330, H, "#3A59A8", 0.50);
}

function walls(g, H, sy, s, m) {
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
      const y = sy(Y), x = X(32); glow(g, x, y, 74, "#FF7A3A", 0.62);
      g.beginPath(); g.moveTo(x - 17, y + 22); g.lineTo(x - 17, y - 14); g.arc(x, y - 14, 17, Math.PI, 0); g.lineTo(x + 17, y + 22); g.closePath(); g.fillStyle = "#8A5A62"; g.fill();
      g.beginPath(); g.moveTo(x - 13, y + 19); g.lineTo(x - 13, y - 14); g.arc(x, y - 14, 13, Math.PI, 0); g.lineTo(x + 13, y + 19); g.closePath(); g.fillStyle = "#2A1424"; g.fill(); glow(g, x, y, 17, "#FF6A2C", 0.7);
      rr(g, x - 18, y + 19, 36, 4.5, 1.5, "#B97F72");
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

export function draw(g, S, s, w, h) {
  const H = h, cy = s.cy * H, sy = (Y) => cy - Y, m = [s.moon[0], s.moon[1] * H, s.moon[2]];
  night(g, H, s, m); walls(g, H, sy, s, m);
  for (const [sd, Y] of s.niches) lantern(g, sd ? 358 : 32, sy(Y) + 1, 9.5, 1, { string: 9, moon: m });
  for (const [sd, a, c] of s.ice) ice(g, sd, sy(c), sy(a)); for (const [sd, a, c] of s.moss) moss(g, sd, sy(c), sy(a)); for (const [sd, a, c] of s.vines) vines(g, sd, sy(c), sy(a));
  for (const [x, a, c] of s.ledge) ledge(g, x, sy(c), sy(a));
  for (const [sd, Y] of s.blades) blade(g, sd, sy(Y));
  for (const [x, Y, r] of s.sky) lantern(g, x, sy(Y), r, 1, { moon: m, sway: 0.05 });
  for (const [x, Y, d] of s.stars) shuriken(g, x, sy(Y), d);
  const Y = sy(0); // he slides down the wall, wound up
  const q = rng(9); for (let i = 0; i < 9; i++) { const t = i / 9; disc(g, WL + 5 + q() * 11, Y - 46 - t * 92, 7.5 * (1 - t) + 1.5, `rgba(206,218,250,${0.40 * (1 - t)})`); }
  for (const [x, k] of [[WL - 3, 1], [WL - 8, 0.7], [WL + 2, 0.5]]) { g.fillStyle = lin(g, 0, Y - 150, 0, Y - 20, [[0, "rgba(230,238,255,0)"], [1, `rgba(230,238,255,${0.7 * k})`]]); g.fillRect(x, Y - 150, 1.6, 130); }
  hero(g, S, "coil", WL + 3, Y, { tall: 128, on: "bootL", flip: true, rim: { dir: [m[0] - 60, m[1] - (Y - 50)], col: "#F4F0DC", a: 0.95, d: 1.5 }, warm: { dir: [-1, 0.4], col: "#FF8A4A", a: 0.3 } });
}
