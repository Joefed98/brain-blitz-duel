// title: Lamplighter (mockup)
// Lamplighter with three states you can't mix up: dark basalt walls (bevelled, white numbers), pale cool stone floor
// (unlit) and warm gold floor (lit). Light is crisp: lit squares have hard edges and each lamp's rays are thin bright
// lines, no blur anywhere. 9 wide; Easy 9 × 6, Normal 9 × 10, Hard 9 × 11, Expert 9 × 12 (instructions.ts).
const COLS = 9;
const LV = { easy: { rows: 6, seed: 4, walls: 0.2, numbered: 0.85, placed: 0.55 }, normal: { rows: 10, seed: 8, walls: 0.2, numbered: 0.7, placed: 0.5 }, hard: { rows: 11, seed: 15, walls: 0.19, numbered: 0.6, placed: 0.42 }, expert: { rows: 12, seed: 27, walls: 0.18, numbered: 0.45, placed: 0.35 } };
const C = {
  wall: "#1d2027", wallHi: "#3b404c", wallLo: "#0a0b0e",
  floor: "#cfd8e3", floorHi: "#e6edf5", floorLo: "#aab6c4",
  lit: "#ffcc3d", litHi: "#ffe48a", litLo: "#e0a210",
  ray: "#fff7d1",
};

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
  const b = Math.max(3, c * 0.09);
  const g = s("g", {},
    s("rect", { x: px, y: py, width: c, height: c, fill: C.wall }),
    s("path", { d: `M${px} ${py}h${c}l-${b} ${b}h${-(c - 2 * b)}v${c - 2 * b}l-${b} ${b}Z`, fill: C.wallHi }),
    s("path", { d: `M${px + c} ${py + c}h${-c}l${b} -${b}h${c - 2 * b}v${-(c - 2 * b)}l${b} -${b}Z`, fill: C.wallLo }),
  );
  if (n != null) {
    const fs = Math.min(22, c * 0.52);
    g.append(s("text", { x: px + c / 2, y: py + c / 2 + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: met ? "#ffd45c" : "#fff" }, n));
    if (met) g.append(s("path", { d: `M${px + c - 13} ${py + 9}l3 3 5-6`, stroke: "#ffd45c", "stroke-width": 2.2, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
  }
  return g;
}
function floorCell(px, py, c, lit) {
  const k = lit ? [C.lit, C.litHi, C.litLo] : [C.floor, C.floorHi, C.floorLo];
  return s("g", {},
    s("rect", { x: px, y: py, width: c, height: c, fill: k[0] }),
    s("rect", { x: px, y: py, width: c, height: 2, fill: k[1] }),
    s("rect", { x: px, y: py + c - 2, width: c, height: 2, fill: k[2] }),
  );
}
// a lamp: a brass base and a bright glass bulb, with short hard spikes (no glow blur)
function lamp(cx, cy, c, { flare = 0, bad = false } = {}) {
  const r = c * 0.24;
  const g = s("g", {});
  const spikes = 8, inner = r * 1.25, outer = r * (1.75 + flare * 0.9);
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    g.append(s("path", { d: `M${cx + Math.cos(a) * inner} ${cy + Math.sin(a) * inner}L${cx + Math.cos(a) * outer} ${cy + Math.sin(a) * outer}`, stroke: bad ? "var(--jz-loss)" : "#9a5a00", "stroke-width": 2, "stroke-linecap": "round" }));
  }
  g.append(
    s("circle", { cx, cy, r: r * 1.12, fill: bad ? "var(--jz-loss)" : "#7a4a10" }),
    s("circle", { cx, cy, r, fill: flare > 0.5 ? "#ffffff" : "#fff4c2" }),
    s("circle", { cx: cx - r * 0.35, cy: cy - r * 0.35, r: r * 0.3, fill: "#fff" }),
  );
  return g;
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
  const c = cellFor(COLS, rows, w, hgt, { pad: 10, min: 28, max: 48, extraW: 12, extraH: 12 });
  const ox = 6, oy = 6;
  const bw = COLS * c + 12, bh = rows * c + 12;
  const svg = svgBoard(bw, bh, s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 10, fill: "#2a2f3a", stroke: "#4a5162", "stroke-width": 1.5 }));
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
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    const px = ox + x * c, py = oy + y * c;
    if (wall[y][x]) {
      const n = num[y][x];
      const around = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([ax, ay]) => ax >= 0 && ay >= 0 && ax < COLS && ay < rows && !wall[ay][ax]);
      const met = n != null && lamps.filter(([lx, ly]) => Math.abs(lx - x) + Math.abs(ly - y) === 1).length === n && (n > 0 || around.every(([ax, ay]) => lit[ay][ax]));
      svg.append(wallCell(px, py, c, n, met && !win ? true : win && t > 0.9 && n != null));
    } else svg.append(floorCell(px, py, c, reach(x, y)));
  }
  // thin grid seams between floor squares, crisp 1 px
  for (let y = 0; y <= rows; y++) svg.append(s("path", { d: `M${ox} ${oy + y * c}h${COLS * c}`, stroke: "rgb(20 24 32 / 0.35)", "stroke-width": 1 }));
  for (let x = 0; x <= COLS; x++) svg.append(s("path", { d: `M${ox + x * c} ${oy}v${rows * c}`, stroke: "rgb(20 24 32 / 0.35)", "stroke-width": 1 }));
  // rays: a crisp bright line through the middle of each lit run
  lamps.forEach(([lx, ly], i) => {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let nx = lx, ny = ly, n = 0;
      while (true) {
        const tx = nx + dx, ty = ny + dy;
        if (tx < 0 || ty < 0 || tx >= COLS || ty >= rows || wall[ty][tx] || !reach(tx, ty)) break;
        nx = tx; ny = ty; n++;
      }
      if (!n) continue;
      svg.append(s("path", { d: `M${ox + (lx + 0.5) * c} ${oy + (ly + 0.5) * c}L${ox + (nx + 0.5) * c + dx * c * 0.35} ${oy + (ny + 0.5) * c + dy * c * 0.35}`, stroke: C.ray, "stroke-width": 1.6, opacity: 0.85 }));
    }
  });
  // notes: dots on squares known to hold no lamp
  if (!win) {
    const r = rng(L.seed + 100);
    for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
      if (wall[y][x] || lamps.some(([lx, ly]) => lx === x && ly === y)) continue;
      if (!lit[y][x] && r() < 0.18) svg.append(s("circle", { cx: ox + (x + 0.5) * c, cy: oy + (y + 0.5) * c, r: Math.max(3, c * 0.09), fill: "#46526a" }));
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
    svg.append(s("rect", { x: ox + x * c + 2.5, y: oy + y * c + 2.5, width: c - 5, height: c - 5, fill: "none", stroke: "var(--jz-loss)", "stroke-width": 3, opacity: span(t, 0.3, 0.7) }));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, svg);
  if (win && t >= 1.1) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.1, 1.35) } }, "All lit", h("small", {}, `${lamps.length} lamps, no clash`)));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, `${dark} squares dark, 2 lamps clash`)));
  return { el: wrap, dark };
}

// the info row: the three states as swatches, always the same, plus the dark count
function sw(kind) {
  const f = kind === "wall" ? [C.wall, C.wallHi] : kind === "dark" ? [C.floor, C.floorHi] : [C.lit, C.litHi];
  return s("svg", { width: 16, height: 16, viewBox: "0 0 16 16" }, s("rect", { x: 0.5, y: 0.5, width: 15, height: 15, rx: 2, fill: f[0], stroke: kind === "wall" ? "#7a8296" : f[1] }));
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
      h("span", { class: "chip" }, sw("dark"), "Dark floor"),
      h("span", { class: "chip" }, sw("lit"), "Lit"),
      h("span", { class: "chip", "data-dark": "" }, "Dark"),
    ],
    board: (w, hh) => { const b = board(state, t, w, hh); dark = b.dark; return b.el; },
    dock: () => state === "win" ? result(true, "Every square lit", "No lamps in sight of each other", "+190")
      : state === "loss" ? result(false, "Out of time", "Dark squares outlined, one clash", "+61")
      : undoReset(),
    after: () => { const el = document.querySelector("[data-dark]"); if (el) el.replaceChildren("Dark ", h("b", {}, dark)); },
  };
});
