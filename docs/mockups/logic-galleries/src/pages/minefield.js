// title: Minefield (mockup)
// Minefield as a meadow: raised turf tiles, dug earth where you reveal, pennant flags, dark iron mines. The board fills
// the stage (centred, cells as large as fit), so Easy's 227 px empty strip is gone; a big Reveal / Flag switch in the
// dock. Easy 8 × 12 with 9 mines, Normal 10 × 16 with 16, Hard 26, Expert 40 (instructions.ts). Mines are seeded with
// a clear opening round the start (no-guess solving not checked: mockup boards).
const LV = {
  easy: { cols: 8, rows: 12, mines: 9, seed: 3, open: 1, reach: 4, extra: 1 },
  normal: { cols: 10, rows: 16, mines: 16, seed: 8, open: 1, reach: 4, extra: 1 },
  hard: { cols: 10, rows: 16, mines: 26, seed: 12, open: 1, reach: 3, extra: 1 },
  expert: { cols: 10, rows: 16, mines: 40, seed: 19, open: 1, reach: 2, extra: 1 },
};
const NUM = ["", "#7fd3ff", "#8be07a", "#ff9a7a", "#c9a2ff", "#ffd36a", "#5ee0d0", "#ffffff", "#c0c0c0"];

function field(L, state) {
  const { cols, rows } = L;
  const r = rng(L.seed);
  const sx = Math.floor(cols / 2), sy = Math.floor(rows / 2);
  const mine = Array.from({ length: rows }, () => new Array(cols).fill(false));
  let n = 0;
  while (n < L.mines) {
    const x = Math.floor(r() * cols), y = Math.floor(r() * rows);
    if (mine[y][x] || (Math.abs(x - sx) <= L.open && Math.abs(y - sy) <= L.open)) continue;
    mine[y][x] = true; n++;
  }
  const cnt = (x, y) => { let k = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && mine[yy][xx]) k++; } return k; };
  const num = mine.map((row, y) => row.map((m, x) => (m ? -1 : cnt(x, y))));
  const open = Array.from({ length: rows }, () => new Array(cols).fill(false));
  const flag = Array.from({ length: rows }, () => new Array(cols).fill(false));
  if (state === "win") { for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { open[y][x] = !mine[y][x]; flag[y][x] = mine[y][x]; } return { mine, num, open, flag }; }
  // the opening: a flood from the start
  const st = [[sx, sy]];
  while (st.length) {
    const [x, y] = st.pop();
    if (x < 0 || y < 0 || x >= cols || y >= rows || open[y][x] || mine[y][x] || Math.max(Math.abs(x - sx), Math.abs(y - sy)) > L.reach) continue;
    open[y][x] = true;
    if (num[y][x] === 0) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) st.push([x + dx, y + dy]);
  }
  // mid-play: a few rings of safe squares round the opening revealed, and the mines beside them flagged
  for (let k = 0; k < L.extra; k++) {
    const add = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (open[y][x] || mine[y][x]) continue;
      let near = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (open[y + dy]?.[x + dx]) near = true;
      if (near && r() < 0.45) add.push([x, y]);
    }
    for (const [x, y] of add) open[y][x] = true;
  }
  // a revealed 0 always has every neighbour revealed: where the cut-off flood left one beside a closed tile, close it
  for (let changed = true; changed;) {
    changed = false;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!open[y][x] || num[y][x] !== 0) continue;
      let closed = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && !open[yy][xx]) closed = true; }
      if (closed) { open[y][x] = false; changed = true; }
    }
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!mine[y][x]) continue;
    let near = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (open[y + dy]?.[x + dx]) near++;
    if (near >= 2 && r() < 0.6) flag[y][x] = true;
  }
  return { mine, num, open, flag };
}

function flagIcon(cx, cy, c, gold) {
  const pole = gold ? "#7a5a1c" : "#3a2d22";
  const cloth = gold ? "url(#goldFlag)" : "url(#redFlag)";
  return s("g", {},
    s("ellipse", { cx, cy: cy + c * 0.3, rx: c * 0.2, ry: c * 0.06, fill: "rgb(0 0 0 / 0.35)" }),
    s("rect", { x: cx - c * 0.03, y: cy - c * 0.3, width: c * 0.06, height: c * 0.6, rx: 1, fill: pole }),
    s("path", { d: `M${cx + c * 0.03} ${cy - c * 0.3} L${cx + c * 0.3} ${cy - c * 0.17} L${cx + c * 0.03} ${cy - c * 0.03} Z`, fill: cloth, stroke: gold ? "#fff3c4" : "#ffb0b8", "stroke-width": 0.8 }),
  );
}
function mineIcon(cx, cy, c, hit) {
  const r = c * 0.24;
  const sp = [];
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; sp.push(s("line", { x1: cx + Math.cos(a) * r * 0.8, y1: cy + Math.sin(a) * r * 0.8, x2: cx + Math.cos(a) * r * 1.45, y2: cy + Math.sin(a) * r * 1.45, stroke: "#14161b", "stroke-width": Math.max(1.5, c * 0.07), "stroke-linecap": "round" })); }
  return s("g", {}, ...sp,
    s("circle", { cx, cy, r, fill: "url(#mineBall)" }),
    s("circle", { cx: cx - r * 0.35, cy: cy - r * 0.35, r: r * 0.28, fill: hit ? "#ffd2a0" : "#9aa3b5", opacity: 0.8 }));
}

function meadow(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const { cols, rows } = L;
  const F = field(L, state);
  const rim = 7;
  const c = cellFor(cols, rows, w, hgt, { pad: 4, max: 56, min: 20, extraW: 2 * rim, extraH: 2 * rim });
  const bw = cols * c + 2 * rim, bh = rows * c + 2 * rim;
  const ox = rim, oy = rim;
  const defs = s("defs", {},
    s("linearGradient", { id: "turf", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#7cc65a" }), s("stop", { offset: 1, "stop-color": "#3f8a34" })),
    s("linearGradient", { id: "earth", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#2a1c12" }), s("stop", { offset: 1, "stop-color": "#47301f" })),
    s("linearGradient", { id: "rimG", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#6d4a2c" }), s("stop", { offset: 1, "stop-color": "#2c1d10" })),
    s("linearGradient", { id: "redFlag", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ff6b7d" }), s("stop", { offset: 1, "stop-color": "#c4122f" })),
    s("linearGradient", { id: "goldFlag", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff1c2" }), s("stop", { offset: 1, "stop-color": "#d9ab4f" })),
    s("radialGradient", { id: "mineBall", cx: "38%", cy: "35%", r: "70%" }, s("stop", { offset: 0, "stop-color": "#59606e" }), s("stop", { offset: 1, "stop-color": "#0c0d11" })),
    s("radialGradient", { id: "boom", cx: "50%", cy: "50%", r: "50%" }, s("stop", { offset: 0, "stop-color": "#fffbe0" }), s("stop", { offset: 0.35, "stop-color": "#ffc23d" }), s("stop", { offset: 0.75, "stop-color": "#ff5a1f", "stop-opacity": 0.85 }), s("stop", { offset: 1, "stop-color": "#ff3b1f", "stop-opacity": 0 })),
  );
  const g = svgBoard(bw, bh, defs,
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 12, fill: "url(#rimG)" }),
    s("rect", { x: 1, y: 1, width: bw - 2, height: bh - 2, rx: 11, fill: "none", stroke: "rgb(255 220 170 / 0.22)" }),
    s("rect", { x: ox, y: oy, width: cols * c, height: rows * c, rx: 4, fill: "#2a1c12" }),
  );
  const win = state === "win", loss = state === "loss";
  // the hit: a mine next to the revealed area
  let hit = null;
  if (loss) {
    outer: for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!F.mine[y][x] || F.flag[y][x]) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (F.open[y + dy]?.[x + dx]) { hit = [x, y]; break outer; }
    }
  }
  const fs = Math.max(12, c * 0.56);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const px = ox + x * c, py = oy + y * c, cx = px + c / 2, cy = py + c / 2;
    const isHit = hit && hit[0] === x && hit[1] === y;
    const showMine = loss && hit && F.mine[y][x] && !F.flag[y][x] && (isHit || t >= 0.3 + (Math.hypot(x - hit[0], y - hit[1]) / 14) * 0.7);
    if (F.open[y][x] || showMine) {
      g.append(s("rect", { x: px + 0.5, y: py + 0.5, width: c - 1, height: c - 1, rx: 2, fill: isHit ? "#5a1d16" : "url(#earth)" }));
      g.append(s("rect", { x: px + 0.5, y: py + 0.5, width: c - 1, height: 2.5, fill: "rgb(0 0 0 / 0.35)" }));
      const v = F.num[y][x];
      if (F.open[y][x] && v > 0) g.append(s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 900, "text-anchor": "middle", fill: NUM[v] }, v));
      if (showMine) g.append(mineIcon(cx, cy, c, isHit));
      continue;
    }
    // a raised turf tile: lit top-left edge, shaded bottom-right, a few blades
    g.append(s("rect", { x: px + 1, y: py + 1, width: c - 2, height: c - 2, rx: 3.5, fill: "url(#turf)" }));
    g.append(s("path", { d: `M${px + 2} ${py + c - 3} V${py + 3} Q${px + 2} ${py + 2} ${px + 3} ${py + 2} H${px + c - 3}`, stroke: "rgb(230 255 200 / 0.55)", "stroke-width": 1.4, fill: "none" }));
    g.append(s("path", { d: `M${px + 3} ${py + c - 1.8} H${px + c - 3} Q${px + c - 1.8} ${py + c - 1.8} ${px + c - 1.8} ${py + c - 3} V${py + 3}`, stroke: "rgb(10 40 10 / 0.6)", "stroke-width": 1.4, fill: "none" }));
    if ((x * 7 + y * 3) % 5 === 0) g.append(s("path", { d: `M${px + c * 0.3} ${py + c * 0.72}l${c * 0.04} ${-c * 0.16}M${px + c * 0.38} ${py + c * 0.72}l${-c * 0.02} ${-c * 0.12}`, stroke: "rgb(30 80 25 / 0.7)", "stroke-width": 1.2, "stroke-linecap": "round" }));
    if (F.flag[y][x]) {
      const gold = win && t >= 0.1 + ((x + y) / (cols + rows)) * 0.8;
      g.append(flagIcon(cx, cy, c, gold));
    }
  }
  // win: sparkles across the cleared field
  if (win) {
    const r = rng(77);
    for (let i = 0; i < 26; i++) {
      const x = ox + 6 + r() * (cols * c - 12), y = oy + 6 + r() * (rows * c - 12), at = r() * 1.1;
      const k = Math.sin(Math.PI * clamp((t - at) / 0.5, 0, 1));
      if (k <= 0 && t < 2) continue;
      const sz = (t >= 2 ? 0.5 : k) * c * 0.28;
      g.append(s("path", { d: `M${x} ${y - sz}Q${x} ${y} ${x + sz} ${y}Q${x} ${y} ${x} ${y + sz}Q${x} ${y} ${x - sz} ${y}Q${x} ${y} ${x} ${y - sz}Z`, fill: "#fff6d6", opacity: 0.9 }));
    }
  }
  // loss: the hit mine bursts, then smokes
  if (hit) {
    const hx = ox + (hit[0] + 0.5) * c, hy = oy + (hit[1] + 0.5) * c;
    const b = span(t, 0, 0.3), fade = 1 - span(t, 0.35, 0.8);
    const R = c * 1.6 * b;
    const cxb = clamp(hx, ox + R, ox + cols * c - R), cyb = clamp(hy, oy + R, oy + rows * c - R);
    if (fade > 0 && R > 0) {
      g.append(s("circle", { cx: cxb, cy: cyb, r: R, fill: "url(#boom)", opacity: fade }));
      const pts = [];
      for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, rr = i % 2 ? R * 0.45 : R * 0.95; pts.push(`${cxb + Math.cos(a) * rr},${cyb + Math.sin(a) * rr}`); }
      g.append(s("polygon", { points: pts.join(" "), fill: "#ffe27a", opacity: fade * 0.75 }));
    }
    for (let i = 0; i < 4; i++) {
      const at = 0.4 + i * 0.18;
      const k = clamp((t - at) / 1.4, 0, 1);
      if (t < at) continue;
      const settled = t >= 2;
      const kk = settled ? 0.35 + i * 0.16 : k;
      const sr = c * (0.3 + kk * 0.5);
      const sx = clamp(hx + (i % 2 ? 1 : -1) * c * 0.2 * kk, ox + sr, ox + cols * c - sr);
      const sy = clamp(hy - kk * c * 1.8, oy + sr, oy + rows * c - sr);
      g.append(s("circle", { cx: sx, cy: sy, r: sr, fill: "#8a8f99", opacity: 0.5 * (1 - kk * 0.6) }));
    }
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  if (win && t >= 1.1) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.1, 1.4) } }, "Field cleared", h("small", {}, `${L.mines} mines flagged, no hits`)));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "22%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Boom", h("small", { style: { color: "#ffd0d6" } }, "every mine shown")));
  const safe = F.open.flat().filter(Boolean).length;
  return { el: wrap, safe, total: cols * rows - L.mines, flags: F.flag.flat().filter(Boolean).length };
}

function toggle(flagOn) {
  const half = (on, label, icon) => h("div", { style: { flex: "1 1 0", display: "flex", alignItems: "center", justifyContent: "center", gap: "9px", fontSize: "19px", fontWeight: 800, color: on ? "var(--jz-on-gold)" : "var(--jz-text-2)", position: "relative", zIndex: 1 } }, icon, label);
  const shovel = s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("path", { d: "M11 2v10M7 12h8l-1 5a3 3 0 0 1-6 0z", fill: "none", stroke: "currentColor", "stroke-width": 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
  const pen = s("svg", { width: 22, height: 22, viewBox: "0 0 22 22" }, s("path", { d: "M6 20V3", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round" }), s("path", { d: "M6 3l11 4-11 5z", fill: "currentColor" }));
  return h("div", { style: { position: "relative", height: "60px", borderRadius: "16px", background: "var(--jz-surface)", boxShadow: "inset 0 2px 6px rgb(0 0 0 / 0.6), 0 0 0 1px var(--jz-line)", display: "flex", padding: "5px" } },
    h("div", { style: { position: "absolute", top: "5px", bottom: "5px", width: "calc(50% - 5px)", left: flagOn ? "50%" : "5px", borderRadius: "12px", background: "linear-gradient(180deg,#f0d59a,var(--jz-gold))", boxShadow: "0 3px 0 var(--jz-gold-ledge), inset 0 1px 0 rgb(255 255 255 / 0.6)" } }),
    half(!flagOn, "Reveal", shovel), half(flagOn, "Flag", pen));
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  let info = { safe: 0, total: 0, flags: 0 };
  return {
    name: "Minefield",
    level,
    goal: "Reveal every safe square",
    // the counters ride in the goal line (no info row), so the field gets the height back at 375×667
    chips: [h("span", { class: "chip", "data-safe": "" }, "Safe"), h("span", { class: "chip", "data-mines": "" }, "Flags")],
    timer: state === "loss" ? 0.38 : state === "win" ? 0.3 : 0.7,
    board: (w, hh) => { const b = meadow(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Field cleared", `${L.mines} mines, no hits, 24 s left`, "+192")
      : state === "loss" ? result(false, "Mine hit", "the round ends; every mine shown", "+58")
      : toggle(state === "hard"),
    after: () => {
      document.querySelector("[data-safe]").replaceChildren(h("b", {}, `${info.safe}/${info.total}`), " safe");
      document.querySelector("[data-mines]").replaceChildren(h("b", {}, `${info.flags}/${L.mines}`), " flags");
      fitText(document.querySelector(".goal-t"));
    },
  };
});
