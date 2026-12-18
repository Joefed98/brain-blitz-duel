// title: Gold Rush (mockup)
// captions: {"start": "Surface to bedrock: the d-pad sits in its own band under the cave, the exit and hatch still locked.", "play-a": "Depth 2: the digger just dug under a rock. It wobbles one beat first, with its drop marked: step clear.", "play-b": "Quota met at the exit: two big signs, Exit (bank 16 gems now) or Deeper (gems x1.5, more rocks), matched on the pad.", "win": "Up the ladder with the pack: a shower of nuggets in the cave and the plaque.", "loss": "Crushed with 7 s of lamp left (red countdown): the pack of 14 is lost, only the dig scores.", "reveal": "Reveal: score at the top, the whole cave with the route, the 8 nuggets and where the run banked.", "easy": "Easy: 10 x 14 cave, 8 rocks, no beetles, a long lamp.", "normal": "Normal: 12 x 18 cave, 14 rocks, 2 beetles, a medium lamp.", "hard": "Hard: 12 x 22 cave, 22 rocks, 3 beetles, a short lamp.", "expert": "Expert: 12 x 26 cave, 30 rocks, 4 beetles, one chases a loop.", "clip": "Clip: dig down, a rock wobbles then drops behind the digger, the quota opens the exit, then the choice."}
// Gold Rush: the Retro frame. A pixel cave on a tile grid (neon cyan cuts, lit dirt, round rocks, gold nuggets), a camera window that
// follows the digger, a lamp whose light shrinks as it runs low (the header ring is the lamp), and a d-pad in its own band. Text inside the world is Press Start 2P.
const PX = '"Press Start 2P", monospace';
const LV = {
  easy: { cols: 10, rows: 14, rocks: 8, beet: 0, R: 7.2, quota: 6, seed: 101 },
  normal: { cols: 12, rows: 18, rocks: 14, beet: 2, R: 5.6, quota: 8, seed: 202 },
  hard: { cols: 12, rows: 22, rocks: 22, beet: 3, R: 4.5, quota: 10, seed: 303 },
  expert: { cols: 12, rows: 26, rocks: 30, beet: 4, R: 3.7, quota: 12, seed: 404, loop: true },
};
const LV_TAG = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };

/* ───────── the sprites: 10 x 10 pixel bitmaps ───────── */
function bmp(id, rows, pal) {
  const g = s("symbol", { id, viewBox: "0 0 10 10", "shape-rendering": "crispEdges" });
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") { x++; continue; }
      let x2 = x;
      while (x2 < row.length && row[x2] === ch) x2++;
      g.append(s("rect", { x, y, width: x2 - x, height: 1, fill: pal[ch] }));
      x = x2;
    }
  });
  return g;
}
function dirtSym(id, seed, base, hi, lo) {
  const r = rng(seed);
  const g = s("symbol", { id, viewBox: "0 0 10 10", "shape-rendering": "crispEdges" });
  g.append(s("rect", { width: 10, height: 10, fill: base }), s("rect", { width: 10, height: 1, fill: hi }),
    s("rect", { y: 1, width: 10, height: 1, fill: "rgb(255 190 130 / 0.16)" }),
    s("rect", { y: 9, width: 10, height: 1, fill: lo }), s("rect", { x: 9, y: 1, width: 1, height: 8, fill: "rgb(0 0 0 / 0.22)" }),
    s("rect", { x: 0, y: 1, width: 1, height: 8, fill: "rgb(255 200 150 / 0.10)" }));
  const cols = ["#4f2a1e", "#8e5538", "#a96c43", "#3b1d16", "#5d3324"];
  for (let i = 0; i < 9; i++) g.append(s("rect", { x: 1 + Math.floor(r() * 7), y: 2 + Math.floor(r() * 6), width: r() < 0.4 ? 2 : 1, height: 1, fill: cols[Math.floor(r() * cols.length)] }));
  return g;
}
const SPRITES = () => [
  dirtSym("dirt0", 3, "#7a4430", "#b0714a", "#43221a"),
  dirtSym("dirt1", 8, "#774230", "#ab6c47", "#43221a"),
  dirtSym("dirt2", 15, "#7e4833", "#b57852", "#43221a"),
  bmp("rock", [
    "..oooooo..", ".oHHhhbbo.", "oHhhbbbbso", "ohhbbbbbso", "obbbbbbsso", "obbbbbssdo", "obbbssdddo", ".osssdddo.", "..oddddo..", "...oooo...",
  ], { o: "#1a1430", H: "#ffffff", h: "#e4e0f6", b: "#a9a3cc", s: "#7a73a0", d: "#5a5380" }),
  bmp("nugget", [
    "..........", "....oooo..", "..oooWWYo.", ".oWWYYYYYo", ".oWYYYYGGo", "oYYYYYGGGo", "oYYYYGGGGo", ".oYGGGGGo.", "..ooGGGoo.", "....oooo..",
  ], { o: "#5a3d0c", W: "#fff6c2", Y: "#f6cf4e", G: "#c48a1c" }),
  bmp("gem", [
    "..oooooo..", ".oWwccCCo.", "oWwwccCCdo", "oooooooooo", ".owwcCCdo.", "..owcCdo..", "...owCdo..", "....oCo...", ".....o....", "..........",
  ], { o: "#0a3f5c", W: "#ffffff", w: "#c4f8ff", c: "#22e4ff", C: "#12a8d6", d: "#0b6c9e" }),
  bmp("digger", [
    "...hhhh...", "..hHHhhhL.", "..hhhhhhh.", "..ssssess.", "...ssssss.", "..ooooooop", ".ooOooOopp", ".ooOooOok.", "..oo..oo..", "..bb..bb..",
  ], { h: "#ffd23f", H: "#fff3a0", L: "#ffffff", s: "#f2b98d", e: "#1a1426", o: "#ff7a2f", O: "#c4501a", p: "#d3dbf0", k: "#8a5a32", b: "#2b2140" }),
  bmp("beetle", [
    "..........", "...oooo...", "..owwmmo..", ".owwmmmmoo", "owmmmmmMoe", "ommmmmMMoo", ".ommMMMMo.", "..oooooo..", ".l.l..l.l.", "l.l.l.l.l.",
  ], { o: "#2a1038", w: "#ffa6e6", m: "#ff3fb4", M: "#a3126f", e: "#ffffff", l: "#2a1038" }),
  bmp("beetleR", [
    "..........", "...oooo...", "..owwmmo..", ".owwmmmmoo", "owmmmmmMoe", "ommmmmMMoo", ".ommMMMMo.", "..oooooo..", ".l.l..l.l.", "l.l.l.l.l.",
  ], { o: "#2a0a10", w: "#ff9a8a", m: "#ff3b3b", M: "#8f0f1c", e: "#ffffff", l: "#2a0a10" }),
];

/* ───────── the cave ───────── */
function buildCave(L) {
  const r = rng(L.seed), C = L.cols, R = L.rows, cx = C >> 1;
  const g = Array.from({ length: R }, () => Array(C).fill(1));
  const st = { r: R - 3, exit: cx - 2, hatch: cx + 2 };
  for (let c = cx - 3; c <= cx + 3; c++) g[st.r][c] = 0;
  g[st.r - 1][st.exit] = 0; g[st.r - 2][st.exit] = 0;
  g[0][cx] = 0;
  for (let c = cx - 1; c <= cx + 1; c++) g[1][c] = 0;
  // beetle tunnels sit in the side blocks, away from the middle where the digger works
  const tunnels = [];
  const nStraight = L.loop ? L.beet - 1 : L.beet;
  for (let b = 0; b < nStraight; b++) {
    const row = 5 + Math.round((b * (R - 12)) / Math.max(1, nStraight - 0.4)) + (b === 0 ? 0 : 0);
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
  // rocks rest on dirt; nuggets are buried in it
  let placed = 0;
  for (let tries = 0; placed < L.rocks && tries < 4000; tries++) {
    const rr = 3 + Math.floor(r() * (R - 7)), cc = Math.floor(r() * C);
    if (g[rr][cc] !== 1 || g[rr + 1][cc] !== 1 || g[rr - 1][cc] === 0 && false) continue;
    if (Math.abs(cc - cx) <= 1 && rr < R - 5) continue; // keep the middle free for the digger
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
// dig a route: waypoints [r, c]; nuggets are placed along it (want of them) and "collected" (the cells go dark)
function dig(cave, pts, want, extra = {}) {
  const { g, cx } = cave, cells = [];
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

/* ───────── scenes, one per state ───────── */
function scene(state, t) {
  if (state === "clip") return clipScene(t, state);
  if (state === "play-a") return clipScene(2.5, state);
  if (state === "play-b") return clipScene(8, state);
  const lvKey = isLevel(state) ? state : "normal";
  const L = LV[lvKey], cave = buildCave(L), cx = cave.cx, st = cave.st;
  const sc = { L, lvKey, cave, state, lamp: 1, depth: 1, lives: 3, got: 0, pack: 0, faller: null, dir: 1, dr: 1, dc: cx, lit: false, pad: "", press: "", fx: null, score: 0, progress: 0.05, spill: [], crushed: false };
  if (state === "start") {
    sc.lamp = 1; sc.score = 0; sc.progress = 0.02;
  } else if (state === "play-a") {
    cave.g[7][6] = 2; // the rock that comes loose
    const d = dig(cave, [[1, 6], [4, 6], [4, 5], [7, 5], [7, 6], [11, 6]], 4);
    sc.faller = { r: 7.55, c: 6 };
    cave.g[7][6] = 0;
    sc.dr = 11; sc.dc = 6; sc.got = 4; sc.pack = 4; sc.lamp = 0.78; sc.score = 46; sc.progress = 0.22; sc.press = "down"; sc.dir = 1; sc.fx = { word: "+10", r: 8.6, c: 5, col: "#f6cf4e" };
    sc.trail = d.cells;
  } else if (state === "play-b") {
    dig(cave, [[1, 6], [5, 6], [5, 5], [9, 5], [9, 7], [13, 7], [13, 6], [15, 6]], 8);
    sc.depth = 2; sc.lit = true; sc.dr = st.r; sc.dc = cx; sc.got = 8; sc.pack = 16; sc.lives = 2; sc.lamp = 0.34; sc.score = 118; sc.progress = 0.58; sc.dir = 1;
  } else if (state === "win" || state === "reveal") {
    const d = dig(cave, [[1, 6], [5, 6], [5, 5], [9, 5], [9, 7], [13, 7], [13, 6], [15, 6], [15, 4]], 8);
    sc.route = d.cells; sc.gotCells = d.got; sc.reveal = state === "reveal";
    sc.depth = 3; sc.lit = true; sc.dr = st.r - 1; sc.dc = st.exit; sc.got = 8; sc.pack = 24; sc.lamp = 0.2; sc.score = 194; sc.progress = 1; sc.dir = 1;
    sc.fx = sc.reveal ? null : { burst: true };
    if (sc.reveal) { sc.dr = st.r; sc.dc = st.exit; sc.lamp = 1; }
  } else if (state === "loss") {
    cave.g[7][6] = 0;
    dig(cave, [[1, 6], [4, 6], [4, 5], [7, 5], [7, 6], [11, 6]], 6);
    sc.depth = 2; sc.lives = 0; sc.dr = 11; sc.dc = 6; sc.got = 6; sc.pack = 14; sc.lamp = 0.07; sc.score = 10; sc.progress = 0.4; sc.crushed = true;
    sc.faller = { r: 11, c: 6, landed: true };
    sc.spill = [[-1.5, -0.4], [-0.9, -1.0], [1.4, -0.7], [0.5, -1.3], [2, -0.2]];
  } else {
    const dr = 3;
    const d = dig(cave, [[1, cx], [dr, cx]], 0);
    sc.dr = dr; sc.dc = cx; sc.got = 1; sc.pack = 1; sc.lamp = lvKey === "easy" ? 1 : lvKey === "normal" ? 0.9 : lvKey === "hard" ? 0.82 : 0.74; sc.score = 12; sc.progress = 0.04;
    sc.trail = d.cells; sc.press = "down";
  }
  settle(cave, sc.faller);
  return sc;
}
// rocks fall to rest on anything below them, so no rock hangs over a dug tunnel
function settle(cave, faller) {
  for (let r = cave.R - 2; r >= 0; r--) for (let c = 0; c < cave.C; c++) {
    if (cave.g[r][c] !== 2) continue;
    let rr = r;
    while (rr + 1 < cave.R && cave.g[rr + 1][c] === 0 && !(faller && faller.c === c && faller.r >= rr)) rr++;
    if (rr !== r) { cave.g[r][c] = 0; cave.g[rr][c] = 2; }
  }
}

/* ───────── the clip: one real stretch of depth 2, deterministic in t (0..8 s) ─────────
   The digger runs a 20-cell route at 0.3 s a cell. At (6, 8) it digs out the cell under a rock: the rock wobbles for one
   beat (0.55 s), the digger steps clear, the rock drops into the cell it just left. The fourth nugget opens the exit, the
   blue gem is a bonus, and at 6.2 s the digger stands between the exit and the hatch: the choice. Play 1 is t = 2.5 and
   Play 2 is t = 8 of this same run. */
const ROUTE = [[1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [6, 7], [6, 8], [6, 9], [7, 9], [8, 9], [8, 8], [8, 7], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [15, 6]];
const STEP = 0.3, T0 = 0.2, ROCK = { r: 5, c: 8 }, WOB = [2.3, 2.85], FALL = [2.85, 3.1];
function clipScene(t, state) {
  const L = LV.normal, cave = buildCave(L);
  settle(cave);
  const sc = { L, lvKey: "normal", cave, state, lamp: 0.5 - 0.14 * clamp(t / 8, 0, 1), depth: 2, lives: 3, got: 4, pack: 12, faller: null, dir: 1, dr: 1, dc: 6, lit: false, press: "", fx: null, score: 74, spill: [], crushed: false, juice: [] };
  const k = clamp((t - T0) / STEP, 0, ROUTE.length - 1), ki = Math.floor(k), kf = k - ki;
  const a = ROUTE[ki], b = ROUTE[Math.min(ROUTE.length - 1, ki + 1)];
  sc.dr = lerp(a[0], b[0], kf); sc.dc = lerp(a[1], b[1], kf);
  if (b[1] !== a[1]) sc.dir = Math.sign(b[1] - a[1]); else sc.dir = ki >= 11 && ki < 13 ? -1 : 1;
  sc.press = k >= ROUTE.length - 1 ? "" : b[1] > a[1] ? "right" : b[1] < a[1] ? "left" : "down";
  // carve what has been reached (a cell opens as the digger is 40 % into it); collect what it held
  for (let i = 1; i < ROUTE.length; i++) {
    const reach = i <= ki || (i === ki + 1 && kf >= 0.4);
    if (!reach) continue;
    const [r, c] = ROUTE[i], was = cave.g[r][c];
    const tHit = T0 + (i - 0.6) * STEP;
    if (was === 3) { sc.got++; sc.pack++; sc.score += 10; if (t - tHit < 0.7) sc.juice.push({ word: "+10", r: r - 0.3 - (t - tHit) * 1.2, c, col: "#f6cf4e" }); }
    if (was === 4) { sc.score += 25; if (t - tHit < 0.9) sc.juice.push({ word: "+25 gem", r: r - 0.3 - (t - tHit) * 1.0, c: c + 1.3, col: "#7ff0ff" }); }
    cave.g[r][c] = 0;
  }
  sc.lit = sc.got >= L.quota;
  // the rock over (6, 8): sits, wobbles one beat, drops, lands
  if (t >= WOB[0] && t < FALL[0]) {
    cave.g[ROCK.r][ROCK.c] = 0;
    sc.wobble = { r: ROCK.r, c: ROCK.c, a: state === "play-a" ? -8 : Math.sin((t - WOB[0]) * 38) * 8 * (0.6 + 0.4 * (t - WOB[0]) / 0.55), land: ROCK.r + 1 };
  } else if (t >= FALL[0] && t < FALL[1]) {
    cave.g[ROCK.r][ROCK.c] = 0;
    const f = clamp((t - FALL[0]) / (FALL[1] - FALL[0]), 0, 1);
    sc.faller = { r: ROCK.r + f * f, c: ROCK.c };
  } else if (t >= FALL[1]) {
    cave.g[ROCK.r][ROCK.c] = 0; cave.g[ROCK.r + 1][ROCK.c] = 2;
    if (t < FALL[1] + 0.45) sc.dust = { r: ROCK.r + 1, c: ROCK.c, f: (t - FALL[1]) / 0.45 };
  }
  if (t >= 3.65 && t < 4.85) sc.banner = { word: "EXIT OPEN", f: (t - 3.65) / 1.2 };
  sc.choice = clamp((t - 6.1) / 0.4, 0, 1);
  if (state === "play-b") sc.choice = 1;
  sc.beetT = t;
  return sc;
}

/* ───────── drawing ───────── */
let UID = 0;
function glowFilter(id, sd) {
  return s("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: sd }));
}
function headframe(svg, xc, hz, hh) {
  const k = hh / 70, fx = "url(#gl2)";
  const g = s("g", { transform: `translate(${xc} ${hz}) scale(${k})` });
  const legs = "M-34 0 L-6 -62 L6 -62 L34 0";
  g.append(
    s("path", { d: legs, fill: "none", stroke: "#22e4ff", "stroke-width": 5 / k, opacity: 0.5, filter: fx }),
    s("rect", { x: 34, y: -26, width: 30, height: 26, fill: "#0d1233", stroke: "#22e4ff", "stroke-width": 2.5 }),
    s("rect", { x: 41, y: -18, width: 8, height: 8, fill: "#ffd23f" }),
    s("path", { d: legs, fill: "#0b0f2b", stroke: "#22e4ff", "stroke-width": 3, "stroke-linejoin": "round" }),
    s("path", { d: "M-24 -26 L24 -26 M-15 -46 L15 -46", stroke: "#22e4ff", "stroke-width": 2.2, opacity: 0.8 }),
    s("circle", { cx: 0, cy: -62, r: 11, fill: "#0b0f2b", stroke: "#ffd23f", "stroke-width": 3 }),
    s("circle", { cx: 0, cy: -62, r: 3.5, fill: "#ffd23f" }),
  );
  svg.append(g);
}
function worldSvg(w, h, sc) {
  const { L, cave } = sc, C = L.cols, R = L.rows, cx = cave.cx, g = cave.g, st = cave.st;
  const T = sc.reveal ? Math.floor(Math.min(w / C, (h - 24) / R)) : Math.floor(w / C), x0 = Math.floor((w - T * C) / 2), B = Math.round(4.2 * T);
  const camMax = R * T + Math.round(0.6 * T) - h, camMin = -3 * T;
  const want = (sc.dr + 0.5) * T - 0.4 * h;
  const cam = sc.reveal ? -Math.round((h - R * T) * 0.62) : Math.round(Math.min(camMax, Math.max(camMin, want)));
  const px = (c) => x0 + c * T, py = (r) => Math.round(r * T - cam);
  const svg = svgEl(w, h, "art");
  const fin = sc.state === "win" ? "win" : sc.state === "loss" ? "loss" : "";
  // defs
  const defs = s("defs", {});
  SPRITES().forEach((n) => defs.append(n));
  const hz = -cam;
  defs.append(
    glowFilter("gl2", 3), glowFilter("gl6", 7),
    s("linearGradient", { id: "sky", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 0, y2: Math.max(40, hz) },
      s("stop", { offset: 0, "stop-color": "#04030c" }), s("stop", { offset: 0.65, "stop-color": "#1a0d3a" }), s("stop", { offset: 1, "stop-color": "#4a1a6a" })),
    s("pattern", { id: "tgrid", width: T, height: T, patternUnits: "userSpaceOnUse", x: x0, y: -cam },
      s("path", { d: `M0 0.5H${T}M0.5 0V${T}`, stroke: "rgb(34 228 255 / 0.10)", "stroke-width": 1, fill: "none" })),
    s("linearGradient", { id: "bed", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#241238" }), s("stop", { offset: 1, "stop-color": "#0a0614" })),
    s("linearGradient", { id: "foot", gradientUnits: "userSpaceOnUse", x1: 0, y1: h - 215, x2: 0, y2: h }, s("stop", { offset: 0, "stop-color": "#04030a", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#04030a", "stop-opacity": 0.86 })),
  );
  svg.append(defs, s("rect", { width: w, height: h, fill: "#06040d" }));
  // sky, stars, sun, surface, headframe
  if (hz > 0) {
    svg.append(s("rect", { width: w, height: hz, fill: "url(#sky)" }));
    const rs = rng(9);
    for (let i = 0; i < 46; i++) svg.append(s("rect", { x: Math.floor(rs() * w), y: Math.floor(rs() * Math.max(10, hz - 8)), width: rs() < 0.2 ? 2 : 1, height: rs() < 0.2 ? 2 : 1, fill: rs() < 0.3 ? "#9ff4ff" : "#d6d0ff", opacity: 0.35 + rs() * 0.5 }));
    // outrun sun, cut by the horizon
    const sr = Math.min(30, hz * 0.55), sxp = w * 0.78;
    svg.append(s("clipPath", { id: "sunclip" }, s("rect", { x: sxp - sr, y: hz - sr * 2 - 2, width: sr * 2, height: sr * 2 })));
    const sun = s("g", { "clip-path": "url(#sunclip)" }, s("circle", { cx: sxp, cy: hz, r: sr, fill: "#ff5ab0" }),
      s("circle", { cx: sxp, cy: hz, r: sr, fill: "none", stroke: "#ffd23f", "stroke-width": 2 }));
    for (let i = 1; i < 5; i++) sun.append(s("rect", { x: sxp - sr, y: hz - i * (sr / 4.6) - 1, width: sr * 2, height: 1 + i * 0.7, fill: "#1a0d3a" }));
    svg.append(sun);
    if (hz > 30) headframe(svg, px(cx) + T / 2, hz, Math.min(hz - 8, T * 2.4));
    svg.append(s("rect", { x: 0, y: hz - 4, width: w, height: 4, fill: "#1f8a68" }), s("rect", { x: 0, y: hz - 4, width: w, height: 1, fill: "#7dffd0" }));
  }
  // the cave
  const cave0 = py(0), caveH = R * T;
  svg.append(
    s("rect", { x: 0, y: Math.max(0, cave0), width: w, height: h, fill: "#0b0a1a" }),
    s("rect", { x: x0, y: cave0, width: C * T, height: caveH, fill: "#08061100" }),
    s("rect", { x: x0, y: cave0, width: C * T, height: caveH, fill: "url(#tgrid)" }),
  );
  // bedrock under the cave
  const bedY = py(R);
  svg.append(s("rect", { x: 0, y: bedY, width: w, height: B + 40, fill: "url(#bed)" }));
  const rb = rng(31);
  for (let i = 0; i < 7; i++) {
    const yy = bedY + 8 + i * (T * 0.7);
    svg.append(s("path", { d: `M0 ${yy}H${w}`, stroke: "rgb(142 128 255 / 0.12)", "stroke-width": 1 }));
    for (let k = 0; k < 6; k++) svg.append(s("path", { d: `M${Math.floor(rb() * w)} ${yy}v${T * 0.7}`, stroke: "rgb(142 128 255 / 0.1)", "stroke-width": 1 }));
  }
  svg.append(s("rect", { x: 0, y: bedY, width: w, height: 3, fill: "#22e4ff", opacity: 0.8 }));
  // side walls
  if (x0 > 0) svg.append(s("rect", { x: 0, y: 0, width: x0, height: h, fill: "#150a26" }), s("rect", { x: x0 + C * T, y: 0, width: x0 + 1, height: h, fill: "#150a26" }));
  // tiles
  const r0 = Math.max(0, Math.floor(cam / T) - 1), r1 = Math.min(R - 1, Math.ceil((cam + h) / T) + 1);
  const edge = [];
  const isOpen = (r, c) => r < 0 ? true : c < 0 || c >= C || r >= R ? false : g[r][c] === 0 || g[r][c] === 2;
  const tg = s("g", {});
  for (let r = r0; r <= r1; r++) for (let c = 0; c < C; c++) {
    const t = g[r][c], x = px(c), y = py(r);
    if (t === 1 || t === 3 || t === 4) {
      tg.append(s("use", { href: "#dirt" + ((r * 7 + c * 3) % 3), x, y, width: T, height: T }));
      if (t === 3) tg.append(s("use", { href: "#nugget", x: x + T * 0.04, y: y + T * 0.06, width: T * 0.92, height: T * 0.92 }));
      if (t === 4) {
        tg.append(s("use", { href: "#gem", x: x + T * 0.28, y: y + T * 0.3, width: T * 0.5, height: T * 0.5 }));
        tg.append(s("path", { d: `M${x + T * 0.2} ${y + T * 0.2}h${T * 0.22}M${x + T * 0.31} ${y + T * 0.09}v${T * 0.22}`, stroke: "#ffffff", "stroke-width": 2 }));
      }
      if (isOpen(r - 1, c)) edge.push(`M${x} ${y + 0.5}h${T}`);
      if (isOpen(r + 1, c)) edge.push(`M${x} ${y + T - 0.5}h${T}`);
      if (c > 0 && isOpen(r, c - 1)) edge.push(`M${x + 0.5} ${y}v${T}`);
      if (c < C - 1 && isOpen(r, c + 1)) edge.push(`M${x + T - 0.5} ${y}v${T}`);
    } else if (t === 2) {
      tg.append(s("rect", { x, y, width: T, height: T, fill: "#0a0818" }));
      tg.append(s("use", { href: "#rock", x: x + T * 0.04, y: y + T * 0.04, width: T * 0.92, height: T * 0.92, "shape-rendering": "crispEdges" }));
    }
  }
  svg.append(tg);
  if (edge.length) svg.append(s("path", { d: edge.join(""), stroke: "#22e4ff", "stroke-width": 1.4, opacity: 0.5, fill: "none" }));
  // beetle loop route
  if (cave.ring) {
    const { r0: a, r1: b, c0, c1 } = cave.ring;
    svg.append(s("rect", { x: px(c0) + T / 2, y: py(a) + T / 2, width: (c1 - c0) * T, height: (b - a) * T, fill: "none", stroke: "#ff5a6e", "stroke-width": 2, "stroke-dasharray": "5 5", opacity: 0.8 }));
  }
  // the exit ladder and the hatch
  const lit = sc.lit;
  const ex = px(st.exit), ey = py(st.r - 2), hx = px(st.hatch), hy = py(st.r);
  const stationG = s("g", {});
  if (ey > -T * 4 && ey < h + T) {
    const lad = s("g", {});
    const rail = lit ? "#d9a35a" : "#5c5875", rung = lit ? "#f2c98a" : "#4a4660";
    lad.append(s("rect", { x: ex + T * 0.16, y: ey, width: 3, height: T * 3, fill: rail }), s("rect", { x: ex + T * 0.8, y: ey, width: 3, height: T * 3, fill: rail }));
    for (let i = 0; i < 8; i++) lad.append(s("rect", { x: ex + T * 0.16, y: ey + 4 + i * (T * 3 - 8) / 7.4, width: T * 0.68 + 3, height: 3, fill: rung }));
    // hatch: a round steel door set in the floor wall
    const hc = [hx + T / 2, hy + T / 2], hr = T * 0.43;
    const hat = s("g", {});
    hat.append(
      s("circle", { cx: hc[0], cy: hc[1], r: hr + 3, fill: "#0a0818" }),
      s("circle", { cx: hc[0], cy: hc[1], r: hr, fill: lit ? "#8a6a2c" : "#3a3652", stroke: lit ? "#ffd27a" : "#5c5875", "stroke-width": 2.5 }),
      s("circle", { cx: hc[0], cy: hc[1], r: hr * 0.62, fill: "none", stroke: lit ? "#ffb547" : "#4a4660", "stroke-width": 2 }),
      s("path", { d: `M${hc[0] - hr * 0.32} ${hc[1] - hr * 0.22}l${hr * 0.32} ${hr * 0.3}l${hr * 0.32} ${-hr * 0.3}M${hc[0] - hr * 0.32} ${hc[1] + hr * 0.05}l${hr * 0.32} ${hr * 0.3}l${hr * 0.32} ${-hr * 0.3}`, fill: "none", stroke: lit ? "#fff0c8" : "#6a6684", "stroke-width": 2.6, "stroke-linecap": "square" }),
    );
    stationG.append(lad, hat);
    // tags
    const tag = (x, y, txt, col, wd) => {
      const gg = s("g", {});
      gg.append(s("rect", { x: x - wd / 2, y: y - 12, width: wd, height: 18, rx: 3, fill: "rgb(6 4 14 / 0.88)", stroke: col, "stroke-width": 1.5 }),
        s("text", { x, y: y + 1, "text-anchor": "middle", "font-size": 10, fill: col, style: `font-family:${PX}` }, txt));
      return gg;
    };
    if (sc.reveal) {
      stationG.append(tag(ex + T * 0.5 + 1, ey - 6, "BANKED 24", "#3dff8a", 104));
    } else if (lit && !sc.choice) {
      stationG.append(tag(ex + T * 0.5 + 1, ey - 6, "EXIT", "#3dff8a", 52), tag(hx + T / 2, hy - 8, "DEEPER", "#ffb547", 74));
    } else if (!lit) {
      stationG.append(tag(px(cx) + T / 2, py(st.r) + T * 0.5 + 6, "LOCKED", "#8f9bbf", 84));
    }
    if (!lit) svg.append(stationG);
  }
  // beetles
  for (const t of cave.tunnels) {
    let at = t.at, dir = t.dir;
    if (sc.beetT != null) {
      const span = t.c1 - t.c0, u = ((sc.beetT * 1.6 + (t.kind === "r" ? 1 : 0)) % (2 * span));
      const fwd = u < span; at = fwd ? t.c0 + u : t.c1 - (u - span); dir = fwd ? 1 : -1;
    }
    const x = px(at), y = py(t.r), fl = dir < 0;
    const gg = s("g", { transform: fl ? `translate(${x + T} ${y}) scale(-1 1)` : `translate(${x} ${y})` });
    gg.append(s("use", { href: t.kind === "r" ? "#beetleR" : "#beetle", x: T * 0.05, y: T * 0.05, width: T * 0.9, height: T * 0.9 }));
    svg.append(gg);
  }
  // a rock that came loose (mid-fall, with its streak) or has just landed
  if (sc.faller) {
    const f = sc.faller, x = px(f.c), y = py(f.r);
    if (!f.landed) {
      for (let i = 0; i < 3; i++) svg.append(s("rect", { x: x + T * (0.28 + i * 0.2), y: y - T * (1.1 - i * 0.12), width: 2, height: T * (0.95 - i * 0.2), fill: "#ffffff", opacity: 0.34 - i * 0.08 }));
    }
    svg.append(s("use", { href: "#rock", x: x + T * 0.04, y: y + T * 0.04, width: T * 0.92, height: T * 0.92, "shape-rendering": "crispEdges" }));
  }
  // a rock about to fall: it rocks on its base for one beat, with shake marks, grit trickling and the drop it will take
  if (sc.wobble) {
    const f = sc.wobble, x = px(f.c), y = py(f.r);
    let land = f.r + 1; while (land + 1 < R && g[land + 1][f.c] === 0) land++;
    svg.append(s("path", { d: `M${x + T / 2} ${y + T}V${py(land) + T - 3}`, stroke: "#ff5a6e", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.85 }),
      s("rect", { x: x + 3, y: py(land) + 3, width: T - 6, height: T - 6, fill: "none", stroke: "#ff5a6e", "stroke-width": 1.6, "stroke-dasharray": "3 3", opacity: 0.8 }));
    const rg = s("g", { transform: `rotate(${f.a.toFixed(2)} ${x + T / 2} ${y + T})` });
    rg.append(s("use", { href: "#rock", x: x + T * 0.04, y: y + T * 0.04, width: T * 0.92, height: T * 0.92, "shape-rendering": "crispEdges" }));
    svg.append(rg);
    const m = (sx) => `M${x + T / 2 + sx * T * 0.62} ${y + T * 0.22}q${sx * T * 0.14} ${T * 0.28} 0 ${T * 0.56}M${x + T / 2 + sx * T * 0.78} ${y + T * 0.32}q${sx * T * 0.1} ${T * 0.18} 0 ${T * 0.36}`;
    svg.append(s("path", { d: m(-1) + m(1), fill: "none", stroke: "#ffffff", "stroke-width": 2, "stroke-linecap": "round", opacity: 0.9 }));
    const rr = rng(Math.round(Math.abs(f.a) * 10) + 3);
    for (let i = 0; i < 5; i++) svg.append(s("rect", { x: x + T * (0.25 + rr() * 0.5), y: y + T * (1.05 + rr() * 0.6), width: 2, height: 2, fill: "#c9a07a", opacity: 0.9 }));
    svg.append(s("text", { x: x + T / 2, y: y - 5, "text-anchor": "middle", "font-size": 13, fill: "#ff5a6e", style: `font-family:${PX}` }, "!"));
  }
  if (sc.dust) {
    const d = sc.dust, x = px(d.c) + T / 2, y = py(d.r) + T;
    for (let i = 0; i < 8; i++) { const a = Math.PI + (i / 7) * Math.PI, rr = T * (0.3 + d.f * 0.9); svg.append(s("rect", { x: x + Math.cos(a) * rr - 2, y: y + Math.sin(a) * rr * 0.5 - 2, width: 4, height: 4, fill: "#d8c2a8", opacity: 0.9 * (1 - d.f) })); }
  }
  // the reveal: the run's route, the nuggets it took and where it banked
  if (sc.reveal && sc.route) {
    const pts = [[1, 6], ...sc.route];
    const d = "M" + pts.map(([r, c]) => `${px(c) + T / 2} ${py(r) + T / 2}`).join("L");
    svg.append(s("path", { d, fill: "none", stroke: "#ffd23f", "stroke-width": T * 0.42, opacity: 0.22, "stroke-linejoin": "round", "stroke-linecap": "round" }),
      s("path", { d, fill: "none", stroke: "#ffd23f", "stroke-width": 2.5, "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": "6 4" }));
    for (const [r, c] of sc.gotCells || []) svg.append(s("use", { href: "#nugget", x: px(c) + T * 0.15, y: py(r) + T * 0.15, width: T * 0.7, height: T * 0.7 }), s("circle", { cx: px(c) + T / 2, cy: py(r) + T / 2, r: T * 0.46, fill: "none", stroke: "#ffd23f", "stroke-width": 1.6 }));
  }
  // the digger
  const dgx = px(sc.dc), dgy = py(sc.dr);
  const lampR = sc.L.R * T * (0.35 + 0.65 * sc.lamp);
  const dk = svgEl;
  // darkness, shaped by the lamp
  if (!sc.reveal) svg.append(
    s("radialGradient", { id: "dark", gradientUnits: "userSpaceOnUse", cx: dgx + T / 2, cy: dgy + T / 2, r: lampR },
      s("stop", { offset: 0, "stop-color": "#04030a", "stop-opacity": 0 }), s("stop", { offset: 0.45, "stop-color": "#04030a", "stop-opacity": 0.04 }),
      s("stop", { offset: 0.78, "stop-color": "#04030a", "stop-opacity": 0.42 }), s("stop", { offset: 1, "stop-color": "#04030a", "stop-opacity": 0.62 })),
    s("rect", { width: w, height: h, fill: "url(#dark)" }),
    s("radialGradient", { id: "warm", gradientUnits: "userSpaceOnUse", cx: dgx + T / 2, cy: dgy + T / 2, r: lampR * 0.85 },
      s("stop", { offset: 0, "stop-color": "#ffd88a", "stop-opacity": 0.3 }), s("stop", { offset: 1, "stop-color": "#ffb547", "stop-opacity": 0 })),
    s("rect", { width: w, height: h, fill: "url(#warm)" }),
  );
  // glow on the exit and the hatch, over the dark
  if (lit) {
    for (const [gx, gy, col] of [[ex + T * 0.5, ey + T * 2, "#3dff8a"], [hx + T / 2, hy + T / 2, "#ffb547"]]) {
      svg.append(s("circle", { cx: gx, cy: gy, r: T * 1.25, fill: col, opacity: 0.22, filter: "url(#gl6)" }),
        s("circle", { cx: gx, cy: gy, r: T * 0.78, fill: "none", stroke: col, "stroke-width": 2, opacity: 0.7, "stroke-dasharray": "4 4" }));
    }
    svg.append(stationG);
  }
  // the digger, drawn above the dark so the lamp reads
  const dg = s("g", { transform: sc.dir < 0 ? `translate(${dgx + T} ${dgy}) scale(-1 1)` : `translate(${dgx} ${dgy})` });
  if (sc.crushed) {
    dg.append(s("g", { transform: `translate(0 ${T * 0.56}) scale(1 0.42)` }, s("use", { href: "#digger", x: T * 0.03, y: T * 0.03, width: T * 0.94, height: T * 0.94 })));
  } else {
    dg.append(s("use", { href: "#digger", x: T * 0.03, y: T * 0.03, width: T * 0.94, height: T * 0.94 }));
  }
  svg.append(dg);
  if (sc.crushed) {
    // the rock sits on it again, drawn over
    svg.append(s("use", { href: "#rock", x: dgx + T * 0.02, y: dgy - T * 0.18, width: T * 0.96, height: T * 0.96, "shape-rendering": "crispEdges" }));
    const ss = s("g", {});
    [[-0.1, 0.0], [1.0, -0.15], [0.9, 0.5], [-0.2, 0.6]].forEach(([a, b], i) => ss.append(s("path", { d: starPath(dgx + T * (0.5 + a * 0.6 + (i % 2 ? 0.55 : -0.55)), dgy + T * (0.3 + b * 0.5) - T * 0.4, T * 0.22, T * 0.08), fill: i % 2 ? "#ffd23f" : "#ffffff" })));
    svg.append(ss);
    sc.spill.forEach(([dx, dy], i) => svg.append(s("use", { href: "#nugget", x: dgx + T * (0.5 + dx * 0.9) - T * 0.3, y: dgy + T * (0.5 + dy * 1.0) - T * 0.3, width: T * 0.6, height: T * 0.6, opacity: 0.5, style: "filter:grayscale(1)" })));
    svg.append(s("rect", { width: w, height: h, fill: "rgb(10 2 8 / 0.35)" }));
  }
  svg.append(s("rect", { width: w, height: h, fill: "url(#foot)" }));
  // win: nugget shower
  if (sc.fx && sc.fx.burst) {
    const rb2 = rng(77), bx = dgx + T / 2, by = dgy - T * 1.6;
    svg.append(s("circle", { cx: bx, cy: by, r: T * 2.4, fill: "#ffd23f", opacity: 0.14, filter: "url(#gl6)" }));
    for (let i = 0; i < 26; i++) {
      const a = -Math.PI / 2 + (rb2() - 0.5) * 2.6, d = T * (0.8 + rb2() * 3.2), q = 3 + Math.floor(rb2() * 4);
      const col = ["#ffd23f", "#fff3a0", "#22e4ff", "#ff5ab0", "#ffffff"][Math.floor(rb2() * 5)];
      svg.append(s("rect", { x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d * 1.15, width: q, height: q, fill: col, opacity: 0.95 }));
    }
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (rb2() - 0.5) * 2.2, d = T * (1 + rb2() * 2.5);
      svg.append(s("use", { href: "#nugget", x: bx + Math.cos(a) * d - T * 0.28, y: by + Math.sin(a) * d - T * 0.28, width: T * 0.56, height: T * 0.56 }));
    }
  }
  // depth gauge: one segment per row, the camera window lit, the digger marked
  const gx = w - 20, gy = 56, seg = 4, gh = R * seg;
  if (sc.reveal) { svg.__geo = { T, x0, cam, dgx, dgy }; return svg; }
  const w0 = clamp(cam / T, 0, R), w1 = clamp((cam + h) / T, 0, R);
  svg.append(s("rect", { x: gx - 7, y: gy - 6, width: 24, height: gh + 36, rx: 6, fill: "rgb(4 3 10 / 0.62)", stroke: "rgb(255 255 255 / 0.14)" }));
  for (let r = 0; r < R; r++) svg.append(s("rect", { x: gx, y: gy + r * seg, width: 10, height: seg - 1, fill: r + 1 > w0 && r < w1 ? "#22e4ff" : "rgb(255 255 255 / 0.2)", opacity: r + 1 > w0 && r < w1 ? 0.9 : 1 }));
  svg.append(s("path", { d: `M${gx - 4} ${gy + sc.dr * seg - 2}l-6 -4v8z`, fill: "#e2c07a", transform: "translate(0 0)" }));
  // the camera window sits in the gauge: top segment name
  svg.append(s("text", { x: gx + 5, y: gy + gh + 18, "text-anchor": "middle", "font-size": 10, fill: "#b5c6dd", style: `font-family:${PX}` }, String(R)));
  svg.__cam = cam;
  svg.__geo = { T, x0, cam, dgx, dgy };
  return svg;
}
function starPath(cx, cy, ro, ri) {
  let d = "";
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, r = i % 2 ? ri : ro; d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1); }
  return d + "Z";
}

/* ───────── the control band, the choice signs and page fittings ───────── */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .pills .pill{padding:0 9px;gap:5px}
  .pill.lvl{color:var(--jz-text);font-weight:800;background:color-mix(in srgb,var(--grp) 30%,rgb(4 6 12 / .7))}
  .gr-side{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:8px;justify-content:center;align-self:stretch;padding-top:4px}
  .gr-lives{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--jz-text-2)}
  .gr-lives span{display:inline-flex;gap:4px}
  .gr-hint{font-size:13px;line-height:17px;font-weight:700;color:rgb(255 255 255 / .86)}
  .gr-hint b{color:var(--jz-gold);font-weight:800}
  .gr-ch{display:flex;align-items:center;gap:8px;height:50px;border-radius:12px;padding:0 10px;background:rgb(4 6 12 / .7);border:2px solid}
  .gr-ch svg{flex:none}
  .gr-ch .t{display:flex;flex-direction:column;min-width:0}
  .gr-ch .t b{font-size:16px;line-height:18px;font-weight:900;white-space:nowrap}
  .gr-ch .t span{font-size:13px;line-height:15px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}
  .gr-ch.ex{border-color:#3dff8a}.gr-ch.ex b{color:#3dff8a}
  .gr-ch.dp{border-color:#ffb547}.gr-ch.dp b{color:#ffb547}
  .gr-sign{position:absolute;z-index:5;border-radius:14px;padding:8px 10px 9px;background:rgb(6 4 14 / .93);border:2.5px solid;display:flex;flex-direction:column;gap:3px;box-shadow:0 0 22px var(--gl),0 6px 18px rgb(0 0 0 / .6)}
  .gr-sign .k{font-family:"Press Start 2P",monospace;font-size:14px;line-height:18px;color:var(--gl)}
  .gr-sign .l1{font-size:15px;line-height:18px;font-weight:900;color:#fff;white-space:nowrap}
  .gr-sign .l2{font-size:13px;line-height:16px;font-weight:700;color:var(--jz-text-2);white-space:nowrap}
  .gr-or{position:absolute;z-index:6;width:34px;height:34px;border-radius:50%;background:#06040e;border:2px solid rgb(255 255 255 / .5);display:grid;place-items:center;font-size:13px;font-weight:900;color:#fff;transform:translate(-50%,-50%)}
  .gr-banner{position:absolute;z-index:5;left:50%;transform:translate(-50%,-50%);font-family:"Press Start 2P",monospace;font-size:15px;color:#3dff8a;text-shadow:0 0 10px rgb(61 255 138 / .7),0 2px 3px #000;white-space:nowrap}
  `;
  document.head.append(css);
})();
function heart(col, on) {
  return s("svg", { width: 18, height: 17, viewBox: "0 0 10 9" }, s("path", { d: "M5 9 L1.1 5.1 A2.45 2.45 0 0 1 5 1.9 A2.45 2.45 0 0 1 8.9 5.1Z", fill: on ? col : "rgb(255 255 255 / 0.18)" }));
}
// the thumb pad: four 54-px keys on a ring, drawn in a 162 box and scaled to the band. At the exit the left key is tinted
// green (to the ladder) and the right key amber (to the hatch), matching the signs in the world.
function dpad(press, size, choice) {
  const tint = { left: choice ? "#3dff8a" : null, right: choice ? "#ffb547" : null };
  const arrow = (d, on) => s("path", { d, fill: "none", stroke: on ? "#06080f" : "#eef2ff", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const btn = (x, y, dir, d) => {
    const on = press === dir, tc = tint[dir];
    return s("g", {}, s("rect", { x, y, width: 54, height: 54, rx: 14, fill: on ? "#e2c07a" : tc ? "rgb(4 6 12 / 0.85)" : "rgb(4 6 12 / 0.6)", stroke: on ? "#fbedc4" : tc || "rgb(255 255 255 / 0.35)", "stroke-width": tc ? 3.5 : 2 }), arrow(d, on));
  };
  const sv = s("svg", { width: size, height: size, viewBox: "0 0 162 162", style: "flex:none" });
  sv.append(
    s("circle", { cx: 81, cy: 81, r: 79, fill: "rgb(4 6 12 / 0.4)", stroke: "rgb(34 228 255 / 0.3)", "stroke-width": 1.5 }),
    btn(54, 4, "up", "M69 41 81 29 93 41"),
    btn(54, 104, "down", "M69 121 81 133 93 121"),
    btn(4, 54, "left", "M41 69 29 81 41 93"),
    btn(104, 54, "right", "M121 69 133 81 121 93"),
    s("circle", { cx: 81, cy: 81, r: 15, fill: "rgb(34 228 255 / 0.18)", stroke: "rgb(34 228 255 / 0.5)", "stroke-width": 1.5 }),
  );
  return sv;
}
const arrowSvg = (dir, col) => s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("path", { d: dir < 0 ? "M14 4 7 11l7 7" : "M8 4l7 7-7 7", fill: "none", stroke: col, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }));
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
          left: "No life lost", right: "A crush: dig points only",
          board: (w, hgt) => worldSvg(w, hgt, sc),
        },
        // the strip's text is fitted once more a moment after drawing: the row only reaches its final width after the
        // first layout pass, so the kit's fit can leave "24 gems" a few px too wide at 375 (a kit note for the lead)
        after: () => setTimeout(() => {
          for (const el of document.querySelectorAll(".rv-strip [data-fit]")) {
            let fs = parseFloat(getComputedStyle(el).fontSize);
            while (el.scrollWidth > el.clientWidth + 0.5 && fs > 10) { fs -= 0.5; el.style.fontSize = fs + "px"; }
          }
        }, 30),
      };
    }
    const secs = Math.ceil(sc.lamp * LAMP_SECS);
    const band = fin ? 0 : innerHeight < 760 ? 136 : 156;
    const p = {
      name: "Gold Rush",
      score: sc.score,
      timer: sc.lamp,
      secs: secs <= 10 ? secs : null,
      band,
      finish: fin ? state : null,
      pills: [
        ["Gems", `${sc.got}/${L.quota}`, sc.got >= L.quota ? "good" : "acc"],
        [state === "loss" ? "Lost" : "Pack", state === "loss" ? "14" : String(sc.pack), state === "loss" ? "bad" : choice ? "gold" : "", state === "loss" ? "bad" : choice ? "gold" : ""],
        ["Depth", `${sc.depth}/3`, "acc"],
        "sp",
        [LV_TAG[sc.lvKey], null, "", "lvl"],
      ],
      world: (w, hgt) => worldSvg(w, hgt, sc),
      controls(bandEl, bw, bh) {
        bandEl.style.justifyContent = "flex-start";
        bandEl.append(dpad(sc.press, bh - 14, choice > 0.5));
        const side = h("div", { class: "gr-side" });
        if (choice > 0.5) {
          side.append(
            h("div", { class: "gr-ch ex" }, arrowSvg(-1, "#3dff8a"), h("div", { class: "t" }, h("b", {}, "Exit"), h("span", { "data-fit": "10" }, `bank ${sc.pack} gems`))),
            h("div", { class: "gr-ch dp" }, h("div", { class: "t", style: { flex: "1 1 auto" } }, h("b", {}, "Deeper"), h("span", { "data-fit": "10" }, "gems ×1.5, more rocks")), arrowSvg(1, "#ffb547")));
        } else {
          side.append(h("div", { class: "gr-lives" }, "Lives", h("span", {}, [0, 1, 2].map((i) => heart("#ff5a6e", i < sc.lives)))));
          const lines = state === "start" ? ["Move into dirt to dig", "A rock wobbles, then falls"]
            : state === "play-a" ? ["Shaking rock: get clear", "it drops next beat"]
            : ["Move into dirt to dig", "Hold to keep going"];
          side.append(h("div", { class: "gr-hint" }, lines[0]), h("div", { class: "gr-hint", style: { marginTop: "-6px", color: "var(--jz-text-2)" } }, lines[1]));
        }
        bandEl.append(side);
      },
      overlay(field, w, hgt) {
        const g = field.querySelector("svg.art").__geo;
        const X = (c) => g.x0 + c * g.T, Y = (r) => r * g.T - g.cam;
        for (const j of sc.juice || []) field.append(h("div", { class: "juice", style: { left: X(j.c) - g.T * 0.4 + "px", top: Y(j.r) + "px", color: j.col, fontFamily: PX, fontSize: "12px" } }, j.word));
        if (sc.banner) field.append(h("div", { class: "gr-banner", style: { top: "22%", opacity: String(Math.min(1, (1 - sc.banner.f) * 3)) } }, sc.banner.word));
        if (choice > 0) {
          const st = sc.cave.st, T = g.T;
          const sw = Math.floor((w - 34) / 2), bottom = Y(st.r - 2) - 16;
          const sign = (left, col, key, l1, l2) => h("div", { class: "gr-sign", style: { [left ? "left" : "right"]: "10px", width: sw + "px", bottom: hgt - bottom + "px", borderColor: col, "--gl": col, opacity: String(choice) } },
            h("div", { class: "k" }, key), h("div", { class: "l1", "data-fit": "11" }, l1), h("div", { class: "l2", "data-fit": "10" }, l2));
          const a = sign(true, "#3dff8a", "EXIT", `Bank ${sc.pack} gems now`, "safe: they score");
          const b = sign(false, "#ffb547", "DEEPER", "Depth 3: gems ×1.5", "more rocks, pack at risk");
          field.append(a, b);
          const sh = a.getBoundingClientRect().height;
          field.append(h("div", { class: "gr-or", style: { left: w / 2 + "px", top: bottom - sh / 2 + "px", opacity: String(choice) } }, "OR"));
          // pointers from each sign to its door
          const ax = 10 + sw / 2, bx = w - 10 - sw / 2;
          const ex = X(st.exit) + T / 2, ey = Y(st.r - 2) - 2, hx = X(st.hatch) + T / 2, hy = Y(st.r) - 2;
          const pv = svgEl(w, hgt, "", 
            s("path", { d: `M${ax} ${bottom + 2}C${ax} ${bottom + 10} ${ex} ${ey - 10} ${ex} ${ey - 4}`, fill: "none", stroke: "#3dff8a", "stroke-width": 3, "stroke-linecap": "round" }),
            s("path", { d: `M${ex - 6} ${ey - 9}l6 7 6 -7`, fill: "none", stroke: "#3dff8a", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }),
            s("path", { d: `M${bx} ${bottom + 2}C${bx} ${bottom + 30} ${hx} ${hy - 30} ${hx} ${hy - 4}`, fill: "none", stroke: "#ffb547", "stroke-width": 3, "stroke-linecap": "round" }),
            s("path", { d: `M${hx - 6} ${hy - 9}l6 7 6 -7`, fill: "none", stroke: "#ffb547", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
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
