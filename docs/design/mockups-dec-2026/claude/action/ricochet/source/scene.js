// Moon Climb: today's moonlit shaft, repainted. Heights are measured up from the Captain, 390 wide.
import { TAU, at, clamp, ease, fbm, glow, hash, hero, lin, mix, noise, path, put, rad, relief, rgba, rng, sheet, soft, spline, trail } from "/source/kit.js";

const WL = 56, WR = 334, SLATE = [[67, 76, 100], [59, 67, 89], [75, 85, 112], [54, 62, 82], [69, 78, 103], [63, 71, 94]].map((c) => c.map((v) => v / 255));
const RED = "#FF5A26";

export const SPRITES = ["fly", "climb", "hanglow", "coil", "ready", "wall", "fly", "tumble", "hang", "victor", "crouch", "celebrate", "ride", "spring"];
export const SHOTS = {
  start: { cy: 0.845, alt: 0, moon: [224, 0.46, 70], floor: -2, him: ["ready", 104, 0, {}],
    blades: [[1, 196], [0, 420], [1, 610]], ice: [[1, 330, 480]], moss: [[0, 250, 372]], vines: [], sky: [[122, 372, 27]], stars: [[150, 560, -1]], niches: [[0, 160], [1, 80], [0, 512], [1, 560]] },
  mid: { cy: 0.60, alt: 0.45, moon: [232, 0.39, 74], him: ["coil", WL, 0, { left: 1, slide: 1 }],
    blades: [[1, 118], [0, 300], [1, -196]], ice: [[1, 190, 372]], moss: [[1, -120, 40]], vines: [[0, -330, -128]], sky: [[118, 286, 28]], stars: [[214, 128, 1]], niches: [[0, 166], [1, -210], [0, -152], [1, 420], [0, 420]], ledge: [[205, -262, -168]] },
  leap: { cy: 0.55, alt: 0.62, moon: [150, 0.30, 78], him: ["fly", 226, 0, { on: "hip", rot: -0.42, trail: [[WL + 30, -470], [WR - 34, -330], [WR - 8, -290], [WR - 40, -250], [WL + 40, -150], [WL + 10, -112], [WL + 40, -84], [224, 4]] }],
    blades: [[0, 60], [1, -110], [0, 330]], ice: [[1, 120, 330]], moss: [[0, -330, -190]], vines: [], sky: [[262, 330, 26]], stars: [[96, 116, -1]], niches: [[0, 190], [1, 30], [1, -236], [0, -60], [1, 400]] },
  vine: { cy: 0.58, alt: 0.72, moon: [128, 0.36, 72], him: ["climb", WR - 24, 0, { on: "hip" }],
    blades: [[0, 214], [0, -92]], ice: [[0, 30, 176]], moss: [[0, -330, -206]], vines: [[1, -250, 214]], sky: [[236, 340, 26]], stars: [[118, 96, 1]], niches: [[1, 268], [0, 300], [0, -30], [1, -320]], ledge: [[150, -330, -236]] },
  hit: { cy: 0.56, alt: 0.45, moon: [232, 0.39, 74], him: ["tumble", 196, 0, { rot: -0.5, hit: 1 }],
    blades: [[1, 118], [0, 300], [1, -196]], ice: [[1, 190, 372]], moss: [[1, -120, 40]], vines: [[0, -330, -128]], sky: [[118, 300, 28]], stars: [[262, 40, 1, 1]], niches: [[0, 166], [1, -210], [0, -152], [1, 420], [0, 420]], ledge: [[205, -262, -168]] },
  "win-1": { cy: 0.56, alt: 0.95, moon: [196, 0.33, 118], blaze: 0.45, him: ["crouch", 196, 0, { land: 1 }], summit: 0, eaves: 1, blades: [[0, -250]], niches: [[0, -170], [1, -170]] },
  "win-2": { cy: 0.62, alt: 1, moon: [196, 0.36, 142], blaze: 1, him: ["celebrate", 196, 46, { air: 1 }], summit: 0, eaves: 0, rise: 0.35, niches: [[0, -170], [1, -170]] },
  "win-3": { cy: 0.72, alt: 1.05, moon: [196, 0.40, 128], blaze: 0.8, him: ["victor", 196, 0, {}], summit: 0, eaves: 0, rise: 1, niches: [[0, -170], [1, -170]] },
  "loss-1": { cy: 0.70, alt: 0.86, moon: [118, 0.56, 62], him: ["wall", WR, 0, { }], summit: 372, eaves: 1, out: 0.42, blades: [[0, 90], [1, 236]], ice: [[0, 150, 290]], vines: [], moss: [], niches: [[0, -24], [1, 128], [0, 320], [1, 300], [1, -96], [0, -178]] },
  "loss-2": { cy: 0.70, alt: 0.86, moon: [118, 0.56, 62], him: ["hang", WR, 0, { }], summit: 372, eaves: 0.5, out: 0.8, blades: [[0, 90], [1, 236]], ice: [[0, 150, 290]], vines: [], moss: [], niches: [[0, -24], [1, 128], [0, 320], [1, 300], [1, -96], [0, -178]] },
  "loss-3": { cy: 0.70, alt: 0.86, moon: [118, 0.56, 62], him: ["hanglow", WR, -10, { }], summit: 372, eaves: 0, out: 1, blades: [[0, 90], [1, 236]], ice: [[0, 150, 290]], vines: [], moss: [], niches: [[0, -24], [1, 128], [0, 320], [1, 300], [1, -96], [0, -178]] },
};

/* ------------------------------------------------------------------ the night */

function moonDisc(r) {
  const n = Math.ceil(r + 2), g = sheet(2 * n, 2 * n), W = 4 * n, im = g.createImageData(W, W), D = im.data, q = rng(77);
  const cr = Array.from({ length: 26 }, () => { const a = q() * TAU, d = Math.sqrt(q()) * 0.88; return [Math.cos(a) * d, Math.sin(a) * d, 0.035 + Math.pow(q(), 2.6) * 0.15]; });
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5 - 2 * n) / (2 * r), y = (j + 0.5 - 2 * n) / (2 * r), d = Math.hypot(x, y), a = clamp((1 - d) * r * 2 + 0.5);
    if (!a) continue;
    const z = Math.sqrt(Math.max(0, 1 - d * d)), u = x / (0.55 + 0.45 * z), v = y / (0.55 + 0.45 * z);
    const sea = ease(0.46, 0.60, fbm(u * 1.7 + 4.2, v * 1.7 + 1.3, 5)) * 0.62, dust = fbm(u * 9, v * 9, 4) - 0.5;
    let rim = 0, pit = 0;
    for (const [cx, cy, cr_] of cr) { const e = Math.hypot((x - cx) / (0.45 + 0.55 * Math.sqrt(1 - cx * cx - cy * cy * 0.99)), y - cy) / cr_; if (e < 1.35) { pit += ease(1, 0.55, e) * 0.16; rim += ease(0.22, 0, Math.abs(e - 1)) * ((x - cx) + (y - cy) > 0 ? 0.13 : -0.14); } }
    const l = 0.97 - sea * 0.46 - pit + rim + dust * 0.13 - Math.pow(d, 5) * 0.16;
    const c = [255 * mix(0.80, 1.02, l), 246 * mix(0.66, 1.0, l), 222 * mix(0.44, 0.97, l)], k = (j * W + i) * 4;
    D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 255 * a;
  }
  g.putImageData(im, 0, 0);
  return g;
}

/** Cloud and mist: noise at a quarter of the size, so it is soft for nothing. */
function mist(g, y0, y1, fn, col) {
  const k = 3, W = Math.ceil(390 / k), H = Math.ceil((y1 - y0) / k), c = sheet(W, H, 1), im = c.createImageData(W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const p = (j * W + i) * 4, [a, t] = fn(i * k, y0 + j * k); const q = col(t); im.data[p] = q[0]; im.data[p + 1] = q[1]; im.data[p + 2] = q[2]; im.data[p + 3] = 255 * clamp(a); }
  c.putImageData(im, 0, 0);
  g.save(); g.imageSmoothingQuality = "high"; g.drawImage(c.canvas, 0, y0, W * k, H * k); g.restore();
}

function pagoda(g, x, base, s, col, tiers, lit) {
  g.fillStyle = col;
  let y = base, w = 44 * s;
  for (let i = 0; i < tiers; i++) {
    const h = 25 * s * (1 - i * 0.055), ww = w * (1 - i * 0.12), e = ww * 0.86, hh = 13 * s;
    g.fillRect(x - ww / 2, y - h, ww, h);
    if (lit) { g.save(); g.fillStyle = lit; for (const q of [-0.26, 0, 0.26]) g.fillRect(x + q * ww - 1.5 * s, y - h * 0.62, 3 * s, 7 * s); g.restore(); }
    y -= h;
    g.beginPath(); // the roof: hipped, its corners turned up
    g.moveTo(x - e, y - 1 * s); g.quadraticCurveTo(x - e * 0.86, y + 4 * s, x - e * 0.70, y + 3 * s); g.lineTo(x + e * 0.70, y + 3 * s); g.quadraticCurveTo(x + e * 0.86, y + 4 * s, x + e, y - 1 * s);
    g.quadraticCurveTo(x + ww * 0.52, y - 1 * s, x + ww * 0.40, y - hh); g.lineTo(x - ww * 0.40, y - hh); g.quadraticCurveTo(x - ww * 0.52, y - 1 * s, x - e, y - 1 * s); g.fill();
    y -= hh * 0.86;
  }
  g.fillRect(x - 1.2 * s, y - 34 * s, 2.4 * s, 34 * s);
  for (const q of [8, 14, 20]) { g.beginPath(); g.ellipse(x, y - q * s, (6.5 - q * 0.18) * s, 1.6 * s, 0, 0, TAU); g.fill(); }
}

function night(g, H, s) {
  const [mx, my_, mr] = s.moon, my = my_ * H, b = s.blaze ?? 0, alt = s.alt;
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, "#04071A"], [0.30, "#0A1638"], [0.60, "#152A66"], [0.86, "#23428A"], [1, "#2C519C"]]);
  g.fillRect(0, 0, 390, H);
  const q = rng(41);
  for (let i = 0; i < 190; i++) {
    const x = q() * 390, y = q() * H * 0.6, r = 0.35 + Math.pow(q(), 5) * 1.3, d = Math.hypot(x - mx, y - my);
    const a = (0.35 + q() * 0.65) * (1 - y / H) * ease(mr * 1.15, mr * 2.6, d);
    g.fillStyle = `rgba(${q() < 0.25 ? "255,236,206" : "222,232,255"},${a})`; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (r > 1.15) glow(g, x, y, r * 6, "#BFD2FF", a * 0.4);
  }
  // the moon's light in the air
  glow(g, mx, my, mr * (5.6 + b * 2), "#6E8FE0", 0.42 + 0.22 * b);
  glow(g, mx, my, mr * (3.1 + b * 1.1), "#F3D79A", 0.42 + 0.34 * b); if (b) glow(g, mx, my, mr * (1.6 + 0.3 * b), "#FFEFC8", 0.42 * b);
  const seed = Math.round(alt * 40);
  mist(g, 0, H, (x, y) => { const u = fbm(x * 0.006 + seed, y * 0.026 + 3, 5), d = Math.hypot(x - mx, (y - my) * 1.2); return [ease(0.50, 0.74, u) * 0.34 * ease(0.02, 0.3, y / H), ease(mr * 4.2, mr * 0.7, d)]; }, (t) => [mix(70, 250, t), mix(98, 226, t), mix(176, 196, t)]);
  put(g, moonDisc(mr), mx - Math.ceil(mr + 2), my - Math.ceil(mr + 2));
  glow(g, mx, my, mr * 1.5, "#FFE9B8", 0.16 + 0.10 * b);
  // a wisp of cloud across its foot
  mist(g, my - mr, my + mr * 1.5, (x, y) => { const u = fbm(x * 0.011 + 8 + seed, y * 0.05, 5), v = (y - my) / mr; return [ease(0.47, 0.68, u) * 0.60 * ease(0.15, 0.75, v) * ease(1.5, 1.0, v), 1]; }, () => [212, 198, 190]);
  // far below: ridges and the temple's pagodas, silhouettes in the mist, sinking as he climbs
  const sink = alt * H * 0.24, base = H * 0.86 + sink;
  const ridge = (y, amp, f, sd, col, top) => { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= 390; x += 3) g.lineTo(x, y - (fbm(x * f + sd, sd, 4) - 0.4) * amp); g.lineTo(390, H); g.fillStyle = lin(g, 0, y - amp * 0.6, 0, y + 120, [[0, top], [1, col]]); g.fill(); };
  ridge(base - 62, 120, 0.010, 13, "#27488F", "#34589F");
  mist(g, base - 150, base + 60, (x, y) => [ease(base - 150, base - 10, y) * (0.20 + 0.45 * fbm(x * 0.008 + 5, y * 0.03, 4)), 0], () => [104, 138, 204]);
  g.save(); g.filter = "blur(1.6px)";
  pagoda(g, 92, base + 22, 1.05, "#2C4C91", 6); pagoda(g, 318, base + 16, 0.80, "#30529A", 5);
  g.restore();
  mist(g, base - 170, base + 90, (x, y) => [ease(base - 170, base + 20, y) * (0.20 + 0.52 * fbm(x * 0.007 + 31, y * 0.028, 4)), 0], () => [92, 126, 196]);
  g.save(); g.filter = "blur(2px)"; pagoda(g, 212, base + 78, 1.75, "#24407E", 6, "rgba(255,196,128,0.26)"); g.restore();
  mist(g, base - 210, base + 100, (x, y) => [ease(base - 210, base + 60, y) * (0.10 + 0.50 * fbm(x * 0.008 + 53, y * 0.03, 4)), 0], () => [96, 130, 204]);
  g.save(); g.filter = "blur(1.4px)"; for (const [x, dy, z] of [[48, 128, 1.5], [150, 146, 1.7], [300, 132, 1.6], [372, 150, 1.4]]) pagoda(g, x, base + dy, z, "#1E376F", 1, "rgba(255,196,128,0.34)"); g.restore();
  ridge(base + 128, 40, 0.014, 47, "#142654", "#1D3570");
  mist(g, base - 60, H, (x, y) => [ease(base - 60, base + 130, y) * (0.34 + 0.60 * fbm(x * 0.007 + 71, y * 0.024, 4)), 0], () => [78, 112, 186]);
}

/* ------------------------------------------------------------------ stone, ice, moss, vines */

/** The wall's masonry, x from its outer side (0) to the shaft (56); Y is the height. */
function stone(u, Y, o, side, niches) {
  const row = Math.floor(Y / 29), v = Y - row * 29, cut = 17 + hash(row, 5 + side) * 23, left = u < cut, x0 = left ? -30 : cut, x1 = left ? cut : 57.5, id = hash(row * 2 + (left ? 0 : 1), 9 + side);
  const wob = (noise(u * 0.16 + row * 7, Y * 0.16) - 0.5) * 2.4, dx = Math.min(u - x0, x1 - u) + wob * 0.5, dy = Math.min(v, 29 - v) + wob * 0.5;
  const d = dx < 5 && dy < 5 ? 5 - Math.hypot(5 - dx, 5 - dy) : Math.min(dx, dy), t = SLATE[Math.floor(id * 6)];
  const grain = fbm(u * 0.21 + id * 50, Y * 0.21, 4), fine = noise(u * 1.4, Y * 1.4);
  let h = ease(0.4, 4.6, d) * 3.4 + (grain - 0.5) * 2.8 * ease(1, 6, d) + (fine - 0.5) * 0.35 + (id - 0.5) * 1.6;
  if (id > 0.60) { const c = Math.abs((u - (x0 + x1) / 2) * 0.7 + (v - 14) * (id > 0.8 ? 0.9 : -0.7) + (noise(u * 0.3, v * 0.3 + row) - 0.5) * 12); h -= ease(1.0, 0, c) * 1.6 * ease(3, 8, d); }
  let k = (0.84 + 0.30 * grain) * ease(-0.5, 2.4, d) + 0.16;
  h -= Math.pow(clamp((u - 50.5) / 5.5), 2) * 5; // the corner turns to the shaft and takes the moon
  for (const [s_, y] of niches) if (s_ === side) { // a niche with its lantern
    const a = Math.abs(u - 32), b = Y - y, top = 17 + Math.sqrt(Math.max(0, 1 - (a / 14) ** 2)) * 9, e = Math.min(14 - a, b + 20, top - b);
    if (e > -5) { const rim = ease(-5, -3.6, e) * ease(0.6, -0.8, e); h = mix(h, 5.4, rim); k = mix(k, 1.16, rim); const inn = ease(-0.6, 3.5, e); h = mix(h, -9, inn); k = mix(k, 0.72, inn); }
  }
  o.h = h; o.r = t[0] * k; o.g = t[1] * k; o.b = t[2] * k; o.s = 0.10 * ease(2, 5, d);
}

function drawWalls(g, H, s, sy, lights) {
  const top = s.summit === undefined ? -1 : Math.max(0, sy(s.summit) + 10), bottom = s.floor === undefined ? H : sy(s.floor) + 2;
  for (const side of [0, 1]) {
    const x0 = side ? WR : 0, near = lights.filter((l) => l.moon || Math.abs(l.x - (side ? 362 : 28)) < l.r + 30);
    const Yof = (y) => s.cyPx - y + s.world, all = s.niches.map(([a, y]) => [a, y + s.world]);
    put(g, relief(x0, Math.max(0, top), 56, bottom - Math.max(0, top), (x, y, o) => stone(side ? 390 - x : x, Yof(y), o, side, all), near, ["#4A62A8", 0.50]), x0, Math.max(0, top));
    // it falls away into the dark outside, and throws a soft shade into the shaft
    g.fillStyle = lin(g, side ? 390 : 0, 0, side ? 350 : 40, 0, [[0, "rgba(4,7,22,0.62)"], [1, "rgba(4,7,22,0)"]]); g.fillRect(x0, Math.max(0, top), 56, bottom - Math.max(0, top));
  }
}

function ice(g, side, y0, y1, moon) { // y0 top, y1 bottom on the screen
  const x = side ? WR : WL, d = side ? 1 : -1, W = 34, q = rng(Math.round(y1 + side * 9) + 5);
  const edge = []; for (let y = y0; y <= y1; y += 5) edge.push([x + d * (W * (0.80 + 0.34 * noise(y * 0.045, side + 3)) * Math.min(1, 0.45 + (y - y0) / 26, 0.45 + (y1 - y) / 26)), y]);
  const icicles = [[x - d * 1.8, y1 - 2]]; const n = 6; for (let i = 0; i < n; i++) { const a = x + d * (i / n) * W * 0.62, L = 9 + q() * 21 * (1 - i / n); icicles.push([a + d * 1.4, y1 + L], [a + d * 4.6, y1 + 1]); }
  g.save();
  path(g, [[x - d * 1.8, y0 + 4], ...edge, ...icicles.reverse()]);
  g.fillStyle = lin(g, x, 0, x + d * W, 0, [[0, "rgba(214,244,255,0.62)"], [0.25, "rgba(140,206,246,0.42)"], [1, "rgba(120,190,240,0.30)"]]); g.fill();
  g.save(); g.clip();
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 9; i++) { const y = y0 + (y1 - y0 + 60) * q() - 30, w = 3 + q() * 13; path(g, [[x - 40, y + 40], [x - 40, y + 40 + w], [x + 40, y - 40 + w], [x + 40, y - 40]]); g.fillStyle = `rgba(190,232,255,${0.07 + q() * 0.16})`; g.fill(); }
  glow(g, x + d * 6, clamp(moon[1], y0 + 20, y1 - 20), 74, "#EAF8FF", 0.55, 0.32, 1);
  for (let i = 0; i < 5; i++) { const y = y0 + (y1 - y0) * (0.1 + 0.8 * q()), a = x + d * q() * 20; g.beginPath(); g.moveTo(a, y); g.lineTo(a + d * (5 + q() * 9), y + 7 + q() * 8); g.lineTo(a + d * (3 + q() * 14), y + 18 + q() * 10); g.strokeStyle = "rgba(235,250,255,0.40)"; g.lineWidth = 0.7; g.stroke(); }
  g.restore();
  g.lineJoin = "round"; g.strokeStyle = "rgba(196,236,255,0.55)"; g.lineWidth = 0.9; g.stroke();
  g.beginPath(); g.moveTo(x - d * 1.8, y0 + 5); g.lineTo(x - d * 1.8, y1); g.strokeStyle = "#F2FCFF"; g.lineWidth = 2.6; g.lineCap = "round"; g.stroke();
  g.restore();
  glow(g, x - d * 2, (y0 + y1) / 2, (y1 - y0) * 0.62, "#8FDcff".toUpperCase(), 0.34, 0.10, 1);
}

function moss(g, side, y0, y1, lights) { // one thick pelt, lapping over the corner and trailing at its foot
  const x0 = side ? WR - 13 : 0, w = 69, L = y1 - y0, sd = Math.round(Math.abs(y1)) % 97 + side * 31;
  put(g, relief(x0, y0 - 12, w, L + 52, (x, y, o) => {
    const u = side ? x - WR : WL - x, v = (y - y0) / L; // u: how far onto the wall, below 0 out over the shaft
    const wide = 38 * Math.pow(Math.sin(Math.PI * clamp(v * 0.94 + 0.04)), 0.42) * (0.72 + 0.5 * noise(y * 0.055, sd)), lip = 5.5 + 5 * noise(y * 0.13, sd + 7);
    const drip = noise(x * 0.24 + sd, 3) * 34 * ease(26, 0, u) * ease(0, 4, u + lip), end = y < y0 + 8 ? y - y0 + 8 * noise(x * 0.2, sd) : L + drip - (y - y0);
    const d = Math.min(wide - u, u + lip, end) + (noise(x * 0.45, y * 0.45) - 0.5) * 5;
    if (d < 0) { o.a = 0; return; }
    const lump = fbm(x * 0.085 + sd, y * 0.085, 3), curl = noise(x * 0.62, y * 0.62), hair = noise(x * 2.3, y * 1.5);
    o.h = ease(0, 9, d) * 9 + lump * 11 + curl * 2.6 + hair * 0.8; o.a = clamp(d * 1.4);
    const t = (0.42 + 0.62 * lump + 0.30 * curl * hair) * (0.62 + 0.38 * ease(0, 6, d)), y_ = ease(0.52, 0.72, lump + (hair - 0.5) * 0.3);
    o.r = mix(0.20, 0.52, y_) * t; o.g = mix(0.56, 0.80, y_) * t; o.b = mix(0.24, 0.24, y_) * t;
  }, lights, ["#4C78A0", 0.60]), x0, y0 - 12);
}

const leaf = (g, x, y, a, L, tone, lit) => {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.18, -L * 0.46, L * 0.72, -L * 0.42, L, 0); g.bezierCurveTo(L * 0.72, L * 0.42, L * 0.18, L * 0.46, 0, 0);
  g.fillStyle = lin(g, 0, -L * 0.4, 0, L * 0.4, lit ? [[0, tone[2]], [0.5, tone[1]], [0.52, tone[0]], [1, tone[0]]] : [[0, tone[0]], [0.5, tone[0]], [0.52, tone[1]], [1, tone[2]]]); g.fill();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.9, 0); g.strokeStyle = "rgba(8,30,18,0.55)"; g.lineWidth = 0.6; g.stroke(); g.restore();
};
function vines(g, side, y0, y1) { // three stems, twisted, broad leaves: something to take hold of
  const x = side ? WR : WL, d = side ? -1 : 1, q = rng(Math.round(y1) + 5), L = [];
  soft(g, 3, (c) => { c.strokeStyle = "rgba(3,8,20,0.55)"; c.lineWidth = 9; spline(c, [[x + d * 6, y0], [x + d * 2, (y0 + y1) / 2], [x + d * 8, y1]]); c.stroke(); });
  for (let k = 0; k < 3; k++) {
    const p = []; for (let y = y0 - 8; y <= y1 + 14 - k * 12; y += 14) p.push([x + d * (3 + 6.5 * Math.sin(y * 0.055 + k * 2.1) + (k - 1) * 3), y]);
    for (const [w, c] of [[5, "#122A18"], [3.4, "#3E6A2C"], [1.2, "#8FBE5A"]]) { spline(g, p.map(([a, b]) => [a - (w < 2 ? 0.8 : 0), b])); g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.stroke(); }
    for (let y = y0; y < y1 - k * 12; y += 9 + q() * 7) L.push([...at(p, (y - y0 + 8) / (y1 + 14 - k * 12 - y0 + 8)), q() < 0.5 ? 0.35 + q() * 0.7 : Math.PI - 0.35 - q() * 0.7, 10 + q() * 7, q()]);
  }
  for (const [a, b, r, l, k] of L) { leaf(g, a + 0.8, b + 1.4, r, l, ["rgba(2,10,14,0.5)", "rgba(2,10,14,0.5)", "rgba(2,10,14,0.5)"], 1); leaf(g, a, b, r, l, k < 0.35 ? ["#1F4F28", "#3F8238", "#86C25A"] : ["#27602C", "#549A3E", "#B4E272"], Math.cos(r) > 0 === d > 0); }
}

/* ------------------------------------------------------------------ steel, paper, wood */

function blade(g, side, y, moon) { // a katana driven through the wall, its edge to the moon
  g.save(); g.translate(side ? WR : WL, y); if (side) g.scale(-1, 1);
  soft(g, 0, () => {});
  g.save(); g.filter = "blur(5px)"; g.fillStyle = "rgba(2,5,18,0.55)"; g.fillRect(-10, 5, 58, 5); g.restore();
  // hilt, in the wall
  g.fillStyle = "#3A0B12"; g.beginPath(); g.roundRect(-34, -5, 32, 10, 3); g.fill();
  for (let i = 0; i < 5; i++) { path(g, [[-32 + i * 6, -5], [-28.4 + i * 6, -5], [-25.5 + i * 6, 0], [-28.4 + i * 6, 5], [-32 + i * 6, 5], [-29 + i * 6, 0]]); g.fillStyle = lin(g, 0, -5, 0, 5, [[0, "#F04A52"], [0.5, "#C01F2E"], [1, "#6E0E1A"]]); g.fill(); }
  // guard
  g.fillStyle = lin(g, 0, -10, 0, 10, [[0, "#FFF0B8"], [0.35, "#F2BE4A"], [1, "#7E5312"]]); g.beginPath(); g.roundRect(-4, -10, 6, 20, 2.4); g.fill(); g.strokeStyle = "#3A2206"; g.lineWidth = 0.8; g.stroke();
  // blade
  const top = (g2) => { g2.moveTo(2, -4.4); g2.quadraticCurveTo(40, -6.4, 66, -7.4); };
  g.beginPath(); top(g); g.quadraticCurveTo(63, 0.4, 52, 2.2); g.quadraticCurveTo(28, 4.6, 2, 4.6); g.closePath();
  g.fillStyle = lin(g, 0, -7, 0, 5, [[0, "#55617A"], [0.38, "#8E9BB4"], [0.46, "#E8EFFA"], [0.75, "#FFFFFF"], [1, "#B9C6DC"]]); g.fill(); g.strokeStyle = "#0A0F22"; g.lineWidth = 1; g.lineJoin = "round"; g.stroke();
  g.beginPath(); g.moveTo(3, 0.6); g.quadraticCurveTo(38, -1.0, 62, -5.0); g.strokeStyle = "rgba(52,66,96,0.55)"; g.lineWidth = 0.8; g.stroke();
  g.beginPath(); top(g); g.strokeStyle = "rgba(214,228,255,0.9)"; g.lineWidth = 0.9; g.stroke();
  g.restore();
  glow(g, (side ? WR - 40 : WL + 40), y - 1, 20, "#DCE8FF", 0.30, 1.4, 0.4);
}

function shuriken(g, x, y, dir, struck) {
  // it leaves its own blur behind, no line drawn ahead of it
  g.save(); g.globalCompositeOperation = "lighter";
  const L = struck ? 60 : 92; path(g, [[x, y - 12], [x - dir * L, y + 3], [x, y + 12]]); g.fillStyle = lin(g, x, 0, x - dir * L, 0, [[0, "rgba(200,220,255,0.42)"], [1, "rgba(200,220,255,0)"]]); g.fill(); g.restore();
  g.save(); g.translate(x, y); g.rotate(0.5 + x * 0.1);
  g.beginPath(); g.arc(0, 0, 16.5, 0, TAU); g.fillStyle = "rgba(170,194,240,0.16)"; g.fill();
  for (let i = 0; i < 4; i++) {
    g.save(); g.rotate((i * TAU) / 4);
    g.beginPath(); g.moveTo(0, -17.5); g.quadraticCurveTo(3.2, -7.5, 7, -5.6); g.lineTo(0, 0); g.closePath(); g.fillStyle = lin(g, 0, -17, 5, 0, [[0, "#FFFFFF"], [1, "#8C9AB6"]]); g.fill();
    g.beginPath(); g.moveTo(0, -17.5); g.quadraticCurveTo(-3.2, -7.5, -7, -5.6); g.lineTo(0, 0); g.closePath(); g.fillStyle = lin(g, 0, -17, -5, 0, [[0, "#9AA8C4"], [1, "#46526E"]]); g.fill();
    g.restore();
  }
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8 - TAU / 4, r = i % 2 ? 9 : 17.5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } 
  g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); g.fillStyle = "#C01F2E"; g.fill(); g.strokeStyle = "#0A0F22"; g.lineWidth = 1; g.stroke(); g.beginPath(); g.arc(0, 0, 2.3, 0, TAU); g.fillStyle = "#101A38"; g.fill();
  g.restore();
}

/** A Chinese lantern: round red paper on hoops, gold bands, a tassel. lit 0 to 1. */
export function lantern(g, x, y, r, lit = 1, { sway = 0, string = 0, moon = [195, 200] } = {}) {
  if (lit > 0.02) { glow(g, x, y, r * 4.4, "#FF4A1C", 0.34 * lit); glow(g, x, y, r * 2.3, "#FF8A3A", 0.42 * lit); }
  g.save(); g.translate(x, y); g.rotate(sway);
  if (string) { g.strokeStyle = "#1A0E12"; g.lineWidth = Math.max(0.8, r * 0.06); g.beginPath(); g.moveTo(0, -r * 0.98); g.lineTo(0, -r - string); g.stroke(); }
  // tassel
  const ty = r * 1.02; g.strokeStyle = "#C98A1E"; g.lineWidth = r * 0.09; g.beginPath(); g.moveTo(0, r * 0.9); g.lineTo(0, ty + r * 0.26); g.stroke();
  g.beginPath(); g.arc(0, ty + r * 0.27, r * 0.115, 0, TAU); g.fillStyle = lit > 0.4 ? "#FFD25C" : "#8A6420"; g.fill();
  for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * r * 0.018, ty + r * 0.36); g.quadraticCurveTo(i * r * 0.05, ty + r * 0.7, i * r * 0.068 - sway * r, ty + r * 1.02); g.strokeStyle = i % 2 ? "#FF5A32" : "#B81A16"; g.globalAlpha = 0.35 + 0.65 * Math.max(lit, 0.4); g.lineWidth = r * 0.058; g.stroke(); } g.globalAlpha = 1;
  // paper
  const R = r, V = r * 0.88, body = () => { g.beginPath(); g.ellipse(0, 0, R, V, 0, 0, TAU); };
  body(); g.fillStyle = rad(g, 0, V * 0.16, 0, R * 1.05, [[0, "#6E1614"], [0.7, "#4C0E10"], [1, "#260609"]]); g.fill();
  if (lit > 0) { g.save(); g.globalAlpha = lit; body(); g.fillStyle = rad(g, 0, V * 0.18, 0, R * 1.08, [[0, "#FFF3B0"], [0.16, "#FFD868"], [0.40, "#FF8A2C"], [0.68, "#F03A1A"], [0.90, "#C4170F"], [1, "#8E0C0C"]]); g.fill(); g.restore(); }
  g.save(); body(); g.clip();
  for (let i = -4; i <= 4; i++) { const a = (i / 5) * 1.25, yy = Math.sin(a) * V, rx = Math.cos(a) * R * 1.02; g.beginPath(); g.ellipse(0, yy - V * 0.02, rx, V * 0.085, 0, 0, Math.PI); g.strokeStyle = lit > 0.3 ? "rgba(120,14,8,0.62)" : "rgba(12,2,6,0.55)"; g.lineWidth = r * 0.05; g.stroke(); g.beginPath(); g.ellipse(0, yy + r * 0.03, rx, V * 0.085, 0, 0, Math.PI); g.strokeStyle = lit > 0.3 ? "rgba(255,196,110,0.30)" : "rgba(150,120,160,0.12)"; g.lineWidth = r * 0.035; g.stroke(); }
  const a = Math.atan2(moon[1] - y, moon[0] - x); g.lineWidth = r * 0.16; g.strokeStyle = "rgba(226,234,255,0.42)"; g.beginPath(); g.ellipse(0, 0, R * 0.98, V * 0.98, 0, a - 0.7, a + 0.7); g.stroke();
  g.restore();
  // gold bands
  for (const s of [-1, 1]) { const yy = s * V * 0.90; g.beginPath(); g.roundRect(-R * 0.46, yy - r * 0.115, R * 0.92, r * 0.23, r * 0.08); g.fillStyle = lin(g, -R * 0.46, 0, R * 0.46, 0, lit > 0.3 ? [[0, "#9A6014"], [0.3, "#FFDC74"], [0.5, "#FFF3BE"], [0.75, "#EFAF36"], [1, "#8A5410"]] : [[0, "#3E2A10"], [0.35, "#A98240"], [1, "#33220E"]]); g.fill(); }
  g.restore();
}

function ledge(g, x, y0, y1, lights) { // the resting stone, slung on a chain between gold bands, as today
  const up = 130;
  for (let y = y0 - up, i = 0; y < y0 - 2; y += 7, i++) { g.globalAlpha = Math.pow(ease(y0 - up, y0 - 50, y), 1.2); g.beginPath(); i % 2 ? g.ellipse(x, y, 1.3, 4.6, 0, 0, TAU) : g.ellipse(x, y, 3.2, 4.8, 0, 0, TAU); g.strokeStyle = "#0C1228"; g.lineWidth = 2.8; g.stroke(); g.strokeStyle = i % 2 ? "#5A6788" : "#A9B7D6"; g.lineWidth = 1.3; g.stroke(); }
  g.globalAlpha = 1;
  put(g, relief(x - 15, y0, 30, y1 - y0, (X, Y, o) => {
    const v = Y - y0, r = Math.floor(v / 23.5), w = v - r * 23.5, d = Math.min(X - x + 15, x + 15 - X, w, 23.5 - w), n = fbm(X * 0.2 + r * 9, Y * 0.2, 4), t = SLATE[2];
    o.h = ease(0, 3.6, d) * 3 + (n - 0.5) * 2.4; const k = (0.9 + 0.35 * n) * ease(-0.6, 2, d) + 0.12; o.r = t[0] * k * 1.1; o.g = t[1] * k * 1.1; o.b = t[2] * k * 1.1;
  }, lights, ["#4A62A8", 0.55]), x - 15, y0);
  for (const y of [y0 - 5, y1 - 5]) { g.beginPath(); g.roundRect(x - 19, y, 38, 10, 2.5); g.fillStyle = lin(g, 0, y, 0, y + 10, [[0, "#FFEFB4"], [0.3, "#F2BE4A"], [1, "#7A4E10"]]); g.fill(); g.strokeStyle = "#2C1A06"; g.lineWidth = 1; g.stroke(); for (const q of [-12, 0, 12]) { g.beginPath(); g.arc(x + q, y + 5, 1.5, 0, TAU); g.fillStyle = "#6A4410"; g.fill(); } }
}

/* ------------------------------------------------------------------ the summit */

/** Two gate towers' roofs with a red bridge between them. dark: 0 lit, 1 out. */
function summit(g, y, dark, moon, lights) {
  const L = (a, b) => { const p = [1, 3, 5].map((i) => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), dark))); return `rgb(${p})`; };
  // towers' cornice and roofs
  for (const s of [-1, 1]) {
    g.save(); g.translate(195, y); g.scale(s, 1);
    // stone cornice
    for (const [a, b, c, h] of [[128, 200, 12, 10], [133, 200, 22, 12]]) { g.fillStyle = lin(g, 0, c, 0, c + h, [[0, L("#8492B6", "#232C48")], [1, L("#39456A", "#10162C")]]); g.fillRect(a, c, b - a, h); g.fillStyle = L("#C9D6F4", "#36426A"); g.fillRect(a, c, b - a, 1.2); }
    // lacquered posts of the bridge's end
    // the roof: glazed tiles sweeping up to the corner
    const e = [118, -40], r0 = [152, -96], base = -34;
    g.fillStyle = L("#5E1016", "#14101E"); g.fillRect(146, base - 2, 60, 48);
    for (const q of [150, 172]) { g.fillStyle = lin(g, q, 0, q + 9, 0, [[0, L("#F0483C", "#2E1A28")], [0.4, L("#C22420", "#22131F")], [1, L("#6E0E14", "#120A16")]]); g.fillRect(q, base, 9, 46); }
    const roof = () => { g.beginPath(); g.moveTo(...e); g.quadraticCurveTo(136, base + 2, 160, base + 4); g.lineTo(210, base + 6); g.lineTo(210, -112); g.lineTo(178, -112); g.quadraticCurveTo(158, -58, ...e); g.closePath(); };
    roof(); g.fillStyle = lin(g, 120, -110, 200, base, [[0, L("#7FA7DE", "#28365E")], [0.5, L("#3C62A6", "#18223F")], [1, L("#1D3468", "#0C1226")]]); g.fill();
    g.save(); roof(); g.clip();
    for (let i = 0; i < 12; i++) { const t = i / 11, bx = mix(124, 214, t), tx = mix(177, 214, t); g.beginPath(); g.moveTo(tx, -114); g.quadraticCurveTo(mix(tx, bx, 0.45) - 4 * (1 - t), -62, bx, base + 6); g.strokeStyle = L("#142650", "#080C1A"); g.lineWidth = 3.4; g.stroke(); g.beginPath(); g.moveTo(tx + 1.8, -114); g.quadraticCurveTo(mix(tx, bx, 0.45) - 4 * (1 - t) + 2.4, -62, bx + 2.6, base + 6); g.strokeStyle = L("#A9CBF6", "#36477A"); g.lineWidth = 1.1; g.stroke(); }
    g.restore();
    g.beginPath(); g.moveTo(...e); g.quadraticCurveTo(136, base + 2, 160, base + 4); g.lineTo(210, base + 6); g.strokeStyle = L("#F2BE4A", "#4A3A22"); g.lineWidth = 4.2; g.stroke(); g.strokeStyle = L("#FFF0B8", "#7E6A44"); g.lineWidth = 1.1; g.stroke();
    g.beginPath(); g.moveTo(...e); g.quadraticCurveTo(158, -58, 178, -112); g.strokeStyle = L("#DCEBFF", "#5A6C9E"); g.lineWidth = 3; g.stroke();
    g.beginPath(); g.moveTo(e[0] + 5, e[1] + 3); g.quadraticCurveTo(e[0] - 4, e[1] - 2, e[0] - 3, e[1] - 12); g.strokeStyle = L("#F2BE4A", "#4A3A22"); g.lineWidth = 3.4; g.lineCap = "round"; g.stroke();
    g.restore();
  }
  // the bridge
  const arch = (x) => -7 * (1 - ((x - 195) / 140) ** 2);
  g.save(); g.translate(0, y);
  const band = (a, b, c0, c1) => { g.beginPath(); for (let x = 50; x <= 340; x += 5) g.lineTo(x, arch(x) + a); for (let x = 340; x >= 50; x -= 5) g.lineTo(x, arch(x) + b); g.closePath(); g.fillStyle = lin(g, 0, a - 7, 0, b, [[0, c0], [1, c1]]); g.fill(); };
  band(14, 24, L("#7A1016", "#170D18"), L("#3E080E", "#0C0810"));
  for (let x = 62; x < 336; x += 19) { g.fillStyle = L("#F2BE4A", "#3C3020"); g.beginPath(); g.roundRect(x - 3, arch(x) + 13, 6, 12, 1.5); g.fill(); }
  band(1, 15, L("#F0483C", "#33202E"), L("#A81A1C", "#1A101C"));
  band(-1.5, 3, L("#FFE9A8", "#6A6474"), L("#E7A93A", "#3A3034"));
  for (let x = 58; x < 340; x += 27.4) { g.strokeStyle = L("rgba(70,6,10,0.7)".startsWith("#") ? "#460609" : "#5A0A0E", "#0E0812"); g.lineWidth = 1; g.beginPath(); g.moveTo(x, arch(x) + 3); g.lineTo(x, arch(x) + 14); g.stroke(); }
  g.restore();
}
const EAVES = [78, 117, 156, 195, 234, 273, 312];
const archAt = (x) => -7 * (1 - ((x - 195) / 140) ** 2);

/* ------------------------------------------------------------------ one screen */

export async function draw(g, S, s, w, h) {
  const k = w / 390, H = h / k; g.scale(k, k); g.w = 390; g.h = H;
  s = { blades: [], ice: [], moss: [], vines: [], sky: [], stars: [], niches: [], ledge: [], ...s, world: 4000 + Math.round(s.alt * 900) };
  s.cyPx = s.cy * H;
  const sy = (Y) => s.cyPx - Y, moon = [s.moon[0], s.moon[1] * H], b = s.blaze ?? 0;
  night(g, H, s);

  // what gives light
  const top = s.summit ?? 1e4, out = s.out ?? 0, reached = 40;
  const litAt = (Y) => (Y <= reached || !s.out ? 1 : clamp(((1 - out) * (top - reached) + reached - Y) / 70 + 0.5) * (out >= 1 ? 0 : 1)); // on a loss they go out from the summit down to the height he reached
  const lights = [{ moon: 1, x: moon[0], y: moon[1], z: 210, r: 1500, col: "#D6E2FF", k: 1.75 + 0.8 * b }];
  for (const [side, Y] of s.niches) { const q = litAt(Y); if (q > 0.05) lights.push({ x: side ? 358 : 32, y: sy(Y) + 2, z: 17, r: 104, col: "#FF7A34", k: 3.6 * q }); }
  for (const [x, Y, r] of s.sky) lights.push({ x, y: sy(Y), z: 60, r: 230, col: "#FF6A2C", k: 1.5 });
  const eavesLit = (x) => (s.summit === undefined ? 0 : s.out ? clamp(s.eaves * 7 - Math.abs(x - 195) / 39 * 1.6) : s.eaves ?? 0);
  if (s.summit !== undefined && s.eaves) for (const x of [66, 324]) lights.push({ x, y: sy(s.summit) + 46, z: 40, r: 190, col: "#FF6A2C", k: 1.6 * clamp(s.eaves) });

  // shafts of moonlight through the mist
  drawWalls(g, H, s, sy, lights);
  for (const side of [0, 1]) { // soft shade by the walls, so the open shaft reads as depth
    const x = side ? WR : WL; g.fillStyle = lin(g, x, 0, side ? x - 34 : x + 34, 0, [[0, "rgba(4,8,28,0.42)"], [1, "rgba(4,8,28,0)"]]); g.fillRect(side ? x - 34 : x, s.summit === undefined ? 0 : sy(s.summit) + 24, 34, H);
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, rgba("#C9DAFF", 0.35)], [clamp(moon[1] / H, 0.05, 0.95), rgba("#FFF6DC", 0.95)], [1, rgba("#A9C0F4", 0.22)]]); g.fillRect(side ? WR - 0.4 : WL - 1.2, Math.max(0, s.summit === undefined ? 0 : sy(s.summit) + 34), 1.6, (s.floor === undefined ? H : sy(s.floor)) - Math.max(0, s.summit === undefined ? 0 : sy(s.summit) + 34));
  }
  for (const [side, Y] of s.niches) { const q = litAt(Y); lantern(g, side ? 358 : 32, sy(Y) + 1, 9.5, q, { string: 9, moon }); if (q < 0.5 && s.out) smoke(g, side ? 358 : 32, sy(Y) - 8, 0.5, Y); }
  for (const [side, a, c] of s.ice) ice(g, side, sy(c), sy(a), moon);
  for (const [side, a, c] of s.moss) moss(g, side, sy(c), sy(a), lights);
  for (const [side, a, c] of s.vines) vines(g, side, sy(c), sy(a));
  for (const [x, a, c] of s.ledge) ledge(g, x, sy(c), sy(a), lights);

  if (s.floor !== undefined) floor(g, sy(s.floor), H, lights);
  if (s.summit !== undefined) {
    const dark = s.out ? clamp(1.35 - (s.eaves ?? 0) * 1.35) : 0;
    summit(g, sy(s.summit), dark, moon, lights);
    if (!s.rise) for (const x of EAVES) { const q = eavesLit(x); lantern(g, x, sy(s.summit) + archAt(x) + 43, 11, q, { string: 9, moon, sway: (hash(x, 3) - 0.5) * 0.12 }); if (q < 0.4) smoke(g, x, sy(s.summit) + archAt(x) + 30, 0.8 * (out < 1 ? 1 : 0.35), x); }
  }
  for (const [side, Y] of s.blades) blade(g, side, sy(Y), moon);
  for (const [x, Y, r] of s.sky) lantern(g, x, sy(Y), r, 1, { moon, sway: 0.05 });
  for (const [x, Y, d, st] of s.stars) shuriken(g, x, sy(Y), d, st);

  // the lanterns lift into the sky
  if (s.rise) {
    const q = rng(97), R = s.rise, n = Math.round(mix(17, 46, R)), all = [], y0 = sy(0) - (R < 0.6 ? 36 : 96), y1 = H * (R < 0.6 ? 0.10 : 0.03);
    for (let t = 0; t < 4000 && all.length < n; t++) { // near ones big, far ones small; none in front of another
      const d = Math.pow(q(), R < 0.6 ? 1.15 : 0.7), r = mix(20, 5, d) * (0.85 + 0.3 * q()), x = 6 + q() * 378, y = mix(y0, y1, clamp(d * 0.75 + q() * 0.4));
      if (all.every((a) => Math.hypot(a[0] - x, (a[1] - y) * 0.8) > (a[2] + r) * 1.45 + 5)) all.push([x, y, r, q()]);
    }
    all.sort((a, c) => a[2] - c[2]);
    for (const [x, y, r, e] of all) if (Math.hypot((x - 200) / 62, (y - (sy(s.him[2]) - 66)) / 100) > 1 && !(r > 9 && Math.hypot(x - moon[0], y - moon[1]) < 40)) { lantern(g, x, y, r, 1, { moon, sway: (e - 0.5) * 0.22 }); }
  }

  if (out) { const y = sy(reached + 40), top_ = sy(top) - 130; g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = lin(g, 0, top_, 0, y, [[0, `rgba(20,24,58,${0.62 * out})`], [mix(0.35, 0.72, out), `rgba(30,36,80,${0.52 * out})`], [1, "rgba(30,36,80,0)"]]); g.fillRect(0, 0, 390, y); g.restore(); }
  /* the Captain */
  const [name, hx, hy, o] = s.him, X = hx, Y = sy(hy), T = 128;
  const dir = [moon[0] - X, moon[1] - (Y - 50)], rim = { dir, col: "#F4F0DC", a: 0.95, d: 1.5 };
  if (o.slide) { // he is sliding: the wall smokes where his boots drag
    const q = rng(9);
    soft(g, 2.6, (c) => { for (let i = 0; i < 26; i++) { const t = q(); c.fillStyle = `rgba(196,208,240,${0.34 * (1 - t)})`; c.beginPath(); c.arc(WL + 5 + q() * 12 * (0.4 + t), Y - 50 - t * 96, 3 + t * 8 * q(), 0, TAU); c.fill(); } });
    for (const [a, c] of [[WL - 4, 0.5], [WL - 9, 0.34], [WL - 1.5, 0.6]]) { g.fillStyle = lin(g, 0, Y - 150, 0, Y - 20, [[0, "rgba(220,230,255,0)"], [1, `rgba(220,230,255,${c})`]]); g.fillRect(a, Y - 150, 1.3, 130); }
  }
  if (o.land) { // the bridge takes him: dust off the boards
    soft(g, 4, (c) => { for (const d of [-1, 1]) for (let i = 0; i < 16; i++) { const t = i / 16; c.fillStyle = `rgba(255,226,186,${0.32 * (1 - t)})`; c.beginPath(); c.ellipse(X + d * (26 + t * 72), Y - 5 - t * 9, 11 * (1 - t * 0.4), 6, 0, 0, TAU); c.fill(); } });
    g.save(); g.filter = "blur(6px)"; path(g, [[X - 26, Y - 30], [X - 12, Y - 128], [X + 10, Y - 130], [X + 30, Y - 30]]); g.fillStyle = lin(g, 0, Y - 130, 0, Y - 20, [[0, "rgba(255,214,110,0)"], [1, "rgba(255,186,60,0.55)"]]); g.fill(); g.restore();
  }
  if (o.hit) { // steel on armour: one hard flash, and he is knocked off his line
    g.save(); g.globalCompositeOperation = "lighter"; g.filter = "blur(6px)"; spline(g, [[X + 74, Y - 150], [X + 66, Y - 96], [X + 24, Y - 46]]); g.strokeStyle = "rgba(255,190,80,0.20)"; g.lineWidth = 26; g.lineCap = "round"; g.stroke(); g.restore();
    glow(g, X + 50, Y - 40, 46, "#FFC66A", 0.75); glow(g, X + 50, Y - 40, 17, "#FFFFFF", 0.95);
  }
  if (o.trail) trail(g, o.trail.map(([x, y]) => [x, sy(y)]), 15, "#FFB52E", 1, "lighter", "lighter");
  const anchor = o.on ? o.on : name === "coil" || name === "wall" ? "bootL" : name.startsWith("hang") ? "bootL" : name === "tumble" ? "hip" : name === "ready" || name === "crouch" ? "bootR" : name === "celebrate" ? "bootR" : "ground";
  const left = o.left, wallAt = name === "coil" ? 3 : 3;
  if (anchor === "bootL") hero(g, S, name, left ? WL + wallAt : WR - wallAt, Y, { tall: T, on: "bootL", flip: !!left, rim, warm: { dir: [left ? -1 : 1, 0.4], col: "#FF8A4A", a: 0.30 } });
  else hero(g, S, name, name === "ready" ? 96 : X + (name === "crouch" ? 10 : 0), Y - (s.summit !== undefined ? 6 : 0) - (name === "ready" ? 0 : 0), { tall: T, on: anchor, rot: o.rot ?? 0, rim, warm: s.rise ? { dir: [-0.6, 0.8], col: "#FF7A34", a: 0.55 } : undefined });

  // the near air: a breath of mist low down, and the dark at the top and bottom of the frame
  mist(g, H * 0.72, H, (x, y) => [ease(H * 0.74, H * 1.05, y) * (0.10 + 0.55 * fbm(x * 0.008 + 11, y * 0.03 + 9, 4)) * (s.floor !== undefined ? 0.5 : 1), 0], () => [112, 142, 212]);
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, "rgba(3,5,18,0.34)"], [0.14, "rgba(3,5,18,0)"], [0.88, "rgba(3,5,18,0)"], [1, "rgba(3,5,18,0.32)"]]); g.fillRect(0, 0, 390, H);
}

function smoke(g, x, y, a, seed) { // a wick just gone out
  soft(g, 1.4, (c) => { const p = []; for (let i = 0; i <= 8; i++) p.push([x + Math.sin(i * 0.9 + seed) * (1 + i * 0.9), y - i * 6.5]); for (let i = 0; i < 40; i++) { const t = i / 40, q = at(p, t); c.fillStyle = `rgba(206,214,238,${a * 0.42 * (1 - t) * ease(0, 0.12, t)})`; c.beginPath(); c.arc(q[0], q[1], 1.1 + t * 4.4, 0, TAU); c.fill(); } });
}

function floor(g, y, H, lights) { // the temple court: a lip of dressed stone over the old foundation
  put(g, relief(0, y, 390, H - y, (x, Y, o) => {
    const v = Y - y, lip = v < 17, r = lip ? 0 : 1 + Math.floor((v - 17) / 31), t0 = lip ? 0 : 17 + (r - 1) * 31, hh = lip ? 17 : 31, W = lip ? 78 : 65, off = r * 31, c = Math.floor((x + off) / W), u = x + off - c * W, w = v - t0;
    const d = Math.min(u, W - u, w + (lip ? 3 : 0), hh - w) + (noise(x * 0.16, Y * 0.16) - 0.5) * 1.6, id = hash(c, r + 60), n = fbm(x * 0.17 + id * 40, Y * 0.17, 4), t = SLATE[Math.floor(id * 6)], k = ((lip ? 1.25 : 0.85) + 0.35 * n) * ease(-0.5, 2.6, d) + 0.12;
    o.h = ease(0.2, 4.5, d) * 3.4 + (n - 0.5) * 2.6 - (lip ? Math.pow(clamp((4 - w) / 4), 2) * 4 : 0) + (lip ? 5 : 0); o.r = t[0] * k; o.g = t[1] * k; o.b = t[2] * k;
  }, lights, ["#4A62A8", 0.55]), 0, y);
  g.fillStyle = "rgba(226,236,255,0.6)"; g.fillRect(0, y, 390, 1.2);
}
