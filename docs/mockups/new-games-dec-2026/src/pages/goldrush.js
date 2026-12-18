// title: Gold Rush (mockup)
// captions: {"start":"Surface to bedrock: dirt, rocks, nuggets, and the exit and hatch still locked.","play-a":"Four nuggets in, a rock just came loose above the digger.","play-b":"Quota met: exit and hatch both glow, the pack of 16 is at risk.","win":"Up the ladder with the pack: a shower of nuggets, then the run card.","loss":"Crushed with the lamp nearly out: the pack of 14 is lost.","easy":"Easy: 10 x 14 cave, 8 rocks, no beetles, a long lamp.","normal":"Normal: 12 x 18 cave, 14 rocks, 2 beetles, a medium lamp.","hard":"Hard: 12 x 22 cave, 22 rocks, 3 beetles, a short lamp.","expert":"Expert: 12 x 26 cave, 30 rocks, 4 beetles, one chases a loop."}
// Gold Rush: the Retro frame. A pixel cave on a tile grid (neon cyan cuts, lit dirt, round rocks, gold nuggets), a camera window that
// follows the digger, a lamp whose light shrinks as it runs low, and a thumb pad drawn over the world. Text inside the world is Press Start 2P.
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
function scene(state) {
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
  } else if (state === "win") {
    dig(cave, [[1, 6], [5, 6], [5, 5], [9, 5], [9, 7], [13, 7], [13, 6], [15, 6]], 8);
    sc.depth = 3; sc.lit = true; sc.dr = st.r - 1; sc.dc = st.exit; sc.got = 8; sc.pack = 24; sc.lamp = 0.2; sc.score = 194; sc.progress = 1; sc.dir = 1;
    sc.fx = { burst: true };
  } else if (state === "loss") {
    cave.g[7][6] = 0;
    dig(cave, [[1, 6], [4, 6], [4, 5], [7, 5], [7, 6], [11, 6]], 6);
    sc.depth = 2; sc.lives = 0; sc.dr = 11; sc.dc = 6; sc.got = 6; sc.pack = 14; sc.lamp = 0.16; sc.score = 10; sc.progress = 0.4; sc.crushed = true;
    sc.faller = { r: 11, c: 6, landed: true };
    sc.spill = [[-1.5, -0.4], [-0.9, -1.0], [1.4, -0.7], [0.5, -1.3], [2, -0.2]];
  } else {
    const dr = 3;
    const d = dig(cave, [[1, cx], [dr, cx]], 0);
    sc.dr = dr; sc.dc = cx; sc.got = 1; sc.pack = 1; sc.lamp = lvKey === "easy" ? 1 : lvKey === "normal" ? 0.9 : lvKey === "hard" ? 0.82 : 0.74; sc.score = 12; sc.progress = 0.04;
    sc.trail = d.cells; sc.press = "down";
  }
  // rocks fall to rest on anything below them, so no rock hangs over a dug tunnel
  for (let r = cave.R - 2; r >= 0; r--) for (let c = 0; c < cave.C; c++) {
    if (cave.g[r][c] !== 2) continue;
    let rr = r;
    while (rr + 1 < cave.R && cave.g[rr + 1][c] === 0 && !(sc.faller && sc.faller.c === c && sc.faller.r >= rr)) rr++;
    if (rr !== r) { cave.g[r][c] = 0; cave.g[rr][c] = 2; }
  }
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
  const T = Math.floor(w / C), x0 = Math.floor((w - T * C) / 2), B = Math.round(4.2 * T);
  const camMax = R * T + B - h, camMin = -3 * T;
  const want = (sc.dr + 0.5) * T - 0.4 * h;
  const cam = Math.round(Math.min(camMax, Math.max(camMin, want)));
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
    headframe(svg, px(cx) + T / 2, hz, Math.min(hz - 8, T * 2.4));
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
    if (lit) {
      stationG.append(tag(ex + T * 0.5 + 1, ey - 6, "EXIT", "#3dff8a", 52), tag(hx + T / 2, hy - 8, "DEEPER", "#ffb547", 74));
    } else {
      stationG.append(tag(px(cx) + T / 2, py(st.r) + T * 0.5 + 6, "LOCKED", "#8f9bbf", 84));
    }
    if (!lit) svg.append(stationG);
  }
  // beetles
  for (const t of cave.tunnels) {
    const x = px(t.at), y = py(t.r), fl = t.dir < 0;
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
  // the digger
  const dgx = px(sc.dc), dgy = py(sc.dr);
  const lampR = sc.L.R * T * (0.35 + 0.65 * sc.lamp);
  const dk = svgEl;
  // darkness, shaped by the lamp
  svg.append(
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
  if (sc.state === "play-a") {
    // lamp-flicker pixel ring marks the edge of the light
    svg.append(s("circle", { cx: dgx + T / 2, cy: dgy + T / 2, r: lampR * 0.82, fill: "none", stroke: "#ffd88a", "stroke-width": 1.5, "stroke-dasharray": "3 9", opacity: 0.45 }));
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
  const gx = w - 20, gy = 100, seg = 4, gh = R * seg;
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

/* ───────── the controls and pill fittings ───────── */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .lbar{width:54px;height:9px;border-radius:5px;background:rgb(255 255 255 / .16);display:inline-block;overflow:hidden}
  .lbar i{display:block;height:100%;border-radius:5px}
  .pips{display:inline-flex;gap:4px;align-items:center}
  .hintbox{position:absolute;z-index:4;right:14px;bottom:76px;text-align:right;display:flex;flex-direction:column;gap:5px}
  .hintbox span{font-size:13px;line-height:16px;font-weight:700;color:rgb(255 255 255 / .9);text-shadow:0 1px 3px rgb(0 0 0 / .8)}
  .hintbox b{color:var(--jz-gold);font-weight:800}
  .pills2{top:48px}
  `;
  document.head.append(css);
})();
function heart(col, on) {
  return s("svg", { width: 16, height: 15, viewBox: "0 0 10 9" }, s("path", { d: "M5 9 L1.1 5.1 A2.45 2.45 0 0 1 5 1.9 A2.45 2.45 0 0 1 8.9 5.1Z", fill: on ? col : "rgb(255 255 255 / 0.18)" }));
}
function dpad(press) {
  const arrow = (d, on) => s("path", { d, fill: "none", stroke: on ? "#06080f" : "#eef2ff", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const btn = (x, y, dir, d) => {
    const on = press === dir;
    return s("g", {}, s("rect", { x, y, width: 54, height: 54, rx: 14, fill: on ? "#e2c07a" : "rgb(4 6 12 / 0.6)", stroke: on ? "#fbedc4" : "rgb(255 255 255 / 0.35)", "stroke-width": 2 }), arrow(d, on));
  };
  const sv = s("svg", { width: 162, height: 162, viewBox: "0 0 162 162" });
  sv.append(
    s("circle", { cx: 81, cy: 81, r: 79, fill: "rgb(4 6 12 / 0.28)", stroke: "rgb(34 228 255 / 0.25)", "stroke-width": 1.5 }),
    btn(54, 4, "up", "M69 41 81 29 93 41"),
    btn(54, 104, "down", "M69 121 81 133 93 121"),
    btn(4, 54, "left", "M41 69 29 81 41 93"),
    btn(104, 54, "right", "M121 69 133 81 121 93"),
    s("circle", { cx: 81, cy: 81, r: 15, fill: "rgb(34 228 255 / 0.18)", stroke: "rgb(34 228 255 / 0.5)", "stroke-width": 1.5 }),
  );
  return sv;
}

page({
  kind: "arcade",
  grp: "retro",
  bodyClass: "retro",
  render(state) {
    const sc = scene(state);
    const L = sc.L, fin = state === "win" || state === "loss";
    const lampTone = sc.lamp < 0.2 ? "bad" : sc.lamp < 0.45 ? "warn" : "acc";
    const p = {
      name: "Gold Rush",
      sub: "Retro, practice, " + LV_TAG[sc.lvKey],
      score: sc.score,
      progress: sc.progress,
      pills: [
        ["Gems", `${sc.got}/${L.quota}`, sc.got >= L.quota ? "good" : "acc"],
        ["Lives", null, "", "lives"],
        ["Lamp", null, "", "lamp"],
      ],
      world: (w, h) => worldSvg(w, h, sc),
      overlay(world, w, hgt) {
        const pills = world.querySelector(".pills");
        const lives = pills.children[1], lamp = pills.children[2];
        const pipRow = h("span", { class: "pips" }, [0, 1, 2].map((i) => heart("#ff5a6e", i < sc.lives)));
        lives.append(pipRow);
        const col = sc.lamp < 0.2 ? "#ff5a6e" : sc.lamp < 0.45 ? "#ffb547" : "#22e4ff";
        lamp.append(h("span", { class: "lbar" }, h("i", { style: { width: Math.round(sc.lamp * 100) + "%", background: col } })));
        const row2 = h("div", { class: "pills pills2" },
          h("span", { class: "pill" }, "Depth", h("b", { class: "acc" }, `${sc.depth}/3`)),
          h("span", { class: "pill " + (sc.state === "play-b" ? "gold" : sc.state === "loss" ? "bad" : "") }, "Pack", h("b", { class: sc.state === "loss" ? "bad" : sc.state === "play-b" ? "gold" : "" }, sc.state === "loss" ? "14 lost" : sc.state === "play-b" ? "16 at risk" : String(sc.pack))));
        world.append(row2);
        if (fin) return;
        const pd = h("div", { class: "ctl", style: { left: "14px", bottom: "16px" } }, dpad(sc.press));
        world.append(pd);
        const lines = state === "play-b"
          ? [h("span", {}, "Bank it at the ", h("b", {}, "exit")), h("span", {}, "or dive through the hatch")]
          : state === "start" ? [h("span", {}, "Move into dirt to dig"), h("span", {}, "Rocks fall once nothing is under them")]
          : [h("span", {}, "Move into dirt to dig"), h("span", {}, "Hold a direction to keep going")];
        world.append(h("div", { class: "hintbox", style: { bottom: "34px" } }, lines));
        if (sc.fx && sc.fx.word) {
          const g = svg_geo(world);
          world.append(h("div", { class: "juice", style: { left: g.x0 + sc.fx.c * g.T + g.T / 2 + "px", top: sc.fx.r * g.T - g.cam + "px", color: sc.fx.col, fontFamily: PX, fontSize: "12px" } }, sc.fx.word));
        }
        if (sc.state === "play-a") {
          const g = svg_geo(world);
          world.append(h("div", { class: "juice", style: { left: g.x0 + 6 * g.T + g.T / 2 + "px", top: 7.3 * g.T - g.cam - 2 + "px", color: "#ff5a6e", fontFamily: PX, fontSize: "12px" } }, "!"));
        }
      },
    };
    if (state === "win") p.run = { win: true, title: "Out with 24 gems", sub: "three depths, no life lost", score: "+194", stats: [["24", "Gems out"], ["3/3", "Lives"], ["3/3", "Depth"], ["20%", "Lamp left"]] };
    if (state === "loss") p.run = { win: false, title: "Crushed by a rock", sub: "the pack of 14 gems is lost", score: "+10", stats: [["0", "Gems out"], ["14", "Pack lost"], ["2/3", "Depth"], ["0/3", "Lives"]] };
    return p;
  },
});
function svg_geo(world) { return world.querySelector("svg.art").__geo; }
