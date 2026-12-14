// title: Shikaku (mockup)
// Shikaku, round 2: today's grid of pale squares filling the width (Joe: round 1's felt went too far); each rectangle
// you draw is laid on it as a card, its size the card's index.
// Round 3 (Joe: boards sat small): a landscape board is laid the long way up when that gives bigger squares (Easy 10 × 7
// shows as 7 wide × 10 tall). It is the same puzzle turned 90°: display only, no new stamp.
// Easy 10 × 7, Normal 10 × 11, Hard 10 × 13, Expert 10 × 15 (instructions.ts). Puzzles are drawn from a seeded
// rectangle split (uniqueness not checked: mockup boards).
const LV = { easy: { rows: 7, seed: 11, maxA: 8 }, normal: { rows: 11, seed: 23, maxA: 10 }, hard: { rows: 13, seed: 37, maxA: 12 }, expert: { rows: 15, seed: 41, maxA: 14 } };
const COLS = 10;
// card trims: touching cards never share one
const TRIM = ["#c8324a", "#2b4fa8", "#1f8a5b", "#7b3fb0", "#c47a14"];

function split(rows, seed, maxA) {
  const r = rng(seed);
  const own = Array.from({ length: rows }, () => new Array(COLS).fill(-1));
  const rects = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    if (own[y][x] !== -1) continue;
    // the widest run of free squares to the right
    let maxW = 0; while (x + maxW < COLS && own[y][x + maxW] === -1) maxW++;
    let best = null;
    for (let tries = 0; tries < 30 && !best; tries++) {
      const w = 1 + Math.floor(r() * Math.min(maxW, 5));
      const hh = 1 + Math.floor(r() * Math.min(rows - y, 5));
      const a = w * hh;
      if (a < 2 || a > maxA || (a < 4 && tries < 26)) continue;
      let ok = true;
      for (let yy = y; yy < y + hh && ok; yy++) for (let xx = x; xx < x + w; xx++) if (own[yy][xx] !== -1) { ok = false; break; }
      if (ok) best = { x, y, w, h: hh };
    }
    if (!best) best = maxW >= 2 ? { x, y, w: 2, h: 1 } : y + 1 < rows && own[y + 1][x] === -1 ? { x, y, w: 1, h: 2 } : { x, y, w: 1, h: 1 };
    const id = rects.length;
    for (let yy = best.y; yy < best.y + best.h; yy++) for (let xx = best.x; xx < best.x + best.w; xx++) own[yy][xx] = id;
    const cx = best.x + Math.floor(r() * best.w), cy = best.y + Math.floor(r() * best.h);
    rects.push({ ...best, a: best.w * best.h, cx, cy });
  }
  // trims: greedy colouring so touching cards differ
  rects.forEach((q, i) => {
    const used = new Set();
    rects.forEach((o, j) => {
      if (j >= i) return;
      const touch = q.x <= o.x + o.w && o.x <= q.x + q.w && q.y <= o.y + o.h && o.y <= q.y + q.h && !((q.x === o.x + o.w || o.x === q.x + q.w) && (q.y === o.y + o.h || o.y === q.y + q.h));
      if (touch) used.add(o.trim);
    });
    q.trim = [0, 1, 2, 3, 4].find((k) => !used.has(k)) ?? i % 5;
  });
  return rects;
}

// the Logic diamond as a card pip
const pip = (x, y, r, fill) => s("polygon", { points: `${x},${y - r} ${x + r * 0.72},${y} ${x},${y + r} ${x - r * 0.72},${y}`, fill });

function card(q, c, ox, oy, { lift = 0, gold = 0, wrong = false, alpha = 1 } = {}) {
  const g = 3;
  const x = ox + q.x * c + g / 2, y = oy + q.y * c + g / 2 - lift, w = q.w * c - g, hh = q.h * c - g;
  const trim = gold > 0.5 ? "#b8892e" : TRIM[q.trim];
  const big = Math.min(c * 0.62, 26);
  const idx = Math.max(11, Math.min(c * 0.36, 15));
  const out = s("g", { opacity: alpha },
    s("rect", { x: x + 1.5, y: y + 3 + lift * 0.6, width: w, height: hh, rx: 6, fill: "rgb(0 0 0 / 0.38)" }),
    s("rect", { x, y, width: w, height: hh, rx: 6, fill: gold > 0.5 ? "url(#cardGold)" : "url(#cardFace)", stroke: "#d9cba8", "stroke-width": 1 }),
    s("rect", { x: x + 3.5, y: y + 3.5, width: w - 7, height: hh - 7, rx: 3.5, fill: "none", stroke: trim, "stroke-width": 1.6, opacity: 0.9 }),
    // a diamond pip top-left (cards two squares or more each way); the size shows once, large, where its number sat
    q.w > 1 && q.h > 1 && pip(x + 7 + idx * 0.32, y + 6 + idx * 0.6, idx * 0.32, trim),
    // the size, large, where its number sat
    s("text", { x: ox + (q.cx + 0.5) * c, y: oy + (q.cy + 0.5) * c - lift + big * 0.35, "font-size": big, "font-weight": 800, "text-anchor": "middle", fill: trim }, q.a),
    // a soft light across the face
    s("rect", { x: x + 1, y: y + 1, width: w - 2, height: Math.min(hh * 0.45, 26), rx: 5, fill: "url(#cardSheen)" }),
  );
  if (wrong) out.append(
    s("circle", { cx: x + w - 10, cy: y + 10, r: 8, fill: "var(--jz-loss)" }),
    s("path", { d: `M${x + w - 13} ${y + 7}l6 6m0-6l-6 6`, stroke: "#fff", "stroke-width": 2, "stroke-linecap": "round" }),
  );
  return out;
}

// an unplaced number: today's dark numeral on its square, a little raised
function clue(q, c, ox, oy) {
  const cx = ox + (q.cx + 0.5) * c, cy = oy + (q.cy + 0.5) * c;
  const fs = Math.max(13, Math.min(c * 0.5, 22));
  return s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: "#14213f" }, q.a);
}

function table(state, t, w, hgt) {
  const L = LV[state] || LV.normal;
  let rows = L.rows;
  const rim = 6;
  const fit = (a, b) => cellFor(a, b, w, hgt, { pad: 6, extraW: 2 * rim, extraH: 2 * rim });
  const turn = fit(rows, COLS) > fit(COLS, rows);
  // the same rectangles, turned 90° when that gives bigger squares; the deal's own order kept for what is placed
  const rects = split(rows, L.seed, L.maxA).map((q) => ({ ...q, k: q.y * COLS + q.x, ...(turn ? { x: q.y, y: q.x, w: q.h, h: q.w, cx: q.cy, cy: q.cx } : {}) }));
  const cols = turn ? rows : COLS;
  if (turn) rows = COLS;
  const c = fit(cols, rows);
  const bw = cols * c + 2 * rim, bh = rows * c + 2 * rim;
  const ox = rim, oy = rim;
  const defs = s("defs", {},
    s("linearGradient", { id: "sq", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#f7f9fd" }), s("stop", { offset: "1", "stop-color": "#dfe5f0" })),
    s("linearGradient", { id: "frameG", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#1d2f5c" }), s("stop", { offset: "1", "stop-color": "#0b1430" })),
    s("radialGradient", { id: "lamp", cx: "50%", cy: "0%", r: "90%" }, s("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": 0.16 }), s("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": 0 })),
    s("linearGradient", { id: "cardFace", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fffaf0" }), s("stop", { offset: "1", "stop-color": "#efe5cd" })),
    s("linearGradient", { id: "cardGold", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fff3cf" }), s("stop", { offset: "0.5", "stop-color": "#f4d98e" }), s("stop", { offset: "1", "stop-color": "#e2c07a" })),
    s("linearGradient", { id: "cardSheen", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": 0.55 }), s("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": 0 })),
  );
  // today's grid: pale squares on a dark frame, each square lit from above with a soft ledge
  const g = svgBoard(bw, bh, defs,
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 10, fill: "url(#frameG)" }),
    s("rect", { x: 0.75, y: 0.75, width: bw - 1.5, height: bh - 1.5, rx: 9.5, fill: "none", stroke: "color-mix(in srgb, var(--category-logic) 45%, transparent)", "stroke-width": 1.5 }),
  );
  const gap = Math.max(2, Math.round(c * 0.07));
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const X = ox + x * c + gap / 2, Y = oy + y * c + gap / 2, S = c - gap;
    g.append(
      s("rect", { x: X, y: Y + 1.2, width: S, height: S, rx: 3, fill: "#8d98b3" }),
      s("rect", { x: X, y: Y, width: S, height: S, rx: 3, fill: "url(#sq)" }),
    );
  }
  g.append(s("rect", { x: ox, y: oy, width: cols * c, height: rows * c, fill: "url(#lamp)", "pointer-events": "none" }));

  const win = state === "win", loss = state === "loss";
  const placed = win || loss ? rects.length : Math.round(rects.length * ({ easy: 0.5, normal: 0.45, hard: 0.4, expert: 0.35 }[state] ?? 0.45));
  const order = rects.map((q, i) => i).sort((a, b) => rects[a].k - rects[b].k);
  const down = new Set(order.slice(0, placed));
  if (loss) for (const k of order.slice(-Math.ceil(rects.length * 0.3))) down.delete(k);
  const wrongOne = loss ? order[Math.floor(order.length * 0.3)] : -1;

  rects.forEach((q, i) => { if (!down.has(i)) g.append(clue(q, c, ox, oy)); });

  if (loss) {
    // the buzzer: the uncovered rectangles outlined in red over the squares, the wrong card marked
    const k = span(t, 0.2, 0.9);
    rects.forEach((q, i) => {
      if (down.has(i)) return;
      g.append(s("rect", { x: ox + q.x * c + 2, y: oy + q.y * c + 2, width: q.w * c - 4, height: q.h * c - 4, rx: 5, fill: "rgb(255 90 110 / 0.16)", stroke: "var(--jz-loss)", "stroke-width": 2.2, "stroke-dasharray": "6 4", opacity: k }));
    });
  }
  order.forEach((i, n) => {
    if (!down.has(i)) return;
    const q = rects[i];
    if (win) {
      const at = 0.05 + (n / order.length) * 0.9;
      const lift = Math.sin(Math.PI * clamp((t - at) / 0.35, 0, 1)) * 6;
      g.append(card(q, c, ox, oy, { lift, gold: t >= at + 0.12 ? 1 : 0 }));
    } else g.append(card(q, c, ox, oy, { wrong: i === wrongOne && t > 0.6 }));
  });

  if (!win && !loss) {
    const q = rects[order[placed]];
    if (q) {
      g.append(s("rect", { x: ox + q.x * c + 1.5, y: oy + q.y * c + 1.5, width: q.w * c - 3, height: q.h * c - 3, rx: 6, fill: "rgb(22 195 91 / 0.22)", stroke: "#16a356", "stroke-width": 2.5 }));
      g.append(s("circle", { cx: ox + (q.x + q.w) * c - 2, cy: oy + (q.y + q.h) * c - 2, r: 9, fill: "#fff", stroke: "#16a356", "stroke-width": 2.5 }));
    }
  }

  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  if (win && t >= 1) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1, 1.3) } }, "Grid cleared"));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, "The gaps, outlined")));
  return { el: wrap, total: rects.length, placed: down.size };
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  let info = { total: 0, placed: 0 };
  const n = split(LV.normal.rows, LV.normal.seed, LV.normal.maxA).length;
  return {
    name: "Shikaku",
    level,
    goal: "Cut the grid into rectangles, one number each",
    timer: state === "loss" ? 0 : state === "win" ? 0.41 : 0.66,
    board: (w, hh) => { const b = table(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Every square covered", "38 s left", "+186")
      : state === "loss" ? result(false, "Out of time", `${Math.ceil(n * 0.3)} rectangles short`, "+72")
      : undoReset([h("div", { class: "btn quiet", "data-counter": "" })]),
    after: () => { const el = document.querySelector("[data-counter]"); if (el) el.textContent = `Rectangles ${info.placed} / ${info.total}`; },
  };
});
