// Night Shift, flat: the bank from straight above, as today, in clean shapes. The dark is flat blue shapes and hard shadows; the one warm colour is where he is caught. The floors and every place on them are the ones Joe approved (nightshift/source/scene.js); the Captain and the guards are drawn from straight above (top2d.js).
import { TAU, clamp, mix, ease, rng, rgba, hash, glow, lin, rad, path, at, soft, sheet, hero } from "/source/kit.js";
import { SHOTS as LEVEL } from "/nightshift/source/scene.js";
import { shape, rr, disc, clip, tint, ribbon } from "/round-final/source/flat.js";
import { topCaptain, topGuard, sack, cast } from "/captain-joulz/source/top2d.js";
export const SPRITES = {};
export const SHOTS = Object.fromEntries(["start", "mid", "win-1", "win-2", "win-3", "loss-1", "loss-2", "loss-3"].map((n) => [n, { moon: [], beats: [], beams: [], next: [], ...LEVEL[n] }]));
const TURN = { n: 0, e: Math.PI / 2, s: Math.PI, w: -Math.PI / 2 }, LAMPS = [[34, 10.2], [356, 13.3], [34, 15.4], [34, 18.6]], BEACONS = [[1.02, 3.5], [6.98, 3.5], [2.62, 7.3], [5.38, 7.3]], STREET = 8;
const Q = 58, OX = -37, DIR = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] }, SX = 11, SY = 9; // the moon's shadows fall this way
const GOLD = "#FFCB4A", LINE = "#060A18";

function van(g, x, y, s) { // the getaway van from above, its back doors to the bank. y: the back bumper
  const W = 100, h = 214, x0 = x - W / 2, open = s.van[2], live = !s.dead; rr(g, x0 + 9, y + 9, W, h, 14, "rgba(3,6,20,0.60)");
  if (live) for (const d of [-1, 1]) { const X = x + d * 38, Y = y + h - 4; shape(g, [[X - 7, Y], [X + 7, Y], [X + d * 20 + 44, Y + 230], [X + d * 20 - 44, Y + 230]], lin(g, 0, Y, 0, Y + 230, [[0, "rgba(255,240,190,0.62)"], [1, "rgba(255,240,190,0)"]])); }
  for (const [a, b] of [[-6, 30], [W - 6, 30], [-6, h - 62], [W - 6, h - 62]]) rr(g, x0 + a, y + b, 12, 34, 4, "#0A0E1C", LINE, 1.4);
  rr(g, x0, y, W, h, 14, "#1E2C62", LINE, 2.6); rr(g, x0 + 2, y + 2, W * 0.5, h - 4, 12, "#2C3F86"); rr(g, x0 + 5, y + 8, W - 10, 146, 9, "#263878", "#12193C", 1.6); g.fillStyle = "#6F8CE0"; g.fillRect(x0 + 10, y + 8.6, W - 24, 1.7); g.fillRect(x0 + 5.6, y + 14, 1.7, 132);
  for (let i = 0; i < 6; i++) { g.fillStyle = "#1A2759"; g.fillRect(x0 + 16 + i * 13.4, y + 40, 2.6, 106); g.fillStyle = "#435BAC"; g.fillRect(x0 + 18.6 + i * 13.4, y + 40, 1.1, 106); }
  rr(g, x0 + 9, y + 160, W - 18, 26, 6, live ? "#3E8FB8" : "#2B4C6E", LINE, 1.8); shape(g, [[x0 + 16, y + 184], [x0 + 32, y + 162], [x0 + 46, y + 162], [x0 + 30, y + 184]], "rgba(214,244,255,0.60)"); g.fillStyle = "#12193C"; g.fillRect(x - 0.8, y + 190, 1.6, 20);
  const B = [[6, -30], [-17, 5], [-3, 5], [-7, 31], [17, -7], [3, -7]].map(([a, b]) => [x + a * 1.1, y + 94 + b * 1.1]); shape(g, B, "#FFC22E", LINE, 3.4); shape(g, B, "#FFC22E"); shape(g, B.map(([a, b]) => [x + (a - x) * 0.62, y + 94 + (b - y - 94) * 0.66]), "#FFE78E");
  if (open) { // lit inside, the gold already stacked
    rr(g, x0 + 7, y - 3, W - 14, 36, 4, "#FFC35A", LINE, 2.2); rr(g, x0 + 9.5, y - 1, W - 19, 15, 3, "#FFE7A6"); for (const [a, b] of [[-26, 22], [0, 22], [26, 22], [-13, 11], [13, 11]]) { rr(g, x + a - 11, y + b - 5, 22, 10, 1.8, "#D98E14", "#4A2A06", 1.4); g.fillStyle = "#FFE98E"; g.fillRect(x + a - 9.4, y + b - 4, 18.8, 3.4); } glow(g, x, y + 6, 92, "#FFC861", 0.62);
    for (const d of [-1, 1]) { const a = x + d * (W / 2 - 4); shape(g, [[a, y + 2], [a + d * 27, y - 26], [a + d * 33, y - 20], [a + d * 6, y + 9]], "#5E78C8", LINE, 2); line2(g, [a + d * 3, y + 1], [a + d * 27, y - 23], "#BFD0FF", 1.5); }
  } else { g.fillStyle = "#12193C"; g.fillRect(x - 0.9, y + 1, 1.8, 13); for (const d of [-1, 1]) { rr(g, x + d * 17 - 11, y + 12, 22, 10, 2.5, live ? "#FFD468" : "#1A2652", LINE, 1.6); if (live) { g.fillStyle = "#FFF3C2"; g.fillRect(x + d * 17 - 8.6, y + 13.6, 17, 2.6); glow(g, x + d * 17, y + 16, 30, "#FFC24A", 0.6); } } }
  for (const d of [-1, 1]) { const X = x + d * 38; rr(g, X - 9.5, y - 2, 19, 8, 2.5, live ? "#FF2E20" : "#5A1A20", LINE, 1.6); const Y = y + h - 5; rr(g, X - 9.5, Y - 3, 19, 8, 3, live ? "#FFF7DC" : "#66739A", LINE, 1.6); if (live) { g.fillStyle = "#FFD6C8"; g.fillRect(X - 6, y + 0.6, 12, 2.2); glow(g, X, y + 1, 50, "#FF2A1E", 0.95); glow(g, X, Y + 4, 52, "#FFF0C0", 0.9); } }
}
const line2 = (g, a, b, c, w) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(); };
const shutter = (g, x, y, t, red) => { // steel slats, t of the way across the doorway
  g.save(); g.beginPath(); g.rect(x, y, Q, Math.max(6, Q * t)); g.clip(); const d = Q * (1 - t); g.fillStyle = "#0A1126"; g.fillRect(x, y, Q, Q); for (let i = 0; i < 7; i++) { const Y = y + 7 + i * 7.6 - (d % 7.6); rr(g, x - 1, Y, Q + 2, 6.8, 1, "#4E65AC"); g.fillStyle = "#93ABEE"; g.fillRect(x, Y, Q, 1.6); } g.fillStyle = "#F0A628"; g.fillRect(x, y + Q * t - 5, Q, 5); g.fillStyle = "#FFE08A"; g.fillRect(x, y + Q * t - 5, Q, 1.4); g.restore();
  if (t < 1 && t > 0) { g.fillStyle = "rgba(3,6,20,0.45)"; g.fillRect(x, y + Q * t, Q, 7); } rr(g, x - 0.5, y - 1, Q + 1, 9, 1, "#5A72BE", LINE, 1.4); const c = red ? ["#FF4B3A", "#FF7A66"] : ["#6FF0FF", "#A6F8FF"]; glow(g, x + Q / 2, y + 3.4, 24, c[0], 0.9); rr(g, x + Q / 2 - 8, y + 1.4, 16, 4, 2, c[1]);
};

export function draw(g, S, s, w, h) {
  const z = w / 390, H = h / z; g.save(); g.scale(z, z);
  const m = s.map, r0 = s.view[w < 390 ? 1 : 0], on = s.on ?? 0, dock = m[STREET]?.[0] === "%", vault = m[0][0] === "V", hue = (c, l) => tint(c, l, on), X = (c) => c * Q + OX, Y = (r) => (r - r0) * Q, P = (c, r) => [X(c) + Q / 2, Y(r) + Q / 2], get = (c, r) => m[r]?.[c] ?? "#", shut = s.shut ?? {};
  const wall = (c, r) => { const k = get(c, r); return "#VE".includes(k) || ("dsG".includes(k) && (shut[`${c},${r}`] ?? 0) > 0.5); }, solid = (c, r) => wall(c, r) || "CTB".includes(get(c, r));
  const clear = (a, b, c, d) => { const n = Math.max(Math.abs(c - a), Math.abs(d - b)) * 6; for (let i = 1; i < n; i++) { const x = Math.floor(a + 0.5 + ((c - a) * i) / n), y = Math.floor(b + 0.5 + ((d - b) * i) / n); if ((x !== a || y !== b) && (x !== c || y !== d) && solid(x, y)) return false; } return true; };
  const reach = ([c, r, f, n]) => { const [dx, dy] = DIR[f], out = []; for (let d = 0; d <= n; d++) for (let o = d < 2 ? 0 : -1; o <= (d < 2 ? 0 : 1); o++) { const x = c + dx * d - dy * o, y = r + dy * d + dx * o; if (!solid(x, y) && clear(c, r, x, y)) out.push([x, y]); } return out; };
  const each = (fn) => m.forEach((row, r) => [...row].forEach((k, c) => { if (Y(r) < H && Y(r + 1) > 0) fn(k, c, r, X(c), Y(r)); }));
  const lit = s.beams.map(reach), next = s.next.map(reach), him = s.him && P(s.him[1], s.him[2]);
  const area = (t, f) => { g.beginPath(); for (const [c, r] of t) g.rect(X(c), Y(r), Q, Q); g.fillStyle = f; g.fill(); }, inside = (t, fn) => { g.save(); g.beginPath(); for (const [c, r] of t) g.rect(X(c), Y(r), Q, Q); g.clip(); fn(); g.restore(); };
  const outline = (t, p) => { const has = (c, r) => t.some((q) => q[0] === c && q[1] === r); g.beginPath(); for (const [c, r] of t) { const x = X(c), y = Y(r); if (!has(c, r - 1)) { g.moveTo(x, y + p); g.lineTo(x + Q, y + p); } if (!has(c, r + 1)) { g.moveTo(x, y + Q - p); g.lineTo(x + Q, y + Q - p); } if (!has(c - 1, r)) { g.moveTo(x + p, y); g.lineTo(x + p, y + Q); } if (!has(c + 1, r)) { g.moveTo(x + Q - p, y); g.lineTo(x + Q - p, y + Q); } } };

  // ------------------------------------------------------------------ the floor
  g.fillStyle = hue("#2B3C76", "#8CA2DA"); g.fillRect(0, 0, 390, H);
  each((k, c, r, x, y) => { if (wall(c, r) || k === "%") return; g.fillStyle = (c + r) & 1 ? hue("#141E3E", "#8194C6") : hue("#101935", "#7387BC"); g.fillRect(x, y, Q, Q); g.fillStyle = "rgba(150,176,240,0.09)"; g.fillRect(x, y, Q, 1.4); g.fillRect(x, y, 1.4, Q); if (hash(c, r) > 0.62) { g.strokeStyle = "rgba(150,176,240,0.10)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 8, y + 40 * hash(r, c) + 8); g.lineTo(x + 26, y + 20); g.lineTo(x + 50, y + 34 * hash(c + 3, r) + 4); g.stroke(); } });
  for (const [a, b, c1] of s.beats) { const x = X(a) + 5, y = Y(b) + 9, W = (c1 - a + 1) * Q - 10; rr(g, x, y, W, Q - 18, 3, hue("#1C2C66", "#3E57B0")); rr(g, x + 3.5, y + 3.5, W - 7, Q - 25, 2, null, "#8B7440", 1.6); for (let i = 0; i < 12; i++) shape(g, [[x + 16 + i * 29.2, y + 20 - 6], [x + 22 + i * 29.2, y + 20], [x + 16 + i * 29.2, y + 26], [x + 10 + i * 29.2, y + 20]], "rgba(98,124,206,0.38)"); }

  if (dock) { // the street behind the bank
    const y = Y(STREET), ROAD = "#141B36", L = "#263568"; g.fillStyle = ROAD; g.fillRect(0, y, 390, H - y); const q = rng(12); for (let i = 0; i < 60; i++) { const X0 = 70 + q() * 250, Y0 = y + q() * (Y(19) - y); rr(g, X0, Y0, 3 + q() * 5, 1.3, 0.6, "rgba(140,164,226,0.20)"); }
    for (const x of [0, 329]) { g.fillStyle = L; g.fillRect(x, y, 61, H - y); for (let r = STREET; Y(r) < H; r += 0.5) for (const d of [0, 1]) { g.fillStyle = (r * 2 + d) & 1 ? "#2F4180" : "#2A3A74"; g.fillRect(x + 1 + d * 30, Y(r) + 1, 28.6, Q / 2 - 2); } const e = x ? x - 1 : 58; g.fillStyle = "#0B1026"; g.fillRect(x ? e - 5 : e + 4, y, 5, H - y); g.fillStyle = "#8FA7EA"; g.fillRect(e, y, 4, H - y); g.fillStyle = "rgba(214,226,255,0.55)"; g.fillRect(x ? 316 : 72, y, 2.4, H - y); }
    for (let i = 0; i < 8; i++) if (Y(15.75) < H) rr(g, 79 + i * 29.6, Y(15.75), 19, 62, 1.5, "#B9C6EC"); // the crossing
    g.fillStyle = "rgba(3,6,20,0.50)"; g.fillRect(0, y, 390, 13);
    for (const [x, r] of LAMPS) { const Y0 = Y(r); if (Y0 > H + 60) continue; for (const [R, a] of [[92, 0.10], [62, 0.13], [36, 0.20]]) disc(g, x, Y0, R, `rgba(150,190,255,${a})`); }
  }
  if (him) glow(g, ...him, 128, "#7CC6FF", 0.62 * (1 - 0.6 * on)); if (vault) glow(g, ...P(3, 3), 118, "#FFB93A", 0.62); // his own pool of light, and the gold's
  // hard shadows, all one way
  each((k, c, r, x, y) => { if (!(solid(c, r)) || "dsG".includes(k)) return; const i = k === "C" ? 3 : k === "T" ? 2 : 0; g.save(); g.beginPath(); m.forEach((row, b) => [...row].forEach((_, a) => { if (!wall(a, b)) g.rect(X(a), Y(b), Q, Q); })); g.clip(); shape(g, [[x + i, y + Q - i], [x + i + SX, y + Q - i + SY], [x + Q - i + SX, y + Q - i + SY], [x + Q - i + SX, y + i + SY], [x + Q - i, y + i], [x + i, y + i]], `rgba(3,6,20,${0.62 - 0.28 * on})`); g.restore(); });

  // the moon through the windows: hard-edged panes, cut by whatever stands in them
  const x0 = X(1), L = sheet(390, H, 2), im = L.createImageData(780, Math.round(H * 2)), D = im.data;
  for (let j = 0; j < H * 2; j++) for (let i = Math.round(x0 * 2); i < 780; i++) { const x = i / 2, y = j / 2, yy = y - (x - x0) * 0.42; let lit_ = false; for (const r of s.moon) { const v = (yy - Y(r)) / Q; if (v > 0 && v < 1.12 && Math.abs(v - 0.56) > 0.035) lit_ = true; } if (!lit_) continue; const c0 = Math.floor((x - OX) / Q), r1 = Math.floor(y / Q + r0); if (wall(c0, r1) || get(c0, r1) === "%") continue; let ok = true; for (let t = 2; t < x - x0; t += 2) { const c = Math.floor((x - t - OX) / Q), r = Math.floor((y - t * 0.42) / Q + r0); if (c > 0 && solid(c, r)) { ok = false; break; } } if (!ok) continue; const p = (j * 780 + i) * 4; D[p] = 98; D[p + 1] = 142; D[p + 2] = 255; D[p + 3] = 150 * (1 - on) * Math.pow(1 - clamp((x - x0) / 430), 0.9); }
  L.putImageData(im, 0, 0); g.save(); g.filter = "blur(0.9px)"; g.drawImage(L.canvas, 0, 0, 390, H); g.restore();


  const men = []; s.beams.forEach(([c, r, f, n, who]) => { if (who === "guard" || who === "sentry") men.push([...P(c, r), f, who === "guard" ? 1 : 0, 1]); }); (s.men ?? []).forEach(([n, c, r, flip]) => men.push([...P(c, r), flip ? "w" : n.at(-1), n.startsWith("guard") ? 1 : 0, 0]));
  const K = 0.92, lens = ([x, y, f]) => { const t = TURN[f], a = 10 * K, b = -43 * K; return [x - 10 * DIR[f][0] + a * Math.cos(t) - b * Math.sin(t), y - 10 * DIR[f][1] + a * Math.sin(t) + b * Math.cos(t)]; };
  // ------------------------------------------------------------------ the light he must not stand in
  lit.forEach((t, i) => {
    const [c, r, f, , who] = s.beams[i]; if (who === "none") return; const [dx, dy] = DIR[f], [cx, cy] = P(c, r), src = who === "camera" ? [cx + 12, cy - 13] : lens([cx, cy, f]), q = (d, o) => [src[0] + dx * d - dy * o, src[1] + dy * d + dx * o];
    area(t, "#6E5B3A"); inside(t, () => {
      for (const [a, b] of t) { if ((a + b) & 1) { g.fillStyle = "rgba(255,226,160,0.07)"; g.fillRect(X(a), Y(b), Q, Q); } g.fillStyle = "rgba(255,232,180,0.16)"; g.fillRect(X(a), Y(b), Q, 1.4); g.fillRect(X(a), Y(b), 1.4, Q); }
      const e = q(230, 0), cone = (k, a) => shape(g, [q(-4, -3), q(230, -230 * k), q(230, 230 * k), q(-4, 3)], lin(g, ...src, ...e, [[0, `rgba(255,228,150,${a})`], [0.7, `rgba(255,208,110,${a * 0.72})`], [1, `rgba(255,200,96,${a * 0.5})`]])); cone(0.62, 0.62); cone(0.34, 0.62);
    });
    outline(t, 1); g.strokeStyle = "#FFE3A0"; g.lineWidth = 2; g.lineCap = "square"; g.stroke();
  });
  next.forEach((t) => { inside(t, () => { g.fillStyle = "rgba(255,210,122,0.10)"; g.fillRect(0, 0, 390, H); g.strokeStyle = "rgba(255,214,130,0.26)"; g.lineWidth = 2; g.beginPath(); for (let k = -H; k < 390; k += 12) { g.moveTo(k, 0); g.lineTo(k + H, H); } g.stroke(); }); outline(t, 1); g.setLineDash([7, 5]); g.lineCap = "butt"; g.strokeStyle = "rgba(255,222,150,0.85)"; g.lineWidth = 1.8; g.stroke(); g.setLineDash([]); });

  // ------------------------------------------------------------------ the walls, and what stands on the floor
  each((k, c, r, x, y) => { if (!"#VE".includes(k)) return; g.fillStyle = hue("#2B3C76", "#8CA2DA"); g.fillRect(x, y, Q, Q); });
  each((k, c, r, x, y) => { if (!"#VE".includes(k)) return; const open = (a, b) => !"#VE".includes(get(a, b)); g.fillStyle = hue("#7E9AE8", "#DCE6FF"); if (open(c, r - 1) && r) g.fillRect(x, y, Q, 2.6); if (open(c - 1, r) && c) g.fillRect(x, y, 2.6, Q); g.fillStyle = hue("#17224A", "#4E63A4"); if (open(c, r + 1) && r < m.length - 1) { g.fillRect(x, y + Q - 9, Q, 9); g.fillStyle = "#4A62AE"; g.fillRect(x, y + Q - 10.6, Q, 1.8); } g.fillStyle = "#4A62AE"; if (open(c + 1, r) && c < 7) g.fillRect(x + Q - 2, y, 2, Q); });
  each((k, c, r, x, y) => { if (vault && k === "#" && r === 5) rr(g, x + (c === 1 ? 10 : 4), y + 13, Q - 14, 20, 3, null, "rgba(126,154,232,0.32)", 1.4); });
  if (vault) for (let i = 0; i < 8; i++) { g.fillStyle = "rgba(10,18,48,0.42)"; g.fillRect(X(i) - 1.5, 0, 3, Y(2) - 11); g.fillStyle = "rgba(126,154,232,0.22)"; g.fillRect(X(i) + 1.5, 0, 1.4, Y(2) - 11); } // steel plates round the vault
  if (vault) { const [x, y, R] = [X(4), Y(0) + 54, 56]; disc(g, x + 6, y + 6, R + 1, "rgba(3,6,20,0.55)"); disc(g, x, y, R, "#5F78BE", LINE, 2); disc(g, x, y, R * 0.92, "#3B5096"); disc(g, x, y, R * 0.70, "#5069B2", "#22326A", 2.4); disc(g, x, y, R * 0.60, "#45599E"); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) * TAU) / 16; disc(g, x + Math.cos(a) * R * 0.81, y + Math.sin(a) * R * 0.81, 3.4, "#C89434"); disc(g, x + Math.cos(a) * R * 0.81 - 0.8, y + Math.sin(a) * R * 0.81 - 0.8, 1.7, "#FFE08A"); }
    g.lineCap = "round"; for (const [W, col] of [[8, LINE], [5, "#D89C32"], [1.6, "#FFE08A"]]) { g.strokeStyle = col; g.lineWidth = W; for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5 - TAU / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30); g.stroke(); } g.beginPath(); g.arc(x, y, 26, 0, TAU); g.stroke(); } disc(g, x, y, 8.5, "#E9AE3E", LINE, 2); disc(g, x - 2, y - 2.4, 3.4, "#FFF0B4"); g.beginPath(); g.arc(x, y, R - 3, Math.PI * 1.05, Math.PI * 1.45); g.strokeStyle = "rgba(206,222,255,0.85)"; g.lineWidth = 2.4; g.stroke(); }
  for (const r of s.moon) { const y = Y(r); rr(g, 6, y + 2, 15, Q - 2, 2, "#0B1430"); for (const d of [5, Q / 2 + 3]) rr(g, 9.5, y + d, 8, Q / 2 - 8, 1.5, "#D6E6FF"); glow(g, 20, y + Q / 2, 46, "#7FA8FF", 0.62 * (1 - 0.7 * on)); }
  const FLAT = {
    C: (x, y) => { rr(g, x + 3, y + 3, 52, 52, 3, "#4A2D17", LINE, 2); rr(g, x + 4, y + 4, 50, 44, 2.5, "#9C6A38"); for (let i = 1; i < 5; i++) { g.fillStyle = "rgba(70,40,16,0.55)"; g.fillRect(x + 10, y + 4 + i * 8.8, 38, 1.4); } g.save(); g.beginPath(); g.rect(x + 10, y + 10, 38, 32); g.clip(); g.strokeStyle = "#5E3A1B"; g.lineWidth = 9.5; g.beginPath(); g.moveTo(x + 6, y + 6); g.lineTo(x + 52, y + 46); g.stroke(); g.strokeStyle = "#B9854B"; g.lineWidth = 6.5; g.stroke(); g.restore(); g.strokeStyle = "#5E3A1B"; g.lineWidth = 1.4; g.strokeRect(x + 10, y + 10, 38, 32); g.fillStyle = "rgba(255,220,160,0.55)"; g.fillRect(x + 6, y + 4, 46, 1.6); for (const a of [7, 51]) for (const b of [7, 45]) disc(g, x + a, y + b, 1.4, "#E8C48C"); },
    T: (x, y) => { rr(g, x + 2, y + 4, 54, 50, 4, "#3A1F14", LINE, 2); rr(g, x + 3, y + 5, 52, 42, 3, "#7A4528"); rr(g, x + 9, y + 10, 40, 31, 2, "#17523F"); g.fillStyle = "rgba(255,214,170,0.45)"; g.fillRect(x + 6, y + 5, 46, 1.5); g.save(); g.translate(x + 21, y + 26); g.rotate(-0.12); rr(g, -8, -10, 16, 20, 1, "#D8E2F8"); g.fillStyle = "#6C7CA8"; for (let i = 0; i < 4; i++) g.fillRect(-5.5, -7 + i * 4, 10 - (i % 2) * 3, 1.3); g.restore(); disc(g, x + 41, y + 22, 9, "#1E8A62", LINE, 1.4, 0.72); disc(g, x + 40, y + 20.6, 6, "#6BD8A2", null, 1, 0.6); },
    B: (x, y) => { rr(g, x + 1, y + 2, Q - 2, Q - 4, 3, "#233264", LINE, 2); rr(g, x + 2, y + 3, Q - 4, 22, 2.5, "#6078BE"); g.fillStyle = "rgba(214,226,255,0.65)"; g.fillRect(x + 4, y + 3, Q - 8, 1.6); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { rr(g, x + 3 + i * 13.2, y + 27 + j * 9.2, 12, 8, 1.4, "#40549A"); disc(g, x + 11.4 + i * 13.2, y + 31 + j * 9.2, 1.3, GOLD); } },
    ">": (x, y) => { g.fillStyle = "#0A1126"; g.fillRect(x, y + 8, Q, 42); g.fillStyle = "#24345F"; for (let i = 0; i < 4; i++) g.fillRect(x + i * 14.5 + 1, y + 8, 5.4, 42); for (const d of [2, 49]) { g.fillStyle = "#53689F"; g.fillRect(x, y + d, Q, 7); g.fillStyle = "#93A9E4"; g.fillRect(x, y + d, Q, 1.6); } },
    P: (x, y) => { const cx = x + Q / 2, cy = y + Q / 2; disc(g, cx + 4, cy + 4, 27, "rgba(3,6,20,0.55)"); disc(g, cx, cy, 27, "#C48A2C", LINE, 2); disc(g, cx, cy, 23.6, "#FFDB7C"); disc(g, cx, cy, 21, "#4A3A2C"); glow(g, cx, cy, 58, "#FFC23C", 0.70); rr(g, cx - 19, cy - 11, 38, 22, 3, "#C27C12", "#3A2004", 2); rr(g, cx - 18, cy - 10, 36, 17, 2.4, "#FFD250"); rr(g, cx - 12, cy - 6.4, 24, 9.4, 1.6, "#F2AE26"); g.fillStyle = "#FFF9D8"; g.fillRect(cx - 15, cy - 9, 30, 2); },
    d: (x, y, c, r) => { const o = s.doors?.[`${c},${r}`] ?? 1, L = Q * (0.5 - 0.345 * o); g.fillStyle = "#1B2A58"; g.fillRect(x, y, Q, Q); g.fillStyle = "rgba(150,176,240,0.16)"; for (let i = 0; i < 3; i++) g.fillRect(x + 12, y + 14 + i * 14, Q - 24, 1.4); for (const a of [0, Q - L]) { rr(g, x + a, y + 1, L, Q - 2, 2, "#66C4F0", LINE, 1.4); g.fillStyle = "#D2F6FF"; g.fillRect(x + a + 2.2, y + 5, 1.8, Q - 12); } glow(g, x + Q / 2, y + 4, 26, "#6FF0FF", 0.75); rr(g, x + Q / 2 - 8, y + 2, 16, 4, 2, "#A6F8FF"); },
    E: (x, y) => { g.fillStyle = "#1B2A58"; g.fillRect(x, y, Q, Q); for (const a of [2, Q / 2 + 1]) { rr(g, x + a, y + 2, Q / 2 - 3, Q - 3, 2, "#4FA6D8", LINE, 1.6); shape(g, [[x + a + 4, y + Q - 8], [x + a + 17, y + 8], [x + a + 22, y + 8], [x + a + 9, y + Q - 8]], "rgba(224,250,255,0.62)"); } glow(g, x + Q / 2, y + 6, 40, "#6FC8FF", 0.7); },
    G: (x, y, c, r) => { const t = shut[`${c},${r}`] ?? 0; g.fillStyle = hue("#1B2A58", "#6E84C4"); g.fillRect(x, y, Q, Q); g.fillStyle = "rgba(150,176,240,0.20)"; for (let i = 0; i < 4; i++) g.fillRect(x + 6, y + 14 + i * 11, Q - 12, 1.4); shutter(g, x, y, t, s.alarm); },
    s: (x, y) => { g.fillStyle = "#0A1126"; g.fillRect(x, y, Q, Q); for (let i = 0; i < 6; i++) { rr(g, x + 1, y + 7 + i * 8.4, Q - 2, 7.4, 1.4, "#3E528E"); g.fillStyle = "#7E97DC"; g.fillRect(x + 2, y + 7 + i * 8.4, Q - 4, 1.6); } rr(g, x - 1, y - 1, Q + 2, 9, 2, "#4C62A6", LINE, 1.4); glow(g, x + Q / 2, y + 3.4, 24, "#FF4B3A", 0.9); rr(g, x + Q / 2 - 8, y + 1.4, 16, 4, 2, "#FF7A66"); },
  };
  if (dock) { const y = Y(STREET); g.fillStyle = "#7E9AE8"; g.fillRect(0, y - 2.4, 390, 2.4); }
  each((k, c, r, x, y) => FLAT[k]?.(x, y, c, r));

  // his way: small dots, as the game draws it
  if (s.path) { const p = s.path.map(([c, r]) => P(c, r)); g.fillStyle = "rgba(230,242,255,0.95)"; let left = 38; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < d; left += 9.67) { const y = mix(a[1], b[1], left / d); if (i < p.length - 2 || left < d - 30) disc(g, mix(a[0], b[0], left / d), y, 1.9, "rgba(230,242,255,0.95)"); } left -= d; } const e = s.path.at(-1); if (get(...e) !== "P") disc(g, ...p.at(-1), 9, null, "rgba(230,242,255,0.95)", 2); }
  const camera = (x, y, a, on, big) => { g.save(); g.translate(x, y); disc(g, 4, 4, big ? 14 : 11, "rgba(3,6,20,0.5)"); disc(g, 0, 0, big ? 13.5 : 10, "#40538C", LINE, 2); g.rotate(a); rr(g, -10, -7.5, big ? 25 : 28, 15, 3.5, on ? "#C8D6F8" : "#8296CC", LINE, 2); g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(-7, -5.4, 18, 2); rr(g, big ? 12 : 15, -8.5, 6, 17, 2, on ? "#FFF3C4" : "#22305C", LINE, 1.8); g.restore(); if (on) glow(g, x + Math.cos(a) * 21, y + Math.sin(a) * 21, 40, "#FFE6A4", 1); };
  if (vault) { const [x, y] = P(6, 2); camera(x + 12, y - 19, Math.PI / 2, true); const [a, b] = P(1, 2); camera(a - 17, b - 13, 0, false, true); }

  // the van, the lamps and the light it leaves behind
  if (s.van) {
    const [x, y] = [X(s.van[0]) + Q / 2, Y(s.van[1])];
    if (s.pull) { for (const d of [-38, 38]) { const L = Math.min(350 * (0.3 + s.pull), y - Y(STREET) + 26), p = [[x + d * 0.86, y - L], [x + d * 0.93, y - L * 0.55], [x + d, y - L * 0.2], [x + d, y + 2]]; for (const [W, c, a] of [[26, "#FF2A1C", 0.22], [15, "#FF2A1C", 0.55], [8, "#FF4A38", 1], [3, "#FFE0D6", 1]]) { g.save(); g.globalAlpha = a; ribbon(g, p, 0.4, W * (0.8 + 0.4 * s.pull), c); g.restore(); } }
      const q = rng(4); for (let i = 0; i < 26; i++) { const t = i / 26, d = i % 2 ? 48 : -48; disc(g, x + d + (q() - 0.5) * 40 * (0.4 + t), y + 30 - t * 120, 7 + t * 13, `rgba(190,204,240,${0.34 * (1 - t)})`); } }
    van(g, x, y, s);
  }
  if (dock) for (const [x, r] of LAMPS) { const y = Y(r), d = x < 195 ? 1 : -1; rr(g, d > 0 ? x - 26 : x - 4, y - 3, 30, 6, 2, "#0F1734", LINE, 1.4); rr(g, x + d * 4 - 10, y - 5, 20, 10, 4.5, "#F4F9FF", LINE, 1.8); glow(g, x + d * 4, y, 54, "#BFD8FF", 0.85); }

  // the alarm: red lamps turning on the walls, their beams hard-edged on the floor
  if (s.alarm) BEACONS.forEach(([c, r], i) => { const x = X(c), y = Y(r), a = 0.5 + i * 0.9 + (s.slam ? 1.1 : 0); for (const t of [0, Math.PI]) for (const [d, k] of [[0.30, 0.20], [0.17, 0.26]]) shape(g, [[x, y], [x + Math.cos(a + t - d) * 210, y + Math.sin(a + t - d) * 210], [x + Math.cos(a + t + d) * 210, y + Math.sin(a + t + d) * 210]], rad(g, x, y, 0, 210, [[0, `rgba(255,52,40,${k * 2.4 * s.alarm})`], [1, "rgba(255,52,40,0)"]])); });
  if (s.alarm) for (const [c, r] of BEACONS) { const x = X(c), y = Y(r); glow(g, x, y, 60, "#FF3A2C", 0.9 * s.alarm); disc(g, x, y, 10.5, "#2A0A10", LINE, 1.6); disc(g, x, y, 8.6, "#F0281E"); disc(g, x - 2.4, y - 2.8, 3.2, "#FFD0C4"); }

  // everyone, from straight above
  for (const [x, y, f, step, beam] of men) { const [dx, dy] = DIR[f], put = (q) => topGuard(q, x - 10 * dx, y - 10 * dy, TURN[f], K, { step }); cast(g, put, 7, 6, 0.55 - 0.2 * on); const t = put(g); if (beam) glow(g, ...t, 36, "#FFF0C0", 1); }
  if (s.sack) { const [x, y] = P(...s.sack), put = (q) => sack(q, x, y, 24, undefined, 1); cast(g, put, 7, 6, 0.36); put(g); glow(g, x, y, 40, "#FFC24A", 0.5); }
  if (him) { const n = s.him[0], f = n.endsWith("-n") ? "n" : "s", loot = +(n.match(/loot(\d)/)?.[1] ?? 0), spent = n.includes("spent"), put = (q) => topCaptain(q, him[0], him[1] + (f === "n" ? -4 : 0), TURN[f], spent ? 0.98 : 1.0, { loot, spent, step: n.includes("loot3") && s.on === 1 ? -1 : 1 }); cast(g, put, 7, 6, 0.55 - 0.2 * on); put(g); if (loot > 1) glow(g, him[0] - 4, him[1] - 24, 34, "#FFC24A", 0.42); }
  if (on < 0.5) { g.fillStyle = rad(g, 195, H * 0.52, H * 0.36, H * 0.80, [[0, "rgba(2,4,16,0)"], [1, "rgba(2,4,16,0.46)"]]); g.fillRect(0, 0, 390, H); }
  g.restore();
}
