// Night Shift: the bank from above, tile by tile. The dark is moonlight and shadow; the one warm beam is where he is caught, and it covers exactly the tiles that catch him.
import { TAU, clamp, mix, ease, rng, rgba, hash, noise, fbm, sheet, put, lin, rad, glow, path, spline, at, relief, hero, soft, trail } from "../../source/kit.js";
export const SPRITES = ["up-sneak-e", "up-sneak-s", "up-sneak-n", "up-loot1-e", "up-loot1-n", "up-loot2-e", "up-loot2-s", "up-loot3-e", "up-loot3-s", "up-caught", "up-spent", "guard-e", "guard-s", "guard-n", "sentry-e", "sentry-s", "sentry-n", "guard-alert"];
const Q = 58, OX = -37, T = 100; // a tile, where column 0 starts, his height
const BEAM = [1.0, 0.76, 0.34], BEAMC = "#FFD27A";

// # wall, V the vault's face, C crate, T desk, S deposit boxes, > belt, P pedestal, d glass doors, s / S-shutters by name, G the dock gate, % street
const LOBBY = ["####d###", "#......#", "#.TT...#", "#....C.#", "#......#", "#C.CC..#", "#......#", "###..###", "#......#", "#.C..T.#", "#.C....#", "#......#", "#......#", "###E####", "########"];
const VAULT = ["VVVVVVVV", "VVVVVVVV", "#......#", "#..P...#", "#B.....#", "###d##s#", "#......#", "#.C..C.#", "#.CC...#", "#>>>>>.#", "#..BB..#", "#......#", "#C...T.#", "#......#", "###E####"];
const DOCK = ["#......#", "#.CC...#", "#......#", "##GG####", "#......#", "#C...CC#", "#......#", "###GG###", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%", "%%%%%%%%"];
// view: first row on the tall phone, on the short one. beams: [col, row, facing, reach, who]. next: what the lights will cover, shown faintly before they do.
export const SHOTS = {
  start: { map: LOBBY, view: [0.22, 3.0], moon: [1, 4, 8, 11], beats: [[1, 4, 6, 4]], him: ["up-sneak-n", 3, 12], beams: [[2, 4, "e", 4, "guard"], [6, 8, "w", 0, "none"], [1, 8, "e", 3, "sentry"]], path: [[3, 12], [3, 11], [4, 11], [4, 10]], doors: { "4,0": 0.7 } },
  mid: { map: VAULT, view: [-0.12, -0.12], moon: [2, 6, 10, 12], beats: [[1, 6, 6, 6]], him: ["up-loot1-n", 4, 8], gold: 1, beams: [[4, 6, "e", 3, "guard"], [6, 2, "s", 3, "camera"]], next: [[1, 2, "e", 4, "light"]], path: [[4, 8], [4, 7], [3, 7], [3, 6], [3, 5], [3, 4], [3, 3]], doors: { "3,5": 1 }, shut: { "6,5": 1 } },
  after: { map: VAULT, view: [-0.12, -0.12], moon: [2, 6, 10, 12], beats: [[1, 6, 6, 6]], him: ["up-loot2-e", 4, 4], gold: 0, beams: [[3, 6, "w", 3, "guard"], [1, 2, "e", 4, "light"]], next: [[1, 2, "s", 3, "light"], [6, 2, "w", 3, "camera"]], path: [[4, 4], [5, 4], [6, 4], [6, 5], [6, 6], [6, 7]], doors: { "3,5": 0 }, shut: { "3,5": 1, "6,5": 0 } },
  spotted: { map: VAULT, view: [-0.12, -0.12], moon: [2, 6, 10, 12], beats: [[1, 6, 6, 6]], him: ["up-caught", 3, 6], gold: 1, beams: [[6, 6, "w", 5, "alert"], [6, 2, "s", 3, "camera"]], hot: 0, doors: { "3,5": 1 }, shut: { "6,5": 1 } },
  "win-1": { map: DOCK, view: [0, 1.6], moon: [0, 4], beats: [[1, 2, 6, 2]], him: ["up-loot3-s", 3.5, 7.1], beams: [[2, 2, "e", 3, "guard"]], van: [3.5, 8.75, 1], shut: { "2,3": 0, "3,3": 0, "3,7": 0, "4,7": 0 } },
  "win-2": { map: DOCK, view: [0, 2.6], moon: [0, 4], beats: [[1, 2, 6, 2]], beams: [[2, 4, "e", 3, "guard"]], van: [3.5, 9.5, 0], pull: 0.45, shut: { "2,3": 0, "3,3": 0, "3,7": 0, "4,7": 0 } },
  "win-3": { map: DOCK, view: [3.4, 5.4], moon: [4], beams: [[4, 6, "s", 1, "guard"]], van: [3.5, 11.9, 0], pull: 1, shut: { "2,3": 0, "3,3": 0, "3,7": 0, "4,7": 0 } },
  "loss-1": { map: DOCK, view: [0, 1.6], moon: [0, 4], him: ["up-loot3-s", 3, 4.6], beams: [[1, 6, "e", 1, "guard"]], van: [3.5, 8.75, 1], alarm: 1, on: 0.10, shut: { "2,3": 0.1, "3,3": 0.1, "3,7": 0.12, "4,7": 0.12 } },
  "loss-2": { map: DOCK, view: [0, 1.6], moon: [0, 4], him: ["up-loot3-s", 3, 5.9], beams: [], men: [["guard-e", 1, 6], ["guard-s", 6, 4]], van: [3.5, 8.75, 1], alarm: 1, on: 1, slam: 1, shut: { "2,3": 0.8, "3,3": 0.8, "3,7": 0.74, "4,7": 0.74 } },
  "loss-3": { map: DOCK, view: [0, 1.6], moon: [0, 4], him: ["up-spent", 3, 6.05], sack: [4.05, 6.05], beams: [], men: [["sentry-e", 1, 6], ["sentry-e", 6, 6, true]], van: [3.5, 8.75, 0], dead: 1, alarm: 0.75, on: 1, shut: { "2,3": 1, "3,3": 1, "3,7": 1, "4,7": 1 } },
};
const DIR = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] };

function world(s, r0, H) {
  const m = s.map, get = (c, r) => (m[r] === undefined ? (r < 0 ? "#" : "%") : m[r][c] ?? "#"), shut = s.shut ?? {};
  const wall = (c, r) => { const k = get(c, r); return k === "#" || k === "V" || k === "E" || ((k === "d" || k === "s" || k === "G") && (shut[`${c},${r}`] ?? 0) > 0.5); };
  const solid = (c, r) => wall(c, r) || "CTB".includes(get(c, r));
  const clear = (a, b, c, d) => { const n = Math.max(Math.abs(c - a), Math.abs(d - b)) * 6; for (let i = 1; i < n; i++) { const x = Math.floor(a + 0.5 + ((c - a) * i) / n), y = Math.floor(b + 0.5 + ((d - b) * i) / n); if ((x !== a || y !== b) && (x !== c || y !== d) && solid(x, y)) return false; } return true; };
  const reach = ([c, r, f, n, who]) => { const [dx, dy] = DIR[f], out = []; if (who === "none") return out; for (let d = 0; d <= n; d++) for (let o = d < 2 ? 0 : -1; o <= (d < 2 ? 0 : 1); o++) { const x = c + dx * d - dy * o, y = r + dy * d + dx * o; if (!solid(x, y) && clear(c, r, x, y)) out.push([x, y]); } return out; };
  const X = (c) => c * Q + OX, Y = (r) => (r - r0) * Q;
  return { get, wall, solid, reach, X, Y, lit: s.beams.map(reach), next: (s.next ?? []).map(reach) };
}

function lamps(s, W, H, him) { // what falls on a point of the floor: moon through the windows, his own pool, the gold, the alarm, the house lights
  const L = [], add = (x, y, r, c, k) => L.push([x, y, r, c, k]);
  if (him) add(him[0], him[1], 104, [0.46, 0.80, 1.05], s.on > 0.5 ? 0.15 : 1.25);
  s.map.forEach((row, r) => [...row].forEach((k, c) => { if (k === "P" && s.gold) add(W.X(c) + Q / 2, W.Y(r) + Q / 2, 118, [1, 0.70, 0.22], 1.0); }));
  if (s.van) { const x = W.X(s.van[0]) + Q / 2, y = W.Y(s.van[1]); if (!s.dead) { for (const d of [-34, 34]) add(x + d, y - 8, 96, [1, 0.10, 0.06], 1.0); } if (s.van[2]) add(x, y - 6, 96, [1, 0.74, 0.36], 0.9); if (!s.dead) for (const d of [-30, 30]) add(x + d, y + 236, 130, [1, 0.90, 0.66], 1.1); }
  if (s.map === DOCK) { for (const [x, r] of LAMPS) add(x, W.Y(r), 175, [0.62, 0.78, 1.0], 0.95); }
  if (s.alarm) for (const [c, r] of BEACONS) add(W.X(c), W.Y(r), 170, [1, 0.12, 0.08], 1.25 * s.alarm * (1 - 0.72 * (s.on ?? 0)));
  const X0 = W.X(1), rows = s.moon ?? [];
  const moon = (x, y) => { // light lies in long panes, cut by whatever stands in it
    const yy = y - (x - X0) * 0.42; if (x < X0) return 0; let k = 0;
    for (const r of rows) { const v = (yy - W.Y(r)) / Q; if (v > -0.02 && v < 1.16) { const e = Math.min(ease(-0.02, 0.05, v), ease(1.16, 1.09, v)), b = Math.abs(v - 0.57); k = Math.max(k, e * ease(0.025, 0.05, b)); } }
    if (!k) return 0; const f = Math.pow(1 - clamp((x - X0) / 400), 0.8);
    for (let t = 5; t < x - X0; t += 1) { const px = x - t, py = y - t * 0.42; const c = Math.floor((px - OX) / Q), r = Math.floor(py / Q + W.r0); if (c > 0 && W.solid(c, r)) return 0; }
    return k * f;
  };
  return (x, y, out) => { let r = 0, g = 0, b = 0; for (const [lx, ly, R, c, k] of L) { const d = Math.hypot(x - lx, y - ly) / R; if (d < 1) { const q = k * Math.pow(1 - d, 2); r += c[0] * q; g += c[1] * q; b += c[2] * q; } } const m = moon(x, y) * (1 - 0.9 * (s.on ?? 0)); r += 0.36 * m; g += 0.58 * m; b += 1.05 * m; const u = (s.on ?? 0) * (s.map === DOCK ? mix(1, 0.10, ease(7.7, 8.5, y / Q + W.r0)) : 1); r += 0.80 * u; g += 0.80 * u; b += 0.74 * u; out[0] = r; out[1] = g; out[2] = b; };
}
const BEACONS = [[1.02, 3.5], [6.98, 3.5], [2.62, 7.3], [5.38, 7.3]];
const LAMPS = [[34, 10.3], [356, 13.4], [34, 16.4]];
const NIGHT = [[{ dir: [-0.75, -0.45, 0.6], col: "#8FB4FF", k: 0.36 }], ["#4A6AB4", 0.40]];
const TMP = [0, 0, 0];

function ground(g, s, W, H, ext) {
  const litAt = new Map(); W.lit.forEach((t, i) => t.forEach(([c, r]) => litAt.set(c * 100 + r, i === s.hot ? 1.45 : 1)));
  const beat = (c, r) => (s.beats ?? []).some(([a, b, c1, d]) => c >= a && c <= c1 && r >= b && r <= d);
  put(g, relief(0, 0, 390, H, (x, y, o) => {
    const c = Math.floor((x - OX) / Q), rr = y / Q + W.r0, r = Math.floor(rr), u = x - OX - c * Q, v = (rr - r) * Q, k = W.get(c, r);
    ext(x, y, TMP); let sh = 1;
    if (k === "V") { const p = Math.min(u, Q - u), n = noise(x * 0.4, y * 0.05); o.h = ease(0, 4, p) * 2 + (((r === 0 ? v : v + Q) % 29) < 2 ? -2 : 0); o.r = 0.40 + 0.05 * n; o.g = 0.46 + 0.05 * n; o.b = 0.60 + 0.05 * n; sh = 0.75; }
    else if (k === "%") { // wet street
      const n = fbm(x * 0.5, y * 0.5, 3), side = Math.min(x, 390 - x), pave = side < 62, q8 = r === 8 && v < 11;
      if (q8 || pave) { const X_ = x > 195 ? 390 - x : x, d = q8 ? 11 - v : 62 - X_, sl = Math.min(X_ % 31, 31 - (X_ % 31), (rr * 2 % 1) * 29, 29 - (rr * 2 % 1) * 29), t = (0.40 + 0.10 * n + 0.05 * hash(Math.floor(X_ / 31), Math.floor(rr * 2))) * (d < 7 ? 1.35 : 1); o.h = ease(0, 5, d) * 7 + (d > 8 && !q8 ? ease(0, 1.6, sl) * 1.6 : 0) + n; o.r = t; o.g = t * 1.05; o.b = t * 1.2; }
      else { const pud = ease(0.50, 0.64, fbm(x * 0.016 + 3, rr * 1.4, 4)), t = 0.20 + 0.10 * n, q = 1 + 0.9 * pud; o.h = n * 2.2 * (1 - pud); o.r = t; o.g = t * 1.04; o.b = t * 1.16; o.s = 0.25 + 1.0 * pud; TMP[0] *= q; TMP[1] *= q; TMP[2] *= q; const z = rr > 16.05 && rr < 16.95 && (x - 62) % 38 > 10, ln = Math.abs(side - 72) < 1.6; if (z || ln) { const w = 0.62 * (0.65 + 0.6 * n); o.r = w; o.g = w; o.b = w * 1.05; } }
    } else if (W.wall(c, r) && k !== "E" && k !== "d" && k !== "s" && k !== "G") {
      const open = !W.wall(c, r + 1) || "Eds G".includes(W.get(c, r + 1)) && !"#V".includes(W.get(c, r + 1)), face = open && v > 33, n = noise(x * 0.25, y * 0.25);
      if (face) { const w = v - 33; o.h = -w * 1.1 + (w < 4 ? 2 : 0) + (w > 20 ? 3 : 0) + (u % 29 < 1.6 ? -1.5 : 0); o.r = 0.30; o.g = 0.36; o.b = 0.50; sh = 0.72; const l = litAt.get(c * 100 + r + 1); if (l) { const q = 0.55 * ease(0, 25, w) * l; TMP[0] += BEAM[0] * q; TMP[1] += BEAM[1] * q; TMP[2] += BEAM[2] * q; } }
      else { const L = W.wall(c - 1, r) ? 99 : u, R = W.wall(c + 1, r) ? 99 : Q - u, U = W.wall(c, r - 1) ? 99 : v, D = open ? 33 - v : 99, d = Math.min(L, R, U, D); o.h = ease(0, 5, d) * 5 + (d > 8 && d < 10 ? -1.4 : 0) + n * 0.6; const e_ = ease(3.4, 1.2, d); o.r = 0.50 + 0.03 * n + 0.22 * e_; o.g = 0.60 + 0.03 * n + 0.24 * e_; o.b = 0.80 + 0.03 * n + 0.2 * e_; TMP[0] *= 0.35; TMP[1] *= 0.35; TMP[2] *= 0.35; const uu = s.on ?? 0; TMP[0] += 0.22 * uu; TMP[1] += 0.22 * uu; TMP[2] += 0.2 * uu; }
    } else { // polished stone, laid tile by tile
      const d = Math.min(u, Q - u, v, Q - v), ve = fbm(x * 0.028 + c * 3.7, y * 0.028 + r * 5.1, 5), vein = Math.pow(1 - Math.abs(ve * 2 - 1), 9), tone = ((c + r) & 1 ? 0.44 : 0.36) + 0.10 * (hash(c, r) - 0.5);
      o.h = ease(0, 2.2, d) * 1.7 + ve * 0.6; o.r = tone * 0.90 + 0.12 * vein; o.g = tone * 0.98 + 0.12 * vein; o.b = tone * 1.20 + 0.12 * vein; o.s = 0.30;
      if (beat(c, r)) { const e = Math.min(v - 9, Q - 9 - v), n = noise(x * 1.6, y * 1.6), ends = Math.min(W.wall(c - 1, r) ? u - 5 : 99, W.wall(c + 1, r) ? Q - 5 - u : 99), q = Math.min(e, ends); if (q > 0) { o.s = 0; const trim = q > 3 && q < 5.4; o.h = 3 + n * 1.3; const t = 0.75 + 0.4 * n; o.r = (trim ? 0.62 : 0.17) * t; o.g = (trim ? 0.50 : 0.27) * t; o.b = (trim ? 0.26 : 0.46) * t; } } // the carpet a guard keeps to
      if (W.wall(c, r - 1)) sh *= 0.55 + 0.45 * ease(0, 20, v); if (W.solid(c - 1, r)) sh *= 0.68 + 0.32 * ease(0, 22, u); if (!W.wall(c, r - 1) && W.solid(c, r - 1)) sh *= 0.62 + 0.38 * ease(0, 15, v);
      const l = litAt.get(c * 100 + r); if (l) { const q = 1.32 * l; sh = Math.max(sh, 0.90); const y_ = 0.30 * o.r + 0.55 * o.g + 0.15 * o.b, w_ = mix(0.46, y_, 0.55); o.r = o.g = o.b = w_; TMP[0] = TMP[0] * 0.12 + BEAM[0] * q; TMP[1] = TMP[1] * 0.12 + BEAM[1] * q; TMP[2] = TMP[2] * 0.12 + BEAM[2] * q; }
    }
    o.r *= sh; o.g *= sh; o.b *= sh; o.lr = TMP[0]; o.lg = TMP[1]; o.lb = TMP[2];
  }, ...NIGHT), 0, 0);
}
const at_ = (ext, x, y, k = 1) => { const t = [0, 0, 0]; ext(x, y, t); return t.map((v) => v * k); };
const box = (g, x, y, w, h, ext, near, fn) => { const l = at_(ext, x + w / 2, y + h * 0.9, 0.8), n = (near ?? [0, 0, 0]).map((v, i) => v + [0.16, 0.18, 0.24][i]); put(g, relief(x, y, w, h, (X, Y, o) => { o.lr = l[0] + n[0]; o.lg = l[1] + n[1]; o.lb = l[2] + n[2]; fn(X - x, Y - y, o); }, ...NIGHT), x, y); };
function crate(g, x, y, ext, near) {
  box(g, x, y, Q, Q, ext, near, (u, v, o) => {
    const U = u - 2, w = 54, top = v < 37; if (U < 0 || U > w || v < 1 || v > 56) { o.a = 0; return; }
    const V = top ? v - 1 : v - 37, hh = top ? 36 : 19, d = Math.min(U, w - U, V, hh - V), n = 0.6 * noise(U * 0.12 + (top ? 0 : 9), V * 1.4) + 0.4 * noise(U * 0.7, V * 0.7), dg = Math.abs(V / hh - U / w) * hh * 0.83, fr = d < 6.5, br = !fr && dg < 4;
    o.h = (fr ? 5 : br ? 4 : 0) * 1 + (fr ? ease(0, 2, d) * 1.5 : 0) + (!fr && !br && V % 9 < 1 ? -2 : 0) + n * 1.2 - (top ? 0 : v * 0.9); const k = (fr || br ? 1.0 : 0.74) * (0.72 + 0.5 * n) * (top ? 1 : 0.62); o.r = 0.74 * k; o.g = 0.50 * k; o.b = 0.30 * k;
    if (fr && Math.hypot(Math.min(U, w - U) - 3.4, Math.min(V, hh - V) - 3.4) < 1.3) { o.r = o.g = o.b = 0.7; o.h += 1.5; }
  });
}
function desk(g, x, y, ext, near) {
  box(g, x, y, Q, Q, ext, near, (u, v, o) => { const top = v < 38, U = u - 1, w = 56; if (U < 0 || U > w || v < 3 || v > 55) { o.a = 0; return; } const V = top ? v - 3 : v - 38, hh = top ? 35 : 17, d = Math.min(U, w - U, V, hh - V), n = noise(U * 0.06, V * 0.9), pad = top && d > 7; o.h = ease(0, 3, d) * 3 + (pad ? -1.5 : 0) - (top ? 0 : v * 0.9) + (!top && Math.abs(U - 28) < 1 ? -2 : 0); const k = (0.8 + 0.4 * n) * (top ? 1 : 0.6); if (pad) { o.r = 0.12 * k; o.g = 0.40 * k; o.b = 0.30 * k; } else { o.r = 0.52 * k; o.g = 0.29 * k; o.b = 0.19 * k; } });
  g.save(); g.translate(x + 41, y + 17); g.fillStyle = "#B98A34"; g.beginPath(); g.arc(0, 4, 5, 0, TAU); g.fill(); g.fillStyle = lin(g, 0, -9, 0, 5, [[0, "#6FD0A0"], [1, "#0F5A40"]]); g.beginPath(); g.ellipse(-2, -3, 12, 6, 0.1, 0, TAU); g.fill(); g.strokeStyle = "rgba(220,255,236,0.7)"; g.lineWidth = 1; g.beginPath(); g.ellipse(-2, -4, 9, 3.4, 0.1, Math.PI, TAU - 0.4); g.stroke(); g.restore();
  g.save(); g.translate(x + 19, y + 21); g.rotate(-0.12); g.fillStyle = "rgba(206,218,242,0.72)"; g.fillRect(-7, -9, 14, 18); g.fillStyle = "rgba(60,76,120,0.6)"; for (let i = 0; i < 4; i++) g.fillRect(-5, -6 + i * 3.6, 9 - (i % 2) * 3, 1.1); g.restore();
}
function boxes(g, x, y, ext, near) { // deposit boxes
  box(g, x, y, Q, Q, ext, near, (u, v, o) => { const top = v < 26; if (v < 1 || v > 57) { o.a = 0; return; } if (top) { const d = Math.min(u, Q - u, v, 26 - v); o.h = ease(0, 3, d) * 3; o.r = 0.44; o.g = 0.50; o.b = 0.64; } else { const a = (u - 1) % 14, b = (v - 27) % 10, d = Math.min(a, 14 - a, b, 10 - b); o.h = ease(0, 1.8, d) * 2.4 - v * 0.7 + (Math.hypot(a - 10.5, b - 5) < 1.4 ? 2 : 0); o.r = 0.34; o.g = 0.40; o.b = 0.52; if (Math.hypot(a - 10.5, b - 5) < 1.4) { o.r = 0.9; o.g = 0.68; o.b = 0.3; } o.s = 0.4; } });
}
function belt(g, x, y, ext, near) {
  box(g, x, y, Q, Q, ext, near, (u, v, o) => { const rail = v < 8 || v > 50, p = u % 14.5; if (v < 2 || v > 56) { o.a = 0; return; } if (rail) { const w = v < 8 ? v - 2 : v - 50; o.h = 4 + ease(0, 2, Math.min(w, 6 - w)) * 2; o.r = 0.52; o.g = 0.58; o.b = 0.70; o.s = 0.6; if (u % 19.33 < 2) { o.r *= 0.5; o.g *= 0.5; o.b *= 0.5; } } else { o.h = p < 4 ? 2.4 : 0; const k = p < 4 ? 0.42 : 0.21; o.r = k * 0.92; o.g = k; o.b = k * 1.15; } });
}
function pedestal(g, x, y, ext, bar) { // a pressure plate; the gold sits on it until he stands there
  const cx = x + Q / 2, cy = y + Q / 2, dn = bar ? 0 : 3;
  put(g, relief(x - 6, y - 6, Q + 12, Q + 12, (X, Y, o) => { const dx = X - cx, dy = (Y - cy) * 1.18, r = Math.hypot(dx, dy); if (r > 31) { o.a = 0; return; } const t = at_(ext, X, Y, 0.55); [o.lr, o.lg, o.lb] = t; const ringy = r > 23; o.h = r > 27 ? ease(31, 27, r) * 7 : ringy ? 7 : bar ? 9 + ease(23, 20, r) * 3 : 2; const k = ringy ? 0.66 : 0.50; o.r = k * (ringy ? 1.15 : 0.86); o.g = k * 0.95; o.b = k * (ringy ? 0.62 : 1.15); o.a = clamp(31 - r); o.s = 0.7; }, ...NIGHT), x - 6, y - 6);
  if (bar) { glow(g, cx, cy - 4, 74, "#FFBE3C", 0.85); goldBar(g, cx, cy - 5, 1); } else { g.strokeStyle = "rgba(120,240,255,0.85)"; g.lineWidth = 1.6; g.beginPath(); g.ellipse(cx, cy, 20.5, 17.4, 0, 0, TAU); g.stroke(); glow(g, cx, cy, 40, "#58D8FF", 0.35); }
}
function goldBar(g, x, y, k) { // seen from above and in front: top, long side, end
  g.save(); g.translate(x, y); g.scale(k, k); g.lineJoin = "round"; const f = (p, c) => { path(g, p); g.fillStyle = c; g.fill(); g.strokeStyle = "#5A3204"; g.lineWidth = 1.3; g.stroke(); };
  f([[-19, 3], [19, 3], [22, 12], [-22, 12]], lin(g, 0, 3, 0, 12, [[0, "#E79A1C"], [1, "#A85C06"]])); f([[-15, -10], [15, -10], [19, 3], [-19, 3]], lin(g, -14, -10, 14, 4, [[0, "#FFFBD6"], [0.35, "#FFE066"], [1, "#F7B320"]]));
  g.strokeStyle = "rgba(255,255,236,0.95)"; g.lineWidth = 1; g.beginPath(); g.moveTo(-14, -9); g.lineTo(14, -9); g.stroke(); g.strokeStyle = "rgba(150,86,6,0.65)"; g.lineWidth = 1.1; path(g, [[-9, -7], [9, -7], [11.4, 0], [-11.4, 0]]); g.stroke(); g.restore();
}
function vaultDoor(g, x, y, R, ext) { // the great round door
  soft(g, 6, (c) => { c.fillStyle = "rgba(2,4,14,0.7)"; c.beginPath(); c.arc(x + 5, y + 9, R + 5, 0, TAU); c.fill(); });
  put(g, relief(x - R - 4, y - R - 4, 2 * R + 8, 2 * R + 8, (X, Y, o) => {
    const dx = X - x, dy = Y - y, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), q = r / R; if (q > 1) { o.a = 0; return; } const t = at_(ext, X, Y + 40, 0.65).map((v, i) => v + [0.30, 0.32, 0.36][i]); [o.lr, o.lg, o.lb] = t; o.a = clamp(R - r); o.s = 0.9; let c = [0.52, 0.58, 0.72];
    const br = noise(a * 60, r * 0.2) * 0.4; if (q > 0.90) o.h = ease(1, 0.96, q) * 7; else if (q > 0.74) { o.h = 3; const w = (((a / TAU) * 16 + 16) % 1) - 0.5, bx = w * (TAU / 16) * R * 0.82, by = r - R * 0.82; if (Math.hypot(bx, by) < R * 0.058) { o.h = 7; c = [0.95, 0.72, 0.32]; } else c = [0.34, 0.39, 0.52]; } else if (q > 0.70) o.h = 7; else { o.h = 5 + (Math.abs(q - 0.60) < 0.012 ? -1.6 : 0); c = [0.44, 0.50, 0.64]; }
    const spoke = Math.abs((((a / TAU) * 5 + 10.25) % 1) - 0.5) * (TAU / 5) * r; if (q < 0.50 && q > 0.43) { o.h = 13; c = [0.98, 0.76, 0.36]; } else if (q < 0.55 && spoke < 3.6 && q > 0.12) { o.h = 12 - spoke; c = [0.95, 0.72, 0.32]; } if (q < 0.14) { o.h = 15 * Math.sqrt(1 - (q / 0.15) ** 2) + 6; c = [1, 0.80, 0.40]; }
    [o.r, o.g, o.b] = c;
  }, [{ dir: [-0.6, -0.7, 0.55], col: "#B4CCFF", k: 0.62 }], ["#5878C0", 0.42]), x - R - 4, y - R - 4);
}
function shutter(g, x, y, down, ext, slam, on) { // steel slats that roll down out of a housing. down: 0 to 1
  const l = at_(ext, x + Q / 2, y + Q + 14, 0.7), h = 48 * down;
  if (down > 0) { put(g, relief(x, y + 8, Q, h + 2, (X, Y, o) => { const v = (Y - y - 8 - h + 48) % 7.6, d = Math.min(X - x, x + Q - X); [o.lr, o.lg, o.lb] = l; o.h = Math.sin((v / 7.6) * Math.PI) * 3.4 + ease(3, 1, d) * 3; const b = Y - y - 8 > h - 5; o.r = b ? 0.80 : 0.52; o.g = b ? 0.60 : 0.58; o.b = b ? 0.28 : 0.70; o.s = 0.6; }, ...NIGHT), x, y + 8); soft(g, 2.4, (c) => { c.fillStyle = "rgba(2,4,14,0.6)"; c.fillRect(x, y + 8 + h, Q, 7); }); }
  put(g, relief(x - 1, y - 2, Q + 2, 13, (X, Y, o) => { [o.lr, o.lg, o.lb] = l.map((v) => v * 0.7); const v = Y - y + 2; o.h = Math.sin((v / 13) * Math.PI) * 6; o.r = 0.50; o.g = 0.56; o.b = 0.70; o.s = 0.5; }, ...NIGHT), x - 1, y - 2);
  const c = down > 0.5 ? "#FF4B3A" : "#6FF0FF"; glow(g, x + Q / 2, y + 4.5, 17, c, 0.9); g.fillStyle = c; g.fillRect(x + Q / 2 - 6, y + 3, 12, 3); g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(x + Q / 2 - 4, y + 3.4, 8, 1);
  if (slam) { soft(g, 1.5, (k) => { for (let i = 0; i < 4; i++) { k.fillStyle = `rgba(226,236,255,${0.30 - i * 0.06})`; k.fillRect(x + 4 + i * 13, y + 10, 5, h - 6); } }); }
}
function glass(g, x, y, open) { // sliding doors: how far apart
  const w = (Q / 2) * (1 - 0.72 * open); g.fillStyle = "rgba(4,8,22,0.55)"; g.fillRect(x, y + 20, Q, 6);
  for (const [a, b] of [[x, w], [x + Q - w, w]]) { g.fillStyle = lin(g, a, y, a + b, y + 48, [[0, "rgba(150,226,255,0.42)"], [0.5, "rgba(96,176,230,0.20)"], [1, "rgba(170,236,255,0.38)"]]); g.fillRect(a, y + 3, b, 45); g.strokeStyle = "rgba(190,240,255,0.9)"; g.lineWidth = 1.6; g.strokeRect(a + 0.8, y + 3.8, b - 1.6, 43.4); }
  g.fillStyle = lin(g, 0, y - 2, 0, y + 6, [[0, "#A9BBDD"], [1, "#3D4A6C"]]); g.fillRect(x - 1, y - 2, Q + 2, 7); glow(g, x + Q / 2, y + 2, 15, "#6FF0FF", 0.8); g.fillStyle = "#8FF4FF"; g.fillRect(x + Q / 2 - 6, y + 0.6, 12, 2.4);
}
function entrance(g, x, y, ext) { g.fillStyle = "#050914"; g.fillRect(x, y, Q, Q); glass(g, x, y + 6, 0.15); }
function camera(g, x, y, f, lit, kind) { // a camera on its bracket, or a search light in its drum
  const a = Math.atan2(DIR[f][1], DIR[f][0]); g.save(); g.translate(x, y); soft(g, 0, () => {}); g.fillStyle = "rgba(2,4,14,0.55)"; g.beginPath(); g.ellipse(4, 7, 15, 11, 0, 0, TAU); g.fill();
  g.fillStyle = rad(g, -4, -5, 1, 14, [[0, "#D7E2F8"], [0.5, "#7C8CB0"], [1, "#2A3450"]]); g.beginPath(); g.arc(0, 0, kind === "light" ? 13 : 9, 0, TAU); g.fill(); g.strokeStyle = "#070B18"; g.lineWidth = 1.8; g.stroke(); g.rotate(a);
  g.beginPath(); g.roundRect(-9, kind === "light" ? -10 : -7.5, kind === "light" ? 24 : 27, kind === "light" ? 20 : 15, 4); g.fillStyle = lin(g, 0, -9, 0, 9, [[0, "#E6EEFC"], [0.45, "#94A4C6"], [1, "#333E5C"]]); g.fill(); g.stroke();
  const X = kind === "light" ? 14 : 17; g.fillStyle = lit ? "#FFF6D4" : "#1A2236"; g.beginPath(); g.ellipse(X, 0, 3.6, kind === "light" ? 8.4 : 6, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); if (lit) glow(g, x + Math.cos(a) * 18, y + Math.sin(a) * 18, 36, "#FFE6A4", 1);
}
function edges(g, W, tiles, pad) { // the outline of a set of tiles, as segments
  const has = (c, r) => tiles.some((t) => t[0] === c && t[1] === r); g.beginPath();
  for (const [c, r] of tiles) { const x = W.X(c), y = W.Y(r); if (!has(c, r - 1)) { g.moveTo(x, y + pad); g.lineTo(x + Q, y + pad); } if (!has(c, r + 1)) { g.moveTo(x, y + Q - pad); g.lineTo(x + Q, y + Q - pad); } if (!has(c - 1, r)) { g.moveTo(x + pad, y); g.lineTo(x + pad, y + Q); } if (!has(c + 1, r)) { g.moveTo(x + Q - pad, y); g.lineTo(x + Q - pad, y + Q); } }
}
const clipTo = (g, W, tiles) => { g.beginPath(); for (const [c, r] of tiles) g.rect(W.X(c), W.Y(r), Q, Q); g.clip(); };
function beamAir(g, W, H, tiles, src, f, k) { // the light in the air, inside its own tiles
  if (!tiles.length) return; const [dx, dy] = DIR[f], L = 300, p = (d, o) => [src[0] + dx * d - dy * o, src[1] + dy * d + dx * o];
  g.save(); clipTo(g, W, tiles); g.globalCompositeOperation = "lighter"; g.filter = "blur(5px)"; path(g, [p(0, -3), p(L, -96), p(L, 96), p(0, 3)]); const e = p(L, 0); g.fillStyle = lin(g, src[0], src[1], e[0], e[1], [[0, `rgba(255,232,170,${0.72 * k})`], [0.35, `rgba(255,214,130,${0.32 * k})`], [1, "rgba(255,206,110,0.06)"]]); g.fill(); g.restore();
  edges(g, W, tiles, 0.8); g.strokeStyle = `rgba(255,232,168,${Math.min(1, 0.85 * k)})`; g.lineWidth = 1.6; g.stroke();
}
function van(g, x, y, s, ext) { // the getaway van, its back doors to the bank. y: the back bumper
  const w = 100, h = 214, open = s.van[2], x0 = x - w / 2; soft(g, 8, (c) => { c.fillStyle = "rgba(0,2,10,0.75)"; c.beginPath(); c.roundRect(x0 + 2, y + 4, w + 12, h + 8, 16); c.fill(); });
  for (const [a, b] of [[-6, 30], [w - 6, 30], [-6, h - 62], [w - 6, h - 62]]) { g.fillStyle = "#05070E"; g.beginPath(); g.roundRect(x0 + a, y + b, 12, 34, 4); g.fill(); }
  put(g, relief(x0 - 2, y - 2, w + 4, h + 4, (X, Y, o) => {
    const u = X - x0, v = Y - y, rr = (a, b, c, d, r) => { const qx = Math.abs(u - (a + c) / 2) - (c - a) / 2 + r, qy = Math.abs(v - (b + d) / 2) - (d - b) / 2 + r; return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r; }; const d = -rr(0, 0, w, h, 14); if (d < 0) { o.a = 0; return; }
    const t = at_(ext, X, Y, 0.5); [o.lr, o.lg, o.lb] = t; o.a = clamp(d * 2); o.s = 0.9; o.h = ease(0, 12, d) * 12; let c = [0.115, 0.15, 0.26];
    const roof = -rr(8, 12, w - 8, 150, 8); if (roof > 0) { o.h += ease(0, 3, roof) * 3 + (roof > 5 && u % 12 < 1.6 ? -1.4 : 0); c = [0.15, 0.19, 0.32]; } const screen = -rr(10, 156, w - 10, 180, 6); if (screen > 0) { o.h = 9 - ease(0, 2, screen) * 2; c = [0.16, 0.34, 0.46]; o.s = 1.6; } if (v > 186) { o.h -= (v - 186) * 0.35; if (Math.abs(u - w / 2) < 1) o.h -= 1.5; } if (v < 7) { c = [0.42, 0.47, 0.58]; }
    [o.r, o.g, o.b] = c;
  }, [{ dir: [-0.6, -0.5, 0.6], col: "#A9C6FF", k: 0.75 }], ["#5C7CC4", 0.46]), x0 - 2, y - 2);
  g.save(); g.translate(x, y + 82); path(g, [[6, -30], [-17, 5], [-3, 5], [-7, 31], [17, -7], [3, -7]]); g.fillStyle = lin(g, 0, -30, 0, 30, [[0, "#FFE58C"], [1, "#F2A31C"]]); g.fill(); g.strokeStyle = "rgba(20,10,0,0.7)"; g.lineWidth = 1.6; g.stroke(); g.restore();
  if (open) { // lit inside, the gold already stacked
    g.fillStyle = "#0A0D18"; g.beginPath(); g.roundRect(x0 + 6, y - 3, w - 12, 34, 4); g.fill(); g.fillStyle = lin(g, 0, y - 3, 0, y + 30, [[0, "#FFE2A0"], [0.6, "#C98A3A"], [1, "#4A2A12"]]); g.beginPath(); g.roundRect(x0 + 9, y - 2, w - 18, 30, 3); g.fill(); goldBar(g, x - 17, y + 15, 0.62); goldBar(g, x + 17, y + 15, 0.62);
    for (const d of [-1, 1]) { const a = x + d * (w / 2 - 4); path(g, [[a, y + 2], [a + d * 26, y - 25], [a + d * 31, y - 20], [a + d * 5, y + 8]]); g.fillStyle = lin(g, a, y, a + d * 28, y - 22, [[0, "#3A4870"], [1, "#8094C6"]]); g.fill(); g.strokeStyle = "#060914"; g.lineWidth = 1.6; g.stroke(); } glow(g, x, y + 4, 84, "#FFCE7A", 0.6);
  } else { g.strokeStyle = "rgba(6,9,20,0.9)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y + 1); g.lineTo(x, y + 12); g.stroke(); for (const d of [-1, 1]) { g.fillStyle = s.dead ? "#1A2440" : lin(g, 0, y + 8, 0, y + 20, [[0, "#FFE9A8"], [1, "#E08C1E"]]); g.beginPath(); g.roundRect(x + d * 17 - 11, y + 9, 22, 10, 2.5); g.fill(); g.stroke(); if (!s.dead) glow(g, x + d * 17, y + 14, 30, "#FFC24A", 0.6); } }
  for (const d of [-1, 1]) { const X = x + d * 38; g.fillStyle = s.dead ? "#4A1216" : "#FF2B1E"; g.beginPath(); g.roundRect(X - 9, y - 1, 18, 7, 2.5); g.fill(); if (!s.dead) { glow(g, X, y + 2, 46, "#FF2A1E", 1); g.fillStyle = "#FFD9CC"; g.fillRect(X - 5, y + 1, 10, 2.4); } const Y = y + h - 5; g.fillStyle = s.dead ? "#59647E" : "#FFF7DC"; g.beginPath(); g.roundRect(X - 9, Y - 3, 18, 7, 3); g.fill(); if (!s.dead) glow(g, X, Y + 4, 52, "#FFF0C0", 0.95); }
  if (!s.dead) { g.save(); g.globalCompositeOperation = "lighter"; g.filter = "blur(9px)"; for (const d of [-1, 1]) { const X = x + d * 38, Y = y + h; path(g, [[X - 6, Y], [X + 6, Y], [X + d * 22 + 44, Y + 230], [X + d * 22 - 44, Y + 230]]); g.fillStyle = lin(g, 0, Y, 0, Y + 230, [[0, "rgba(255,240,196,0.60)"], [1, "rgba(255,240,196,0)"]]); g.fill(); } g.restore(); }
}
function sweep(g, x, y, a, k) { // the alarm lamp's beam, turning
  g.save(); g.globalCompositeOperation = "lighter"; g.filter = "blur(8px)"; for (const p of [0, Math.PI]) { path(g, [[x, y], [x + Math.cos(a + p - 0.26) * 170, y + Math.sin(a + p - 0.26) * 170], [x + Math.cos(a + p + 0.26) * 170, y + Math.sin(a + p + 0.26) * 170]]); g.fillStyle = rad(g, x, y, 0, 170, [[0, `rgba(255,50,30,${0.80 * k})`], [1, "rgba(255,40,24,0)"]]); g.fill(); } g.restore();
}
function beacon(g, x, y, k) {
  glow(g, x, y, 54, "#FF2A1C", k); g.fillStyle = "#1A0508"; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); g.fillStyle = rad(g, x - 2, y - 3, 0, 9, [[0, "#FFF0E8"], [0.35, "#FF6A54"], [1, "#B80E10"]]); g.beginPath(); g.arc(x, y, 7.6, 0, TAU); g.fill();
}
function sack(g, x, y) { // all three bars, set down beside him, still shining
  glow(g, x, y - 14, 66, "#FFC24A", 0.75, 1, 1, "source-over"); soft(g, 2.4, (c) => { c.fillStyle = "rgba(1,3,12,0.6)"; c.beginPath(); c.ellipse(x + 6, y + 13, 27, 8, 0, 0, TAU); c.fill(); });
  g.lineJoin = "round"; g.beginPath(); g.moveTo(x - 9, y - 21); g.bezierCurveTo(x - 30, y - 12, x - 31, y + 14, x - 12, y + 15); g.lineTo(x + 13, y + 15); g.bezierCurveTo(x + 32, y + 13, x + 29, y - 12, x + 9, y - 21); g.closePath(); g.fillStyle = rad(g, x - 8, y - 10, 2, 38, [[0, "#E2AE72"], [0.55, "#B87D45"], [1, "#6E4423"]]); g.fill(); g.strokeStyle = "#160B04"; g.lineWidth = 2.6; g.stroke();
  g.strokeStyle = "rgba(60,32,12,0.6)"; g.lineWidth = 1.3; for (const d of [-1, 0.2, 1]) { g.beginPath(); g.moveTo(x + d * 6, y - 18); g.quadraticCurveTo(x + d * 14, y - 6, x + d * 15, y + 5); g.stroke(); }
  g.save(); g.beginPath(); g.ellipse(x, y - 22, 14, 6.5, 0, 0, TAU); g.fillStyle = "#3A2210"; g.fill(); g.strokeStyle = "#160B04"; g.lineWidth = 2.2; g.stroke(); g.restore(); goldBar(g, x - 5, y - 27, 0.5); goldBar(g, x + 6, y - 24, 0.5); goldBar(g, x, y - 31, 0.5); glow(g, x, y - 28, 30, "#FFD56A", 0.7);
  g.beginPath(); g.ellipse(x, y - 20.5, 14, 5.5, 0, 0.1, Math.PI - 0.1); g.strokeStyle = "#160B04"; g.lineWidth = 5; g.stroke(); g.strokeStyle = "#D9A266"; g.lineWidth = 2.4; g.stroke();
}
const RIM = { dir: [-0.8, -0.6], col: "#BFD4FF", a: 0.85, d: 1.4 };

export function draw(g, S, s, w, H0) {
  const z = w / 390, H = H0 / z, r0 = s.view[w < 390 ? 1 : 0]; g.save(); g.scale(z, z); const W = world(s, r0, H); W.r0 = r0;
  const P = (c, r) => [W.X(c) + Q / 2, W.Y(r) + Q / 2], him = s.him && P(s.him[1], s.him[2]), ext = lamps(s, W, H, him), near = (c, r) => { const t = [0, 0, 0]; W.lit.forEach((l) => { if (l.some(([a, b]) => (a === c && b === r + 1) || (b === r && Math.abs(a - c) === 1))) { t[0] = 0.34; t[1] = 0.24; t[2] = 0.09; } }); return t; };
  ground(g, s, W, H, ext);
  // windows in the outer wall
  for (const r of s.moon ?? []) { const y = W.Y(r); g.fillStyle = "#0B1224"; g.fillRect(8, y + 2, 13, Q); g.fillStyle = lin(g, 0, y, 0, y + Q, [[0, "#CFE2FF"], [1, "#7EA6F0"]]); g.fillRect(12, y + 5, 7, Q / 2 - 5); g.fillRect(12, y + Q / 2 + 3, 7, Q / 2 - 5); glow(g, 20, y + Q / 2, 52, "#7FA8FF", 0.75 * (1 - 0.6 * (s.on ?? 0))); }
  // what the lights will cover next: the same tiles, only drawn in outline
  (s.next ?? []).forEach((b, i) => { const t = W.next[i]; if (!t.length) return; g.save(); clipTo(g, W, t); g.fillStyle = "rgba(255,210,122,0.10)"; g.fillRect(0, 0, 390, H); g.strokeStyle = "rgba(255,214,130,0.20)"; g.lineWidth = 1.3; g.beginPath(); for (let k = -H; k < 390; k += 11) { g.moveTo(k, 0); g.lineTo(k + H, H); } g.stroke(); g.restore(); edges(g, W, t, 1); g.setLineDash([6, 5]); g.strokeStyle = "rgba(255,220,146,0.72)"; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); });
  s.map.forEach((row, r) => [...row].forEach((k, c) => { if (k === "V" && r === 1 && c === 3) vaultDoor(g, W.X(4), W.Y(0) + 54, 56, ext); }));
  if (s.map === DOCK) for (const [x, r] of LAMPS) { const y = W.Y(r), d = x < 195 ? 1 : -1; g.fillStyle = "rgba(2,4,14,0.5)"; g.beginPath(); g.ellipse(x - d * 8 + 4, y + 5, 26, 6, 0, 0, TAU); g.fill(); g.fillStyle = "#0A1020"; g.beginPath(); g.roundRect(d > 0 ? x - 24 : x - 4, y - 2.5, 28, 5, 2); g.fill(); glow(g, x + d * 4, y, 58, "#BFD8FF", 0.9); g.fillStyle = "#F2F8FF"; g.beginPath(); g.roundRect(x + d * 4 - 9, y - 4.5, 18, 9, 4); g.fill(); g.strokeStyle = "#16203A"; g.lineWidth = 1.6; g.stroke(); }
  if (s.van && s.pull) { const [x, y] = [W.X(s.van[0]) + Q / 2, W.Y(s.van[1])]; for (const d of [-38, 38]) trail(g, [[x + d * 0.86, y - 330 * (0.3 + s.pull)], [x + d * 0.90, y - 190 * (0.3 + s.pull)], [x + d, y - 60], [x + d, y + 4]], 9 + 4 * s.pull, "#FF2418", 1); }
  if (s.van) van(g, W.X(s.van[0]) + Q / 2, W.Y(s.van[1]), s, ext);
  // everything that stands on the floor, far to near
  const items = []; s.map.forEach((row, r) => [...row].forEach((k, c) => { const x = W.X(c), y = W.Y(r), n = near(c, r), id = `${c},${r}`; if (y < -Q * 2 || y > H + Q) return;
    const f = { C: () => crate(g, x, y, ext, n), T: () => desk(g, x, y, ext, n), B: () => boxes(g, x, y, ext, n), ">": () => belt(g, x, y, ext, n), P: () => pedestal(g, x, y, ext, s.gold), E: () => entrance(g, x, y, ext) }[k];
    if (f) items.push([r - (k === ">" || k === "P" ? 0.9 : 0), f]); if ("dsG".includes(k)) { if (s.shut?.[id] !== undefined) items.push([r - 0.05, () => shutter(g, x, y, s.shut[id], ext, s.slam, s.on)]); else items.push([r - 0.05, () => glass(g, x, y, s.doors?.[id] ?? 1)]); } }));
  if (s.path) items.push([-1, () => { const p = s.path.map(([c, r]) => P(c, r)); g.fillStyle = "rgba(224,240,255,0.85)"; let left = 30; for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i], p[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; left < d; left += 9.67) { g.beginPath(); g.arc(mix(a[0], b[0], left / d), mix(a[1], b[1], left / d), 1.7, 0, TAU); g.fill(); } left -= d; } const e = p[p.length - 1], c = s.path[s.path.length - 1]; if (W.get(c[0], c[1]) !== "P") { g.strokeStyle = "rgba(224,240,255,0.9)"; g.lineWidth = 1.6; g.beginPath(); g.arc(e[0], e[1], 9, 0, TAU); g.stroke(); } }]);
  const shadow = (x, y, k = 1) => soft(g, 2.6, (c) => { c.fillStyle = `rgba(1,3,12,${0.66 * k})`; c.beginPath(); c.ellipse(x + 7, y + 2, 25, 8.5, 0.12, 0, TAU); c.fill(); });
  s.beams.forEach(([c, r, f, n, who], i) => { if (who === "none") return; const [x, y] = P(c, r), hot = i === s.hot ? 1.5 : 1;
    if (who === "camera" || who === "light") { const m = c < 3.5 ? -1 : 1, X = x + (f === "s" || f === "n" ? m * 12 : m * 18), Y = y - (f === "s" ? 26 : 14); items.push([r - 0.6, () => { beamAir(g, W, H, W.lit[i], [X, Y], f, 1); camera(g, X, Y, f, 1, who); }]); return; }
    const name = who === "alert" ? "guard-e" : `${who}-${f === "w" ? "e" : f}`, flip = f === "w", gy = y + 17; items.push([r - 0.45, () => { const c0 = sheet(2, 2), A = S.anchors[name], k = T / 400, tx = x + (A.torch[0] - A.ground[0]) * k * (flip ? -1 : 1), ty = gy + (A.torch[1] - A.ground[1]) * k; beamAir(g, W, H, W.lit[i], [tx, ty], f, hot); }]);
    items.push([r + 0.1, () => { shadow(x, gy); const at = hero(g, S, name, x, gy, { tall: T, on: "ground", flip, rim: RIM, warm: { dir: DIR[f], col: "#FFDf9A".toUpperCase(), a: 0.5 } }), t = at("torch"); glow(g, t[0], t[1], 34 * hot, "#FFF0C0", 1); }]); });
  (s.next ?? []).forEach(([c, r, f, n, who]) => { if (s.beams.some((b) => b[0] === c && b[1] === r)) return; const [x, y] = P(c, r), m = c < 3.5 ? -1 : 1; items.push([r - 0.6, () => camera(g, x + (f === "s" ? m * 12 : m * 18), y - (f === "s" ? 26 : 14), f, 0, who)]); });
  (s.men ?? []).forEach(([name, c, r, flip]) => { const [x, y] = P(c, r); items.push([r + 0.1, () => { shadow(x, y + 17); hero(g, S, name, x, y + 17, { tall: T, on: "ground", flip, rim: RIM }); }]); });
  if (him) items.push([s.him[2] + 0.2, () => { const [x, y] = [him[0], him[1] + 15], n = s.him[0]; const caught = s.hot !== undefined;
    if (caught) { const im = S.img[n], A = S.anchors[n], k = T / 400, c = sheet(390, H, 2); c.translate(x, y); c.transform(1, 0, 1.25, 0.20, 0, 0); c.scale(k, k); c.drawImage(im, -A.ground[0], -A.ground[1]); c.setTransform(2, 0, 0, 2, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = "#0A0612"; c.fillRect(0, 0, 390, H); g.save(); g.globalAlpha = 0.78; g.filter = "blur(2px)"; g.drawImage(c.canvas, 0, 0, 390, H); g.restore(); } else shadow(x, y);
    const at = hero(g, S, n, x, y, { tall: T * 1.04, on: "ground", rim: caught ? { dir: [1, -0.2], col: "#FFF6D8", a: 1, d: 3.4 } : { ...RIM, a: 1 }, warm: caught ? { dir: [1, 0.3], col: "#FFD27A", a: 0.8, d: 6 } : undefined }); if (/loot/.test(n)) { const q = +n.match(/loot(\d)/)[1], h = at("head"); glow(g, h[0] + (n.endsWith("-e") ? -20 : n.endsWith("-s") ? -2 : -6), h[1] + (n.endsWith("-n") ? 14 : n.endsWith("-s") ? -14 : 2), 18 + q * 11, "#FFC24A", 0.26 + 0.13 * q); } if (caught) glow(g, x, y - 26, 92, "#FFE9B4", 0.42); }]);
  if (s.sack) { const [x, y] = P(...s.sack); items.push([s.sack[1] + 0.25, () => sack(g, x, y)]); }
  if (s.pull) items.push([20, () => { const [x, y] = [W.X(s.van[0]) + Q / 2, W.Y(s.van[1])]; soft(g, 5, (c) => { const q = rng(4); for (let i = 0; i < 34; i++) { const t = q(), d = i % 2 ? 46 : -46; c.fillStyle = `rgba(214,222,244,${0.26 * (1 - t) * (1.3 - s.pull * 0.6)})`; c.beginPath(); c.arc(x + d + (q() - 0.5) * 34 * (0.4 + t), y + 34 - t * 130, 7 + t * 20, 0, TAU); c.fill(); } }); }]);
  if (s.alarm) BEACONS.forEach(([c, r], i) => { items.push([-0.8, () => sweep(g, W.X(c), W.Y(r), 0.5 + i * 0.9 + (s.slam ? 1.1 : 0), s.alarm * (1 - 0.45 * (s.on ?? 0)))]); items.push([19, () => beacon(g, W.X(c), W.Y(r), s.alarm)]); });
  items.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  if (!(s.on > 0.5)) { g.fillStyle = rad(g, 195, H * 0.5, H * 0.34, H * 0.78, [[0, "rgba(2,4,16,0)"], [1, "rgba(2,4,16,0.42)"]]); g.fillRect(0, 0, 390, H); }
  g.restore();
}
