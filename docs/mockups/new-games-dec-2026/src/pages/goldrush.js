// title: Gold Rush (mockup)
// captions: {"start": "Round 3: a dusk surface with parallax ridges over a lit pixel cave. Right thumb on the pad (ghost thumb and reach ring), Prop and TNT keys to its left.", "play-a": "Depth 2: a rock wobbles over the digger. PROP is armed: as the digger steps off, a timber prop goes in and braces it.", "play-b": "Quota met at the exit: Exit (bank 16 gems) or Deeper (gems x1.5, more rocks). The pad's left key glows green, the right amber.", "win": "Up the ladder: a pillar of light, lanterns lit along the route, nuggets and sparks raining.", "loss": "Crushed with 7 s of lamp left: the lamp goes out, dust, the pack of 14 spills grey; only the dig scores.", "reveal": "Reveal: score at the top, the whole cave lit like a map, the route in gold, the 8 nuggets ringed and the prop that held.", "easy": "Easy: 10 x 14 cave, 8 rocks, no beetles, a long lamp.", "normal": "Normal: 12 x 18 cave, 14 rocks, 2 beetles, a medium lamp.", "hard": "Hard: 12 x 22 cave, 22 rocks, 3 beetles, a short lamp. TNT just cleared a 3 x 3: the shake has loosened a rock.", "expert": "Expert: 12 x 26 cave, 30 rocks, 4 beetles, one chases a loop; the lamp is smallest.", "clip": "Clip: dig down, a rock wobbles, PROP goes in as the digger steps off, the quota opens the exit, then the choice."}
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
// Gold Rush (Retro), round 3: the premium pixel pass. A pixel cave drawn into a real low-res buffer (3 CSS px an art pixel,
// 10 x 10 art pixels a tile) with per-pixel dithered lighting: the helmet lamp throws a cone ahead of the digger, daylight
// spills down the shaft, gems and the doors glow, nuggets glint in the dark. Dusk sky with parallax ridges above the
// shaft. New layer: two tools with charges per depth, Prop (brace a loose rock as you step off) and TNT (clear a 3 x 3,
// shakes nearby rocks loose). The d-pad moved to the right thumb, the tools to its left. Text in the world is HTML.
const PX = '"Press Start 2P", monospace';
const LV = {
  easy: { cols: 10, rows: 14, rocks: 8, beet: 0, R: 7.2, quota: 6, seed: 101 },
  normal: { cols: 12, rows: 18, rocks: 14, beet: 2, R: 5.6, quota: 8, seed: 202 },
  hard: { cols: 12, rows: 22, rocks: 22, beet: 3, R: 4.5, quota: 10, seed: 303 },
  expert: { cols: 12, rows: 26, rocks: 30, beet: 4, R: 3.7, quota: 12, seed: 404, loop: true },
};
const LV_TAG = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const T = 10; // a tile, in art pixels

/* ───────── sprites (art pixels) ───────── */
const SPR = {
  rock: { rows: ["...oooo...", ".ooHhhboo.", ".oHhhbbbso", "oHhhbbbbso", "ohhbbbcbso", "obbbbcbsdo", "obbbbbssdo", "obsbssddo.", ".oossdddo.", "..oooooo.."],
    pal: { o: "#120c22", H: "#f4f0ff", h: "#cfc8ec", b: "#958dc0", s: "#655d94", d: "#40386a", c: "#241e44" } },
  nugget: { rows: ["..oooo..", ".oWYYYo.", "oWYYYYGo", "oYYYYGGo", "oYYGGGDo", ".oGGGDo.", "..oooo.."],
    pal: { o: "#4a3008", W: "#fffbe0", Y: "#ffd84a", G: "#d9a21f", D: "#9a6a10" } },
  gem: { rows: ["..oooo..", ".oWwcCo.", "oWwccCdo", "oooooooo", ".owcCdo.", "..ocdo..", "...oo..."],
    pal: { o: "#05324a", W: "#ffffff", w: "#bff8ff", c: "#3de6ff", C: "#14a8d8", d: "#0a6aa0" } },
  digger: { rows: ["...hhhh...", "..hHHhhhL.", "..hhhhhhd.", "..sssses..", "..ssssss..", ".poooooop.", "ppoOooOop.", "ppoOooOok.", "..oo..oo..", "..bb..bb.."],
    pal: { h: "#ffd23f", H: "#fff6b0", L: "#ffffff", d: "#b88a14", s: "#f2b98d", e: "#1a1426", o: "#ff7a2f", O: "#c4501a", p: "#8a5a32", k: "#d3dbf0", b: "#2b2140" } },
  beetle: { rows: ["..........", "...oooo...", "..owwmmo..", ".owwmmmmoo", "owmmmmmMoe", "ommmmmMMoo", ".ommMMMMo.", "..oooooo..", ".l.l..l.l.", "l.l.l.l.l."],
    pal: { o: "#2a1038", w: "#ffa6e6", m: "#ff3fb4", M: "#a3126f", e: "#ffffff", l: "#2a1038" } },
  beetleR: { rows: null, pal: { o: "#2a0a10", w: "#ff9a8a", m: "#ff3b3b", M: "#8f0f1c", e: "#ffffff", l: "#2a0a10" } },
  hatch: { rows: ["..oooooo..", ".oMmmmmMo.", "oMmRmmRmMo", "omm.ww.mmo", "omRwWWwRmo", "omRwWWwRmo", "omm.ww.mmo", "oMmRmmRmMo", ".oMmmmmMo.", "..oooooo.."],
    pal: { o: "#0a0818", M: "#9a96b8", m: "#5c5875", R: "#c9c4e0", w: "#3a3652", W: "#8f8aa8", ".": null } },
  tnt: { rows: ["....f..", "...f...", ".RRRRR.", ".RwRwR.", ".RRRRR.", ".RwRwR.", ".RRRRR."], pal: { f: "#d9c08a", R: "#e0303c", w: "#ffd0d0" } },
};
SPR.beetleR.rows = SPR.beetle.rows;
// dirt strata, top to bottom: [base, light, dark, speck]
const STRATA = [
  ["#7a4430", "#a8683f", "#4e2a1d", "#c98a58"],
  ["#70393a", "#9c5a50", "#43201f", "#c07462"],
  ["#5a3a52", "#81607c", "#33223a", "#a98aa8"],
  ["#3f3a5c", "#625c86", "#24203a", "#8f8ac0"],
];

/* ───────── the cave (unchanged from round 2: the same deal) ───────── */
function buildCave(L) {
  const r = rng(L.seed), C = L.cols, R = L.rows, cx = C >> 1;
  const g = Array.from({ length: R }, () => Array(C).fill(1));
  const st = { r: R - 3, exit: cx - 2, hatch: cx + 2 };
  for (let c = cx - 3; c <= cx + 3; c++) g[st.r][c] = 0;
  g[st.r - 1][st.exit] = 0; g[st.r - 2][st.exit] = 0;
  g[0][cx] = 0;
  for (let c = cx - 1; c <= cx + 1; c++) g[1][c] = 0;
  const tunnels = [];
  const nStraight = L.loop ? L.beet - 1 : L.beet;
  for (let b = 0; b < nStraight; b++) {
    const row = 5 + Math.round((b * (R - 12)) / Math.max(1, nStraight - 0.4));
    const left = b % 2 === 0;
    const c0 = left ? 0 : cx + 3, c1 = left ? cx - 3 : C - 1;
    for (let c = c0; c <= c1; c++) g[row][c] = 0;
    tunnels.push({ r: row, c0, c1, at: left ? c1 - 1 : c0 + 1, dir: left ? -1 : 1, kind: "b" });
  }
  let ring = null;
  if (L.loop) {
    const r0 = 8, c0 = cx + 3, c1 = C - 1, r1 = 11;
    for (let c = c0; c <= c1; c++) { g[r0][c] = 0; g[r1][c] = 0; }
    for (let y = r0; y <= r1; y++) { g[y][c0] = 0; g[y][c1] = 0; }
    ring = { r0, r1, c0, c1 };
    tunnels.push({ r: r0, c0, c1, at: c0 + 2, dir: 1, kind: "r" });
  }
  let placed = 0;
  for (let tries = 0; placed < L.rocks && tries < 4000; tries++) {
    const rr = 3 + Math.floor(r() * (R - 7)), cc = Math.floor(r() * C);
    if (g[rr][cc] !== 1 || g[rr + 1][cc] !== 1) continue;
    if (Math.abs(cc - cx) <= 1 && rr < R - 5) continue;
    if (rr >= st.r - 3 && cc >= cx - 4 && cc <= cx + 4) continue;
    g[rr][cc] = 2; placed++;
  }
  let gems = 0;
  for (let tries = 0; gems < Math.round(L.quota * 2.4) && tries < 4000; tries++) {
    const rr = 2 + Math.floor(r() * (R - 5)), cc = Math.floor(r() * C);
    if (g[rr][cc] === 1) { g[rr][cc] = 3; gems++; }
  }
  for (let tries = 0; tries < 400; tries++) {
    const rr = Math.floor(R * 0.5) + Math.floor(r() * (R * 0.3)), cc = 1 + Math.floor(r() * (C - 2));
    if (g[rr][cc] === 1 && g[rr + 1][cc] === 1 && Math.abs(rr - st.r) > 1) { g[rr][cc] = 4; break; }
  }
  return { g, st, tunnels, ring, cx, C, R };
}
function dig(cave, pts, want) {
  const { g } = cave, cells = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    let [r0, c0] = pts[i]; const [r1, c1] = pts[i + 1];
    while (c0 !== c1) { c0 += Math.sign(c1 - c0); cells.push([r0, c0]); }
    while (r0 !== r1) { r0 += Math.sign(r1 - r0); cells.push([r0, c0]); }
  }
  const uniq = [], seen = new Set();
  for (const [r, c] of cells) { const k = r + "," + c; if (!seen.has(k)) { seen.add(k); uniq.push([r, c]); } }
  const dirt = uniq.filter(([r, c]) => g[r][c] !== 0 && r > 2);
  for (const [r, c] of dirt) if (g[r][c] === 3) g[r][c] = 1;
  const got = [];
  for (let i = 0; i < want && dirt.length; i++) { const [r, c] = dirt[Math.floor(((i + 0.5) * dirt.length) / want)]; got.push([r, c]); }
  for (const [r, c] of uniq) g[r][c] = 0;
  return { got, cells: uniq };
}
function settle(cave, keep = []) {
  for (let r = cave.R - 2; r >= 0; r--) for (let c = 0; c < cave.C; c++) {
    if (cave.g[r][c] !== 2) continue;
    let rr = r;
    while (rr + 1 < cave.R && cave.g[rr + 1][c] === 0 && !keep.some((k) => k.c === c && k.r >= rr)) rr++;
    if (rr !== r) { cave.g[r][c] = 0; cave.g[rr][c] = 2; }
  }
}

/* ───────── scenes, one per state ───────── */
function scene(state, t) {
  if (state === "clip") return clipScene(t, state);
  if (state === "play-a") { const sc = clipScene(2.45, state); sc.juice = []; return sc; }
  if (state === "play-b") return clipScene(8, state);
  const lvKey = isLevel(state) ? state : "normal";
  const L = LV[lvKey], cave = buildCave(L), cx = cave.cx, st = cave.st;
  const sc = { L, lvKey, cave, state, t: 0, lamp: 1, depth: 1, lives: 3, got: 0, pack: 0, dir: 1, dr: 1, dc: cx, lit: false, press: "", score: 0, props: [], tools: { prop: 2, tnt: 1 }, juice: [] };
  if (state === "start") {
    sc.dr = 1; sc.dc = cx; sc.face = "down";
  } else if (state === "win" || state === "reveal") {
    const d = dig(cave, [[1, 6], [5, 6], [5, 5], [9, 5], [9, 7], [13, 7], [13, 6], [15, 6], [15, 4]], 8);
    sc.route = d.cells; sc.gotCells = d.got; sc.reveal = state === "reveal";
    sc.props = [{ r: 8, c: 5 }];
    sc.depth = 3; sc.lit = true; sc.dr = st.r - 2; sc.dc = st.exit; sc.got = 8; sc.pack = 24; sc.lamp = 0.2; sc.score = 194; sc.face = "up";
    sc.tools = { prop: 1, tnt: 1 };
    if (sc.reveal) { sc.dr = st.r; sc.dc = st.exit; sc.lamp = 1; } else sc.win = true;
  } else if (state === "loss") {
    dig(cave, [[1, 6], [4, 6], [4, 5], [7, 5], [7, 6], [11, 6]], 6);
    sc.depth = 2; sc.lives = 0; sc.dr = 11; sc.dc = 6; sc.got = 6; sc.pack = 14; sc.lamp = 0.07; sc.score = 10; sc.crushed = true; sc.tools = { prop: 0, tnt: 1 };
    sc.shake = [1, 1];
  } else {
    const dr = 3;
    const d = dig(cave, [[1, cx], [dr, cx]], 0);
    sc.dr = dr; sc.dc = cx; sc.got = 1; sc.pack = 1; sc.lamp = lvKey === "easy" ? 1 : lvKey === "normal" ? 0.9 : lvKey === "hard" ? 0.82 : 0.74; sc.score = 12;
    sc.press = "down"; sc.face = "down";
    if (lvKey === "hard") {
      // TNT just went off two cells right of the shaft: a 3 x 3 cleared, the rocks around it shaken loose, gems freed
      for (let r = 4; r <= 6; r++) for (let c = cx + 1; c <= cx + 3; c++) cave.g[r][c] = 0;
      cave.g[3][cx + 2] = 2; cave.g[4][cx + 4] = 2; cave.g[7][cx + 2] = 3; cave.g[5][cx + 4] = 3;
      sc.blast = { r: 5, c: cx + 2 };
      sc.loose = [{ r: 3, c: cx + 2 }];
      sc.tools = { prop: 2, tnt: 0 };
      sc.shake = [1, 0];
      sc.dir = -1; sc.face = "left"; sc.press = "";
    }
  }
  settle(cave, [...sc.props, ...(sc.loose || [])]);
  return sc;
}

/* ───────── the clip: one real stretch of depth 2, deterministic in t (0..8 s) ─────────
   The digger runs a 20-cell route at 0.3 s a cell. At (6, 8) it digs out the cell under a rock: the rock wobbles. The
   player taps PROP (armed at 2.32 s), and as the digger steps on, a timber prop goes in under the rock (2.6 s): braced,
   the tunnel behind stays open. The fourth nugget opens the exit; at 6.2 s the digger stands between exit and hatch. */
const ROUTE = [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [6, 7], [6, 8], [6, 9], [7, 9], [8, 9], [8, 8], [8, 7], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [15, 6]];
const STEP = 0.3, T0 = 0.2, ROCK = { r: 5, c: 8 }, WOB = [2.28, 2.62], ARM = 2.32, PROPT = 2.6;
function clipScene(t, state) {
  const L = LV.normal, cave = buildCave(L);
  settle(cave);
  cave.g[ROCK.r][ROCK.c] = 2;
  const sc = { L, lvKey: "normal", cave, state, t, lamp: 0.5 - 0.14 * clamp(t / 8, 0, 1), depth: 2, lives: 3, got: 4, pack: 12, dir: 1, dr: 1, dc: 6, lit: false, press: "", score: 74, juice: [], props: [], tools: { prop: 2, tnt: 1 } };
  const k = clamp((t - T0) / STEP, 0, ROUTE.length - 1), ki = Math.floor(k), kf = k - ki;
  const a = ROUTE[ki], b = ROUTE[Math.min(ROUTE.length - 1, ki + 1)];
  sc.dr = lerp(a[0], b[0], kf); sc.dc = lerp(a[1], b[1], kf);
  if (b[1] !== a[1]) sc.dir = Math.sign(b[1] - a[1]); else sc.dir = ki >= 11 && ki < 13 ? -1 : 1;
  sc.press = k >= ROUTE.length - 1 ? "" : b[1] > a[1] ? "right" : b[1] < a[1] ? "left" : "down";
  sc.face = sc.press || "right";
  if (sc.press && kf > 0.25 && kf < 0.75) sc.digging = { r: b[0], c: b[1], f: kf };
  for (let i = 1; i < ROUTE.length; i++) {
    const reach = i <= ki || (i === ki + 1 && kf >= 0.4);
    if (!reach) continue;
    const [r, c] = ROUTE[i], was = cave.g[r][c];
    const tHit = T0 + (i - 0.6) * STEP;
    if (was === 3) { sc.got++; sc.pack++; sc.score += 10; if (t - tHit < 0.7) sc.juice.push({ word: "+10", r: r - 0.2 - (t - tHit) * 1.2, c: c + 0.5, col: "#ffd84a" }); }
    if (was === 4) { sc.score += 25; if (t - tHit < 0.9) sc.juice.push({ word: "+25 gem", r: r - 0.2 - (t - tHit) * 1.0, c: c + 1.6, col: "#7ff0ff" }); }
    cave.g[r][c] = 0;
  }
  sc.lit = sc.got >= L.quota;
  if (t >= WOB[0] && t < WOB[1]) sc.wobble = { r: ROCK.r, c: ROCK.c, a: state === "play-a" ? 1 : Math.round(Math.sin((t - WOB[0]) * 40) * 1.4) };
  if (t >= ARM && t < PROPT) sc.armed = "prop";
  if (t >= PROPT) {
    sc.props.push({ r: ROCK.r + 1, c: ROCK.c, f: clamp((t - PROPT) / 0.12, 0, 1) });
    sc.tools.prop = 1;
    if (t < PROPT + 0.12) sc.shake = [0, 1];
    if (t < PROPT + 0.5) sc.chips = { r: ROCK.r + 1, c: ROCK.c, f: (t - PROPT) / 0.5 };
    if (t < PROPT + 0.9) sc.juice.push({ word: "BRACED", r: ROCK.r - 0.6 - (t - PROPT) * 0.6, c: ROCK.c + 0.5, col: "#ffc27a" });
  }
  if (t >= 3.65 && t < 4.85) sc.banner = { word: "EXIT OPEN", f: (t - 3.65) / 1.2 };
  sc.choice = clamp((t - 6.1) / 0.4, 0, 1);
  if (state === "play-b") sc.choice = 1;
  sc.beetT = t;
  return sc;
}

/* ───────── drawing the world ───────── */
function worldNode(w, hh, sc) {
  const { L, cave } = sc, C = L.cols, R = L.rows, g = cave.g, st = cave.st, cx = cave.cx;
  const K = sc.reveal ? Math.max(2, Math.min(3, Math.floor(Math.min(w / (C * T), hh / (R * T + 22))))) : 3;
  const S = pixStage(w, hh, K), P = S.P, W = S.W, H = S.H;
  const x0 = Math.floor((W - C * T) / 2);
  const dgx = x0 + sc.dc * T, dgy = sc.dr * T; // world coords (cam not applied)
  const camMax = R * T + 6 - H, camMin = -34;
  const cam = sc.reveal ? -Math.round((H - R * T) * 0.7) : Math.round(clamp(dgy + 5 - 0.42 * H, camMin, camMax));
  const sy = (y) => y - cam;
  const t = sc.t || 0;
  const isOpen = (r, c) => (r < 0 ? true : c < 0 || c >= C || r >= R ? false : g[r][c] === 0);
  const isDirt = (r, c) => (r < 0 || c < 0 || c >= C || r >= R ? false : g[r][c] === 1 || g[r][c] === 3 || g[r][c] === 4);
  const propAt = (r, c) => sc.props.some((p) => p.r === r && p.c === c);
  const hz = sy(0);
  const nz = noise2(L.seed + 7);
  // 1. sky and parallax ridges above the surface
  if (hz > 0) {
    P.gradV(0, 0, W, hz, ["#07041a", "#140a3a", "#2c1258", "#5a1d72", "#9a2f78", "#e0587a"]);
    const rs = rng(9);
    for (let i = 0; i < 60; i++) { const x = Math.floor(rs() * W), y = Math.floor(rs() * Math.max(4, hz - 20)), b = rs(); P.px(x, y, b > 0.8 ? "#a9f4ff" : "#d6d0ff", 0.35 + b * 0.5); if (b > 0.93) { P.px(x - 1, y, "#d6d0ff", 0.4); P.px(x + 1, y, "#d6d0ff", 0.4); P.px(x, y - 1, "#d6d0ff", 0.4); P.px(x, y + 1, "#d6d0ff", 0.4); } }
    // the outrun sun, cut by scan bands, sitting behind the far ridge
    const sxp = Math.round(W * 0.76), sr = 13, syp = hz - 9 + Math.round(-cam * 0.25 - 8);
    for (let y = -sr; y <= 0; y++) for (let x = -sr; x <= sr; x++) {
      if (x * x + y * y > sr * sr) continue;
      const band = y > -9 && ((y + 40) % 4 === 0 || (y > -4 && (y + 40) % 2 === 0));
      if (band) continue;
      P.px(sxp + x, syp + y, (-y / sr) > 0.55 + 0.25 * bay(x & 3, y & 3) ? "#ffd84a" : (-y / sr) > 0.25 ? "#ff8a5c" : "#ff4d9a");
    }
    P.glow(sxp, syp - 4, 30, "#ff4d9a", 0.35, 4);
    // far ridge (slow), mid ridge with pines (faster), each with a lit rim from the sun side
    const ridge = (base, amp, seed, c, rim, par, pines) => {
      const off = Math.round(-cam * par);
      const nr = noise2(seed);
      for (let x = 0; x < W; x++) {
        const top = Math.round(base + off - amp * nr(x / 14, 0.5) - amp * 0.4 * nr(x / 5, 3.5));
        for (let y = Math.max(0, top); y < hz; y++) P.px(x, y, c);
        if (top < hz) P.px(x, top, rim);
        if (pines && hash2(x, 3, seed) < 0.16) { const ph = 3 + Math.floor(hash2(x, 5, seed) * 4); for (let k = 0; k < ph; k++) { P.px(x, top - k, c); if (k < ph - 1 && k % 2 === 0) { P.px(x - 1, top - k + 1, c); P.px(x + 1, top - k + 1, c); } } }
      }
    };
    ridge(hz - 4, 16, 31, "#2a1250", "#7a3a9a", 0.18, false);
    ridge(hz - 1, 7, 47, "#170a30", "#4a2470", 0.08, true);
  }
  // 2. the ground: dirt texture by strata, tunnel back walls, bedrock below
  const strata = (y) => { const f = clamp(y / (R * T), 0, 0.999) * (STRATA.length - 1) + (nz(y / 9, 1.3) - 0.5) * 0.6; const i = clamp(Math.floor(f), 0, STRATA.length - 1); return STRATA[i]; };
  for (let y = Math.max(0, hz); y < H; y++) {
    const wy = y + cam;
    for (let x = 0; x < W; x++) {
      const c = Math.floor((x - x0) / T), r = Math.floor(wy / T);
      const inCave = c >= 0 && c < C && r >= 0 && r < R;
      if (wy >= R * T) { // bedrock
        const n = nz(x / 4, wy / 4);
        P.px(x, y, n > 0.62 ? "#3a2a5e" : n > 0.4 ? "#24183e" : "#150e28");
        if (wy === R * T) P.px(x, y, "#3de6ff");
        continue;
      }
      if (!inCave) { const n = nz(x / 3, wy / 3); P.px(x, y, n > 0.6 ? "#2a1a34" : "#1a0f22"); continue; }
      const cell = g[r][c];
      const lx = x - x0 - c * T, ly = wy - r * T;
      if (cell === 0 || cell === 2) {
        // back wall: dark and soft, with a little texture, darker near the dirt (ambient occlusion)
        const pal = strata(wy);
        let base = mix(pal[2], "#08050c", 0.7);
        const n = nz((x + cam * 0.2) / 4, wy / 4);
        if (n > 0.62) base = mix(pal[2], "#08050c", 0.5);
        let ao = 0;
        if (isDirt(r - 1, c) && ly < 2) ao = 1; if (isDirt(r, c - 1) && lx < 2) ao = 1; if (isDirt(r, c + 1) && lx > T - 3) ao = 1; if (isDirt(r + 1, c) && ly > T - 2) ao = 0.6;
        P.px(x, y, ao ? mix(base, "#000000", 0.45 * ao) : base);
        // rounded inner corners: fill the corner pixels where two dirt sides meet
        const corner = (dr, dc, cxp, cyp) => isDirt(r + dr, c) && isDirt(r, c + dc) && Math.abs(lx - cxp) + Math.abs(ly - cyp) <= 2;
        if (cell === 0 && (corner(-1, -1, 0, 0) || corner(-1, 1, T - 1, 0) || corner(1, -1, 0, T - 1) || corner(1, 1, T - 1, T - 1))) P.px(x, y, pal[2]);
        continue;
      }
      // dirt: three-tone value noise, pebbles, a lit lip on open tops, a dark lip on open undersides
      const pal = strata(wy);
      // clods: a calm value noise, embossed (light from the upper left), so the soil reads as lumps, not static
      const n = nz(x / 4, wy / 4), nb = nz((x - 1) / 4, (wy - 1) / 4), e = n - nb;
      let cc = n > 0.64 ? pal[1] : n < 0.32 ? pal[2] : pal[0];
      if (e > 0.06) cc = mix(cc, pal[3], 0.55); else if (e < -0.07) cc = mix(cc, pal[2], 0.6);
      if (hash2(x >> 1, wy >> 1, 11) > 0.985) cc = pal[3];
      const strataLine = Math.abs(((wy + Math.round(nz(x / 11, 9) * 6)) % 13)) === 0;
      if (strataLine) cc = mix(cc, pal[2], 0.6);
      // a few pebbles
      const pbx = Math.floor((x - x0) / 5), pby = Math.floor(wy / 5);
      if (hash2(pbx, pby, 21) > 0.93) { const qx = (x - x0) % 5, qy = wy % 5; if (qx > 0 && qx < 4 && qy > 1 && qy < 4) cc = qy === 2 && qx === 1 ? "#d8d0e8" : qy === 3 ? "#5a5070" : "#9a90b0"; }
      const openUp = isOpen(r - 1, c) || (r - 1 >= 0 && g[r - 1][c] === 2), openDn = isOpen(r + 1, c), openL = isOpen(r, c - 1), openR = isOpen(r, c + 1);
      // eroded, organic edges: a pixel here and there of the tunnel bites into the tile
      const bite = (edge) => hash2(x, wy, edge) > 0.72;
      if ((openUp && ly === 0 && bite(1)) || (openDn && ly === T - 1 && bite(2)) || (openL && lx === 0 && bite(3)) || (openR && lx === T - 1 && bite(4))) { P.px(x, y, mix(pal[2], "#0a0610", 0.6)); continue; }
      if (openUp && ly <= 1) cc = r === 0 ? (ly === 0 ? "#7dffd0" : "#1f8a68") : ly === 0 ? pal[3] : pal[1];
      else if (openDn && ly === T - 1) cc = mix(pal[2], "#000", 0.35);
      else if ((openL && lx === 0) || (openR && lx === T - 1)) cc = pal[2];
      P.px(x, y, cc);
    }
  }
  // roots hanging from the surface layer
  if (hz > -20) { const rr = rng(5); for (let i = 0; i < 9; i++) { let x = Math.floor(rr() * W), y = hz + 2; const len = 4 + Math.floor(rr() * 9); for (let k = 0; k < len; k++) { P.px(x, y + k, "#3a2014"); if (rr() < 0.3) x += rr() < 0.5 ? -1 : 1; } } }
  // 3. things in the cave (lit by the scene's lights)
  const X = (c) => x0 + c * T, Y = (r) => sy(r * T);
  const r0 = Math.max(0, Math.floor(cam / T) - 1), r1 = Math.min(R - 1, Math.ceil((cam + H) / T) + 1);
  const glints = [], gemsAt = [];
  for (let r = r0; r <= r1; r++) for (let c = 0; c < C; c++) {
    const cell = g[r][c], x = X(c), y = Y(r);
    if (cell === 3) { P.sprite(SPR.nugget.rows, SPR.nugget.pal, x + 1, y + 2); glints.push([x + 2, y + 3, (r * 7 + c * 3) % 10]); }
    if (cell === 4) { P.sprite(SPR.gem.rows, SPR.gem.pal, x + 1, y + 2); gemsAt.push([x + 5, y + 5]); }
    if (cell === 2) {
      const wob = sc.wobble && sc.wobble.r === r && sc.wobble.c === c ? sc.wobble.a : 0;
      P.sprite(SPR.rock.rows, SPR.rock.pal, x + wob, y);
    }
  }
  // props: a timber post with a cap and foot, nailed
  for (const p of sc.props) {
    const x = X(p.c), y = Y(p.r), f = p.f ?? 1, ph = Math.round(T * f);
    P.rect(x + 1, y, 8, 2, "#b0743a"); P.rect(x + 1, y, 8, 1, "#e0a060"); P.px(x + 2, y + 1, "#c8c0d8"); P.px(x + 7, y + 1, "#c8c0d8");
    for (let j = 2; j < ph; j++) { P.px(x + 3, y + j, "#e0a060"); P.px(x + 4, y + j, "#b0743a"); P.px(x + 5, y + j, "#b0743a"); P.px(x + 6, y + j, "#6a3a18"); }
    if (f >= 1) { P.rect(x + 2, y + T - 2, 6, 2, "#8a5428"); P.line(x + 3, y + 4, x + 6, y + 7, "#6a3a18"); }
  }
  // the exit ladder and the hatch
  const ex = X(st.exit), ey = Y(st.r - 2), hx = X(st.hatch), hy = Y(st.r);
  const lit = sc.lit;
  for (let j = 0; j < T * 3; j++) { P.px(ex + 2, ey + j, lit ? "#c98a4a" : "#6a5a50"); P.px(ex + 7, ey + j, lit ? "#c98a4a" : "#6a5a50"); P.px(ex + 1, ey + j, lit ? "#7a4a20" : "#3a302c"); }
  for (let j = 2; j < T * 3; j += 4) P.rect(ex + 2, ey + j, 6, 1, lit ? "#f2c98a" : "#7a6a60");
  P.sprite(SPR.hatch.rows, { ...SPR.hatch.pal, M: lit ? "#ffd27a" : "#9a96b8", R: lit ? "#fff0c8" : "#c9c4e0", W: lit ? "#ffb547" : "#8f8aa8" }, hx, hy);
  // the beetle loop route on expert
  if (cave.ring) { const { r0: a, r1: b, c0, c1 } = cave.ring; for (let x = X(c0) + 5; x <= X(c1) + 5; x += 3) { P.px(x, Y(a) + 5, "#ff5a6e"); P.px(x, Y(b) + 5, "#ff5a6e"); } for (let y = Y(a) + 5; y <= Y(b) + 5; y += 3) { P.px(X(c0) + 5, y, "#ff5a6e"); P.px(X(c1) + 5, y, "#ff5a6e"); } }
  // beetles
  const eyes = [];
  for (const tn of cave.tunnels) {
    let at = tn.at, dir = tn.dir;
    if (sc.beetT != null) { const sp = tn.c1 - tn.c0, u = (sc.beetT * 1.6 + (tn.kind === "r" ? 1 : 0)) % (2 * sp), fwd = u < sp; at = fwd ? tn.c0 + u : tn.c1 - (u - sp); dir = fwd ? 1 : -1; }
    const x = Math.round(X(at)), y = Y(tn.r), spr = tn.kind === "r" ? SPR.beetleR : SPR.beetle;
    P.sprite(spr.rows, spr.pal, x, y, { flip: dir < 0 });
    eyes.push([dir < 0 ? x + 1 : x + 8, y + 4, tn.kind === "r" ? "#ff3b3b" : "#ff3fb4"]);
  }
  // the reveal's route, drawn into the ground before the light
  if (sc.reveal && sc.route) {
    const pts = [[1, 6], ...sc.route];
    for (let i = 0; i + 1 < pts.length; i++) P.line(X(pts[i][1]) + 5, Y(pts[i][0]) + 5, X(pts[i + 1][1]) + 5, Y(pts[i + 1][0]) + 5, "#ffd84a");
    for (const [r, c] of sc.gotCells || []) { P.sprite(SPR.nugget.rows, SPR.nugget.pal, X(c) + 1, Y(r) + 2); P.ring(X(c) + 5, Y(r) + 5, 6, "#ffd84a"); }
  }
  // 4. light: ambient + daylight down the shaft + the lamp (radial and a cone ahead) + door and gem lights
  const lampR = L.R * T * (0.35 + 0.65 * sc.lamp) * (sc.crushed ? 0.25 : 1);
  const LX = dgx + 5, LY = sy(dgy) + 2;
  const face = sc.face === "left" ? [-1, 0.15] : sc.face === "up" ? [0, -1] : sc.face === "down" ? [0.2 * sc.dir, 1] : [sc.dir || 1, 0.15];
  const fl = Math.hypot(face[0], face[1]); face[0] /= fl; face[1] /= fl;
  const lights = [];
  if (!sc.crushed) {
    lights.push({ x: LX, y: LY, r: lampR, c: [1.45, 1.2, 0.85] });
    lights.push({ x: LX, y: LY, r: lampR * 1.8, c: [1.35, 1.1, 0.72], cone: face });
  } else { lights.push({ x: LX + 7, y: LY + 7, r: 34, c: [1.3, 0.85, 0.5], cone: [1, 0.15] }); lights.push({ x: LX + 4, y: LY + 6, r: 16, c: [1.0, 0.55, 0.45] }); } // the helmet lamp, on its side
  if (lit) { lights.push({ x: ex + 5, y: ey + 10, r: 34, c: [0.35, 1.1, 0.6] }); lights.push({ x: hx + 5, y: hy + 5, r: 30, c: [1.1, 0.7, 0.3] }); }
  for (const [gx, gy] of gemsAt) lights.push({ x: gx, y: gy, r: 14, c: [0.25, 0.8, 1.0] });
  if (sc.blast) lights.push({ x: X(sc.blast.c) + 5, y: Y(sc.blast.r) + 5, r: 46, c: [1.6, 0.9, 0.4] });
  if (sc.win && sc.route) for (let i = 0; i < sc.route.length; i += 4) { const [r, c] = sc.route[i]; lights.push({ x: X(c) + 5, y: Y(r) + 4, r: 26, c: [1.0, 0.8, 0.45] }); }
  const shaftX = X(cx) + 5;
  if (!sc.reveal) P.light((x, y, o) => {
    const dy = y - hz;
    if (dy < 0) { o[0] = o[1] = o[2] = 1; return; }
    const amb = sc.crushed ? 0.3 : 0.34;
    o[0] = amb * 0.8; o[1] = amb * 0.8; o[2] = amb * 1.25;
    const day = Math.max(0, 1 - dy / 22) * 0.9 + (Math.abs(x - shaftX) < 7 ? Math.max(0, 1 - dy / 60) * 0.55 : 0);
    o[0] += day * 1.0; o[1] += day * 0.85; o[2] += day * 0.95;
    for (const l of lights) {
      const ddx = x - l.x, ddy = y - l.y, d = Math.hypot(ddx, ddy);
      if (d >= l.r) continue;
      let f = (1 - d / l.r); f *= f;
      if (l.cone) { const cs = d < 1 ? 1 : (ddx * l.cone[0] + ddy * l.cone[1]) / d; f *= clamp((cs - 0.55) / 0.3, 0, 1); }
      o[0] += l.c[0] * f; o[1] += l.c[1] * f; o[2] += l.c[2] * f;
    }
  }, 6);
  else P.light((x, y, o) => { o[0] = o[1] = o[2] = 1.05; }, 8);
  // 5. emissive things over the light: glints, gem cores, eyes, door glows, lamp haze, motes, juice particles
  for (const [x, y] of glints) { const dl = Math.hypot(x - LX, y - LY); P.sprite(SPR.nugget.rows, SPR.nugget.pal, x - 1, y - 1, { dark: sc.reveal ? 0 : clamp(0.15 + dl / 160, 0.15, 0.5) }); }
  for (const [x, y, ph] of glints) { const on = ((Math.floor(t * 5) + ph) % 10) < 3 || !sc.t; if (on) { P.px(x, y, "#fffbe0"); P.add(x + 1, y, "#ffd84a", 0.5); P.add(x, y - 1, "#ffd84a", 0.4); } }
  for (const [x, y] of gemsAt) { P.glow(x, y, 9, "#3de6ff", 0.55, 4); P.px(x - 1, y - 2, "#ffffff"); }
  for (const [x, y, c] of eyes) { P.px(x, y, c); P.glow(x, y, 4, c, 0.5, 3); }
  if (lit) { P.glow(ex + 5, ey + 6, 22, "#3dff8a", 0.45, 4); P.glow(hx + 5, hy + 5, 18, "#ffb547", 0.5, 4); P.rect(ex + 3, ey - 3, 4, 3, "#3dff8a"); P.px(ex + 4, ey - 2, "#eaffef"); }
  if (!sc.crushed && !sc.reveal) {
    // a soft beam of lamp haze ahead of the digger, dithered
    for (let k = 4; k < lampR * 1.25; k++) { const bx = LX + face[0] * k, by = LY + face[1] * k, wdt = 1 + k * 0.42; for (let s2 = -wdt; s2 <= wdt; s2++) { const px = bx - face[1] * s2, py = by + face[0] * s2; P.add(px, py, "#ffd9a0", 0.06 * (1 - k / (lampR * 1.25)) * (bay(Math.round(px) & 3, Math.round(py) & 3) < 0.5 ? 1 : 0)); } }
    // motes drifting in the beam
    const rm = rng(4);
    for (let i = 0; i < 22; i++) { const a = rm() * 0.9 - 0.45, dd = 5 + rm() * lampR * 1.1, drift = Math.sin(t * 1.3 + i) * 2; const mx = LX + (face[0] * Math.cos(a) - face[1] * Math.sin(a)) * dd, my = LY + (face[1] * Math.cos(a) + face[0] * Math.sin(a)) * dd + drift; if (rm() < 0.6) P.add(mx, my, "#fff0c0", 0.5); }
  }
  // the digger, over the light, with a rim from its own lamp side and the daylight from above
  if (!sc.crushed) {
    const climbing = sc.face === "up";
    P.sprite(SPR.digger.rows, SPR.digger.pal, dgx, sy(dgy) + (climbing ? Math.round(Math.sin(t * 9)) : 0), { flip: sc.dir < 0, rim: [0, -1], rimCol: "#fff3c0", rimK: 0.45, noRim: "L" });
    P.px(sc.dir < 0 ? dgx + 1 : dgx + 8, sy(dgy) + 1, "#ffffff"); P.glow(sc.dir < 0 ? dgx + 1 : dgx + 8, sy(dgy) + 1, 5, "#fff0b0", 0.6, 3);
  }
  // digging: crumbs spraying from the face being cut
  if (sc.digging) {
    const d = sc.digging, rc = rng(Math.floor(t * 20) + 3), bx = X(d.c) + 5, by = Y(d.r) + 5;
    const pal = strata(d.r * T);
    for (let i = 0; i < 10; i++) { const a = rc() * Math.PI * 2, rr = 2 + rc() * 6; P.px(bx + Math.cos(a) * rr, by + Math.sin(a) * rr * 0.7 + rc() * 2, rc() < 0.4 ? pal[3] : pal[1]); }
  }
  // the wobbling rock: shake marks, trickling grit, the drop line
  if (sc.wobble) {
    const f = sc.wobble, x = X(f.c), y = Y(f.r);
    let land = f.r + 1; while (land + 1 < R && g[land + 1][f.c] === 0) land++;
    for (let yy = y + T + 1; yy < Y(land) + T - 1; yy += 2) P.px(x + 5, yy, "#ff5a6e");
    for (let i = 0; i < 8; i++) { P.px(x + 1 + i, Y(land) + 1, "#ff5a6e"); P.px(x + 1 + i, Y(land) + T - 2, "#ff5a6e"); }
    for (const sx of [-1, 1]) { const bx = sx < 0 ? x - 2 : x + T + 1; P.px(bx, y + 3, "#ffffff"); P.px(bx + sx, y + 4, "#ffffff"); P.px(bx + sx, y + 5, "#ffffff"); P.px(bx, y + 6, "#ffffff"); }
    const rg = rng(Math.floor(t * 30) + 1); for (let i = 0; i < 4; i++) P.px(x + 3 + Math.floor(rg() * 5), y + T + 1 + Math.floor(rg() * 6), "#d8b890");
  }
  if (sc.chips) { const c = sc.chips, bx = X(c.c) + 5, by = Y(c.r) + 2, rc = rng(8); for (let i = 0; i < 9; i++) { const a = -Math.PI * rc(), rr = 2 + c.f * 9 * (0.5 + rc() * 0.5); P.px(bx + Math.cos(a) * rr, by + Math.sin(a) * rr + c.f * c.f * 6, rc() < 0.5 ? "#e0a060" : "#fff0c8"); } }
  // TNT blast (hard): a dithered fireball, a shock ring, flung debris, smoke; loose rocks marked
  if (sc.blast) {
    const bx = X(sc.blast.c) + 5, by = Y(sc.blast.r) + 5, rb = rng(41);
    P.glow(bx, by, 30, "#ff7a2f", 1.0, 5); P.glow(bx, by, 15, "#ffd84a", 1.2, 4); P.glow(bx, by, 6, "#ffffff", 1.4, 3);
    P.ring(bx, by, 19, "#fff0c8"); P.ring(bx, by, 20, "#ffb547", 0.5);
    for (let i = 0; i < 40; i++) { const a = rb() * Math.PI * 2, rr = 8 + rb() * 22; const q = rb(); P.px(bx + Math.cos(a) * rr, by + Math.sin(a) * rr, q < 0.3 ? "#ffffff" : q < 0.6 ? "#ffd84a" : "#c98a58"); if (q > 0.8) P.px(bx + Math.cos(a) * (rr - 1), by + Math.sin(a) * (rr - 1), "#ff7a2f"); }
    for (const lr of sc.loose || []) { const x = X(lr.c), y = Y(lr.r); for (const sx of [-1, 1]) { const ax = sx < 0 ? x - 2 : x + T + 1; P.px(ax, y + 3, "#ffffff"); P.px(ax + sx, y + 4, "#ffffff"); P.px(ax + sx, y + 5, "#ffffff"); P.px(ax, y + 6, "#ffffff"); } }
  }
  // the crush: the rock on the digger, a dust cloud, spilled grey nuggets, a red vignette
  if (sc.crushed) {
    const x = dgx, y = sy(dgy);
    P.sprite(SPR.digger.rows.slice(5), SPR.digger.pal, x, y + 5, { flip: sc.dir < 0, dark: 0.35 });
    P.sprite(SPR.rock.rows, SPR.rock.pal, x, y - 1);
    const rd = rng(13);
    for (let i = 0; i < 90; i++) { const a = Math.PI + rd() * Math.PI, rr = 4 + rd() * 22; P.dpx(x + 5 + Math.cos(a) * rr * 1.5, y + 8 + Math.sin(a) * rr * 0.7, rd() < 0.5 ? "#c8b8a8" : "#8a7a70", 0.8); }
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) P.line(x + 5 + sx * (8 + k * 3), y - 2 - k * 2, x + 5 + sx * (11 + k * 4), y - 5 - k * 3, "#ffffff");
    P.ring(x + 5, y + 6, 13, "#ff5a6e");
    [[-9, 6], [-5, 9], [12, 7], [16, 9], [8, 10]].forEach(([dx, dy]) => P.sprite(SPR.nugget.rows, { ...SPR.nugget.pal, W: "#8a8a8a", Y: "#6e6a60", G: "#55524a", D: "#3a382f" }, x + dx, y + dy));
    P.glow(x + 12, y + 8, 7, "#ffd9a0", 0.35, 3); // the helmet lamp, still flickering on its side
    for (let y2 = 0; y2 < H; y2++) for (let x2 = 0; x2 < W; x2++) { const e = Math.max(Math.abs(x2 / W - 0.5) * 2, Math.abs(y2 / H - 0.5) * 2); if (e > 0.72) P.dpx(x2 - P.sx, y2 - P.sy, "#3a0612", (e - 0.72) * 2.4); }
  }
  // win: a pillar of light up the exit, nuggets and sparks raining, lanterns lit along the way
  if (sc.win) {
    for (let y = 0; y < ey + 30; y++) for (let x = ex - 2; x < ex + 12; x++) { const k = 1 - Math.abs(x - (ex + 5)) / 7; P.add(x, y, "#9affc0", 0.16 * k * (bay(x & 3, y & 3) < k ? 1 : 0.3)); }
    if (sc.route) for (let i = 0; i < sc.route.length; i += 4) { const [r, c] = sc.route[i]; P.rect(X(c) + 4, Y(r) + 1, 3, 3, "#ffd84a"); P.px(X(c) + 5, Y(r), "#5a3a10"); P.glow(X(c) + 5, Y(r) + 2, 6, "#ffb547", 0.5, 3); }
    const rb = rng(77), bx = ex + 5, by = ey - 8;
    for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + (rb() - 0.5) * 2.6, d = 4 + rb() * 34, q = rb(); P.px(bx + Math.cos(a) * d, by + Math.sin(a) * d * 1.1, q < 0.3 ? "#ffffff" : q < 0.7 ? "#ffd84a" : q < 0.85 ? "#3de6ff" : "#ff5ab0"); }
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (rb() - 0.5) * 2.2, d = 8 + rb() * 26; P.sprite(SPR.nugget.rows, SPR.nugget.pal, bx + Math.cos(a) * d - 4, by + Math.sin(a) * d - 3); }
  }
  // the headframe over the shaft: a steel truss with a wheel and a hanging lamp, rim-lit by the sun
  if (hz > 12) {
    const fx = X(cx) + 5, top = hz - 28;
    P.line(fx - 12, hz - 1, fx - 2, top, "#2a2450"); P.line(fx + 12, hz - 1, fx + 2, top, "#2a2450");
    P.line(fx - 11, hz - 1, fx - 1, top, "#5a4a9a"); P.line(fx + 11, hz - 1, fx + 1, top, "#3a3070");
    for (let k = 1; k < 4; k++) { const yy = hz - 1 - k * 7, half = 12 - k * 2.5; P.line(fx - half, yy, fx + half, yy, "#3a3070"); }
    P.ring(fx, top, 4, "#ffd84a"); P.px(fx, top, "#ffd84a");
    P.rect(fx + 14, hz - 9, 9, 8, "#1a1438"); P.rect(fx + 14, hz - 9, 9, 1, "#5a4a9a"); P.rect(fx + 16, hz - 7, 2, 2, "#ffd84a"); P.rect(fx + 20, hz - 7, 2, 2, "#ffd84a");
    P.glow(fx + 18, hz - 6, 10, "#ffb547", 0.35, 3);
    P.line(fx + 5, top + 2, fx + 5, top + 8, "#8a80b0"); P.rect(fx + 4, top + 8, 3, 2, "#ffd84a"); P.glow(fx + 5, top + 9, 9, "#ffd9a0", 0.45, 3);
  }
  // shake
  if (sc.shake) { S.cv.style.left = S.ox + sc.shake[0] * K + "px"; S.cv.style.top = S.oy + sc.shake[1] * K + "px"; }
  P.out(S.cv.getContext("2d"));
  S.geo = { K, x0, cam, X: (c) => S.ox + (x0 + c * T) * K, Y: (r) => S.oy + (r * T - cam) * K, T: T * K, dgx: S.ox + dgx * K, dgy: S.oy + sy(dgy) * K };
  S.wrap.__geo = S.geo;
  return S.wrap;
}

/* ───────── page styles: the control band, the signs, the gauge ───────── */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .pills .pill{padding:0 9px;gap:5px}
  .pill.lvl{color:var(--jz-text);font-weight:800;background:color-mix(in srgb,var(--grp) 30%,rgb(4 6 12 / .7))}
  .pill .hearts{display:inline-flex;gap:2px}
  .gr-band{display:flex;align-items:center;gap:10px;width:100%;height:100%;position:relative}
  .gr-left{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:7px;justify-content:center}
  .gr-tools{display:flex;gap:8px}
  .gr-tool{position:relative;flex:1 1 0;min-width:0;height:60px;border-radius:14px;display:flex;align-items:center;gap:7px;padding:0 8px;
    background:linear-gradient(180deg,#232048,#141230);border:2px solid rgb(255 255 255 / .2);box-shadow:0 4px 0 #05040e,inset 0 1px 0 rgb(255 255 255 / .12)}
  .gr-tool svg{flex:none;image-rendering:pixelated}
  .gr-tool .t{display:flex;flex-direction:column;min-width:0}
  .gr-tool .t b{font-size:15px;line-height:17px;font-weight:900;color:#fff;white-space:nowrap}
  .gr-tool .t span{font-size:12px;line-height:14px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}
  .gr-tool .n{position:absolute;right:6px;top:-8px;min-width:22px;height:22px;border-radius:11px;background:#e2c07a;color:#06080f;font-size:13px;font-weight:900;display:grid;place-items:center;padding:0 5px;box-shadow:0 2px 0 #7a5a20}
  .gr-tool.armed{background:linear-gradient(180deg,#ffd27a,#c98a3a);border-color:#fff0c8;box-shadow:0 2px 0 #6a4410,0 0 18px rgb(255 190 90 / .7)}
  .gr-tool.armed .t b{color:#1a0e04}.gr-tool.armed .t span{color:#3a2408}
  .gr-tool.empty{opacity:.45}
  .gr-hint{font-size:13px;line-height:16px;font-weight:700;color:rgb(255 255 255 / .88)}
  .gr-hint b{color:var(--jz-gold);font-weight:800}
  .gr-ch{display:flex;align-items:center;gap:8px;height:48px;border-radius:12px;padding:0 10px;background:rgb(4 6 12 / .72);border:2px solid}
  .gr-ch svg{flex:none}
  .gr-ch .t{display:flex;flex-direction:column;min-width:0;flex:1 1 auto}
  .gr-ch .t b{font-size:16px;line-height:18px;font-weight:900;white-space:nowrap}
  .gr-ch .t span{font-size:12px;line-height:14px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}
  .gr-ch.ex{border-color:#3dff8a}.gr-ch.ex b{color:#3dff8a}
  .gr-ch.dp{border-color:#ffb547}.gr-ch.dp b{color:#ffb547}
  .gr-pad{position:relative;flex:none;width:150px;height:150px}
  .gr-pad .k{position:absolute;width:50px;height:50px;border-radius:13px;display:grid;place-items:center;
    background:linear-gradient(180deg,#2a2656,#17143a);border:2px solid rgb(255 255 255 / .26);box-shadow:0 4px 0 #05040e,inset 0 1px 0 rgb(255 255 255 / .14);color:#eef2ff}
  .gr-pad .k.on{background:linear-gradient(180deg,#ffe7a8,#e2c07a);border-color:#fff3cf;color:#06080f;box-shadow:0 1px 0 #7a5a20,0 0 16px rgb(226 192 122 / .7);transform:translateY(3px)}
  .gr-pad .k.ex{border-color:#3dff8a;border-width:3px;box-shadow:0 4px 0 #05040e,0 0 14px rgb(61 255 138 / .55)}
  .gr-pad .k.dp{border-color:#ffb547;border-width:3px;box-shadow:0 4px 0 #05040e,0 0 14px rgb(255 181 71 / .55)}
  .gr-pad .hub{position:absolute;left:52px;top:52px;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#3a3478,#120f2c);border:2px solid rgb(61 230 255 / .35)}
  .gr-thumb{position:absolute;pointer-events:none;z-index:3}
  .gr-sign{position:absolute;z-index:5;border-radius:14px;padding:8px 10px 9px;background:rgb(6 4 14 / .93);border:2.5px solid;display:flex;flex-direction:column;gap:3px;box-shadow:0 0 22px var(--gl),0 6px 18px rgb(0 0 0 / .6)}
  .gr-sign .k{font-family:"Press Start 2P",monospace;font-size:14px;line-height:18px;color:var(--gl)}
  .gr-sign .l1{font-size:15px;line-height:18px;font-weight:900;color:#fff;white-space:nowrap}
  .gr-sign .l2{font-size:13px;line-height:16px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}
  .gr-or{position:absolute;z-index:6;width:34px;height:34px;border-radius:50%;background:#06040e;border:2px solid rgb(255 255 255 / .5);display:grid;place-items:center;font-size:13px;font-weight:900;color:#fff;transform:translate(-50%,-50%)}
  .gr-banner{position:absolute;z-index:5;left:50%;transform:translate(-50%,-50%);font-family:"Press Start 2P",monospace;font-size:15px;color:#3dff8a;text-shadow:0 0 10px rgb(61 255 138 / .7),0 3px 0 #04140a;white-space:nowrap}
  .gr-tag{position:absolute;z-index:4;transform:translate(-50%,-100%);font-family:"Press Start 2P",monospace;font-size:10px;line-height:12px;padding:4px 6px;border-radius:4px;background:rgb(6 4 14 / .88);border:1.5px solid;white-space:nowrap}
  `;
  document.head.append(css);
})();
const heart = (on) => s("svg", { width: 14, height: 13, viewBox: "0 0 7 6", "shape-rendering": "crispEdges" },
  s("path", { d: "M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z", fill: on ? "#ff5a6e" : "rgb(255 255 255 / 0.2)" }), on ? s("rect", { x: 1, y: 1, width: 1, height: 1, fill: "#ffd0d6" }) : null);
// pixel icons for the tool keys, drawn as 1-unit rects
function pxIcon(rows, pal, k) {
  const sv = s("svg", { width: rows[0].length * k, height: rows.length * k, viewBox: `0 0 ${rows[0].length} ${rows.length}`, "shape-rendering": "crispEdges" });
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== ".") sv.append(s("rect", { x, y, width: 1, height: 1, fill: pal[ch] })); }));
  return sv;
}
const PROP_ICON = ["hhhhhhhh", "HHHHHHHH", "..wBBb..", "..wBBb..", "..wBBb..", "..wBBb..", "..wBBb..", ".FFFFFF."];
const PROP_PAL = { h: "#e0a060", H: "#b0743a", w: "#e0a060", B: "#b0743a", b: "#6a3a18", F: "#8a5428" };
const arrowSvg = (dir, c) => s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("path", { d: dir < 0 ? "M14 4 7 11l7 7" : "M8 4l7 7-7 7", fill: "none", stroke: c, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
const chev = (rot) => s("svg", { width: 22, height: 22, viewBox: "0 0 22 22", style: `transform:rotate(${rot}deg)` }, s("path", { d: "M5 14l6-6 6 6", fill: "none", stroke: "currentColor", "stroke-width": 3.6, "stroke-linecap": "round", "stroke-linejoin": "round" }));
// the right-thumb pad: four 50 px keys on a plus (150 px box)
function dpad(press, choice) {
  const pad = h("div", { class: "gr-pad" }, h("div", { class: "hub" }));
  const key = (dir, l, tp, rot) => pad.append(h("div", { class: "k" + (press === dir ? " on" : "") + (choice && dir === "left" ? " ex" : "") + (choice && dir === "right" ? " dp" : ""), style: { left: l + "px", top: tp + "px" } }, chev(rot)));
  key("up", 50, 0, 0); key("down", 50, 100, 180); key("left", 0, 50, -90); key("right", 100, 50, 90);
  return pad;
}
// a ghost right thumb resting on the pad, with its reach ring (start only)
function ghostThumb() {
  return s("svg", { class: "gr-thumb", width: 150, height: 150, viewBox: "0 0 150 150", style: "right:12px;top:0" },
    s("circle", { cx: 75, cy: 75, r: 72, fill: "none", stroke: "rgb(255 255 255 / 0.35)", "stroke-width": 1.5, "stroke-dasharray": "5 5" }),
    s("path", { d: "M84 92c10-8 26-10 36 0l26 30v30H96L80 120c-6-10-4-22 4-28z", fill: "rgb(255 220 190 / 0.22)", stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 1.5 }),
    s("ellipse", { cx: 92, cy: 102, rx: 11, ry: 14, fill: "rgb(255 255 255 / 0.18)", transform: "rotate(-35 92 102)" }));
}
const LAMP_SECS = 90;

page({
  kind: "arcade",
  grp: "retro",
  bodyClass: "retro",
  motif: '<path d="M6 23 17 12" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M8 7c5-3 11-2 15 3" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M18 18.5l4.5-2 4 2.6-.8 5.4h-6.4l-2.8-2.8z" fill="currentColor"/>',
  render(state, t) {
    const sc = scene(state, t);
    const L = sc.L, fin = state === "win" || state === "loss";
    const choice = sc.choice || 0;
    if (state === "reveal") {
      return {
        name: "Gold Rush",
        reveal: {
          score: 194, title: "24 gems out", sub: "3 depths, banked", mode: "Practice · Normal",
          left: "No life lost · 1 prop", right: "Banked at depth 3",
          board: (w, hgt) => worldNode(w, hgt, sc),
        },
      };
    }
    const secs = Math.ceil(sc.lamp * LAMP_SECS);
    const band = fin ? 0 : innerHeight < 760 ? 156 : 166;
    const hearts = h("span", { class: "hearts" }, [0, 1, 2].map((i) => heart(i < sc.lives)));
    const p = {
      name: "Gold Rush",
      score: sc.score,
      timer: sc.lamp,
      secs: secs <= 10 ? secs : null,
      band,
      finish: fin ? state : null,
      pills: [
        ["Gems", `${sc.got}/${L.quota}`, sc.got >= L.quota ? "good" : "acc"],
        [state === "loss" ? "Lost" : "Pack", String(sc.pack), state === "loss" ? "bad" : choice ? "gold" : "", state === "loss" ? "bad" : choice ? "gold" : ""],
        ["Depth", `${sc.depth}/3`, "acc"],
        "sp",
        [LV_TAG[sc.lvKey], null, "", "lvl"],
      ],
      world: (w, hgt) => worldNode(w, hgt, sc),
      controls(bandEl, bw, bh) {
        bandEl.style.padding = "0 12px 8px";
        const row = h("div", { class: "gr-band" });
        const left = h("div", { class: "gr-left" });
        if (choice > 0.5) {
          left.append(
            h("div", { class: "gr-ch ex" }, arrowSvg(-1, "#3dff8a"), h("div", { class: "t" }, h("b", {}, "Exit"), h("span", { "data-fit": "10" }, `bank ${sc.pack} gems`))),
            h("div", { class: "gr-ch dp" }, h("div", { class: "t" }, h("b", {}, "Deeper"), h("span", { "data-fit": "10" }, "gems ×1.5, more rocks")), arrowSvg(1, "#ffb547")));
        } else {
          const tool = (k, icon, name, line, n) => h("div", { class: "gr-tool" + (sc.armed === k ? " armed" : "") + (n ? "" : " empty") }, icon, h("div", { class: "t" }, h("b", {}, name), h("span", {}, line)), h("div", { class: "n" }, "×" + n));
          left.append(h("div", { class: "gr-tools" },
            tool("prop", pxIcon(PROP_ICON, PROP_PAL, 3), "Prop", sc.armed === "prop" ? "armed" : "brace", sc.tools.prop),
            tool("tnt", pxIcon(SPR.tnt.rows, SPR.tnt.pal, 3.4), "TNT", "3×3", sc.tools.tnt)));
          const lines = {
            start: [["Move into dirt ", "to dig", ""], ["Tap a tool, then move", null, ""]],
            "play-a": [["Shaking rock: ", "PROP", " armed"], ["it goes in as you step off", null, ""]],
            hard: [["TNT cleared 3×3: ", "gems freed", ""], ["the shake loosened a rock", null, ""]],
          }[sc.state] || [["Move into dirt ", "to dig", ""], ["Hold a key to keep going", null, ""]];
          for (const [a, b, c] of lines) left.append(h("div", { class: "gr-hint", "data-fit": "10" }, a, b ? h("b", {}, b) : null, c));
        }
        row.append(left, dpad(sc.press, choice > 0.5));
        if (state === "start") row.append(ghostThumb());
        bandEl.append(row);
      },
      overlay(field, w, hgt) {
        const g = field.querySelector(".art").__geo;
        // the hearts sit in the world's corner under the pills
        field.append(h("div", { style: { position: "absolute", left: "10px", top: "46px", zIndex: 4, display: "flex", gap: "3px", padding: "4px 6px", borderRadius: "8px", background: "rgb(4 6 12 / .55)" } }, hearts));
        for (const j of sc.juice || []) field.append(h("div", { class: "juice", style: { left: g.X(j.c) + "px", top: g.Y(j.r) + "px", color: j.col, fontFamily: PX, fontSize: j.word.length > 4 ? "11px" : "12px", textShadow: "0 2px 0 #000" } }, j.word));
        if (sc.banner) field.append(h("div", { class: "gr-banner", style: { top: "24%", opacity: String(Math.min(1, (1 - sc.banner.f) * 3)) } }, sc.banner.word));
        const st = sc.cave.st;
        if (!sc.lit && !fin) {
          const ty = g.Y(st.r) + g.T * 0.5;
          if (ty > 60 && ty < hgt - 20) field.append(h("div", { class: "gr-tag", style: { left: g.X(sc.cave.cx) + g.T / 2 + "px", top: ty + 12 + "px", color: "#b5c6dd", borderColor: "#8f9bbf" } }, "LOCKED"));
        }
        if (sc.state === "hard") field.append(h("div", { class: "gr-tag", style: { left: g.X(sc.cave.cx + 2) + g.T / 2 + "px", top: g.Y(5) - g.T * 1.0 - 8 + "px", color: "#ffd84a", borderColor: "#ffb547" } }, "BOOM"));
        if (sc.state === "play-a") field.append(h("div", { class: "gr-tag", style: { left: g.X(ROCK.c) + g.T / 2 + "px", top: g.Y(ROCK.r) - g.T * 0.9 + "px", color: "#ff5a6e", borderColor: "#ff5a6e" } }, "LOOSE"));
        if (state === "win") field.append(h("div", { class: "gr-tag", style: { left: g.X(st.exit) + g.T / 2 + "px", top: g.Y(st.r - 2) - 6 + "px", color: "#3dff8a", borderColor: "#3dff8a" } }, "OUT"));
        // depth gauge: one segment per row, the camera window lit, the digger marked
        const R = sc.L.rows, seg = 4, gh = R * seg, gx = w - 22, gy = 52;
        const gv = svgEl(24, gh + 30, "", s("rect", { x: 1, y: 1, width: 22, height: gh + 28, rx: 6, fill: "rgb(4 3 10 / 0.66)", stroke: "rgb(255 255 255 / 0.16)" }));
        const w0 = g.cam / T, w1 = (g.cam + hgt / g.K) / T;
        for (let r = 0; r < R; r++) gv.append(s("rect", { x: 7, y: 6 + r * seg, width: 10, height: seg - 1, fill: r + 1 > w0 && r < w1 ? "#3de6ff" : "rgb(255 255 255 / 0.18)", "shape-rendering": "crispEdges" }));
        gv.append(s("rect", { x: 3, y: 6 + Math.round(sc.dr) * seg, width: 18, height: 3, fill: "#ffd84a", "shape-rendering": "crispEdges" }));
        gv.append(s("text", { x: 12, y: gh + 22, "text-anchor": "middle", "font-size": 10, fill: "#b5c6dd", style: `font-family:${PX}` }, String(R)));
        gv.setAttribute("style", `position:absolute;left:${gx}px;top:${gy}px;z-index:3`);
        field.append(gv);
        if (choice > 0) {
          const sw = Math.floor((w - 34) / 2), bottom = g.Y(st.r - 2) - 16;
          const sign = (lft, c, key, l1, l2) => h("div", { class: "gr-sign", style: { [lft ? "left" : "right"]: "10px", width: sw + "px", bottom: hgt - bottom + "px", borderColor: c, "--gl": c, opacity: String(choice) } },
            h("div", { class: "k" }, key), h("div", { class: "l1", "data-fit": "11" }, l1), h("div", { class: "l2", "data-fit": "10" }, l2));
          const a = sign(true, "#3dff8a", "EXIT", `Bank ${sc.pack} gems now`, "safe: they score");
          const b = sign(false, "#ffb547", "DEEPER", "Depth 3: gems ×1.5", "more rocks, pack at risk");
          field.append(a, b);
          const sh = a.getBoundingClientRect().height;
          field.append(h("div", { class: "gr-or", style: { left: w / 2 + "px", top: bottom - sh / 2 + "px", opacity: String(choice) } }, "OR"));
          const ax = 10 + sw / 2, bx = w - 10 - sw / 2;
          const exx = g.X(st.exit) + g.T / 2, eyy = g.Y(st.r - 2) - 2, hxx = g.X(st.hatch) + g.T / 2, hyy = g.Y(st.r) - 2;
          const pv = svgEl(w, hgt, "",
            s("path", { d: `M${ax} ${bottom + 2}C${ax} ${bottom + 10} ${exx} ${eyy - 10} ${exx} ${eyy - 4}`, fill: "none", stroke: "#3dff8a", "stroke-width": 3, "stroke-linecap": "round" }),
            s("path", { d: `M${exx - 6} ${eyy - 9}l6 7 6 -7`, fill: "none", stroke: "#3dff8a", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }),
            s("path", { d: `M${bx} ${bottom + 2}C${bx} ${bottom + 30} ${hxx} ${hyy - 30} ${hxx} ${hyy - 4}`, fill: "none", stroke: "#ffb547", "stroke-width": 3, "stroke-linecap": "round" }),
            s("path", { d: `M${hxx - 6} ${hyy - 9}l6 7 6 -7`, fill: "none", stroke: "#ffb547", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
          pv.setAttribute("style", `position:absolute;inset:0;z-index:4;pointer-events:none;opacity:${choice}`);
          field.append(pv);
        }
      },
    };
    if (state === "win") p.run = { win: true, title: "Out with 24 gems", sub: "three depths, no life lost", score: "194", y: 0.2 };
    if (state === "loss") p.run = { win: false, title: "Crushed", sub: "pack of 14 lost", score: "10", y: 0.2 };
    return p;
  },
});
