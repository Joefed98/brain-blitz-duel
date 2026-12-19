// title: Touchdown (mockup)
// captions: {"start":"Round 3: a banded dusk sky, a shaded ringed planet, mesas in parallax. Two thumbs: lean on the left slider (let go and it levels), THRUST on the right.","play-a":"Visible wind: a gust front of bright dust rolls in from the left, 0.8 s away; the craft is already leaning into it.","play-b":"Last metres on pad 4, seven seconds left: level, slow, over the centre mark; the flame lights the pad and kicks up dust.","win":"Clean touchdown on the centre mark: the pad lamps sweep, floodlights rise, sparks fly, +38 soft and central.","loss":"Too fast and tilted: a fireball, a shock ring, debris and smoke; the hull lies on its side on the pad's edge.","reveal":"188 / 200: the last pad's flight traced (cyan coasting, amber burning), the gust where it leant in ringed.","easy":"Easy: a wide pad, low gravity, no wind; 4 pads.","normal":"Normal: a medium pad, light wind (the streamers lie low); 5 pads.","hard":"Hard: a small pad on a ledge, strong wind; 6 pads. Drawn as the other loss: the tank runs dry, a last sputter of smoke, the craft falls.","expert":"Expert: a raised pad that slides on a rail between two spires, gusty; 6 pads.","clip":"Descent; a gust front rolls in from the left with a countdown, the craft leans in early, then a soft central landing with the lamps sweeping."}
/* ───────── the pixel kit (round 3): a low-res RGB buffer drawn at a whole-pixel scale ─────────
   Everything in the world is drawn into a W x H buffer of art pixels, then shown in a <canvas> scaled by K (3 CSS px a
   pixel, image-rendering: pixelated), so every pixel stays crisp at any device scale. Lighting is per pixel and ordered
   (4 x 4 Bayer) dithered, so light falls off in clean pixel bands, never in a blur. Deterministic: no clock, no Math.random. */
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x, y) => BAY[((y & 3) << 2) | (x & 3)];
const CCACHE = {};
const col = (c) => (typeof c !== "string" ? c : CCACHE[c] || (CCACHE[c] = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]));
const mix = (a, b, f) => { a = col(a); b = col(b); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
function Pix(W, H) {
  const d = new Float32Array(W * H * 3);
  const P = { W, H, d, sx: 0, sy: 0 };
  P.px = (x, y, c, a = 1) => {
    x = Math.round(x) + P.sx; y = Math.round(y) + P.sy;
    if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    c = col(c);
    const i = (y * W + x) * 3;
    if (a >= 1) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; }
    else { d[i] += (c[0] - d[i]) * a; d[i + 1] += (c[1] - d[i + 1]) * a; d[i + 2] += (c[2] - d[i + 2]) * a; }
  };
  // ordered-dither "alpha": the pixel is either painted or not, so edges stay hard
  P.dpx = (x, y, c, a) => { if (bay(Math.round(x) + P.sx & 1023, Math.round(y) + P.sy & 1023) < a) P.px(x, y, c); };
  P.add = (x, y, c, k) => {
    x = Math.round(x) + P.sx; y = Math.round(y) + P.sy;
    if (x < 0 || y < 0 || x >= W || y >= H || k <= 0) return;
    c = col(c);
    const i = (y * W + x) * 3;
    d[i] += c[0] * k; d[i + 1] += c[1] * k; d[i + 2] += c[2] * k;
  };
  P.get = (x, y) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return [0, 0, 0]; const i = (y * W + x) * 3; return [d[i], d[i + 1], d[i + 2]]; };
  P.rect = (x, y, w, h, c, a = 1) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, c, a); };
  P.drect = (x, y, w, h, c, a) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.dpx(x + i, y + j, c, a); };
  // a vertical gradient dithered between palette stops (classic pixel-art banding)
  P.gradV = (x, y, w, h, stops) => {
    const n = stops.length - 1;
    for (let j = 0; j < h; j++) {
      const f = (j / Math.max(1, h - 1)) * n, i0 = Math.min(n - 1, Math.floor(f)), fr = f - i0;
      for (let i = 0; i < w; i++) P.px(x + i, y + j, fr > bay(x + i, y + j) ? stops[i0 + 1] : stops[i0]);
    }
  };
  P.line = (x0, y0, x1, y1, c, a = 1) => {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (let n = 0; n < 2000; n++) {
      P.px(x0, y0, c, a);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  };
  P.disc = (cx, cy, r, c, a = 1) => { for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) P.px(cx + x, cy + y, c, a); };
  P.ring = (cx, cy, r, c, a = 1) => { const n = Math.max(12, Math.round(r * 7)); let lx = null, ly = null; for (let i = 0; i <= n; i++) { const t = (i / n) * Math.PI * 2, x = Math.round(cx + Math.cos(t) * r), y = Math.round(cy + Math.sin(t) * r); if (x !== lx || y !== ly) P.px(x, y, c, a); lx = x; ly = y; } };
  // additive light, dithered into `steps` bands
  P.glow = (cx, cy, r, c, k, steps = 5, sq = 1) => {
    c = col(c);
    for (let y = Math.floor(cy - r * sq); y <= cy + r * sq; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dd = Math.hypot(x - cx, (y - cy) / sq) / r;
      if (dd >= 1) continue;
      const v = k * (1 - dd) * (1 - dd);
      const q = Math.floor(v * steps + bay(x & 1023, y & 1023)) / steps;
      if (q > 0) P.add(x - P.sx, y - P.sy, c, q);
    }
  };
  // multiply every pixel by a light value (fn fills out[0..2]); the light is quantised with the Bayer matrix
  P.light = (fn, steps = 6) => {
    const out = new Float32Array(3);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      out[0] = out[1] = out[2] = 0;
      fn(x, y, out);
      const b = bay(x, y), i = (y * W + x) * 3;
      // round to the nearest band; only pixels near a band edge are dithered, so flat light stays flat
      for (let k = 0; k < 3; k++) d[i + k] *= Math.max(0, Math.floor(out[k] * steps + 0.5 + (b - 0.5) * 0.85)) / steps;
    }
  };
  // a sprite: rows of palette keys ("." is clear); flip mirrors it; rim lights the edge pixels facing (rx, ry)
  P.sprite = (rows, pal, x, y, o = {}) => {
    const w = rows[0].length;
    x = Math.round(x); y = Math.round(y);
    const at = (i, j) => (j >= 0 && j < rows.length && i >= 0 && i < w ? rows[j][o.flip ? w - 1 - i : i] : ".");
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) {
      const ch = at(i, j);
      if (ch === ".") continue;
      let c = col(pal[ch]);
      if (o.rim && at(i + o.rim[0], j + o.rim[1]) === "." && ch !== (o.noRim || "")) c = mix(c, o.rimCol || "#ffffff", o.rimK ?? 0.55);
      if (o.dark) c = mix(c, "#000000", o.dark);
      P.px(x + i, y + j, c, o.a ?? 1);
    }
  };
  P.out = (ctx) => {
    const im = ctx.createImageData(W, H);
    for (let i = 0, j = 0; i < W * H * 3; i += 3, j += 4) { im.data[j] = d[i]; im.data[j + 1] = d[i + 1]; im.data[j + 2] = d[i + 2]; im.data[j + 3] = 255; }
    ctx.putImageData(im, 0, 0);
  };
  return P;
}
// the world node: a wrapper filling the field with a canvas of W x H art pixels shown at K CSS px each, centred
function pixStage(w, hh, K) {
  const W = Math.ceil(w / K), H = Math.ceil(hh / K);
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ox = Math.floor(((w - W * K) / 2) * 2) / 2, oy = Math.floor(((hh - H * K) / 2) * 2) / 2;
  cv.style.cssText = `position:absolute;left:${ox}px;top:${oy}px;width:${W * K}px;height:${H * K}px;image-rendering:pixelated;image-rendering:crisp-edges`;
  const wrap = h("div", { class: "art", style: { overflow: "hidden" } }, cv);
  return { wrap, cv, W, H, K, ox, oy, P: Pix(W, H), X: (x) => ox + x * K, Y: (y) => oy + y * K };
}
// smooth value noise on a seeded lattice (for nebulae, strata and dirt texture)
function noise2(seed) {
  const r = rng(seed), N = 64, g = Array.from({ length: N * N }, () => r());
  const at = (i, j) => g[((j % N + N) % N) * N + ((i % N + N) % N)];
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(at(i, j), at(i + 1, j), sx), lerp(at(i, j + 1), at(i + 1, j + 1), sx), sy);
  };
}
const hash2 = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 2246822519) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
// Touchdown (Retro), round 3: the premium pixel pass. The world is a real low-res buffer (3 CSS px an art pixel) with
// dithered lighting: a banded dusk sky, a nebula, a ringed planet shaded with a dithered terminator, two mesa ridges in
// parallax, a pad with beacon masts and floodlights, a rim-lit craft whose flame lights the ground. New layer: visible
// wind (drifting dust streaks, streamers on the masts, a gust FRONT you can see coming a second before it hits).
// Controls: two thumbs, a springy tilt slider on the left (let go and it levels) and a big THRUST pad on the right.
const PX = '"Press Start 2P", monospace';
const C = { gold: "#FFD84A", goldD: "#B8901C", dome: "#5CD0FF", cyan: "#3DFFE0", mag: "#FF4DFF", green: "#4BFF7A", amber: "#FF9A3C", red: "#FF3B5C", white: "#F4FFF8", lilac: "#B49CFF" };
const LV = {
  easy: { nm: "Easy", padW: 0.44, padX: 0.5, padY: 0.8, pads: 4, safe: 2.0, tilt: 10, wind: 0, gust: 0, grav: "Low", seed: 11 },
  normal: { nm: "Normal", padW: 0.3, padX: 0.5, padY: 0.8, pads: 5, safe: 1.5, tilt: 8, wind: -1, gust: 0.5, grav: "Normal", seed: 22 },
  hard: { nm: "Hard", padW: 0.2, padX: 0.64, padY: 0.7, pads: 6, safe: 1.2, tilt: 6, wind: 3, gust: 1, grav: "Normal", seed: 33, ledge: true },
  expert: { nm: "Expert", padW: 0.18, padX: 0.5, padY: 0.6, pads: 6, safe: 1.0, tilt: 5, wind: -2, gust: 1, grav: "High", seed: 44, mesa: true },
};

/* ───────── the craft: 15 x 13 art pixels, rotated by nearest-pixel sampling so it stays crisp ───────── */
const CRAFT = [
  "......ccc......",
  ".....cwWcC.....",
  "....cWwccCC....",
  "....cccccCC....",
  "...gGGGgggggd..",
  "..gGgggggggggd.",
  ".gGgggggggggggd",
  ".ggrggrggrgggdd",
  "..ddddddddddd..",
  "...k..eEe..k...",
  "..k...eEe...k..",
  ".k...........k.",
  "kk...........kk",
];
const CRAFT_PAL = { c: "#5CD0FF", w: "#E8FFFF", W: "#FFFFFF", C: "#2a7ab8", g: "#FFD84A", G: "#FFF3A0", d: "#B8901C", r: "#FF3B5C", k: "#9a94c0", e: "#6a6488", E: "#3a3458" };
function rotGrid(rows, deg) {
  const w = rows[0].length, hh = rows.length, cx = (w - 1) / 2, cy = (hh - 1) / 2;
  const a = (deg * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), R = Math.ceil(Math.hypot(w, hh) / 2) + 1;
  const out = [];
  for (let y = -R; y <= R; y++) {
    let row = "";
    for (let x = -R; x <= R; x++) {
      const sx = Math.round(ca * x + sa * y + cx), sy = Math.round(-sa * x + ca * y + cy);
      row += sx >= 0 && sx < w && sy >= 0 && sy < hh ? rows[sy][sx] : ".";
    }
    out.push(row);
  }
  return { rows: out, R };
}

/* ───────── the flight (the clip's path; the reveal traces it) ───────── */
// keys: [t, x, y, angle°] in field fractions; y is the craft's feet. Touchdown at t = 6.6 on the pad centre.
const KEYS = [[0, 0.3, 0.25, 0], [1.2, 0.34, 0.32, 0], [2.4, 0.4, 0.4, -6], [3.0, 0.47, 0.45, -14], [3.6, 0.53, 0.5, -16], [4.2, 0.54, 0.55, -6], [5.0, 0.52, 0.63, 0], [5.8, 0.505, 0.71, 0], [6.6, 0.5, 0.8, 0], [8, 0.5, 0.8, 0]];
const BURNS = [[1.1, 1.8], [2.6, 4.4], [5.4, 6.55]];
function hermite(t) {
  const k = KEYS;
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1];
  const pa = k[Math.max(0, i - 1)], pb = k[Math.min(k.length - 1, i + 2)];
  const u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const out = [];
  for (const j of [1, 2, 3]) {
    const m0 = ((b[j] - pa[j]) / ((b[0] - pa[0]) || 1)) * (b[0] - a[0]);
    const m1 = ((pb[j] - a[j]) / ((pb[0] - a[0]) || 1)) * (b[0] - a[0]);
    out.push(h00 * a[j] + h10 * m0 + h01 * b[j] + h11 * m1);
  }
  if (t >= 6.6) return [0.5, 0.8, 0];
  return out;
}
const burning = (t) => BURNS.some(([a, b]) => t >= a && t <= b);
function flightAt(t) {
  const [x, y, a] = hermite(t);
  const [x1, y1] = hermite(Math.max(0, t - 0.1)), [x2, y2] = hermite(Math.min(6.6, t + 0.1));
  const vy = t >= 6.6 ? 0 : ((y2 - y1) / 0.2) * 6, vx = t >= 6.6 ? 0 : ((x2 - x1) / 0.2) * 4;
  let burn = 0;
  for (const [a0, b0] of BURNS) burn += clamp(t - a0, 0, b0 - a0);
  return { x, y, ang: a, vy, vx, thrust: burning(t), fuel: 0.62 - burn * 0.042 };
}
// the gust front in the clip: it enters from the left at 1.6 s and crosses the field at 0.34 widths a second
const gustFrontAt = (t) => (t < 1.6 ? null : -0.08 + (t - 1.6) * 0.34);

/* ───────── the ground (in art pixels) ───────── */
function terrain(W, H, L) {
  const B = 4, n = Math.ceil(W / B) + 1, R = rng(L.seed);
  const padL = Math.round((L.padX - L.padW / 2) * W), padR = Math.round((L.padX + L.padW / 2) * W), padY = Math.round(L.padY * H);
  const cols = [];
  let y = H * 0.82;
  for (let i = 0; i < n; i++) {
    const x = i * B;
    y += (R() - 0.5) * B * 1.6;
    y = clamp(y, H * 0.76, H * 0.9);
    let top = Math.round(y);
    if (L.ledge) {
      if (x + B > padL - B * 2 && x < padR + B) top = padY;
      else if (x >= padR + B) top = Math.round(H * 0.86 + (R() - 0.5) * B);
      else top = Math.round(H * 0.66 + (i % 3) * 2 - R() * B);
    }
    if (L.mesa) {
      const sp1 = W * 0.2, sp2 = W * 0.8;
      if (Math.abs(x + B / 2 - sp1) < B * 1.2 || Math.abs(x + B / 2 - sp2) < B * 1.2) top = Math.round(H * (0.42 + (i % 2) * 0.03));
      else if (x + B > sp1 + B * 1.2 && x < sp2 - B * 1.2) top = Math.round(H * 0.86);
    }
    if (!L.ledge && !L.mesa && x + B > padL && x < padR) top = padY;
    cols.push([x, top]);
  }
  const groundAt = (x) => (cols[clamp(Math.floor(x / B), 0, cols.length - 1)] || [0, H])[1];
  return { cols, B, padL, padR, padY, groundAt };
}

/* ───────── the world ───────── */
// sc: { L, craft: {x, y, ang, thrust, dust} | null, fuel, wind, gust, front (x fraction of the gust front), ghost, finish,
//       lights (0..1), trail, wreck, dry, t, camX }
function worldNode(w, hh, sc) {
  const L = sc.L, K = 3;
  const S = pixStage(w, hh, K), P = S.P, W = S.W, H = S.H;
  const TR = terrain(W, H, L);
  const t = sc.t ?? 0;
  const camX = Math.round(((sc.craft ? sc.craft.x : 0.5) - 0.5) * 10); // parallax: far layers slide against the craft
  if (sc.wreck) { P.sx = 1; P.sy = -1; }
  // 1. sky, banded and dithered
  P.gradV(-2, -2, W + 4, Math.round(H * 0.8) + 2, ["#03021a", "#080526", "#120838", "#1e0b4a", "#341060", "#5a1a72", "#8a2a7a", "#c24a7e"]);
  P.rect(-2, Math.round(H * 0.8), W + 4, H, "#c24a7e");
  // a nebula in two colours
  const nz = noise2(L.seed + 3);
  for (let y = 0; y < H * 0.62; y++) for (let x = 0; x < W; x++) {
    const xx = x + camX * 0.15;
    const n1 = nz(xx / 22, y / 15), n2 = nz(xx / 16 + 40, y / 12 + 9);
    if (n1 > 0.58) P.dpx(x, y, "#7a2a9a", (n1 - 0.58) * 1.7);
    if (n2 > 0.66) P.dpx(x, y, "#1a6a9a", (n2 - 0.66) * 1.7);
  }
  // stars: far (slow) and near (twinkling crosses)
  const rs = rng(L.seed * 7 + 3);
  for (let i = 0; i < 90; i++) { const x = Math.floor(rs() * (W + 20)) - 10 - Math.round(camX * 0.2), y = Math.floor(rs() * H * 0.68), b = rs(); P.px(x, y, b > 0.75 ? "#cfd8ff" : "#8a86c8", 0.4 + b * 0.6); }
  for (let i = 0; i < 9; i++) { const x = Math.floor(rs() * W) - Math.round(camX * 0.4), y = Math.floor(rs() * H * 0.55), tw = (Math.floor(t * 3) + i) % 5 < 4; P.px(x, y, "#ffffff"); if (tw) { P.px(x - 1, y, "#a9bdff"); P.px(x + 1, y, "#a9bdff"); P.px(x, y - 1, "#a9bdff"); P.px(x, y + 1, "#a9bdff"); } }
  // the ringed planet: banded, lit from the low right, a dithered terminator, the ring passing behind and in front
  const pr = Math.round(W * 0.1), plx = Math.round(W * 0.2) - Math.round(camX * 0.3), pcy = Math.round(H * 0.36);
  const ringPx = (front) => { for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2, rx = pr * 1.9, ry = pr * 0.42; const x = Math.cos(a) * rx, y = Math.sin(a) * ry; const ra = -0.2, X = x * Math.cos(ra) - y * Math.sin(ra), Y = x * Math.sin(ra) + y * Math.cos(ra); if ((Math.sin(a) > 0) !== front) continue; if (!front && X * X + Y * Y < pr * pr) continue; P.px(plx + X, pcy + Y, i % 6 < 4 ? "#ff8ad8" : "#a04aa8"); P.px(plx + X, pcy + Y + 1, "#6a2a7a", 0.7); } };
  ringPx(false);
  for (let y = -pr; y <= pr; y++) for (let x = -pr; x <= pr; x++) {
    if (x * x + y * y > pr * pr) continue;
    const lit = (x * 0.75 + y * 0.66) / pr; // light from the lower right
    const band = Math.floor((y + pr + Math.round(nz(x / 5, 3) * 3)) / 3) % 3;
    const base = band === 0 ? "#6a3ac0" : band === 1 ? "#5430a0" : "#7a4ad0";
    let c = lit > 0.35 ? mix(base, "#ffb0e8", 0.35) : lit > -0.2 + bay(x & 3, y & 3) * 0.4 ? base : mix(base, "#120830", 0.65);
    if (x * x + y * y > (pr - 1) * (pr - 1) && lit > 0.2) c = "#ffc0f0";
    P.px(plx + x, pcy + y, c);
  }
  ringPx(true);
  // 2. two mesa ridges in parallax with a sunset rim, horizon haze between them
  const ridge = (base, amp, seed, c, rim, par) => {
    const nr = noise2(seed), off = camX * par;
    for (let x = 0; x < W; x++) {
      const v = nr((x + off) / 26, 0.5), step = Math.round((v * amp) / 3) * 3;
      const top = Math.round(base - step - (nr((x + off) / 7, 4) > 0.8 ? 2 : 0));
      for (let y = top; y < H; y++) P.px(x, y, c);
      P.px(x, top, rim);
    }
  };
  ridge(H * 0.72, 22, 61, "#3a1a5e", "#d86aa8", 0.35);
  for (let y = Math.round(H * 0.66); y < H * 0.84; y++) for (let x = 0; x < W; x++) P.px(x, y, "#c24a7e", 0.2 * clamp(1 - Math.abs(y - H * 0.75) / (H * 0.09), 0, 1));
  ridge(H * 0.79, 12, 77, "#22103e", "#8a3a9a", 0.6);
  // 3. the ground: lit lip, strata, craters, glowing crystals
  const gz = noise2(L.seed + 19);
  for (const [x, top] of TR.cols) {
    for (let i = 0; i < TR.B; i++) {
      const xx = x + i;
      for (let y = top; y < H; y++) {
        const dy = y - top, n = gz(xx / 3, y / 3);
        let c = dy === 0 ? "#e08ae8" : dy === 1 ? "#8a52d0" : dy < 4 ? "#4a2a8a" : n > 0.66 ? "#2e1a5a" : n < 0.3 ? "#120a26" : "#1e1040";
        if (dy > 4 && ((y + Math.round(gz(xx / 9, 7) * 5)) % 11) === 0) c = "#36206a";
        if (dy > 6) c = mix(c, "#07040f", clamp((dy - 6) / 40, 0, 0.7));
        P.px(xx, y, c);
      }
    }
  }
  for (let i = 1; i < TR.cols.length; i++) { const [x, a] = TR.cols[i], b = TR.cols[i - 1][1]; if (a !== b) for (let y = Math.min(a, b); y <= Math.max(a, b); y++) P.px(a < b ? x : x - 1, y, a < b ? "#b070e0" : "#2a1450"); }
  const crystals = [];
  const rcz = rng(L.seed + 5);
  for (let i = 0; i < 6; i++) { const x = Math.floor(rcz() * W); if (x > TR.padL - 6 && x < TR.padR + 6) continue; const gy = TR.groundAt(x); const hgt = 2 + Math.floor(rcz() * 3); for (let k = 0; k < hgt; k++) P.px(x, gy - 1 - k, k === hgt - 1 ? "#e0ffff" : "#3de6ff"); P.px(x + 1, gy - 1, "#1aa0c0"); crystals.push([x, gy - 2]); }
  // 4. the pad: deck, painted score bands, centre mark, struts, beacon masts with streamers
  let padL = TR.padL, padR = TR.padR;
  const padY = TR.padY;
  if (L.mesa) {
    const shift = Math.round((sc.slide ?? 0) * W);
    padL += shift; padR += shift;
    const r0 = Math.round(W * 0.27), r1 = Math.round(W * 0.73);
    P.rect(r0, padY + 4, r1 - r0, 1, "#b49cff"); P.rect(r0, padY + 5, r1 - r0, 1, "#5a3aa0");
    for (let x = r0; x <= r1; x += 6) P.rect(x, padY + 6, 1, Math.round(H * 0.86) - padY - 6, "#3a2a6a");
    for (const [ax, d] of [[r0 + 3, -1], [r1 - 3, 1]]) for (let k = 0; k < 4; k++) { P.px(ax + d * k, padY + 8, "#3de6ff"); if (k === 3) { P.px(ax + d * 2, padY + 7, "#3de6ff"); P.px(ax + d * 2, padY + 9, "#3de6ff"); } }
  }
  const pw = padR - padL, pcx = Math.round((padL + padR) / 2);
  for (let x = padL + 2; x < padR - 2; x += 5) { P.line(x, padY + 3, x + 2, padY + 8, "#3a3460"); }
  P.rect(padL - 1, padY, pw + 2, 1, "#f0ecff"); P.rect(padL - 1, padY + 1, pw + 2, 1, "#9a94c0"); P.rect(padL - 1, padY + 2, pw + 2, 2, "#4a4470"); P.rect(padL - 1, padY + 4, pw + 2, 1, "#24203e");
  const bands = [[1, "#FF9A3C"], [0.62, "#4BFF7A"], [0.24, "#FFD84A"]];
  for (const [f, c] of bands) P.rect(pcx - Math.round((pw * f) / 2), padY, Math.round(pw * f), 1, sc.finish === "loss" ? mix(c, "#000", 0.4) : c);
  P.rect(pcx, padY - 3, 1, 3, "#ffffff");
  for (let x = padL + 1; x < padR; x += 4) P.px(x, padY + 2, "#c8c4e0");
  // beacon masts at each end with streamers that show the wind where they stand
  const windAtX = (xf) => { const base = sc.wind ?? L.wind; if (sc.front == null) return base + (sc.gust || 0) * Math.sign(base || 1) * 3; return xf < sc.front ? 4 : base; };
  const masts = L.mesa ? [] : [padL - 4, padR + 3];
  const beacons = [];
  for (const mx of masts) {
    const base = TR.groundAt(mx), top = Math.min(base, padY) - 13;
    P.rect(mx, top, 1, base - top, "#8a84b0"); P.px(mx + 1, top + 4, "#5a5480");
    const ws = windAtX(mx / W), dir = ws >= 0 ? 1 : -1, len = clamp(Math.round(Math.abs(ws) * 1.6) + 2, 2, 8), flap = Math.floor(t * 8 + mx) % 2;
    for (let k = 0; k < len; k++) { const sag = Math.abs(ws) < 1 ? k : Math.floor(k / 4) + (k === len - 1 ? flap : 0); P.px(mx + dir * (k + 1), top + 1 + sag, k % 3 === 2 ? "#ffffff" : "#FF3B5C"); P.px(mx + dir * (k + 1), top + 2 + sag, k % 3 === 2 ? "#c8c4e0" : "#a01a3a"); }
    beacons.push([mx, top - 1]);
  }
  // windsock on its own pole left of the pad (not on expert)
  // 5. visible wind: dust streaks drifting with the wind; inside the gust front they are long and bright
  const Rw = rng(L.seed + 91), baseW = sc.wind ?? L.wind;
  const nStreak = 26 + Math.round((sc.gust || 0) * 20);
  for (let i = 0; i < nStreak; i++) {
    const y = Math.floor((0.1 + Rw() * 0.66) * H), ph = Rw() * W * 2;
    const inFront = sc.front != null;
    let x, len, c, a;
    if (inFront) {
      const fx = sc.front * W;
      x = ((ph + t * 70) % (W + 40)) - 20;
      const behind = x < fx;
      const ws = behind ? 4 : baseW;
      if (behind) { x = fx - ((ph + t * 70) % Math.max(10, fx + 20)); len = 7 + Math.floor(Rw() * 6); c = "#f4f0ff"; a = 0.9; }
      else { x = ((ph - t * 16 * Math.sign(ws || 1)) % (W + 40) + W + 40) % (W + 40) - 20; len = 2 + Math.floor(Rw() * 2); c = "#a89ad8"; a = 0.6; }
    } else {
      const ws = baseW + (sc.gust || 0) * Math.sign(baseW || 1) * 3;
      if (!ws) continue;
      x = ((ph + Math.sign(ws) * t * (12 + Math.abs(ws) * 10)) % (W + 40) + W + 40) % (W + 40) - 20;
      len = 2 + Math.round(Math.abs(ws) * 1.2) + Math.floor(Rw() * 2);
      c = Math.abs(ws) > 2.5 ? "#e8e0ff" : "#a89ad8"; a = Math.abs(ws) > 2.5 ? 0.85 : 0.6;
    }
    const dir = inFront ? 1 : Math.sign(baseW || 1);
    for (let k = 0; k < len; k++) P.px(x - dir * k, y, c, a * (1 - k / (len + 1)));
  }
  // the gust front itself: a ragged wall of dust with a bright leading edge
  if (sc.front != null) {
    const fx = Math.round(sc.front * W);
    for (let y = Math.round(H * 0.08); y < H * 0.78; y++) {
      const wob = Math.round(Math.sin(y * 0.35 + t * 4) * 1.5 + nz(y / 4, t) * 3);
      P.px(fx + wob, y, "#ffffff", 0.75);
      for (let k = 1; k < 14; k++) P.dpx(fx + wob - k, y, "#d8c8ff", 0.42 * (1 - k / 14));
    }
  }
  // 6. the ghost: where the craft lands if you let go now
  if (sc.ghost && sc.craft) {
    const g = sc.ghost, c = sc.craft, lx = Math.round(g.x * W), ly = padY - 1, col2 = g.ok ? "#4BFF7A" : "#FF9A3C";
    const cx = c.x * W, cy = c.y * H + 2, mx = (cx + lx) / 2 + (g.bend || 0) * W, my = (cy + ly) / 2;
    for (let k = 1; k <= 14; k++) { const u = k / 14, x = (1 - u) ** 2 * cx + 2 * u * (1 - u) * mx + u * u * lx, y = (1 - u) ** 2 * cy + 2 * u * (1 - u) * my + u * u * ly; if (k % 2 === 0 || u > 0.8) P.px(x, y, col2, 0.45 + u * 0.55); }
    P.px(lx - 4, ly - 2, col2); P.px(lx - 4, ly - 1, col2); P.px(lx - 3, ly - 1, col2); P.px(lx + 4, ly - 2, col2); P.px(lx + 4, ly - 1, col2); P.px(lx + 3, ly - 1, col2);
  }
  // 7. the reveal: the flight traced (cyan coasting, amber burning), the gust ringed
  if (sc.trail) {
    for (let tt = 0; tt <= 6.6; tt += 0.05) { const f = flightAt(tt); const b = burning(tt); P.px(f.x * W, f.y * H - 6, b ? "#FF9A3C" : "#3DFFE0"); if (b) P.px(f.x * W + 1, f.y * H - 6, "#FFD84A"); }
    const gf = flightAt(3.2); P.ring(gf.x * W, gf.y * H - 6, 7, "#FF9A3C");
    P.ring(0.5 * W, padY - 1, 5, "#FFD84A");
  }
  // 8. the craft, rotated pixel by pixel, rim-lit by the sunset; its flame, the light it throws, the dust it kicks up
  const glows = [];
  const drawCraft = (c, opts = {}) => {
    const g = rotGrid(CRAFT, c.ang), fx = c.x * W, fy = c.y * H;
    const ox = Math.round(fx - g.R), oy = Math.round(fy - 7 - g.R);
    const a = (c.ang * Math.PI) / 180, down = [-Math.sin(a), Math.cos(a)];
    const nozzle = [fx + down[0] * 5, fy - 7 + down[1] * 5];
    if (c.thrust) {
      const fl = 5 + (Math.floor(t * 20) % 3), cols = ["#ffffff", "#ffffff", "#FFF3A0", "#FFD84A", "#FFD84A", "#FF9A3C", "#FF9A3C", "#FF3B5C", "#a01a3a"];
      for (let k = 0; k < fl; k++) { const wdt = k < 2 ? 1 : k < 5 ? 1 : 0; for (let s2 = -wdt; s2 <= wdt; s2++) P.px(nozzle[0] + down[0] * k + down[1] * s2 * -1, nozzle[1] + down[1] * k + down[0] * s2, cols[Math.min(cols.length - 1, k + Math.abs(s2))]); }
      glows.push([nozzle[0] + down[0] * 3, nozzle[1] + down[1] * 3, 14, "#FF9A3C", 0.75]);
      const gy = TR.groundAt(fx), alt = gy - fy;
      if (alt < 55) glows.push([fx, gy, 26, "#FF9A3C", 0.65 * (1 - alt / 55), 0.32]);
      if (alt < 34) { const rd = rng(Math.floor(t * 15) + 2); for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, d = 3 + rd() * 16 * (1 - alt / 40); P.px(fx + side * d, gy - 1 - Math.floor(rd() * 3), "#d8c0ff", 0.8); } }
    }
    P.sprite(g.rows, opts.pal || CRAFT_PAL, ox, oy, { rim: [1, 0], rimCol: "#ff9ad8", rimK: 0.5, dark: opts.dark });
    // a top highlight from the sky
    if (!opts.dark) for (let j = 0; j < g.rows.length; j++) for (let i = 0; i < g.rows[j].length; i++) if (g.rows[j][i] !== "." && (j === 0 || g.rows[j - 1][i] === ".") && "gc".includes(g.rows[j][i])) P.px(ox + i, oy + j, "#ffffff", 0.35);
    if (!opts.dark) { glows.push([fx, fy - 11, 6, "#5CD0FF", 0.35]); for (let j = 0; j < g.rows.length; j++) for (let i = 0; i < g.rows[j].length; i++) if (g.rows[j][i] === "r" && Math.floor(t * 4) % 2 === 0) glows.push([ox + i, oy + j, 3, "#FF3B5C", 0.6]); }
    return { nozzle, down, fx, fy };
  };
  let craftInfo = null;
  if (sc.craft && !sc.wreck) craftInfo = drawCraft(sc.craft, sc.dry ? { dark: 0.1 } : {});
  if (sc.craft && sc.craft.dust) {
    const Rd = rng(5), cx = sc.craft.x * W;
    for (let i = 0; i < 22; i++) { const side = i % 2 ? 1 : -1, d = 5 + Rd() * 26 * sc.craft.dust; P.px(cx + side * d, padY - 1 - Math.floor(Rd() * 4 * (1 - sc.craft.dust)), "#e0d0ff", 1 - sc.craft.dust * 0.6); }
  }
  // the dry tank: a last sputter of smoke from the nozzle, no flame
  if (sc.dry && craftInfo) {
    const { nozzle, down } = craftInfo, rd = rng(3);
    for (let i = 0; i < 10; i++) { const k = 2 + i * 1.6; P.dpx(nozzle[0] + down[0] * k + (rd() - 0.5) * (2 + i * 0.6), nozzle[1] + down[1] * k, i < 2 ? "#FF9A3C" : "#8a86a8", 0.9 - i * 0.07); if (i > 3) P.dpx(nozzle[0] + down[0] * k + (rd() - 0.5) * 4, nozzle[1] + down[1] * k + 1, "#6a6488", 0.6); }
    P.px(nozzle[0], nozzle[1] + 1, "#FFD84A");
  }
  // 9. the crash: a fireball, a shock ring, debris with trails, the hull on its side, smoke, a scorch
  if (sc.wreck) {
    const k = sc.wreck, cx = Math.round(k.x * W), cy = Math.round(k.y * H) - 2, Rx = rng(17);
    for (let i = 0; i < 18; i++) P.dpx(cx - 14 + i * 1.6, padY - 1, "#120a20", 0.9);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) P.dpx(cx - 5 + (Rx() - 0.5) * (6 + i), cy - 20 - i * 2.4 + j, i < 4 ? "#5a5070" : "#7a7298", 0.75 - i * 0.04);
    P.sprite(rotGrid(CRAFT.slice(0, 9), -62).rows, { ...CRAFT_PAL, c: "#3a6a90", g: "#a0802a", G: "#c0a050", w: "#9aa6bd", W: "#b0bccf", d: "#6a5010", r: "#5a1a2a" }, cx - 6, cy - 14);
    const debris = [[-22, -16], [18, -22], [27, -6], [-14, -28], [9, -32], [-30, -4], [33, -15]];
    debris.forEach(([dx, dy], i) => { const c2 = ["#FFD84A", "#5CD0FF", "#B8901C", "#ffffff"][i % 4]; P.rect(cx + dx, cy + dy, 2, 1, c2); for (let k2 = 1; k2 < 5; k2++) P.px(cx + dx - dx * k2 * 0.08, cy + dy - dy * k2 * 0.08, "#FF9A3C", 0.6 - k2 * 0.12); });
    glows.push([cx, cy - 6, 26, "#FF9A3C", 1.0], [cx, cy - 6, 13, "#FFD84A", 1.2], [cx, cy - 6, 5, "#ffffff", 1.5]);
    P.ring(cx, cy - 6, 17, "#fff0c8"); P.ring(cx, cy - 6, 18, "#FF9A3C", 0.6);
    for (let i = 0; i < 70; i++) { const a = Math.PI * (1.05 + Rx() * 0.9), d = 3 + Rx() ** 0.8 * 22, q = d < 7 ? "#ffffff" : d < 12 ? "#FFD84A" : d < 18 ? "#FF9A3C" : "#FF3B5C"; P.px(cx + Math.cos(a) * d * 1.2, cy - 4 + Math.sin(a) * d, q); }
  }
  // 10. light that glows over everything: beacons, pad lamps, floodlights at the win, crystals, the flame
  for (const [x, y] of crystals) glows.push([x, y, 5, "#3de6ff", 0.5]);
  for (const [bx, by] of beacons) { const on = Math.floor(t * 2.5 + bx) % 2 === 0 || !sc.t; P.px(bx, by, on ? "#ff5a6e" : "#5a1a2a"); if (on) glows.push([bx, by, 6, "#FF3B5C", 0.8]); }
  const lampN = Math.max(4, Math.round(pw / 6));
  for (let i = 0; i <= lampN; i++) {
    const x = Math.round(padL + (pw * i) / lampN);
    const ph = sc.lights != null ? clamp(1 - Math.abs(sc.lights * 1.6 - 0.3 - Math.abs(i / lampN - 0.5) * 2) * 2.2, 0, 1) : 0;
    P.px(x, padY + 3, sc.lights != null ? (ph > 0.2 ? "#ffffff" : "#FFD84A") : "#3DFFE0");
    glows.push([x, padY + 3, 3, sc.lights != null ? "#FFD84A" : "#3DFFE0", 0.4 + ph * 0.6]);
    if (sc.lights != null && ph > 0.3) for (let y = padY - 1; y > padY - H * 0.32 * ph; y--) { const k2 = 1 - (padY - y) / (H * 0.32 * ph); for (let dx = -1; dx <= 1; dx++) if (bay((x + dx) & 3, y & 3) < k2 * 0.8) P.add(x + dx, y, "#FFD84A", 0.35 * ph); }
  }
  if (sc.lights != null) glows.push([pcx, padY, pw * 0.7, "#FFD84A", 0.45, 0.25]);
  for (const g of glows) P.glow(g[0], g[1], g[2], g[3], g[4], 5, g[5] || 1);
  // win confetti
  if (sc.finish === "win" && sc.lights != null) { const rc = rng(31); for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (rc() - 0.5) * 2.4, d = 6 + rc() * 34; P.px(pcx + Math.cos(a) * d * 1.2, padY - 18 + Math.sin(a) * d, ["#FFD84A", "#3DFFE0", "#FF4DFF", "#ffffff", "#4BFF7A"][i % 5]); } }
  if (sc.finish === "loss") for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.max(Math.abs(x / W - 0.5), Math.abs(y / H - 0.5)) * 2; if (e > 0.7) P.dpx(x - P.sx, y - P.sy, "#3a0612", (e - 0.7) * 2.2); }
  P.out(S.cv.getContext("2d"));
  // a faint scanline per art row: the Retro screen
  S.wrap.append(h("div", { style: { position: "absolute", inset: "0", pointerEvents: "none", background: `repeating-linear-gradient(180deg, rgb(0 0 0 / 0) 0 ${K - 1}px, rgb(0 0 0 / 0.14) ${K - 1}px ${K}px)`, backgroundPosition: `0 ${S.oy}px` } }));
  S.wrap.__geo = { padY: S.Y(padY), pcx: S.X(pcx), X: (f) => S.X(f * W), Yf: (f) => S.Y(f * H), K };
  return S.wrap;
}

/* ───────── page styles and controls ───────── */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .td-ctl{display:flex;align-items:center;gap:12px;width:100%;max-width:440px;height:100%;position:relative}
  .td-tilt{position:relative;flex:0 0 46%;height:66px;border-radius:33px;background:linear-gradient(180deg,#15123a,#221e52);border:2px solid rgb(255 255 255 / .24);box-shadow:inset 0 3px 8px rgb(0 0 0 / .55),0 1px 0 rgb(255 255 255 / .08)}
  .td-tilt .tk{position:absolute;top:50%;width:2px;height:12px;margin-top:-6px;background:rgb(255 255 255 / .25)}
  .td-tilt .tk.c{height:22px;margin-top:-11px;background:rgb(75 255 122 / .7)}
  .td-tilt .end{position:absolute;top:50%;transform:translateY(-50%);color:rgb(255 255 255 / .55)}
  .td-tilt .knob{position:absolute;top:5px;width:56px;height:52px;margin-left:-28px;border-radius:26px;background:linear-gradient(180deg,#3a3478,#1e1a4a);border:2px solid rgb(255 255 255 / .45);box-shadow:0 3px 0 #05040e,inset 0 1px 0 rgb(255 255 255 / .2);display:grid;place-items:center;color:#eef2ff}
  .td-tilt .knob.on{background:linear-gradient(180deg,#ffe7a8,#e2c07a);border-color:#fff3cf;color:#06080f;box-shadow:0 0 16px rgb(226 192 122 / .65)}
  .td-tilt .lab{position:absolute;left:0;right:0;bottom:-1px;text-align:center;font-size:10px;line-height:12px;font-weight:800;letter-spacing:1px;color:rgb(255 255 255 / .5)}
  .td-thr{flex:1 1 auto;height:66px;border-radius:20px;display:flex;align-items:center;justify-content:center;gap:10px;background:linear-gradient(180deg,#2a2656,#17143a);border:2px solid rgb(255 255 255 / .3);color:#eef2ff;font-size:17px;font-weight:900;letter-spacing:.6px;box-shadow:0 5px 0 #05040e,inset 0 1px 0 rgb(255 255 255 / .14)}
  .td-thr.on{background:linear-gradient(180deg,#ffe7a8,#e2c07a);border-color:#fff3cf;color:#06080f;box-shadow:0 2px 0 #7a5a20,0 0 22px rgb(255 160 60 / .6);transform:translateY(3px)}
  .td-thr.dry{background:linear-gradient(180deg,#3a1420,#22101a);border-color:rgb(255 59 92 / .7);color:#ff8a9a}
  .td-ghost{position:absolute;pointer-events:none;z-index:3}
  .td-hint{position:absolute;z-index:4;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}
  .td-hint span{font-size:13px;line-height:16px;font-weight:700;color:rgb(255 255 255 / .92);text-shadow:0 1px 3px rgb(0 0 0 / .85);background:rgb(6 4 18 / .6);padding:3px 9px;border-radius:9px}
  .td-hint b{color:#FFD84A}
  .td-gauges{position:absolute;z-index:4;left:10px;top:46px;display:flex;gap:6px}
  .td-g{width:60px;height:38px;border-radius:8px;background:rgb(6 4 18 / .78);border:1.5px solid;display:flex;align-items:center;justify-content:space-between;padding:0 6px 0 5px;position:relative;overflow:hidden}
  .td-g b{font-family:"Press Start 2P",monospace;font-size:11px;line-height:12px;font-weight:400}
  .td-g i{position:absolute;left:0;bottom:0;height:3px}
  .td-chip{position:absolute;z-index:5;display:flex;align-items:center;gap:6px;padding:5px 8px;border-radius:8px;background:rgb(6 4 18 / .85);border:1.5px solid;font-family:"Press Start 2P",monospace;font-size:10px;line-height:12px;white-space:nowrap}
  `;
  document.head.append(css);
})();
const pxi = (rows, c, k = 2) => { const sv = s("svg", { width: rows[0].length * k, height: rows.length * k, viewBox: `0 0 ${rows[0].length} ${rows.length}`, "shape-rendering": "crispEdges" }); rows.forEach((r, y) => [...r].forEach((ch, x) => ch !== "." && sv.append(s("rect", { x, y, width: 1, height: 1, fill: c })))); return sv; };
const ICONS = {
  down: ["..x..", "..x..", "..x..", "x.x.x", ".xxx.", "..x.."],
  side: ["...x..", "....x.", "xxxxxx", "....x.", "...x.."],
  tilt: ["....x", "...x.", "..x..", ".x...", "xxxxx"],
  wind: ["xxxx..", "....x.", "xxxxx.", "......", "xxx...", "...x.."],
};
const flameIcon = () => s("svg", { width: 22, height: 26, viewBox: "0 0 22 26" }, s("path", { d: "M11 1C13 7 19 9 19 16a8 8 0 0 1-16 0c0-4 3-6 4-9 1 3 2 4 4 4-1-3-1-6 0-10Z", fill: "currentColor" }));
const tiltIcon = () => s("svg", { width: 26, height: 20, viewBox: "0 0 26 20" }, s("path", { d: "M3 10h20M7 5 2 10l5 5M19 5l5 5-5 5", fill: "none", stroke: "currentColor", "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }));
// two thumbs: a springy tilt slider (the knob's place is the craft's target lean; let go and it levels) and a THRUST pad
function controls(press, opts = {}) {
  return (band, bw, bh) => {
    const knobF = 0.5 + clamp(press.tilt || 0, -1, 1) * 0.36;
    const tilt = h("div", { class: "td-tilt" },
      ...[0.14, 0.32, 0.68, 0.86].map((f) => h("i", { class: "tk", style: { left: f * 100 + "%" } })),
      h("i", { class: "tk c", style: { left: "50%" } }),
      h("div", { class: "knob" + (press.tilt ? " on" : ""), style: { left: knobF * 100 + "%" } }, tiltIcon()));
    const thr = h("div", { class: "td-thr" + (press.t ? " on" : "") + (opts.dry ? " dry" : "") }, flameIcon(), opts.dry ? "EMPTY" : "THRUST");
    const row = h("div", { class: "td-ctl" }, tilt, thr);
    band.append(row);
    if (opts.ghost) {
      const tr = tilt.getBoundingClientRect(), hr = thr.getBoundingClientRect(), br = row.getBoundingClientRect();
      const thumb = (cx, cy, flip) => s("g", { transform: `translate(${cx} ${cy}) scale(${flip ? -1 : 1} 1)` },
        s("circle", { cx: 0, cy: 0, r: 30, fill: "none", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1.5, "stroke-dasharray": "4 4" }),
        s("path", { d: "M-6 -4c6-8 18-8 24 0l22 34H6L-8 12c-3-6-2-12 2-16z", fill: "rgb(255 220 190 / 0.22)", stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 1.5 }));
      const g = s("svg", { class: "td-ghost", width: br.width, height: bh, viewBox: `0 0 ${br.width} ${bh}`, style: "left:0;top:0;overflow:visible" },
        thumb(tr.left - br.left + tr.width / 2, tr.top - br.top + tr.height / 2, true), thumb(hr.left - br.left + hr.width / 2, hr.top - br.top + hr.height / 2, false));
      row.append(g);
    }
  };
}

/* ───────── the states ───────── */
const TD_MOTIF = '<g fill="currentColor"><rect x="11" y="4" width="6" height="4"/><rect x="7" y="8" width="14" height="7"/><rect x="7" y="15" width="3" height="3"/><rect x="18" y="15" width="3" height="3"/><rect x="5" y="18" width="3" height="3"/><rect x="20" y="18" width="3" height="3"/><rect x="2" y="23" width="24" height="2"/></g>';

function scene(state, t) {
  const lvKey = isLevel(state) ? state : "normal", L = LV[lvKey];
  const sc = { L, lvKey, t: 0, pad: 1, score: 0, timer: 0.95, secs: null, press: {}, hint: null, juice: null };
  const G = (vy, vx, tilt, wind, gust) => ({ vy, vx, tilt, wind, gust });
  if (state === "start") {
    Object.assign(sc, { craft: { x: 0.3, y: 0.3, ang: 0 }, fuel: 1, ghost: { x: 0.4, ok: false, bend: -0.04 }, gauges: G(0.6, 0.2, 0, -1, 0), timer: 1, ghostThumbs: true });
    sc.hint = { y: 0.5, lines: [["Left thumb ", "leans", ", let go to level"], ["Right thumb ", "THRUST", " to slow your fall"]] };
  } else if (state === "play-a") {
    Object.assign(sc, { pad: 2, score: 36, timer: 0.62, t: 2.6, craft: { x: 0.47, y: 0.44, ang: -10, thrust: true }, fuel: 0.66, front: 0.2, ghost: { x: 0.56, ok: true, bend: 0.03 }, gauges: G(1.2, 0.3, -10, -1, 0), press: { tilt: -0.6, t: true } });
    sc.chip = { x: 0.2, txt: "GUST 0.8 s", dir: 1 };
  } else if (state === "play-b") {
    Object.assign(sc, { pad: 4, score: 112, timer: 0.09, secs: 7, t: 5.9, craft: { x: 0.505, y: 0.73, ang: -2, thrust: true }, fuel: 0.24, ghost: { x: 0.5, ok: true }, gauges: G(0.7, 0.1, -2, -1, 0), press: { t: true, tilt: -0.08 } });
  } else if (state === "win") {
    Object.assign(sc, { pad: 5, score: 188, timer: 0.22, craft: { x: 0.5, y: 0.8, ang: 0, dust: 0.6 }, fuel: 0.31, lights: 0.55, finish: "win", gauges: G(0.4, 0.0, 1, -1, 0) });
    sc.juice = { x: 0.5, y: 0.56, txt: "+38", sub: "SOFT & CENTRAL", col: C.gold };
    sc.run = { win: true, title: "Clean touchdown", sub: "Five pads, all on the board", score: "188", y: 0.3 };
  } else if (state === "loss") {
    Object.assign(sc, { pad: 3, score: 64, timer: 0.4, wreck: { x: 0.37, y: 0.8 }, fuel: 0.4, finish: "loss", gauges: G(3.1, 1.4, 14, 3, 1), gust: 0.4 });
    sc.run = { win: false, title: "Crashed on pad 3", sub: "Too fast: 3.1 down, 14° tilt", score: "64", y: 0.3 };
  } else if (isLevel(state)) {
    const at = { easy: [0.4, 0.3, 0], normal: [0.36, 0.32, 0], hard: [0.5, 0.42, 8], expert: [0.5, 0.36, 0] }[state];
    const wind = L.wind, gust = state === "expert" ? 0.8 : 0;
    Object.assign(sc, { t: 1.3, craft: { x: at[0], y: at[1], ang: at[2], thrust: state !== "easy" && state !== "hard" }, fuel: state === "hard" ? 0 : 1, ghost: { x: L.padX + (state === "hard" ? -0.14 : 0.02), ok: state !== "hard", bend: 0.03 }, gust, timer: state === "hard" ? 0.5 : 1, gauges: G(state === "easy" ? 0.5 : state === "hard" ? 1.9 : 0.9, state === "hard" ? 0.7 : 0.2, at[2], wind, gust), slide: state === "expert" ? 0.06 : 0 });
    if (state === "hard") { sc.dry = true; sc.pad = 4; sc.score = 96; sc.chip = { x: 0.5, y: 0.22, txt: "TANK DRY", col: "#FF3B5C" }; }
  }
  return sc;
}

page({
  kind: "arcade",
  grp: "retro",
  bodyClass: "retro",
  motif: TD_MOTIF,
  render(state, t) {
    if (state === "reveal") {
      const L = LV.normal;
      return {
        name: "Touchdown",
        reveal: {
          score: 188, title: "Landed", sub: "Fuel 31%", mode: "Practice · Normal",
          left: "Pad 5 · 0.4 down · 1° · 1 px off", right: "Soft & central",
          board: (w, hh) => worldNode(w, hh, { L, t: 0, craft: { x: 0.5, y: 0.8, ang: 0 }, trail: true, lights: 0.4, wind: -1 }),
        },
        after(stage) {
          const g = stage.querySelector(".art").__geo;
          stage.append(h("div", { class: "td-chip", style: { left: g.X(0.3) - 20 + "px", top: g.Yf(0.25) - 40 + "px", color: "#3DFFE0", borderColor: "#3DFFE0" } }, "START"));
          const gc = h("div", { class: "td-chip", style: { top: g.Yf(0.5) - 40 + "px", color: "#FF9A3C", borderColor: "#FF9A3C" } }, "GUST: LEANT IN");
          stage.append(gc);
          const sw = stage.getBoundingClientRect().width, cw = gc.getBoundingClientRect().width;
          gc.style.left = clamp(g.X(0.6) - cw / 2, 8, sw - cw - 8) + "px";
        },
      };
    }
    let sc;
    if (state === "clip") {
      const f = flightAt(t), L = LV.normal;
      const front = gustFrontAt(t);
      const landed = t >= 6.6;
      const atCraft = front != null && front > f.x - 0.02 && front < f.x + 0.6;
      sc = {
        L, lvKey: "normal", t, pad: 5, score: landed ? 150 + Math.round(38 * span(t, 6.7, 7.3)) : 150, timer: 0.3 - t * 0.012, secs: null,
        craft: { x: f.x, y: f.y, ang: f.ang, thrust: f.thrust, dust: landed ? clamp((t - 6.6) / 1.2, 0, 1) : 0 },
        fuel: f.fuel, wind: -1, front: front != null && front < 1.15 ? front : null,
        ghost: landed ? null : { x: clamp(f.x + f.vx * 0.12, 0.2, 0.85), ok: Math.abs(f.x + f.vx * 0.12 - 0.5) < 0.12 && f.vy < 1.6, bend: f.vx * 0.04 },
        gauges: { vy: f.vy, vx: f.vx, tilt: f.ang, wind: atCraft ? 4 : -1, gust: atCraft },
        press: { tilt: f.ang < -2 ? clamp(f.ang / 16, -1, 0) : f.ang > 2 ? clamp(f.ang / 16, 0, 1) : 0, t: f.thrust },
        lights: landed ? clamp((t - 6.6) / 1.2, 0, 1) : null,
        finish: t > 7.0 ? "win" : null,
      };
      if (front != null && front < f.x - 0.04) sc.chip = { x: Math.max(0.02, front), txt: `GUST ${Math.max(0.1, (f.x - front) / 0.34).toFixed(1)} s`, dir: 1 };
      if (landed && t > 6.75) sc.juice = { x: 0.5, y: 0.56 - 0.04 * span(t, 6.75, 7.6), txt: "+38", sub: "SOFT & CENTRAL", col: C.gold };
    } else sc = scene(state, t);
    const L = sc.L, fin = !!sc.finish && state !== "clip";
    return {
      name: "Touchdown",
      score: sc.score,
      timer: sc.timer,
      secs: sc.secs,
      finish: sc.finish,
      band: fin ? 0 : innerHeight < 700 ? 86 : 96,
      pills: [["Pad", `${sc.pad}/${L.pads}`, "acc"], "sp", [L.nm, null]],
      world: (w, hh) => worldNode(w, hh, sc),
      controls: fin ? null : controls(sc.press, { ghost: sc.ghostThumbs, dry: sc.dry }),
      overlay(field, w, hh) {
        const g = field.querySelector(".art").__geo;
        // four readouts at the top, away from both thumbs: an icon, a number, a bar against this level's limit
        if (sc.gauges) {
          const G = sc.gauges;
          const tone = (v, lim) => (Math.abs(v) <= lim ? C.green : Math.abs(v) <= lim * 1.5 ? C.amber : C.red);
          const tw = Math.min(64, Math.floor((w - 20 - 40 - 18) / 4));
          const tile = (icon, val, c, frac) => h("div", { class: "td-g", style: { borderColor: c, width: tw + "px" } }, pxi(ICONS[icon], c, 2), h("b", { style: { color: c } }, val), h("i", { style: { width: clamp(frac, 0.05, 1) * 100 + "%", background: c } }));
          const ws = Math.abs(G.wind);
          field.append(h("div", { class: "td-gauges" },
            tile("down", Math.abs(G.vy).toFixed(1), tone(G.vy, L.safe), Math.abs(G.vy) / (L.safe * 2)),
            tile("side", Math.abs(G.vx).toFixed(1), tone(G.vx, 0.6), Math.abs(G.vx) / 1.2),
            tile("tilt", Math.round(Math.abs(G.tilt)) + "°", tone(G.tilt, L.tilt), Math.abs(G.tilt) / (L.tilt * 2)),
            tile("wind", (G.wind < 0 ? "<" : G.wind > 0 ? ">" : "") + ws, G.gust ? C.amber : ws ? C.lilac : "#8f9bbf", ws / 5)));
        }
        // the fuel tank at the right edge
        if (sc.fuel != null) {
          const fh = Math.round(hh * 0.32), segs = 12, sh = fh / segs, c = sc.fuel < 0.2 ? C.red : sc.fuel < 0.4 ? C.amber : C.green;
          const sv = svgEl(24, fh + 30, "", s("rect", { x: 1, y: 1, width: 22, height: fh + 28, rx: 6, fill: "rgb(6 4 18 / 0.8)", stroke: sc.dry ? C.red : "rgb(255 255 255 / 0.18)", "stroke-width": sc.dry ? 2 : 1 }));
          for (let i = 0; i < segs; i++) { const on = (segs - i) / segs <= sc.fuel + 0.001; sv.append(s("rect", { x: 6, y: 6 + i * sh, width: 12, height: sh - 2, fill: on ? c : "rgb(255 255 255 / 0.12)", "shape-rendering": "crispEdges" })); }
          sv.append(s("text", { x: 12, y: fh + 21, "text-anchor": "middle", "font-size": 10, fill: sc.dry ? C.red : c, style: `font-family:${PX}` }, "F"));
          sv.setAttribute("style", `position:absolute;right:8px;top:94px;z-index:4`);
          field.append(sv);
        }
        // the gust warning: an edge chip riding on the gust front, counting down to the craft
        if (sc.chip) {
          const ch = sc.chip, c = ch.col || C.amber;
          const kids = ch.dir ? [ch.txt, s("svg", { width: 12, height: 12, viewBox: "0 0 12 12" }, s("path", { d: "M3 1l6 5-6 5z", fill: c }))] : [ch.txt];
          const el = h("div", { class: "td-chip", style: { color: c, borderColor: c, top: (ch.y != null ? ch.y * hh : hh * 0.3) + "px" } }, ...kids);
          field.append(el);
          const ew = el.getBoundingClientRect().width;
          el.style.left = clamp(g.X(ch.x) - (ch.dir ? ew + 6 : ew / 2), 8, w - ew - 8) + "px";
        }
        if (sc.hint) field.append(h("div", { class: "td-hint", style: { top: sc.hint.y * 100 + "%" } }, sc.hint.lines.map(([a, b, c]) => h("span", {}, a, h("b", {}, b), c))));
        if (sc.juice) {
          const j = sc.juice;
          field.append(h("div", { class: "juice", style: { left: j.x * w + "px", top: j.y * hh + "px", color: j.col, fontFamily: PX, fontSize: "22px", textShadow: "0 3px 0 #3a1a00, 0 0 12px rgb(255 216 74 / .6)" } }, j.txt));
          if (j.sub) field.append(h("div", { class: "juice", style: { left: j.x * w + "px", top: j.y * hh + 26 + "px", color: C.white, fontFamily: PX, fontSize: "11px", textShadow: "0 2px 0 #000" } }, j.sub));
        }
      },
      run: sc.run,
    };
  },
});
