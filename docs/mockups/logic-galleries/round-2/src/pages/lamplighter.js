// title: Lamplighter (mockup)
// Lamplighter, round 2: today's dark room, warm light and glowing bulb, with the three squares told apart at a glance:
//  - walls: raised near-black blocks with today's white edge, a mortar seam and a shadow cast on the floor;
//  - unlit floor: a sunken slate-teal tile with today's dotted rim (a slot waiting for light);
//  - lit floor: a warm amber tile, brightest beside its lamp and fading along the beam as today, with a hard 1 px rim:
//    every edge crisp, nothing blurred and never solid yellow. Today's gold beam runs through each lit run.
// 9 wide; Easy 9 × 6, Normal 9 × 10, Hard 9 × 11, Expert 9 × 12 (instructions.ts).
const COLS = 9;
const LV = { easy: { rows: 6, seed: 4, walls: 0.2, numbered: 0.85, placed: 0.55 }, normal: { rows: 10, seed: 8, walls: 0.2, numbered: 0.7, placed: 0.5 }, hard: { rows: 11, seed: 15, walls: 0.19, numbered: 0.6, placed: 0.42 }, expert: { rows: 12, seed: 27, walls: 0.18, numbered: 0.45, placed: 0.35 } };
const C = {
  wall: "#101216", wallTop: "#1c1f25", wallEdge: "#e9edf3", wallLo: "#050608",
  floor: "#1d3b41", floorLo: "#13282d", floorDot: "#6f9aa1",
  litBase: [[92, 62, 28], [128, 86, 36]], litPool: [[108, 74, 32], [204, 144, 60]], litRim: "#ffd27a",
  beam: "#ffe08a",
};
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(" ")})`;

function deal(L) {
  const r = rng(L.seed);
  const rows = L.rows;
  const wall = Array.from({ length: rows }, () => new Array(COLS).fill(false));
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (r() < L.walls) wall[y][x] = true;
  // a full solution: place a lamp on every square still dark, in a shuffled order (never two that see each other)
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (!wall[y][x]) cells.push([x, y]);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
  const lamps = [];
  const lit = (ls) => litBy(wall, ls);
  let L2 = lit(lamps);
  for (const [x, y] of cells) if (!L2[y][x]) { lamps.push([x, y]); L2 = lit(lamps); }
  const num = wall.map((row, y) => row.map((w, x) => {
    if (!w || r() > L.numbered) return null;
    return lamps.filter(([lx, ly]) => Math.abs(lx - x) + Math.abs(ly - y) === 1).length;
  }));
  return { wall, lamps, num, rows, r };
}
// which squares a set of lamps lights, and from which lamp (index) each square's ray comes
function litBy(wall, lamps) {
  const rows = wall.length;
  const out = Array.from({ length: rows }, () => new Array(COLS).fill(0));
  lamps.forEach(([x, y]) => {
    out[y][x] = 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nx = x + dx, ny = y + dy;
      while (nx >= 0 && ny >= 0 && nx < COLS && ny < rows && !wall[ny][nx]) { out[ny][nx] = 1; nx += dx; ny += dy; }
    }
  });
  return out;
}

function wallCell(px, py, c, n, met) {
  const b = Math.max(2.5, c * 0.07);
  const g = s("g", {},
    // the block's shadow falls down-right onto the floor
    s("rect", { x: px + 2, y: py + 3, width: c, height: c, fill: "#000", opacity: 0.45 }),
    s("rect", { x: px, y: py, width: c, height: c, fill: C.wallLo }),
    s("rect", { x: px + 1, y: py + 1, width: c - 2, height: c - 2, rx: 3, fill: C.wall }),
    s("rect", { x: px + b, y: py + b, width: c - 2 * b, height: c - 2 * b, rx: 2, fill: C.wallTop }),
    // today's white edge, crisp on the top and left
    s("path", { d: `M${px + 1.5} ${py + c - 3}V${py + 1.5}H${px + c - 3}`, stroke: C.wallEdge, "stroke-width": 1.6, fill: "none", "stroke-linecap": "round", opacity: 0.85 }),
  );
  if (n == null) g.append(s("path", { d: `M${px + b} ${py + c * 0.5}H${px + c - b}M${px + c * 0.5} ${py + b}V${py + c * 0.5}`, stroke: "#000", "stroke-width": 1.4, opacity: 0.7 }));
  if (n != null) {
    const fs = Math.min(24, c * 0.54);
    g.append(s("text", { x: px + c / 2, y: py + c / 2 + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: met ? "#ffd45c" : "#fff" }, n));
    if (met) g.append(s("path", { d: `M${px + c - 13} ${py + 9}l3 3 5-6`, stroke: "#ffd45c", "stroke-width": 2.2, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
  }
  return g;
}
function floorCell(px, py, c, light) {
  if (!light) {
    const i = Math.max(3, c * 0.1);
    return s("g", {},
      s("rect", { x: px, y: py, width: c, height: c, fill: C.floor }),
      s("rect", { x: px, y: py, width: c, height: 3, fill: C.floorLo }),
      s("rect", { x: px + i, y: py + i, width: c - 2 * i, height: c - 2 * i, rx: 3, fill: "none", stroke: C.floorDot, "stroke-width": 1.3, "stroke-dasharray": "1.5 3.5", "stroke-linecap": "round", opacity: 0.8 }),
    );
  }
  // today's warm pool per square, drawn hard-edged: a darker warm tile and a brighter rounded pool inside it
  const k = (light - 0.25) / 0.75, kp = k * k, i = Math.max(5, c * 0.24);
  return s("g", {},
    s("rect", { x: px, y: py, width: c, height: c, fill: mix(...C.litBase, k) }),
    s("rect", { x: px + i, y: py + i, width: c - 2 * i, height: c - 2 * i, rx: c * 0.16, fill: mix(...C.litPool, kp) }),
    s("rect", { x: px + i, y: py + i, width: c - 2 * i, height: c - 2 * i, rx: c * 0.16, fill: "none", stroke: C.litRim, "stroke-width": 1, opacity: 0.2 + kp * 0.6 }),
  );
}
// today's bulb: a warm glass orb (#FFFBEA → #FFE08A → #F5B82E → #C68412) with a hard-edged halo ring, no blur
let bulbId = 0;
function lamp(cx, cy, c, { flare = 0, bad = false } = {}) {
  const r = c * 0.25, id = "bulb" + bulbId++;
  return s("g", {},
    s("defs", {}, s("radialGradient", { id, cx: "40%", cy: "35%", r: "65%" },
      s("stop", { offset: "0", "stop-color": bad ? "#ffe1e1" : "#FFFBEA" }), s("stop", { offset: "0.35", "stop-color": bad ? "#ff8a8a" : "#FFE08A" }),
      s("stop", { offset: "0.7", "stop-color": bad ? "#e5302a" : "#F5B82E" }), s("stop", { offset: "1", "stop-color": bad ? "#6e0e0b" : "#C68412" }))),
    s("circle", { cx, cy, r: r * (1.7 + flare * 0.25), fill: bad ? "#ff5a6e" : "#ffd98a", opacity: 0.2 }),
    s("circle", { cx, cy, r: r * (1.35 + flare * 0.15), fill: "none", stroke: bad ? "var(--jz-loss)" : "#ffe7a6", "stroke-width": 1.5, opacity: 0.7 }),
    s("circle", { cx, cy, r, fill: `url(#${id})` }),
    s("circle", { cx: cx - r * 0.35, cy: cy - r * 0.38, r: r * 0.22, fill: "#fff", opacity: 0.9 }),
  );
}
// light falloff as today: 1 on and beside a lamp, 0.17 less a square down the beam, never under 0.25
function lightMap(wall, lamps) {
  const rows = wall.length, out = Array.from({ length: rows }, () => new Array(COLS).fill(0));
  for (const [x, y] of lamps) {
    out[y][x] = 1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nx = x + dx, ny = y + dy, k = 1;
      while (nx >= 0 && ny >= 0 && nx < COLS && ny < rows && !wall[ny][nx]) { out[ny][nx] = Math.max(out[ny][nx], Math.max(0.25, 1 - 0.17 * (k - 1))); nx += dx; ny += dy; k++; }
    }
  }
  return out;
}

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const D = deal(L);
  const { wall, num, rows } = D;
  const win = state === "win", loss = state === "loss", clash = state === "clash";
  let lamps = D.lamps.slice(0, Math.round(D.lamps.length * (win ? 1 : loss ? 0.75 : L.placed)));
  // a clash: one extra lamp in sight of another
  let bad = [];
  if (clash || loss) {
    const lit0 = litBy(wall, lamps);
    for (let y = 0; y < rows && !bad.length; y++) for (let x = 0; x < COLS && !bad.length; x++) {
      if (wall[y][x] || !lit0[y][x] || lamps.some(([lx, ly]) => lx === x && ly === y)) continue;
      const seen = lamps.find(([lx, ly]) => (lx === x || ly === y) && Math.abs(lx - x) + Math.abs(ly - y) >= 2);
      if (seen && litBy(wall, [[x, y]])[seen[1]][seen[0]]) bad = [[x, y], seen];
    }
    if (bad.length) lamps = [...lamps, bad[0]];
  }
  const lit = litBy(wall, lamps);
  const light = lightMap(wall, lamps);
  const c = cellFor(COLS, rows, w, hgt, { pad: 8, min: 28, max: 64, extraW: 12, extraH: 12 });
  const ox = 6, oy = 6;
  const bw = COLS * c + 12, bh = rows * c + 12;
  const frameGold = win ? span(t, 0.7, 1.1) : 0;
  const svg = svgBoard(bw, bh,
    s("defs", {}, s("linearGradient", { id: "room", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#1E1A14" }), s("stop", { offset: 1, "stop-color": "#110F0B" }))),
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 10, fill: "url(#room)", stroke: frameGold ? "#f2c75c" : "#3a3124", "stroke-width": frameGold ? 3 : 1.5 }));
  // on a win the light runs out from every lamp in turn: a square is lit once the ray has reached it
  const reach = (x, y) => {
    if (!win) return lit[y][x];
    let best = 99;
    lamps.forEach(([lx, ly], i) => {
      if (!(lx === x || ly === y)) return;
      if (!litBy(wall, [[lx, ly]])[y][x]) return;
      best = Math.min(best, 0.08 + (i / lamps.length) * 0.5 + (Math.abs(lx - x) + Math.abs(ly - y)) * 0.05);
    });
    return t >= best;
  };
  const walls = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    const px = ox + x * c, py = oy + y * c;
    if (wall[y][x]) {
      const n = num[y][x];
      const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([ax, ay]) => ax >= 0 && ay >= 0 && ax < COLS && ay < rows && !wall[ay][ax]);
      const met = n != null && lamps.filter(([lx, ly]) => Math.abs(lx - x) + Math.abs(ly - y) === 1).length === n && (n > 0 || around.every(([ax, ay]) => lit[ay][ax]));
      walls.push(wallCell(px, py, c, n, met && !win ? true : win && t > 0.9 && n != null));
    } else svg.append(floorCell(px, py, c, reach(x, y) ? light[y][x] || 0.25 : 0));
  }
  // crisp 1 px seams between squares, then the walls on top so their shadows fall on the floor
  for (let y = 0; y <= rows; y++) svg.append(s("path", { d: `M${ox} ${oy + y * c}h${COLS * c}`, stroke: "#07090c", "stroke-opacity": 0.6, "stroke-width": 1 }));
  for (let x = 0; x <= COLS; x++) svg.append(s("path", { d: `M${ox + x * c} ${oy}v${rows * c}`, stroke: "#07090c", "stroke-opacity": 0.6, "stroke-width": 1 }));
  svg.append(...walls);
  // today's beams: a crisp gold line through the middle of each lit run
  lamps.forEach(([lx, ly]) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nx = lx, ny = ly, n = 0;
      while (true) {
        const tx = nx + dx, ty = ny + dy;
        if (tx < 0 || ty < 0 || tx >= COLS || ty >= rows || wall[ty][tx] || !reach(tx, ty)) break;
        nx = tx; ny = ty; n++;
      }
      if (!n) continue;
      svg.append(s("path", { d: `M${ox + (lx + 0.5) * c} ${oy + (ly + 0.5) * c}L${ox + (nx + 0.5) * c + dx * c * 0.4} ${oy + (ny + 0.5) * c + dy * c * 0.4}`, stroke: C.beam, "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0.55 }));
    }
  });
  // notes: dots on squares known to hold no lamp
  if (!win) {
    const r = rng(L.seed + 100);
    for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
      if (wall[y][x] || lamps.some(([lx, ly]) => lx === x && ly === y)) continue;
      if (!lit[y][x] && r() < 0.18) svg.append(s("circle", { cx: ox + (x + 0.5) * c, cy: oy + (y + 0.5) * c, r: Math.max(3, c * 0.08), fill: "#a9c6cb" }));
    }
  }
  lamps.forEach(([lx, ly], i) => {
    const isBad = bad.some(([bx, by]) => bx === lx && by === ly);
    const flare = win ? (t >= 0.08 + (i / lamps.length) * 0.5 ? 1 : 0) : 0;
    svg.append(lamp(ox + (lx + 0.5) * c, oy + (ly + 0.5) * c, c, { flare, bad: isBad }));
  });
  // a clash: the line between the two lamps striped red
  if (bad.length === 2) {
    const [[ax, ay], [bx, by]] = bad;
    svg.append(s("path", { d: `M${ox + (ax + 0.5) * c} ${oy + (ay + 0.5) * c}L${ox + (bx + 0.5) * c} ${oy + (by + 0.5) * c}`, stroke: "var(--jz-loss)", "stroke-width": 4, "stroke-dasharray": "7 5", opacity: loss ? span(t, 0.1, 0.4) : 1 }));
  }
  // loss: every square still dark outlined in red, hard-edged
  let dark = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (!wall[y][x] && !lit[y][x]) dark++;
  if (loss) for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    if (wall[y][x] || lit[y][x]) continue;
    svg.append(s("rect", { x: ox + x * c + 2.5, y: oy + y * c + 2.5, width: c - 5, height: c - 5, fill: "none", stroke: "var(--jz-loss)", "stroke-width": 2.5, opacity: span(t, 0.3, 0.7) }));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, svg);
  if (win && t >= 1.1) wrap.append(h("div", { class: "banner", style: { top: "0px", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.1, 1.35) } }, "All lit"));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "0px", background: "rgb(20 8 14 / 0.94)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Lights out"));
  return { el: wrap, dark };
}

// the info row: the three states as swatches, always the same, plus the dark count
function sw(kind) {
  if (kind === "wall") return s("svg", { width: 16, height: 16, viewBox: "0 0 16 16" }, s("rect", { x: 0, y: 0, width: 16, height: 16, rx: 2, fill: C.wall }), s("path", { d: "M1.5 14V1.5H14", stroke: C.wallEdge, "stroke-width": 1.5, fill: "none" }));
  if (kind === "dark") return s("svg", { width: 16, height: 16, viewBox: "0 0 16 16" }, s("rect", { x: 0, y: 0, width: 16, height: 16, rx: 2, fill: C.floor }), s("rect", { x: 3, y: 3, width: 10, height: 10, rx: 2, fill: "none", stroke: C.floorDot, "stroke-width": 1.2, "stroke-dasharray": "1.5 2.5" }));
  return s("svg", { width: 16, height: 16, viewBox: "0 0 16 16" }, s("rect", { x: 0, y: 0, width: 16, height: 16, rx: 2, fill: mix(...C.litBase, 0.7) }), s("rect", { x: 3, y: 3, width: 10, height: 10, rx: 2.5, fill: mix(...C.litPool, 0.8), stroke: C.litRim, "stroke-width": 1 }));
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  let dark = 0;
  return {
    name: "Lamplighter",
    level,
    goal: "Place lamps so every floor square is lit",
    timer: state === "loss" ? 0 : state === "win" ? 0.4 : 0.63,
    info: [
      h("span", { class: "chip" }, sw("wall"), "Wall"),
      h("span", { class: "chip" }, sw("dark"), "Floor"),
      h("span", { class: "chip" }, sw("lit"), "Lit"),
      h("span", { class: "chip", "data-dark": "" }, "Dark"),
    ],
    board: (w, hh) => { const b = board(state, t, w, hh); dark = b.dark; return b.el; },
    dock: () => state === "win" ? result(true, "Every floor square lit", "No lamp in sight of another", "+190")
      : state === "loss" ? result(false, "Out of time", "Dark squares ringed red, one clash", "+61")
      : undoReset(),
    after: () => { const el = document.querySelector("[data-dark]"); if (el) el.replaceChildren("Dark ", h("b", {}, dark)); },
  };
});
